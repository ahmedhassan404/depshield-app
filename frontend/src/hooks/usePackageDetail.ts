import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPackageMetadata } from '@/services/metadata.service';
import { getVulnerabilities } from '@/services/vulnerability.service';
import { getMaintainerAlerts } from '@/services/maintainer.service';
import { getVersionAlerts } from '@/services/version.service';
import type { PackageMetadata, Vulnerability, VulnerabilityAnalysisMeta, MaintainerAlert, VersionAlert, Analysis, RiskScore } from '@/types';

export function usePackageDetail(packageName: string) {
  const [searchParams] = useSearchParams();
  const version = searchParams.get('v') || undefined;

  const [metadata, setMetadata] = useState<PackageMetadata | null>(null);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [analysisMeta, setAnalysisMeta] = useState<VulnerabilityAnalysisMeta | null>(null);
  const [vulnScannedVersion, setVulnScannedVersion] = useState<string | undefined>(undefined);
  const [vulnLatestVersion, setVulnLatestVersion] = useState<string | undefined>(undefined);
  const [vulnError, setVulnError] = useState<string | null>(null);
  const [maintainerAlerts, setMaintainerAlerts] = useState<MaintainerAlert[]>([]);
  const [versionAlerts, setVersionAlerts] = useState<VersionAlert[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [riskScore, setRiskScore] = useState<RiskScore | null>(null);
  const [explanation, setExplanation] = useState<{ reasons: string[]; remediations: string[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!packageName) return;
    setLoading(true);

    (async () => {
      try {
        // B7 FIX: Fetch vulnerabilities once and share across derived services
        const [meta, vulnRes, mA] = await Promise.all([
          getPackageMetadata(packageName),
          getVulnerabilities(packageName, version),
          getMaintainerAlerts(packageName),
        ]);

        // B8 FIX: Pass version to getVersionAlerts so it can detect outdated packages
        const vA = await getVersionAlerts(packageName, version);

        // Derive ML analysis from shared vulnRes (was: separate fetch)
        let anal: Analysis | null = null;
        const vulnMeta = vulnRes.analysisMeta;
        if (vulnMeta) {
          const engines = (vulnMeta as Record<string, unknown>).engines as Record<string, unknown> | undefined;
          const osv = engines?.osv as { status?: string; found?: number } | undefined;
          const ghsa = engines?.ghsa as { status?: string; found?: number } | undefined;
          anal = {
            analysisId: `${packageName}-analysis`,
            anomalyScore: 0,
            enginesChecked: [
              osv?.status === 'success' ? 'OSV' : null,
              ghsa?.status === 'success' ? 'GHSA' : null,
            ].filter(Boolean) as string[],
            flags: {
              osvChecked: osv?.status === 'success',
              ghsaChecked: ghsa?.status === 'success',
              vulnerabilitiesFound: (vulnRes.vulnerabilities?.length ?? 0) > 0,
            },
            timestamp: (vulnMeta as Record<string, unknown>).timestamp as string ?? new Date().toISOString(),
          } as unknown as Analysis;
        }

        // Derive risk score from shared vulnRes (was: separate fetch)
        let risk: RiskScore | null = null;
        const vulns = vulnRes.vulnerabilities ?? [];
        if (vulns.length === 0) {
          risk = {
            riskId: `${packageName}-risk`, packageName: packageName,
            totalScore: 0, cvssComponent: 0, anomalyComponent: 0,
            typosquatComponent: 0, maintainerComponent: 0, versionComponent: 0,
            finalRiskLevel: 'safe', analysisId: 'default',
          };
        } else {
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
          risk = {
            riskId: `${packageName}-risk`, packageName: packageName,
            totalScore: cvssComponent, cvssComponent: cvssComponent, anomalyComponent: 0,
            typosquatComponent: 0, maintainerComponent: 0, versionComponent: 0,
            finalRiskLevel: hasCritical ? 'high_risk' : 'suspicious', analysisId: 'default',
          };
        }

        // Derive explanation from shared vulnRes (was: separate fetch)
        let expl: { reasons: string[]; remediations: string[] } = { reasons: [], remediations: [] };
        if (vulns.length === 0) {
          expl = {
            reasons: ['No known vulnerabilities found for this package.'],
            remediations: ['Keep your dependency up to date to avoid future issues.'],
          };
        } else {
          const seen = new Set<string>();
          for (const v of vulns.slice(0, 10)) {
            const id = v.vulnerabilityId || v.cve || 'unknown';
            if (seen.has(id)) continue;
            seen.add(id);
            const sev = v.severity?.level?.toUpperCase() ?? 'UNKNOWN';
            expl.reasons.push(`[${sev}] ${id}: ${v.summary || 'No summary available'}`);
            const fixed = v.affected?.fixed;
            if (fixed && fixed !== 'None') {
              expl.remediations.push(`Upgrade to ${packageName}@${fixed} to fix ${id}.`);
            } else {
              expl.remediations.push(`No patch available for ${id}. Consider replacing ${packageName}.`);
            }
          }
        }

        setMetadata(meta);
        setVulnerabilities(vulnRes.vulnerabilities);
        setAnalysisMeta(vulnRes.analysisMeta ?? null);
        setVulnScannedVersion(vulnRes.version);
        setVulnLatestVersion(vulnRes.latestVersion);
        setVulnError(vulnRes.error ?? null);
        setMaintainerAlerts(mA);
        setVersionAlerts(vA);
        setAnalysis(anal);
        setRiskScore(risk);
        setExplanation(expl);
      } catch {
        // swallow — individual states remain at defaults
      } finally {
        setLoading(false);
      }
    })();
  }, [packageName, version]);

  return {
    metadata,
    vulnerabilities,
    analysisMeta,
    vulnScannedVersion,
    vulnLatestVersion,
    vulnError,
    maintainerAlerts,
    versionAlerts,
    analysis,
    riskScore,
    explanation,
    loading,
  };
}
