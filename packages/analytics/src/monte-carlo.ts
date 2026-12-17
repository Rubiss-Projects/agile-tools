import type { ForecastResult } from '@agile-tools/shared/contracts/forecast';
import { addWorkingDaysToDate } from '@agile-tools/shared';

/**
 * Minimum number of completed stories in the historical window before a Monte
 * Carlo forecast is considered reliable. Below this threshold the engine still
 * runs but attaches a LOW_SAMPLE_SIZE warning to every response.
 * (Research Decision 7: degraded-visible below 60 completed stories)
 */
export const FORECAST_MIN_SAMPLE_SIZE = 60;

export const DEFAULT_MONTE_CARLO_ITERATIONS = 10_000;

/**
 * Default cache TTL for persisted forecast results.
 *
 * Forecasts are pinned to a `dataVersion` (sync run ID), so they are logically
 * immutable — the same inputs will always produce the same distribution.
 * The TTL is a backstop to prevent unbounded cache growth when scopes are
 * synced frequently; 6 hours is conservative enough to survive a slow-moving
 * board without forcing every request to re-run the simulation.
 */
export const FORECAST_CACHE_TTL_HOURS = 6;

export interface ForecastWarning {
  code: string;
  message: string;
}

export interface MonteCarloForecastResult {
  results: ForecastResult[];
  warnings: ForecastWarning[];
}

export interface EpicForecastTargetInput {
  id: string;
  jiraIssueKey: string;
  summary: string;
  dueDate: string;
  remainingStoryCount: number;
  effectiveRemainingStoryCount?: number;
  targetDays: number;
}

export interface EpicForecastResult {
  targetId: string;
  jiraIssueKey: string;
  summary: string;
  dueDate: string;
  remainingStoryCount: number;
  cumulativeStoryCount: number;
  completionChance: number;
  completionDatePercentiles: Array<{ confidenceLevel: number; completionDate?: string }>;
}

export interface EpicForecastInput {
  historicalDailyThroughput: number[];
  sampleSize: number;
  targets: EpicForecastTargetInput[];
  confidenceLevels?: number[];
  referenceDate?: Date;
  timezone?: string;
  iterations?: number;
}

export interface EpicForecastSimulationResult {
  results: EpicForecastResult[];
  warnings: ForecastWarning[];
}

// ─── "When" forecast ──────────────────────────────────────────────────────────

export interface WhenForecastInput {
  /**
   * Historical per-day story completion counts, including days with 0 completions.
   * Must cover the entire requested historical window to represent realistic "dry days".
   */
  historicalDailyThroughput: number[];
  /** Number of completed stories used to build the throughput sample (for warning thresholds). */
  sampleSize: number;
  /** Number of remaining stories to complete. */
  remainingStoryCount: number;
  /** Confidence percentiles to compute (e.g. [50, 70, 85, 95]). */
  confidenceLevels: number[];
  /** Reference date for converting simulation working-day offsets to dates. Defaults to today. */
  referenceDate?: Date;
  /** Scope timezone used when converting working-day offsets to completion dates. */
  timezone?: string;
  /** Number of Monte Carlo trials. Defaults to DEFAULT_MONTE_CARLO_ITERATIONS. */
  iterations?: number;
}

/**
 * Run a "when will N stories be done?" Monte Carlo simulation.
 *
 * For each trial the engine samples daily throughput values (with replacement)
 * until the cumulative count reaches `remainingStoryCount`, recording the
 * number of working days required. The p-th percentile of "days needed" across
 * all trials is then converted to a working-day-aware completion date for each
 * requested confidence level.
 *
 * Higher confidence level → longer (more conservative) completion date.
 */
