import { VersionTimeline } from '@/components/charts/VersionTimeline';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
import type { PackageMetadata } from '@/types';

interface Props { metadata: PackageMetadata; }

export function VersionTimelineSection({ metadata }: Props) {
  const history = metadata.versionHistory || [];
  
  if (history.length === 0) {
    return (
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Version Timeline</div>
        <ComingSoonCard 
          title="Timeline Coming Soon" 
          subtitle="We're currently expanding our data ingestion to include full version histories."
        />
      </div>
    );
  }

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Version Timeline — Size Over Releases</div>
      <VersionTimeline versions={history}/>
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {history.map(v => (
          <div key={v.version} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '6px 10px', background: 'var(--bg-3)', borderRadius: 6,
            fontSize: 12, fontFamily: 'var(--font-mono)',
          }}>
            <span style={{ color: 'var(--accent)' }}>v{v.version}</span>
            <span style={{ color: 'var(--text-2)' }}>{v.publishedAt ? new Date(v.publishedAt).toLocaleDateString() : 'Unknown date'}</span>
            <span style={{ color: 'var(--text-1)' }}>{v.sizeBytes ? (v.sizeBytes / 1024).toFixed(1) : '0'} KB</span>
            {v.integrityHash && <span style={{ color: 'var(--text-2)', fontSize: 10 }}>{v.integrityHash.slice(0, 14)}…</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
