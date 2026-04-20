import type { ScanHistoryEntry } from '@/types/history.types';

type Bucket = 'high' | 'suspicious' | 'safe';

const styles: Record<
  Bucket,
  { label: string; bg: string; color: string }
> = {
  high: { label: 'High', bg: 'var(--danger-dim)', color: 'var(--danger)' },
  suspicious: { label: 'Suspicious', bg: 'var(--warning-dim)', color: 'var(--warning)' },
  safe: { label: 'Safe', bg: 'var(--success-dim)', color: 'var(--success)' },
};

export function RiskSummaryBadge({
  risk,
  compact,
}: {
  risk: ScanHistoryEntry['riskSummary'];
  compact?: boolean;
}) {
  const items: { key: Bucket; n: number }[] = [
    { key: 'high', n: risk.highRiskPackages ?? 0 },
    { key: 'suspicious', n: risk.suspicious ?? 0 },
    { key: 'safe', n: risk.safe ?? 0 },
  ];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? 4 : 6, alignItems: 'center' }}>
      {items.map(({ key, n }) => {
        const s = styles[key];
        return (
          <span
            key={key}
            title={`${s.label}: ${n}`}
            style={{
              fontSize: compact ? 10 : 11,
              fontWeight: 600,
              padding: compact ? '2px 6px' : '3px 8px',
              borderRadius: 6,
              background: s.bg,
              color: s.color,
              fontFamily: 'var(--font-mono)',
            }}
          >
            {s.label[0]} {n}
          </span>
        );
      })}
    </div>
  );
}
