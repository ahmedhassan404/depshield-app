import type { ScanHistoryEntry } from '@/types/history.types';
import { RiskSummaryBadge } from './RiskSummaryBadge';

export function ScanTimeline({ scans }: { scans: ScanHistoryEntry[] }) {
  if (!scans.length) {
    return (
      <p style={{ fontSize: 12, color: 'var(--text-2)', margin: 0 }}>No scans yet for this project.</p>
    );
  }
  return (
    <div style={{ position: 'relative', paddingLeft: 18 }}>
      <div
        style={{
          position: 'absolute',
          left: 5,
          top: 6,
          bottom: 6,
          width: 2,
          background: 'var(--border)',
          borderRadius: 1,
        }}
      />
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {scans.map((s) => (
          <li key={s.scanId} style={{ position: 'relative' }}>
            <span
              style={{
                position: 'absolute',
                left: -14,
                top: 4,
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: 'var(--accent)',
                boxShadow: '0 0 0 3px var(--bg-0)',
              }}
            />
            <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>
              {new Date(s.timestamp).toLocaleString()}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-1)' }}>
                {s.dependencyCount} deps · score {s.overallScore}
              </span>
              <RiskSummaryBadge risk={s.riskSummary} compact />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