export function runWhenForecast(input: WhenForecastInput): MonteCarloForecastResult {
  const {
    historicalDailyThroughput,
    sampleSize,
    remainingStoryCount,
    confidenceLevels,
    iterations = DEFAULT_MONTE_CARLO_ITERATIONS,
    referenceDate = new Date(),
    timezone = 'UTC',
  } = input;

  const warnings = buildWarnings(historicalDailyThroughput, sampleSize);
  const hasPositiveThroughput = historicalDailyThroughput.some((v) => v > 0);

  if (!hasPositiveThroughput) {
    return { results: confidenceLevels.map((cl) => ({ confidenceLevel: cl })), warnings };
  }

  const sampleDay = createDaySampler(historicalDailyThroughput);
  const completionDays = new Float64Array(iterations);

  // Safety cap: prevent infinite loops when daily throughput is very low
  const maxDays = Math.max(remainingStoryCount * 365, 3650);

  for (let i = 0; i < iterations; i++) {
    let accumulated = 0;
    let days = 0;
    while (accumulated < remainingStoryCount && days < maxDays) {
      accumulated += sampleDay();
      days++;
    }
    completionDays[i] = days;
  }

  completionDays.sort();

  const results: ForecastResult[] = confidenceLevels.map((cl) => {
    const daysNeeded = nearestRankPercentile(completionDays, cl);
    return {
      confidenceLevel: cl,
      completionDate: addWorkingDaysToDate(referenceDate, daysNeeded, timezone),
    };
  });

  return { results, warnings };
}

// ─── "How many" forecast ──────────────────────────────────────────────────────

export interface HowManyForecastInput {
  /** Historical per-day story completion counts, including 0-completion days. */
  historicalDailyThroughput: number[];
  /** Number of completed stories used to build the throughput sample. */
  sampleSize: number;
  /** Working days from today to the target date. */
  targetDays: number;
  /** Confidence percentiles to compute. */
  confidenceLevels: number[];
  /** Number of Monte Carlo trials. Defaults to DEFAULT_MONTE_CARLO_ITERATIONS. */
  iterations?: number;
}

/**
 * Run a "how many stories by a target date?" Monte Carlo simulation.
 *
 * For each trial the engine sums `targetDays` sampled daily throughput values
 * (with replacement). The (100-p)-th percentile of "stories completed" across
 * all trials is returned for each confidence level p, meaning:
 *   at p% confidence, at least X stories will be completed by the target date.
 *
 * Higher confidence level → fewer (more conservative) story count.
 */
export function runHowManyForecast(input: HowManyForecastInput): MonteCarloForecastResult {
  const {
    historicalDailyThroughput,
    sampleSize,
    targetDays,
    confidenceLevels,
    iterations = DEFAULT_MONTE_CARLO_ITERATIONS,
  } = input;

  const warnings = buildWarnings(historicalDailyThroughput, sampleSize);
  const hasPositiveThroughput = historicalDailyThroughput.some((v) => v > 0);

  if (!hasPositiveThroughput) {
    return { results: confidenceLevels.map((cl) => ({ confidenceLevel: cl })), warnings };
  }

  const sampleDay = createDaySampler(historicalDailyThroughput);
  const storyCounts = new Float64Array(iterations);

  for (let i = 0; i < iterations; i++) {
    let total = 0;
    for (let d = 0; d < targetDays; d++) {
      total += sampleDay();
    }
    storyCounts[i] = total;
  }

  storyCounts.sort();

  // At confidence p: at least X stories → X = (100-p)-th percentile of storyCounts
  const results: ForecastResult[] = confidenceLevels.map((cl) => ({
    confidenceLevel: cl,
    completedStoryCount: nearestRankPercentile(storyCounts, 100 - cl),
  }));

  return { results, warnings };
}

// ─── Sequential epic forecast ────────────────────────────────────────────────

/**
 * Run an epic stack-rank simulation.
 *
 * Targets are evaluated in their provided order. Each trial samples one stream
 * of daily throughput, recording when it reaches each cumulative story count.
 * A single day can finish multiple epics.
 */
