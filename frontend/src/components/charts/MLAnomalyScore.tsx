import { RISK_LEVELS } from '@/constants/riskLevels';
import type { RiskLevel } from '@/types';

interface Props { score: number; riskLevel: RiskLevel; }

export function MLAnomalyScore({ score, riskLevel }: Props) {
  const cfg = RISK_LEVELS[riskLevel];
  const pct = score;
  const r = 54; const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', width: 140, height: 140 }}>
        <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="70" cy="70" r={r} fill="none" stroke="var(--bg-3)" strokeWidth="8"/>
          <circle cx="70" cy="70" r={r} fill="none" stroke={cfg.color} strokeWidth="8"
            strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1s ease', filter: `drop-shadow(0 0 6px ${cfg.color}60)` }}/>
        </svg>
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: cfg.color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{score}</span>
          <span style={{ fontSize: 10, color: 'var(--text-2)', marginTop: 2 }}>/100</span>
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-1)', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
        ANOMALY SCORE
      </div>
    </div>
  );
}
