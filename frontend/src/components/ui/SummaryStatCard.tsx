interface Props { label: string; value: number | string; accent?: string; sublabel?: string; }

export function SummaryStatCard({ label, value, accent = 'var(--accent)', sublabel }: Props) {
  return (
    <div className="card ds-stat-card" style={{ textAlign: 'center', padding: '18px 14px' }}>
      <div
        className="ds-stat-card__value"
        style={{ color: accent }}
      >
        {value}
      </div>
      <div className="ds-stat-card__label">{label}</div>
      {sublabel ? <div className="ds-stat-card__sublabel">{sublabel}</div> : null}
    </div>
  );
}
