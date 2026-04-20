/**
 * GraphWarningBanner — non-blocking amber banner for partial graph issues.
 * Shown above the graph when there are warnings but the graph is still renderable.
 */

import { useState } from 'react';
import type { GraphHealthReport } from '@/utils/graphHealth';

interface Props {
  report: GraphHealthReport;
}

export function GraphWarningBanner({ report }: Props) {
  const [expanded, setExpanded] = useState(false);

  const allMessages = [
    ...report.issues.map(i => ({ text: i.message, type: 'issue' as const, severity: i.severity })),
    ...report.warnings.map(w => ({ text: w.message, type: 'warning' as const, severity: 'medium' as const })),
  ];

  if (allMessages.length === 0) return null;

  return (
    <div className="graph-warning-banner" role="status" aria-live="polite">
      <div className="graph-warning-banner__main">
        <span className="graph-warning-banner__icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </span>
        <span className="graph-warning-banner__text">
          Graph may be incomplete due to parsing issues
          {!expanded && ` · ${allMessages.length} issue${allMessages.length !== 1 ? 's' : ''} detected`}
        </span>
        <button
          type="button"
          className="graph-warning-banner__toggle"
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
        >
          {expanded ? 'Hide details' : 'Show details'}
        </button>
      </div>

      {expanded && (
        <ul className="graph-warning-banner__list" aria-label="Graph issues">
          {allMessages.map((m, i) => (
            <li key={i} className={`graph-warning-banner__item graph-warning-banner__item--${m.severity}`}>
              <span className="graph-warning-banner__bullet" aria-hidden="true">›</span>
              {m.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
