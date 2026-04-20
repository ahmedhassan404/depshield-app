import { useNavigate } from 'react-router-dom';
import { RiskBadge } from '@/components/ui/RiskBadge';
import type { RiskScore } from '@/types';
import { ROUTES } from '@/constants/routes';
import { IconChevronRight } from '@/components/icons/DashboardIcons';

interface Props {
  riskScores: RiskScore[];
}

export function AnomalyInsightsSection({ riskScores }: Props) {
  const navigate = useNavigate();
  const sorted = [...riskScores].sort((a, b) => b.totalScore - a.totalScore);
  return (
    <div className="card">
      <div className="card-title">ML anomaly scores</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {sorted.map((rs) => (
          <div
            key={rs.riskId}
            role="button"
            tabIndex={0}
            className="ds-anomaly-row"
            onClick={() => navigate(ROUTES.packageDetail(rs.packageName))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(ROUTES.packageDetail(rs.packageName));
              }
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-0)',
                width: 120,
                flexShrink: 0,
              }}
              className="truncate"
              title={rs.packageName}
            >
              {rs.packageName}
            </span>
            <div style={{ flex: 1, height: 6, background: 'var(--bg-3)', borderRadius: 3, overflow: 'hidden', minWidth: 0 }}>
              <div
                style={{
                  height: '100%',
                  width: `${rs.totalScore}%`,
                  borderRadius: 3,
                  background:
                    rs.finalRiskLevel === 'high_risk'
                      ? 'var(--danger)'
                      : rs.finalRiskLevel === 'suspicious'
                        ? 'var(--warning)'
                        : 'var(--success)',
                  transition: 'width 0.8s ease',
                }}
              />
            </div>
            <span
              style={{
                fontSize: 12,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-1)',
                width: 32,
                textAlign: 'right',
                flexShrink: 0,
              }}
            >
              {rs.totalScore}
            </span>
            <RiskBadge level={rs.finalRiskLevel} size="sm" />
            <IconChevronRight style={{ color: 'var(--text-2)', flexShrink: 0, opacity: 0.8 }} aria-hidden />
          </div>
        ))}
      </div>
    </div>
  );
}
