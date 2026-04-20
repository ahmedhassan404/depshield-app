import { ExplainabilityPanel } from '@/components/package/ExplainabilityPanel';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
interface Props { reasons: string[]; }
export function ExplainabilitySection({ reasons }: Props) {
  if (!reasons || reasons.length === 0) {
    return <ComingSoonCard title="Explainability — Why Is This Package Risky?" subtitle="Coming soon"/>;
  }
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Explainability — Why Is This Package Risky?</div>
      <ExplainabilityPanel reasons={reasons}/>
    </div>
  );
}
