import type { RiskScore } from '@/types';
import { getVulnerabilities } from './vulnerability.service';

/**
 * B9 FIX: Compute a risk score from real vulnerability data.
 * Maps vulnerability severity to a numeric total_score.
 */
export async function getRiskScore(packageName: string): Promise<RiskScore | null> {
  try {
    const result = await getVulnerabilities(packageName);
    const vulns = result.vulnerabilities ?? [];

    if (vulns.length === 0) {
      return {
        riskId: `${packageName}-risk`,
        packageName: packageName,
        totalScore: 0,
        cvssComponent: 0,
        anomalyComponent: 0,
        typosquatComponent: 0,
        maintainerComponent: 0,
        versionComponent: 0,
        finalRiskLevel: 'safe',
        analysisId: 'default',
      };
    }

    let cvssComponent = 0;
    for (const v of vulns) {
      const level = v.severity?.level?.toUpperCase() ?? 'INFO';
      if (level === 'CRITICAL') cvssComponent += 40;
      else if (level === 'HIGH') cvssComponent += 25;
      else if (level === 'MEDIUM') cvssComponent += 10;
      else if (level === 'LOW') cvssComponent += 3;
    }
    cvssComponent = Math.min(100, cvssComponent);

    const hasCritical = vulns.some((v) => ['CRITICAL', 'HIGH'].includes(v.severity?.level?.toUpperCase() ?? ''));
    const finalRiskLevel: RiskScore['finalRiskLevel'] = hasCritical ? 'high_risk' : vulns.length > 0 ? 'suspicious' : 'safe';

    return {
      riskId: `${packageName}-risk`,
      packageName: packageName,
      totalScore: cvssComponent,
      cvssComponent: cvssComponent,
      anomalyComponent: 0,
      typosquatComponent: 0,
      maintainerComponent: 0,
      versionComponent: 0,
      finalRiskLevel: finalRiskLevel,
      analysisId: 'default',
    };
  } catch {
    return null;
  }
}
