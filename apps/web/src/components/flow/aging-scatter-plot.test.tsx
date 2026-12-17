// @vitest-environment jsdom

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AgingScatterPlot, AgingScatterTooltipCard } from './aging-scatter-plot';
import type { FlowAnalyticsViewModel } from '@/server/views/flow-analytics';

describe('AgingScatterTooltipCard', () => {
  it('lets the summary column grow to fill the header row', () => {
    render(
      <AgingScatterTooltipCard
        datum={{
          x: 8.25,
          y: 0,
          workItemId: 'work-item-1',
          issueKey: 'AGILE-101',
          summary: 'Normal work item',
          issueType: 'Story',
          currentStatus: 'In Progress',
          currentColumn: 'Doing',
          assigneeName: 'Riley Chen',
          onHoldNow: false,
          agingZone: 'watch',
        }}
        ageDays={8.25}
      />,
    );

    const summary = screen.getByText('Normal work item');
    const card = summary.parentElement?.parentElement?.parentElement?.parentElement;

    // Assert inline dimensions directly since getComputedStyle() resolves rem/vw calc() to px.
    expect(card?.style.width).toBe('19.5rem');
    expect(card?.style.maxWidth).toBe('calc(-2rem + 100vw)');
    expect(summary.parentElement).toHaveStyle({
      minWidth: '0px',
      flex: '1 1 auto',
    });
    expect(summary).toHaveStyle({
      overflowWrap: 'break-word',
    });
  });
});

describe('AgingScatterPlot', () => {
  it('shows details and selects items only on their dots, including by keyboard', async () => {
    const user = userEvent.setup();
    const onItemSelect = vi.fn();
    const viewModel: FlowAnalyticsViewModel = {
      series: [
        {
          id: 'normal',
          data: [
            {
              x: 8.25,
              y: 0,
              workItemId: 'work-item-1',
              issueKey: 'AGILE-101',
              summary: 'Normal work item',
              issueType: 'Story',
              currentStatus: 'In Progress',
              currentColumn: 'Doing',
              assigneeName: 'Riley Chen',
              onHoldNow: false,
              agingZone: 'normal',
            },
          ],
        },
        { id: 'watch', data: [] },
        { id: 'aging', data: [{
          x: 25,
          y: 1,
          workItemId: 'work-item-2',
          issueKey: 'AGILE-102',
          summary: 'Aging work item',
          currentStatus: 'In Progress',
          onHoldNow: true,
          agingZone: 'aging',
        }] },
      ],
      columnSeries: [
        { id: 'normal', data: [] },
        { id: 'watch', data: [] },
        { id: 'aging', data: [] },
      ],
      agingModel: {
        metricBasis: 'cycle_time',
        p50: 10,
        p70: 15,
        p85: 20,
        sampleSize: 25,
      },
      columnAgingModels: [],
      columnNames: [],
      sampleSize: 2,
      dataVersion: 'sync-1',
      syncedAt: new Date('2026-05-30T12:00:00Z').toISOString(),
    };

    render(<AgingScatterPlot viewModel={viewModel} onItemSelect={onItemSelect} />);
    const chart = screen.getByRole('group', { name: 'Aging scatter plot' });
    const normal = screen.getByRole('button', { name: /AGILE-101/ });
    const aging = screen.getByRole('button', { name: /AGILE-102/ });
    expect(chart).toHaveTextContent('Working days since started');
    for (const label of ['p50', 'p70', 'p85']) expect(chart).toHaveTextContent(label);
    expect(normal).toHaveAttribute('cy', '50%');
    expect(aging).toHaveAttribute('cy', '0%');

    await user.hover(normal);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Normal work item');
    await user.click(chart);
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(onItemSelect).not.toHaveBeenCalled();

    await user.click(normal);
    expect(onItemSelect).toHaveBeenCalledWith('work-item-1', 'AGILE-101');
    await user.keyboard('{ArrowUp}');
    expect(aging).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Aging work item');
    await user.keyboard('{Enter}');
    expect(onItemSelect).toHaveBeenLastCalledWith('work-item-2', 'AGILE-102');
    await user.tab({ shift: true });
    expect(document.body).toHaveFocus();
  });
});
