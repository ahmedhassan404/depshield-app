import { AlertsList } from '@/components/package/AlertsList';
import type { DependencyGraphNode } from '@/types';
interface Props { nodes: DependencyGraphNode[]; }
export function AlertsSection({ nodes }: Props) {
  const flaggedCount = nodes.filter(n => n.riskLevel !== 'safe' && n.id !== 'root').length;
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div className="card-title" style={{ margin: 0 }}>Flagged Packages</div>
        <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: flaggedCount > 0 ? 'var(--danger)' : 'var(--success)' }}>
          {flaggedCount} alert{flaggedCount !== 1 ? 's' : ''}
        </span>
      </div>
      <AlertsList nodes={nodes}/>
    </div>
  );
}
