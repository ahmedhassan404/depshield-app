import { MLFeatureChart } from '@/components/charts/MLFeatureChart';
interface Props { features: Record<string, number>; }
export function MLFeatureSection({ features }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Feature Importance (SHAP)</div>
      <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 12, lineHeight: 1.5 }}>
        Percentage contribution of each signal to the ML anomaly score.
      </p>
      <MLFeatureChart features={features}/>
    </div>
  );
}
