import type { ScanHistoryEntry } from '@/types/history.types';
import { RiskSummaryBadge } from './RiskSummaryBadge';

function statusColor(status: ScanHistoryEntry['status']): string {
  if (status === 'completed') return 'var(--success)';
  if (status === 'failed') return 'var(--danger)';
  return 'var(--warning)';
}

export function HistoryTable({ scans }: { scans: ScanHistoryEntry[] }) {
  if (!scans.length) {
    return (
      <p style={{ fontSize: 13, color: 'var(--text-2)', margin: 0 }}>No scans match the current filters.</p>
    );
  }
  return (
    <div style={{ overflowX: 'auto', borderRadius: 10, border: '1px solid var(--border)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ background: 'var(--bg-1)', textAlign: 'left' }}>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>When</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Source</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Deps</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Vulns H/M/L</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Score</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Risk</th>
            <th style={{ padding: '10px 12px', color: 'var(--text-2)', fontWeight: 600 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((s) => (
            <tr key={s.scanId} style={{ borderTop: '1px solid var(--border)' }}>
              <td style={{ padding: '10px 12px', color: 'var(--text-1)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                {new Date(s.timestamp).toLocaleString()}
              </td>
              <td style={{ padding: '10px 12px', color: 'var(--text-1)' }}>
                {s.scanType === 'lock' ? 'Lockfile' : s.scanType === 'resolved-from-package-json' ? 'Resolved (package.json)' : '—'}
              </td>
              <td style={{ padding: '10px 12px', color: 'var(--text-1)' }}>{s.dependencyCount}</td>
              <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', color: 'var(--text-1)' }}>
                {s.highRiskCount}/{s.mediumRiskCount}/{s.lowRiskCount}
              </td>
              <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--accent)' }}>{s.overallScore}</td>
              <td style={{ padding: '10px 12px' }}>
                <RiskSummaryBadge risk={s.riskSummary} compact />
              </td>
              <td style={{ padding: '10px 12px' }}>
                <span style={{ color: statusColor(s.status), fontWeight: 600, textTransform: 'capitalize' }}>
                  {s.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
