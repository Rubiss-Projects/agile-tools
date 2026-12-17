'use client';

import { memo, useState } from 'react';
import type { ScatterDatum, FlowAnalyticsViewModel } from '@/server/views/flow-analytics';
import { palette } from '@/components/app/chrome';

const scatterColors = {
  positive: palette.chartPositive,
  warning: palette.chartWarning,
  danger: palette.chartDanger,
  hold: palette.chartHold,
  ink: palette.ink,
  text: palette.text,
  soft: palette.soft,
  line: palette.line,
  lineStrong: palette.lineStrong,
  panel: palette.panel,
  panelStrong: palette.panelStrong,
};

const scatterZoneColors: Record<ScatterDatum['agingZone'], string> = {
  normal: scatterColors.positive,
  watch: scatterColors.warning,
  aging: scatterColors.danger,
};

const scatterZoneSurfaces: Record<ScatterDatum['agingZone'], { accent: string; glow: string }> = {
  normal: {
    accent: 'color-mix(in srgb, var(--chart-positive) 30%, transparent)',
    glow: 'linear-gradient(135deg, color-mix(in srgb, var(--chart-positive) 22%, transparent), transparent 68%)',
  },
  watch: {
    accent: 'color-mix(in srgb, var(--chart-warning) 34%, transparent)',
    glow: 'linear-gradient(135deg, color-mix(in srgb, var(--chart-warning) 24%, transparent), transparent 68%)',
  },
  aging: {
    accent: 'color-mix(in srgb, var(--chart-danger) 32%, transparent)',
    glow: 'linear-gradient(135deg, color-mix(in srgb, var(--chart-danger) 24%, transparent), transparent 68%)',
  },
};

interface AgingScatterPlotProps {
  viewModel: FlowAnalyticsViewModel;
  onItemSelect?: (workItemId: string, issueKey: string) => void;
  height?: number;
}

export function AgingScatterTooltipCard({
  datum,
  ageDays,
}: {
  datum: ScatterDatum;
  ageDays: number;
}) {
  const surface = scatterZoneSurfaces[datum.agingZone];
  const zoneLabel =
    datum.agingZone === 'aging'
      ? 'Needs attention'
      : datum.agingZone === 'watch'
        ? 'Watchlist'
        : 'Healthy';
  const statusLine =
    datum.currentColumn && datum.currentColumn !== datum.currentStatus
      ? `${datum.currentStatus} · ${datum.currentColumn}`
      : datum.currentStatus;

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: `radial-gradient(circle at top right, ${surface.accent}, transparent 46%), ${scatterColors.panel}`,
        border: `1px solid ${scatterColors.lineStrong}`,
        borderRadius: '18px',
        padding: '0.95rem 1rem 0.9rem',
        fontSize: '0.8125rem',
        boxShadow: palette.shadowCard,
        width: '19.5rem',
        maxWidth: 'calc(100vw - 2rem)',
        color: scatterColors.text,
        backdropFilter: 'blur(16px)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: surface.glow,
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'relative', display: 'grid', gap: '0.8rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '0.75rem',
            alignItems: 'flex-start',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong
                style={{
                  color: scatterColors.ink,
                  fontFamily: 'var(--font-display)',
                  fontSize: '1rem',
                  letterSpacing: '-0.03em',
                }}
              >
                {datum.issueKey}
              </strong>
              {datum.issueType && (
                <span
                  style={{
                    padding: '0.18rem 0.45rem',
                    borderRadius: '999px',
                    border: `1px solid ${scatterColors.line}`,
                    color: scatterColors.soft,
                    background: scatterColors.panelStrong,
                    fontSize: '0.66rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.12em',
                    fontWeight: 700,
                  }}
                >
                  {datum.issueType}
                </span>
              )}
            </div>
            <div
              style={{
                marginTop: '0.34rem',
                color: scatterColors.text,
                lineHeight: 1.45,
                fontSize: '0.86rem',
                overflowWrap: 'break-word',
              }}
            >
              {datum.summary}
            </div>
          </div>
          <span
            style={{
              flexShrink: 0,
              padding: '0.28rem 0.55rem',
              borderRadius: '999px',
              background: surface.accent,
              color: scatterZoneColors[datum.agingZone],
              border: `1px solid ${scatterZoneColors[datum.agingZone]}`,
              fontSize: '0.66rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {zoneLabel}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '0.55rem',
          }}
        >
          <TooltipStat label="Status" value={statusLine} />
          <TooltipStat label="Assigned" value={datum.assigneeName ?? 'Unassigned'} />
          <TooltipStat label="Age" value={`${ageDays.toFixed(1)} days`} />
          <TooltipStat
            label="Hold"
            value={datum.onHoldNow ? 'On hold now' : 'Active'}
            {...(datum.onHoldNow ? { highlight: scatterColors.hold } : {})}
          />
        </div>
      </div>
    </div>
  );
}

interface HoveredPoint {
  datum: ScatterDatum;
  x: string;
  y: number;
}

