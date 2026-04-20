interface Props { steps: string[]; }

export function RemediationCard({ steps }: Props) {
  return (
    <div>
      {steps.map((step, i) => (
        <div key={i} style={{
          display: 'flex', gap: 12, alignItems: 'flex-start',
          padding: '10px 0', borderBottom: i < steps.length - 1 ? '1px solid var(--border)' : 'none',
        }}>
          <div style={{
            width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
            background: 'var(--accent-dim)', border: '1px solid var(--border-bright)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, color: 'var(--accent)', fontWeight: 600,
          }}>{i + 1}</div>
          <span style={{ fontSize: 13, color: 'var(--text-0)', lineHeight: 1.5 }}>{step}</span>
        </div>
      ))}
    </div>
  );
}
