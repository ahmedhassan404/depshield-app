import { getVulnerabilities } from './vulnerability.service';

/**
 * B9 FIX: Generate human-readable explanation from real vulnerability and metadata.
 * Produces concrete remediation steps based on actual CVE data.
 */
export async function getExplanation(
  packageName: string
): Promise<{ reasons: string[]; remediations: string[] }> {
  try {
    const result = await getVulnerabilities(packageName);
    const vulns = result.vulnerabilities ?? [];

    if (vulns.length === 0) {
      return {
        reasons: ['No known vulnerabilities found for this package.'],
        remediations: ['Keep your dependency up to date to avoid future issues.'],
      };
    }

    const reasons: string[] = [];
    const remediations: string[] = [];
    const seen = new Set<string>();

    for (const v of vulns.slice(0, 10)) {
      const id = v.vulnerabilityId || v.cve || 'unknown';
      if (seen.has(id)) continue;
      seen.add(id);

      const sev = v.severity?.level?.toUpperCase() ?? 'UNKNOWN';
      const summary = v.summary || 'No summary available';
      reasons.push(`[${sev}] ${id}: ${summary}`);

      const fixed = v.affected?.fixed;
      if (fixed && fixed !== 'None') {
        remediations.push(`Upgrade to ${packageName}@${fixed} to fix ${id}.`);
      } else {
        remediations.push(`No patch available for ${id}. Consider replacing ${packageName}.`);
      }
    }

    return { reasons, remediations };
  } catch {
    return { reasons: [], remediations: [] };
  }
}
