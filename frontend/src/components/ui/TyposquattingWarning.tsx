interface Props { target: string; similarity: number; packageName: string; }

export function TyposquattingWarning({ target, similarity, packageName }: Props) {
  return (
    <div style={{
      background: 'var(--danger-dim)', border: '1px solid rgba(255,61,109,0.4)',
      borderLeft: '4px solid var(--danger)', borderRadius: 8, padding: '14px 16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>⚠</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--danger)' }}>
          Typosquatting Detected
        </span>
        <span style={{
          marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)',
          color: 'var(--danger)', background: 'rgba(255,61,109,0.15)',
          padding: '2px 8px', borderRadius: 4,
        }}>
          {Math.round(similarity * 100)}% match
        </span>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-0)', lineHeight: 1.5 }}>
        Package <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--danger)' }}>{packageName}</code> is
        suspiciously similar to the popular package{' '}
        <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--warning)' }}>{target}</code>.
        This is a likely typosquatting attempt designed to exploit installation typos.
      </p>
    </div>
  );
}
