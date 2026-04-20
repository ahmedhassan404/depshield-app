import { RemediationCard } from '@/components/ui/RemediationCard';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
interface Props { remediations: string[]; }
export function PackageRemediationSection({ remediations }: Props) {
  if (!remediations || remediations.length === 0) {
    return <ComingSoonCard title="Recommended Actions" subtitle="Coming soon"/>;
  }
  return (
    <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(0,212,255,0.2)' }}>
      <div className="card-title" style={{ color: 'var(--accent)' }}>Recommended Actions</div>
      <RemediationCard steps={remediations}/>
    </div>
  );
}
