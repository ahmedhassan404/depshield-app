import { RISK_LEVELS } from '@/constants/riskLevels';
import type { RiskLevel } from '@/types';

interface Props { level: RiskLevel; size?: 'sm' | 'md' | 'lg'; }

export function RiskBadge({ level, size = 'md' }: Props) {
  const cfg = RISK_LEVELS[level];
  const pad = size === 'sm' ? '2px 7px' : size === 'lg' ? '5px 14px' : '3px 10px';
  const fs = size === 'sm' ? 10 : size === 'lg' ? 13 : 11;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: pad, borderRadius: 20, fontSize: fs,
      fontFamily: 'var(--font-mono)', fontWeight: 600, letterSpacing: '0.05em',
      background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
      {cfg.label.toUpperCase()}
    </span>
  );
}
