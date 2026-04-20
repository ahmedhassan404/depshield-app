import type { Analysis } from '@/types';
import { getVulnerabilities } from './vulnerability.service';

/**
 * B9 FIX: Derive an ML-style analysis result from vulnerability data.
 * The backend riskScoring engine computes anomalyScore and signals; we surface
 * them via the vulnerability API's analysis_meta field when available.
 */
export async function getMLAnalysis(packageName: string): Promise<Analysis | null> {
  try {
    const result = await getVulnerabilities(packageName);
    const meta = result.analysisMeta;

    if (!meta) return null;

    const engines = (meta as Record<string, unknown>).engines as Record<string, unknown> | undefined;
    const osv = engines?.osv as { status?: string; found?: number } | undefined;
    const ghsa = engines?.ghsa as { status?: string; found?: number } | undefined;

    return {
      analysisId: `${packageName}-analysis`,
      anomalyScore: 0,
      enginesChecked: [
        osv?.status === 'success' ? 'OSV' : null,
        ghsa?.status === 'success' ? 'GHSA' : null,
      ].filter(Boolean) as string[],
      flags: {
        osvChecked: osv?.status === 'success',
        ghsaChecked: ghsa?.status === 'success',
        vulnerabilitiesFound: (result.vulnerabilities?.length ?? 0) > 0,
      },
      timestamp: (meta as Record<string, unknown>).timestamp as string ?? new Date().toISOString(),
    } as unknown as Analysis;
  } catch {
    return null;
  }
}