export function runEpicForecast(input: EpicForecastInput): EpicForecastSimulationResult {
  const {
    historicalDailyThroughput,
    sampleSize,
    targets,
    confidenceLevels = [50, 70, 85, 95],
    referenceDate = new Date(),
    timezone = 'UTC',
    iterations = DEFAULT_MONTE_CARLO_ITERATIONS,
  } = input;
  const warnings = buildWarnings(historicalDailyThroughput, sampleSize);
  const hasPositiveThroughput = historicalDailyThroughput.some((v) => v > 0);

  let cumulativeStoryCount = 0;
  let cumulativeForecastStoryCount = 0;
  const cumulativeForecastStoryCounts: number[] = [];
  const results: EpicForecastResult[] = targets.map((target) => {
    cumulativeStoryCount += target.remainingStoryCount;
    cumulativeForecastStoryCount += resolveEffectiveRemainingStoryCount(target);
    cumulativeForecastStoryCounts.push(cumulativeForecastStoryCount);
    return {
      targetId: target.id,
      jiraIssueKey: target.jiraIssueKey,
      summary: target.summary,
      dueDate: target.dueDate,
      remainingStoryCount: target.remainingStoryCount,
      cumulativeStoryCount,
      completionChance: 0,
      completionDatePercentiles: confidenceLevels.map((confidenceLevel) => ({ confidenceLevel })),
    };
  });

  if (!hasPositiveThroughput || results.length === 0) {
    return { results, warnings };
  }

  const sampleDay = createDaySampler(historicalDailyThroughput);
  const successes = targets.map(() => 0);
  const completionDaysByTarget = targets.map(() => new Float64Array(iterations));

  for (let i = 0; i < iterations; i++) {
    let completed = 0;
    let days = 0;
    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
      const target = targets[targetIndex]!;
      const targetForecastStoryCount = cumulativeForecastStoryCounts[targetIndex]!;
      const maxDays = Math.max(Math.ceil(targetForecastStoryCount) * 365, 3650);
      while (completed < targetForecastStoryCount && days < maxDays) {
        completed += sampleDay();
        days += 1;
      }
      completionDaysByTarget[targetIndex]![i] = days;
      if (completed >= targetForecastStoryCount && days <= target.targetDays) {
        successes[targetIndex] = successes[targetIndex]! + 1;
      }
    }
  }

  return {
    results: results.map((result, index) => {
      const completionDays = completionDaysByTarget[index]!;
      completionDays.sort();
      return {
        ...result,
        completionChance: Math.round((successes[index]! / iterations) * 1000) / 10,
        completionDatePercentiles: confidenceLevels.map((confidenceLevel) => ({
          confidenceLevel,
          completionDate: addWorkingDaysToDate(
            referenceDate,
            nearestRankPercentile(completionDays, confidenceLevel),
            timezone,
          ),
        })),
      };
    }),
    warnings,
  };
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

// Next.js instruments each call to Math.random(). Draw in batches so the
// server only pays that overhead once per buffer instead of once per day.
function createDaySampler(days: number[]) {
  const draws = new Uint32Array(4096);
  let index = draws.length;
  // Give each historical day the same number of values and reject the remainder.
  const valuesPerDay = Math.floor(2 ** 32 / days.length);
  const limit = valuesPerDay * days.length;
  return () => {
    let draw: number;
    do {
      if (index === draws.length) {
        crypto.getRandomValues(draws);
        index = 0;
      }
      draw = draws[index++]!;
    } while (draw >= limit);
    return days[Math.floor(draw / valuesPerDay)]!;
  };
}

function resolveEffectiveRemainingStoryCount(target: EpicForecastTargetInput): number {
  return Math.max(0, target.effectiveRemainingStoryCount ?? target.remainingStoryCount);
}

/**
 * Nearest-rank percentile (0-indexed, clamped).
 * Input array must be sorted ascending.
 */
function nearestRankPercentile(sorted: ArrayLike<number>, p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.floor((p / 100) * sorted.length);
  return sorted[Math.min(index, sorted.length - 1)]!;
}

function buildWarnings(
  historicalDailyThroughput: number[],
  sampleSize: number,
): ForecastWarning[] {
  const warnings: ForecastWarning[] = [];

  if (sampleSize < FORECAST_MIN_SAMPLE_SIZE) {
    warnings.push({
      code: 'LOW_SAMPLE_SIZE',
      message:
        `Only ${sampleSize} completed ${sampleSize === 1 ? 'story' : 'stories'} in the ` +
        `historical window. At least ${FORECAST_MIN_SAMPLE_SIZE} are recommended for ` +
        `reliable forecasts.`,
    });
  }

  if (!historicalDailyThroughput.some((v) => v > 0)) {
    warnings.push({
      code: 'NO_THROUGHPUT_HISTORY',
      message: 'No completed stories in the historical window. Forecast is not available.',
    });
  }

  return warnings;
}
