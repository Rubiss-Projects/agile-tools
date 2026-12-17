import { describe, expect, it, vi } from 'vitest';
import { runEpicForecast } from './monte-carlo.js';

describe('runEpicForecast', () => {
  it('carries spare throughput across epics and starts each trial afresh', ({ onTestFinished }) => {
    // The first trial loses a day before completing three stories. The second starts immediately.
    const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((draws) => {
      if (draws instanceof Uint32Array) {
        draws.fill(2 ** 31);
        draws[0] = 2 ** 32 - 1; // Outside the three equally sized buckets.
        draws[1] = 0;
      }
      return draws;
    });
    onTestFinished(() => random.mockRestore());

    const { results } = runEpicForecast({
      historicalDailyThroughput: [0, 3, 1],
      sampleSize: 3,
      iterations: 2,
      referenceDate: new Date('2026-01-05T12:00:00Z'),
      confidenceLevels: [25, 75],
      targets: [1, 2, 1].map((remainingStoryCount, index) => ({
        id: String(index),
        jiraIssueKey: `PROJ-${index + 1}`,
        summary: `Epic ${index + 1}`,
        dueDate: index === 0 ? '2026-01-06' : '2026-01-07',
        targetDays: index === 0 ? 1 : 2,
        remainingStoryCount,
      })),
    });

    expect(results.map((epic) => epic.completionChance)).toEqual([50, 100, 50]);
    expect(results.map((epic) => epic.completionDatePercentiles.map((p) => p.completionDate)))
      .toEqual([
        ['2026-01-06', '2026-01-07'],
        ['2026-01-06', '2026-01-07'],
        ['2026-01-07', '2026-01-08'],
      ]);
  });

  it('evaluates due-date confidence against cumulative sequential epic scope', () => {
    const result = runEpicForecast({
      historicalDailyThroughput: [1],
      sampleSize: 90,
      iterations: 1000,
      targets: [
        {
          id: 'target-1',
          jiraIssueKey: 'PROJ-1',
          summary: 'First epic',
          dueDate: '2026-07-01',
          remainingStoryCount: 3,
          targetDays: 3,
        },
        {
          id: 'target-2',
          jiraIssueKey: 'PROJ-2',
          summary: 'Second epic',
          dueDate: '2026-07-08',
          remainingStoryCount: 4,
          targetDays: 6,
        },
      ],
    });

    expect(result.results).toEqual([
      expect.objectContaining({
        targetId: 'target-1',
        cumulativeStoryCount: 3,
        completionChance: 100,
      }),
      expect.objectContaining({
        targetId: 'target-2',
        cumulativeStoryCount: 7,
        completionChance: 0,
      }),
    ]);
  });

  it('uses effective remaining story counts for simulation while preserving displayed counts', () => {
    const result = runEpicForecast({
      historicalDailyThroughput: [1],
      sampleSize: 90,
      iterations: 1000,
      targets: [
        {
          id: 'target-1',
          jiraIssueKey: 'PROJ-1',
          summary: 'First epic',
          dueDate: '2026-07-01',
          remainingStoryCount: 3,
          effectiveRemainingStoryCount: 1,
          targetDays: 1,
        },
        {
          id: 'target-2',
          jiraIssueKey: 'PROJ-2',
          summary: 'Second epic',
          dueDate: '2026-07-08',
          remainingStoryCount: 4,
          effectiveRemainingStoryCount: 4,
          targetDays: 5,
        },
      ],
    });

    expect(result.results).toEqual([
      expect.objectContaining({
        targetId: 'target-1',
        remainingStoryCount: 3,
        cumulativeStoryCount: 3,
        completionChance: 100,
      }),
      expect.objectContaining({
        targetId: 'target-2',
        remainingStoryCount: 4,
        cumulativeStoryCount: 7,
        completionChance: 100,
      }),
    ]);
  });

  it('keeps targets visible but marks chance unavailable when there is no throughput', () => {
    const result = runEpicForecast({
      historicalDailyThroughput: [0, 0, 0],
      sampleSize: 0,
      iterations: 1000,
      targets: [
        {
          id: 'target-1',
          jiraIssueKey: 'PROJ-1',
          summary: 'First epic',
          dueDate: '2026-07-01',
          remainingStoryCount: 3,
          targetDays: 10,
        },
      ],
    });

    expect(result.results[0]).toMatchObject({
      targetId: 'target-1',
      completionChance: 0,
    });
    expect(result.warnings.map((warning) => warning.code)).toEqual([
      'LOW_SAMPLE_SIZE',
      'NO_THROUGHPUT_HISTORY',
    ]);
  });
});
