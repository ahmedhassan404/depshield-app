import { MLAnomalyScore } from '@/components/charts/MLAnomalyScore';
import type { Analysis, RiskLevel } from '@/types';
interface Props { analysis: Analysis; riskLevel: RiskLevel; }
export function MLAnomalySection({ analysis, riskLevel }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">ML Anomaly Detection</div>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <MLAnomalyScore score={analysis.anomalyScore} riskLevel={riskLevel}/>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { label: 'Model', value: analysis.modelVersion },
              { label: 'Behavior Risk', value: `${analysis.behaviorRisk}/100` },
              { label: 'Analyzed', value: new Date(analysis.analyzedAt).toLocaleString() },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text-2)' }}>{label}</span>
                <span style={{ color: 'var(--text-0)', fontFamily: 'var(--font-mono)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
