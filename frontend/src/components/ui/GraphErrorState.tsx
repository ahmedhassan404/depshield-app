/**
 * GraphErrorState — shown when the dependency graph is critically invalid.
 * Replaces the graph entirely. Always safe to render regardless of graph quality.
 */

import type { GraphHealthReport } from '@/utils/graphHealth';
import type { DependencyGraphNode } from '@/types';

interface Props {
  report: GraphHealthReport;
  /** Optionally show nodes as a raw table fallback */
  nodes?: DependencyGraphNode[];
  onRetry?: () => void;
}

export function GraphErrorState({ report, nodes = [], onRetry }: Props) {
  const nonRootNodes = nodes.filter(n => n.id !== 'root');

  return (
    <div className="graph-error-state" role="alert" aria-live="assertive">
      {/* ── Header ── */}
      <div className="graph-error-state__header">
        <span className="graph-error-state__icon" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </span>
        <div>
          <h3 className="graph-error-state__title">Dependency graph is incomplete or invalid</h3>
          <p className="graph-error-state__subtitle">
            The graph cannot be rendered because the backend returned malformed or empty dependency data.
          </p>
        </div>
      </div>

      {/* ── Issues list ── */}
      <div className="graph-error-state__issues">
        <p className="graph-error-state__issues-label">Detected issues:</p>
        <ul className="graph-error-state__issue-list">
          {report.issues.map(issue => (
            <li key={issue.code} className={`graph-error-state__issue graph-error-state__issue--${issue.severity}`}>
              <span className="graph-error-state__issue-badge">{issue.severity}</span>
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Health score ── */}
      <div className="graph-error-state__score">
        <span>Graph health score:</span>
        <span className="graph-error-state__score-value" style={{ color: report.score < 0.4 ? 'var(--danger)' : 'var(--warning)' }}>
          {Math.round(report.score * 100)}%
        </span>
      </div>

      {/* ── Actions ── */}
      <div className="graph-error-state__actions">
        <p className="graph-error-state__suggestion">
          <strong>Suggested actions:</strong> Re-upload your{' '}
          <code>package-lock.json</code> file, or verify that the backend scanning pipeline
          completed successfully.
        </p>
        {onRetry && (
          <button type="button" className="btn btn--primary" onClick={onRetry}>
            Re-upload file
          </button>
        )}
      </div>

      {/* ── Fallback table (if we have any node data at all) ── */}
      {nonRootNodes.length > 0 && (
        <div className="graph-error-state__fallback">
          <p className="graph-error-state__fallback-title">
            Raw dependency list ({nonRootNodes.length} packages detected):
          </p>
          <div className="graph-fallback-table-wrapper">
            <table className="graph-fallback-table" aria-label="Dependency fallback list">
              <thead>
                <tr>
                  <th>Package</th>
                  <th>Version</th>
                  <th>Risk</th>
                  <th>Depth</th>
                </tr>
              </thead>
              <tbody>
                {nonRootNodes.map(n => (
                  <tr key={n.id}>
                    <td className="graph-fallback-table__name">{n.name}</td>
                    <td className="graph-fallback-table__version">{n.version}</td>
                    <td>
                      <span className={`graph-fallback-table__risk graph-fallback-table__risk--${n.riskLevel}`}>
                        {n.riskLevel === 'high_risk' ? 'High' : n.riskLevel === 'suspicious' ? 'Medium' : 'Safe'}
                      </span>
                    </td>
                    <td>{n.depth ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
