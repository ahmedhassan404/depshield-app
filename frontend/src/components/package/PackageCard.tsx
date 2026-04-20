import { useNavigate } from 'react-router-dom';
import { RiskBadge } from '@/components/ui/RiskBadge';
import type { DependencyGraphNode } from '@/types';
import { ROUTES } from '@/constants/routes';

interface Props { node: DependencyGraphNode; }

export function PackageCard({ node }: Props) {
  const navigate = useNavigate();
  const riskColor = node.riskScore > 69 ? 'var(--danger)' : node.riskScore > 39 ? 'var(--warning)' : 'var(--success)';

  return (
    <div onClick={() => navigate(ROUTES.packageDetail(node.name))} className="card" style={{
      cursor: 'pointer', transition: 'border-color 0.15s, background 0.15s',
      borderLeft: `3px solid ${riskColor}`,
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = riskColor; (e.currentTarget as HTMLElement).style.background = 'var(--bg-3)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-2)'; }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 14, fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-0)' }}>{node.name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>v{node.version}</div>
        </div>
        <RiskBadge level={node.riskLevel} size="sm"/>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--text-2)' }}>Depth {node.depth} · {node.isDev ? 'dev' : 'prod'}</span>
        <span style={{ fontSize: 18, fontFamily: 'var(--font-mono)', fontWeight: 700, color: riskColor }}>{node.riskScore}</span>
      </div>
    </div>
  );
}
