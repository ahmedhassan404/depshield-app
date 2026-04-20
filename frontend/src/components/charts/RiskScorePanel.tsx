import type { RiskScore } from '@/types';

interface Props { riskScore: RiskScore; }

const COMPONENTS = [
  { key: 'cvssComponent', label: 'CVE / Vulnerability', color: '#ff3d6d' },
  { key: 'anomalyComponent', label: 'ML Anomaly', color: '#00d4ff' },
  { key: 'typosquatComponent', label: 'Typosquatting', color: '#ff7043' },
  { key: 'maintainerComponent', label: 'Maintainer Risk', color: '#ffb300' },
  { key: 'versionComponent', label: 'Version Patterns', color: '#b388ff' },
] as const;

export function RiskScorePanel({ riskScore }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {COMPONENTS.map(comp => {
        const val = riskScore[comp.key] as number;
        return (
          <div key={comp.key}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: 'var(--text-1)' }}>{comp.label}</span>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: comp.color }}>{val}</span>
            </div>
            <div style={{ height: 6, background: 'var(--bg-3)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: `${val}%`, background: comp.color,
                borderRadius: 3, transition: 'width 0.8s ease',
                boxShadow: val > 0 ? `0 0 8px ${comp.color}60` : 'none',
              }}/>
            </div>
          </div>
        );
      })}
      <div style={{
        marginTop: 8, padding: '10px 0', borderTop: '1px solid var(--border)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>Total Score</span>
        <span style={{ fontSize: 20, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-0)' }}>
          {riskScore.totalScore}<span style={{ fontSize: 12, color: 'var(--text-2)' }}>/100</span>
        </span>
      </div>
    </div>
  );
}
