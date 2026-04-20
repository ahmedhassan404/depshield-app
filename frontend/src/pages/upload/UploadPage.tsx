import { AppLayout } from '@/components/layout/AppLayout';
import { FileUploadZone } from '@/components/upload/FileUploadZone';
import { useUpload } from '@/hooks/useUpload';

export function UploadPage() {
  const { upload, progress, phase, liveLogs, isUploading, error, validationErrors } = useUpload();

  return (
    <AppLayout>
      <div className="animate-in" style={{ maxWidth: 600, margin: '0 auto', paddingTop: 20 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-0)', marginBottom: 6 }}>
            Upload Project Dependencies
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>
            Upload your project's dependency manifest or lockfile. DepShield will automatically
            extract, analyze, and score every package for supply chain risks.
          </p>
        </div>

        {error && (
          <div style={{ padding: '12px 14px', background: 'var(--danger-dim)', border: '1px solid rgba(255,61,109,0.3)', borderRadius: 8, fontSize: 13, color: 'var(--danger)', marginBottom: 16 }}>
            {error}
          </div>
        )}
        {validationErrors.length > 0 && (
          <div style={{ padding: '12px 14px', background: 'var(--warning-dim)', border: '1px solid rgba(255,179,0,0.3)', borderRadius: 8, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600, marginBottom: 4 }}>Unsupported files were ignored:</div>
            {validationErrors.map(f => <div key={f} style={{ fontSize: 11, color: 'var(--text-1)', fontFamily: 'var(--font-mono)' }}>{f}</div>)}
          </div>
        )}

        <div className="card" style={{ padding: 24 }}>
          <FileUploadZone
            onFiles={upload}
            isUploading={isUploading}
            progress={progress}
            phase={phase}
            liveLogs={liveLogs}
          />
        </div>

        <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {[
            { icon: '🔍', title: 'CVE Detection', desc: 'Cross-references OSV and NVD databases' },
            { icon: '🤖', title: 'ML Anomaly', desc: 'Isolation Forest behavioral analysis' },
            { icon: '📊', title: 'Risk Score', desc: 'Multi-layer explainable scoring' },
          ].map(item => (
            <div key={item.title} className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{item.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-0)', marginBottom: 4 }}>{item.title}</div>
              <div style={{ fontSize: 11, color: 'var(--text-2)' }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
