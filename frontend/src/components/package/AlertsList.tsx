import { useNavigate } from 'react-router-dom';
import { RiskBadge } from '@/components/ui/RiskBadge';
import type { DependencyGraphNode } from '@/types';
import { ROUTES } from '@/constants/routes';
import { IconCheckCircle, IconChevronRight } from '@/components/icons/DashboardIcons';

interface Props {
  nodes: DependencyGraphNode[];
}

export function AlertsList({ nodes }: Props) {
  const navigate = useNavigate();
  const flagged = nodes.filter((n) => n.riskLevel !== 'safe' && n.id !== 'root');
  if (!flagged.length) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: '28px 16px',
          color: 'var(--success)',
          fontSize: 13,
        }}
      >
        <IconCheckCircle style={{ flexShrink: 0 }} />
        <span>No flagged dependencies</span>
      </div>
    );
  }
  return (
    <div>
      {flagged
        .sort((a, b) => b.riskScore - a.riskScore)
        .map((node) => (
          <div
            key={node.id}
            role="button"
            tabIndex={0}
            onClick={() => navigate(ROUTES.packageDetail(node.name))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(ROUTES.packageDetail(node.name));
              }
            }}
            className="ds-alert-row"
            style={{
              borderLeftColor: node.riskLevel === 'high_risk' ? 'var(--danger)' : 'var(--warning)',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-0)', fontWeight: 500 }}>
                {node.name}
              </span>
              <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--text-2)' }}>v{node.version}</span>
            </div>
            <RiskBadge level={node.riskLevel} size="sm" />
            <span
              style={{
                fontSize: 13,
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                minWidth: 28,
                textAlign: 'right',
                color: node.riskScore > 69 ? 'var(--danger)' : 'var(--warning)',
              }}
            >
              {node.riskScore}
            </span>
            <IconChevronRight style={{ color: 'var(--text-2)', flexShrink: 0 }} />
          </div>
        ))}
    </div>
  );
}
