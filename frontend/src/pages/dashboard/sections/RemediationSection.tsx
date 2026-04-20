import { useNavigate } from 'react-router-dom';
import type { DependencyGraphNode } from '@/types';
import { ROUTES } from '@/constants/routes';
import { IconAlertTriangle, IconChevronRight } from '@/components/icons/DashboardIcons';

interface Props {
  nodes: DependencyGraphNode[];
}

export function RemediationSection({ nodes }: Props) {
  const navigate = useNavigate();
  const highRisk = nodes.filter((n) => n.riskLevel === 'high_risk' && n.id !== 'root');
  if (!highRisk.length) return null;
  return (
    <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(255,61,109,0.22)' }}>
      <div className="card-title">Remediation priority</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {highRisk.map((n) => (
          <div
            key={n.id}
            role="button"
            tabIndex={0}
            onClick={() => navigate(ROUTES.packageDetail(n.name))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(ROUTES.packageDetail(n.name));
              }
            }}
            className="ds-remediation-row"
          >
            <IconAlertTriangle style={{ color: 'var(--danger)', flexShrink: 0 }} aria-hidden />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--danger)', fontWeight: 600 }}>
                {n.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 3 }}>View remediation steps</div>
            </div>
            <IconChevronRight style={{ color: 'var(--danger)', flexShrink: 0 }} aria-hidden />
          </div>
        ))}
      </div>
    </div>
  );
}
