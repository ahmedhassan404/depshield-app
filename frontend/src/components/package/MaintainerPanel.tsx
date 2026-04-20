import type { MaintainerInfo } from '@/types';

interface Props { maintainers: MaintainerInfo[]; }

export function MaintainerPanel({ maintainers }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {maintainers.map((m, i) => (
        <div key={i} style={{
          background: m.isSuspicious ? 'var(--danger-dim)' : 'var(--bg-3)',
          border: `1px solid ${m.isSuspicious ? 'rgba(255,61,109,0.3)' : 'var(--border)'}`,
          borderRadius: 8, padding: '12px 14px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: m.isSuspicious ? 'var(--danger)' : 'var(--text-0)' }}>
              {m.name}
            </div>
            {m.isSuspicious && (
              <span style={{ fontSize: 9, background: 'var(--danger-dim)', color: 'var(--danger)', padding: '2px 7px', borderRadius: 4, fontFamily: 'var(--font-mono)', letterSpacing: '0.07em' }}>
                SUSPICIOUS
              </span>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {[
              { label: 'Email', value: m.email },
              { label: 'Domain', value: m.emailDomain },
              { label: 'Account Age', value: `${m.accountAgeDays} days` },
              { label: 'Last Active', value: new Date(m.lastActivity).toLocaleDateString() },
            ].map(({ label, value }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: 'var(--text-2)', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-0)' }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
