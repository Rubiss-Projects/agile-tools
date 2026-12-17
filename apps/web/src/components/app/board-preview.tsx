'use client';

import { useState } from 'react';
import type { getDemoPreview } from '@/server/dev-demo';

type BoardPreviewProps = ReturnType<typeof getDemoPreview>;

export function BoardPreview({ boardName, dailyCounts, stories }: BoardPreviewProps) {
  const [selected, setSelected] = useState(stories.length - 1);
  const story = stories[selected];
  const longest = Math.max(...stories.map(({ days }) => days));
  const peak = Math.max(...dailyCounts);

  return (
    <div className="ly-collage app-frame" data-visual data-ui="board" role="group" aria-label="Demo board preview">
      <div className="throughput ly-piece">
        <div>
          <span>Last {dailyCounts.length} days</span>
          <strong>{dailyCounts.reduce<number>((sum, count) => sum + count, 0)} stories done</strong>
        </div>
        <div className="throughput-bars" aria-hidden="true">
          {dailyCounts.map((count, index) => (
            <i key={index} style={{ height: `${100 * count / peak}%` }} />
          ))}
        </div>
      </div>

      <div className="age-chart ly-piece">
        <div className="board-name">
          <strong>{boardName}</strong>
          <span>Demo</span>
        </div>
        <div className="age-legend">
          <span>Story age</span>
          <span>On hold</span>
        </div>
        {stories.map(({ key, days, holdDays }, index) => (
          <button
            key={key}
            type="button"
            className="story-row"
            aria-pressed={selected === index}
            aria-label={`${key}, ${days} days${holdDays ? `, on hold for ${holdDays} days` : ''}`}
            onClick={() => setSelected(index)}
          >
            {key}
            <span className="story-track">
              <span className="story-bar" style={{ width: `${100 * days / longest}%` }}>
                {holdDays > 0 && <span className="story-hold" style={{ width: `${100 * holdDays / days}%` }} />}
              </span>
            </span>
            <span>{days}d</span>
          </button>
        ))}
      </div>

      {story && (
        <div className="story-detail ly-piece" aria-live="polite" aria-atomic="true">
          <div>
            <span>{story.key}</span>
            <span className={story.holdDays ? 'on-hold' : ''}>
              {story.status}{story.holdDays ? ` · ${story.holdDays} days` : ''}
            </span>
          </div>
          <p>{story.summary}</p>
        </div>
      )}
    </div>
  );
}
