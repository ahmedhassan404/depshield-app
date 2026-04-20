import { AnomalyAlertCard } from '@/components/ui/AnomalyAlertCard';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
import type { VersionAlert } from '@/types';
interface Props { alerts: VersionAlert[]; }
export function VersionAlertSection({ alerts }: Props) {
  if (!alerts.length) return <ComingSoonCard title="Version Timeline Anomalies" subtitle="Coming soon"/>;
  return (
    <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(255,179,0,0.2)' }}>
      <div className="card-title" style={{ color: 'var(--warning)' }}>
        Version Timeline Anomalies ({alerts.length})
      </div>
      {alerts.map(a => (
        <AnomalyAlertCard key={a.id} title={a.message} message={a.affectedVersion ? `Affected version: v${a.affectedVersion}` : ''} severity={a.severity} evidence={a.evidence} type={a.type as string}/>
      ))}
    </div>
  );
}