export const AgingScatterPlot = memo(function AgingScatterPlot(props: AgingScatterPlotProps) {
  const { viewModel: { series }, height = 360 } = props;
  const [hovered, setHovered] = useState<HoveredPoint | null>(null);

  if (series.every((s) => s.data.length === 0)) {
    return (
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: palette.soft,
          fontSize: '0.875rem',
          border: `1px dashed ${palette.lineStrong}`,
          borderRadius: '4px',
        }}
      >
        No active work items to display.
      </div>
    );
  }

  return (
    <div style={{ height, padding: '20px 20px 52px 50px' }}>
      <div style={{ height: '100%', position: 'relative' }}>
        <ScatterSvg {...props} onHover={setHovered} />
        {hovered && series.some((s) => s.data.includes(hovered.datum)) && (
          <div
            role="tooltip"
            style={{
              position: 'absolute',
              left: `clamp(min(50%, 9.75rem), ${hovered.x}, max(50%, 100% - 9.75rem))`,
              top: `${hovered.y}%`,
              transform: hovered.y > 50
                ? 'translate(-50%, calc(-100% - 0.85rem))'
                : 'translate(-50%, 0.85rem)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          >
            <AgingScatterTooltipCard datum={hovered.datum} ageDays={hovered.datum.x} />
          </div>
        )}
      </div>
    </div>
  );
});

// Percentages keep the axes and points aligned on resize without scaling text or dot radii.
const ScatterSvg = memo(function ScatterSvg({
  viewModel: { series, agingModel },
  onItemSelect,
  onHover,
}: AgingScatterPlotProps & { onHover: (point: HoveredPoint | null) => void }) {
  const [focusedOrdinal, setFocusedOrdinal] = useState(0);
  let maxAge = 1;
  let maxOrdinal = 0;
  for (const group of series) {
    for (const datum of group.data) {
      maxAge = Math.max(maxAge, datum.x);
      maxOrdinal = Math.max(maxOrdinal, datum.y);
    }
  }

  // Round to a 1, 2 or 5 interval with no more than eight divisions.
  const interval = maxAge / 8;
  const magnitude = 10 ** Math.floor(Math.log10(interval));
  const ratio = interval / magnitude;
  const step = magnitude * (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10);
  const divisions = Math.ceil(maxAge / step);
  const maxDays = divisions * step;
  const xForDays = (days: number) => `${(days / maxDays) * 100}%`;
  const thresholds = [
    { value: agingModel.p50, label: 'p50', color: scatterColors.positive },
    { value: agingModel.p70, label: 'p70', color: scatterColors.warning },
    { value: agingModel.p85, label: 'p85', color: scatterColors.danger },
  ];

  return (
    <svg
      width="100%"
      height="100%"
      role="group"
      aria-label="Aging scatter plot"
      aria-description="Use the arrow keys to move between work items."
      style={{ display: 'block', overflow: 'visible' }}
      fontSize={12}
      fill={scatterColors.soft}
    >
      <line x2="100%" y1="100%" y2="100%" stroke={scatterColors.line} />
      {Array.from({ length: divisions + 1 }, (_, index) => {
        const x = xForDays(index * step);
        return (
          <g key={index}>
            <line x1={x} x2={x} y2="100%" stroke={scatterColors.line} />
            <text x={x} y="100%" dy={19} textAnchor="middle">
              {(index * step).toFixed(step < 1 ? 1 : 0)}
            </text>
          </g>
        );
      })}
      <text x="50%" y="100%" dy={42} textAnchor="middle">Working days since started</text>
      {thresholds.map(({ value, label, color }) => {
        if (value <= 0 || value > maxDays) return null;
        const x = xForDays(value);
        return (
          <g key={label}>
            <line x1={x} x2={x} y2="100%" stroke={color} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.75} />
            <text x={x} dx={3} y={14} fontSize={10} fill={color} opacity={0.9}>{label}</text>
          </g>
        );
      })}
      {series.map((group) => group.data.map((datum) => {
        const x = xForDays(datum.x);
        // Leave one ordinal below the last point, matching a Y domain starting at -1.
        const y = ((maxOrdinal - datum.y) / (maxOrdinal + 1)) * 100;
        const show = () => onHover({ datum, x, y });
        const select = () => onItemSelect?.(datum.workItemId, datum.issueKey);
        return (
          <circle
            key={datum.workItemId}
            cx={x}
            cy={`${y}%`}
            r={5}
            fill={scatterZoneColors[datum.agingZone]}
            role={onItemSelect ? 'button' : undefined}
            data-ordinal={datum.y}
            tabIndex={datum.y === Math.min(focusedOrdinal, maxOrdinal) ? 0 : -1}
            aria-label={`${datum.issueKey}: ${datum.x.toFixed(1)} working days`}
            style={{ cursor: onItemSelect ? 'pointer' : 'default' }}
            onMouseEnter={show}
            onMouseLeave={() => onHover(null)}
            onFocus={() => {
              setFocusedOrdinal(datum.y);
              show();
            }}
            onBlur={() => onHover(null)}
            onClick={select}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                select();
                return;
              }
              const forward = event.key === 'ArrowUp' || event.key === 'ArrowRight';
              if (!forward && event.key !== 'ArrowDown' && event.key !== 'ArrowLeft') return;
              event.preventDefault();
              const next = datum.y + (forward ? 1 : -1);
              event.currentTarget.ownerSVGElement
                ?.querySelector<SVGCircleElement>(`circle[data-ordinal="${next}"]`)?.focus();
            }}
          />
        );
      }))}
    </svg>
  );
});

function TooltipStat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: string;
}) {
  return (
    <div
      style={{
        padding: '0.58rem 0.62rem 0.55rem',
        borderRadius: '14px',
        border: `1px solid ${palette.line}`,
        background: palette.panelStrong,
        minWidth: 0,
      }}
    >
      <div
        style={{
          color: palette.soft,
          fontSize: '0.62rem',
          fontWeight: 700,
          letterSpacing: '0.13em',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: '0.28rem',
          color: highlight ?? palette.ink,
          fontSize: '0.8rem',
          fontWeight: 600,
          lineHeight: 1.35,
          overflowWrap: 'break-word',
        }}
      >
        {value}
      </div>
    </div>
  );
}
