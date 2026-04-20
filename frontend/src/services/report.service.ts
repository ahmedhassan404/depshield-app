import type { SBOMReport, JSONVulnerabilityReport } from '@/types';
import { useDependencyStore } from '@/store/dependency.store';
import { useScanStore } from '@/store/scan.store';

/**
 * B8 FIX: Generate a real CycloneDX SBOM from the currently loaded dependency graph.
 */
export async function exportSBOM(): Promise<SBOMReport> {
  const { graph, graphOwnerProjectId } = useDependencyStore.getState();
  const { projectName } = useScanStore.getState();

  const components = (graph?.nodes ?? [])
    .filter((n) => n.id !== 'root')
    .map((n) => ({
      type: 'library' as const,
      name: n.name,
      version: n.version ?? 'unknown',
      purl: `pkg:npm/${encodeURIComponent(n.name)}@${encodeURIComponent(n.version ?? 'unknown')}`,
      licenses: [],
      riskLevel: n.riskLevel,
    }));

  const report: SBOMReport = {
    bomFormat: 'CycloneDX',
    specVersion: '1.4',
    serialNumber: `urn:uuid:${crypto.randomUUID()}`,
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      component: {
        name: projectName || graphOwnerProjectId || 'project',
        version: graph?.nodes?.find((n) => n.id === 'root')?.version ?? 'unknown',
      },
    },
    components,
  };
  return report;
}

/**
 * B8 FIX: Generate a real JSON vulnerability report from the currently loaded graph.
 */
export async function exportJSON(): Promise<JSONVulnerabilityReport> {
  const { graph, graphOwnerProjectId } = useDependencyStore.getState();
  const { projectName } = useScanStore.getState();
  const nodes = (graph?.nodes ?? []).filter((n) => n.id !== 'root');

  const vulnerabilities = nodes.flatMap((n) =>
    (n.vulnerabilities ?? []).map((v) => ({
      package: n.name,
      version: n.version,
      cveId: v.cve || v.vulnerabilityId || 'unknown',
      severity: v.severity?.level ?? 'UNKNOWN',
      description: v.summary || 'No description',
    }))
  );

  return {
    generatedAt: new Date().toISOString(),
    project: projectName || graphOwnerProjectId || 'project',
    totalDependencies: nodes.length,
    vulnerabilities,
  };
}

export function downloadJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
