import { useNavigate } from 'react-router-dom';
import { RiskBadge } from '@/components/ui/RiskBadge';
import type { RiskLevel } from '@/types';
interface Props { packageName: string; version?: string; riskLevel?: RiskLevel; score?: number; }
export function PackageHeaderSection({ packageName, version, riskLevel, score }: Props) {
  const navigate = useNavigate();
  return (
    <div style={{ marginBottom: 28 }}>
      <button onClick={() => navigate('/dashboard')} style={{
        background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer',
        fontSize: 13, padding: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6,
      }}>
        ← Back to Dashboard
      </button>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-0)', marginBottom: 4 }}>
            {packageName}
          </h1>
          {version && (
            <span style={{ fontSize: 13, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>v{version}</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          {score !== undefined && (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                fontSize: 28, fontFamily: 'var(--font-mono)', fontWeight: 700,
                color: score > 69 ? 'var(--danger)' : score > 39 ? 'var(--warning)' : 'var(--success)',
              }}>{score}</div>
              <div style={{ fontSize: 10, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>RISK SCORE</div>
            </div>
          )}
          {riskLevel && <RiskBadge level={riskLevel} size="lg"/>}
        </div>
      </div>
    </div>
  );
}
