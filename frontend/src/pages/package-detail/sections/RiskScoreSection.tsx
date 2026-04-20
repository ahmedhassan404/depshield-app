import { RiskScorePanel } from '@/components/charts/RiskScorePanel';
import type { RiskScore } from '@/types';
interface Props { riskScore: RiskScore; }
export function RiskScoreSection({ riskScore }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Risk Score Breakdown</div>
      <RiskScorePanel riskScore={riskScore}/>
    </div>
  );
}
