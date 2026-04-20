interface Props { reasons: string[]; }

export function ExplainabilityPanel({ reasons }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {reasons.map((reason, i) => (
        <div key={i} style={{
          display: 'flex', gap: 12, alignItems: 'flex-start',
          padding: '12px 14px', background: 'var(--bg-3)',
          border: '1px solid var(--border)', borderRadius: 8,
        }}>
          <span style={{
            fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--font-mono)',
            background: 'var(--accent-dim)', padding: '2px 7px', borderRadius: 4,
            flexShrink: 0, marginTop: 1,
          }}>
            {String(i + 1).padStart(2, '0')}
          </span>
          <span style={{ fontSize: 13, color: 'var(--text-0)', lineHeight: 1.6 }}>{reason}</span>
        </div>
      ))}
    </div>
  );
}
