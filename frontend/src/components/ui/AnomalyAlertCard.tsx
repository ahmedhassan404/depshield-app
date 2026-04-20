interface Props { title: string; message: string; severity: 'low' | 'medium' | 'high'; evidence?: string; type: string; }

const SEV_COLORS = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' };
const SEV_BG = { low: 'var(--success-dim)', medium: 'var(--warning-dim)', high: 'var(--danger-dim)' };

export function AnomalyAlertCard({ title, message, severity, evidence, type }: Props) {
  const color = SEV_COLORS[severity];
  const bg = SEV_BG[severity];
  return (
    <div style={{
      background: bg, border: `1px solid ${color}40`,
      borderLeft: `3px solid ${color}`, borderRadius: 8,
      padding: '12px 14px', marginBottom: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{
          fontSize: 9, fontFamily: 'var(--font-mono)', padding: '2px 6px',
          background: `${color}20`, color, borderRadius: 4, letterSpacing: '0.08em',
        }}>{(type || '').replace(/_/g,' ').toUpperCase()}</span>
        <span style={{ fontSize: 11, color, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{severity}</span>
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-0)', fontWeight: 500 }}>{title}</div>
      <div style={{ fontSize: 12, color: 'var(--text-1)', marginTop: 4 }}>{message}</div>
      {evidence && (
        <div style={{
          marginTop: 8, fontSize: 11, fontFamily: 'var(--font-mono)',
          color: 'var(--text-2)', background: 'rgba(0,0,0,0.2)',
          padding: '6px 10px', borderRadius: 4,
        }}>
          {evidence}
        </div>
      )}
    </div>
  );
}
