import { useNavigate } from 'react-router-dom';
import { RiskBadge } from '@/components/ui/RiskBadge';
import type { DependencyGraphNode } from '@/types';
import { ROUTES } from '@/constants/routes';

interface Props { node: DependencyGraphNode; }

export function PackageRow({ node }: Props) {
  const navigate = useNavigate();
  return (
    <div
      onClick={() =>
        navigate(`${ROUTES.packageDetail(node.name)}?v=${encodeURIComponent(node.version)}`)
      }
      style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
      borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.12s',
    }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-3)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-0)', fontWeight: 500 }}>
            {node.name}
          </span>
          {node.isDev && (
            <span style={{ fontSize: 9, color: 'var(--text-2)', background: 'var(--bg-3)', padding: '1px 6px', borderRadius: 3, fontFamily: 'var(--font-mono)' }}>DEV</span>
          )}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>v{node.version} · depth {node.depth}</div>
      </div>
      <RiskBadge level={node.riskLevel} size="sm"/>
      <div style={{ textAlign: 'right', minWidth: 40 }}>
        <span style={{
          fontSize: 13, fontFamily: 'var(--font-mono)', fontWeight: 600,
          color: node.riskScore > 69 ? 'var(--danger)' : node.riskScore > 39 ? 'var(--warning)' : 'var(--success)',
        }}>{node.riskScore}</span>
      </div>
      <span style={{ fontSize: 16, color: 'var(--text-2)' }}>›</span>
    </div>
  );
}
