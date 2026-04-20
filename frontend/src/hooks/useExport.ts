import { useState } from 'react';
import { exportSBOM, exportJSON, downloadJSON } from '@/services/report.service';
import { logHistoryAction } from '@/services/history.service';

export function useExport(projectId: string | undefined) {
  const [exporting, setExporting] = useState<'sbom' | 'json' | null>(null);

  async function handleExportSBOM() {
    setExporting('sbom');
    try {
      const d = await exportSBOM();
      downloadJSON(d, 'depshield-sbom.json');
      if (projectId) {
        void logHistoryAction({ actionType: 'EXPORT', projectId, metadata: { format: 'sbom' } });
      }
    } finally {
      setExporting(null);
    }
  }
  async function handleExportJSON() {
    setExporting('json');
    try {
      const d = await exportJSON();
      downloadJSON(d, 'depshield-vulnerabilities.json');
      if (projectId) {
        void logHistoryAction({ actionType: 'EXPORT', projectId, metadata: { format: 'json' } });
      }
    } finally {
      setExporting(null);
    }
  }
  return { exporting, handleExportSBOM, handleExportJSON };
}
