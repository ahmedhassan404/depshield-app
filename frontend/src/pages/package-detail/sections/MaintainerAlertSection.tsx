import { AnomalyAlertCard } from '@/components/ui/AnomalyAlertCard';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
import type { MaintainerAlert } from '@/types';
interface Props { alerts: MaintainerAlert[]; }
export function MaintainerAlertSection({ alerts }: Props) {
  if (!alerts.length) return <ComingSoonCard title="Maintainer Anomalies" subtitle="Coming soon"/>;
  return (
    <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(255,179,0,0.2)' }}>
      <div className="card-title" style={{ color: 'var(--warning)' }}>
        Maintainer Anomalies ({alerts.length})
      </div>
      {alerts.map(a => (
        <AnomalyAlertCard key={a.id} title={a.message} message={a.detectedAt ? `Detected: ${new Date(a.detectedAt).toLocaleDateString()}` : ''} severity={a.severity} evidence={a.evidence} type={a.type}/>
      ))}
    </div>
  );
}
