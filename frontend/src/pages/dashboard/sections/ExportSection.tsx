import { ExportButton } from '@/components/ui/ExportButton';
import { useExport } from '@/hooks/useExport';

export function ExportSection({ projectId }: { projectId: string }) {
  const { exporting, handleExportSBOM, handleExportJSON } = useExport(projectId);
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="card-title">Export reports</div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <ExportButton
          label="Export SBOM (CycloneDX)"
          onClick={handleExportSBOM}
          loading={exporting === 'sbom'}
          variant="sbom"
        />
        <ExportButton
          label="Export JSON report"
          onClick={handleExportJSON}
          loading={exporting === 'json'}
          variant="json"
        />
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 12, lineHeight: 1.55 }}>
        SBOM follows CycloneDX 1.4. JSON includes vulnerability findings and risk scores.
      </p>
    </div>
  );
}
