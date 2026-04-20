import { useState, useEffect } from 'react';
import { useDependencyStore } from '@/store/dependency.store';
import type { ScanReport, RiskScore } from '@/types';

/** Derives summary + risk list from the graph loaded for `projectId` (see graphOwnerProjectId). */
export function useDashboard(projectId: string | undefined) {
  const graph = useDependencyStore((s) => s.graph);
  const graphOwnerProjectId = useDependencyStore((s) => s.graphOwnerProjectId);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [riskScores, setRiskScores] = useState<RiskScore[]>([]);

  const inSync =
    !!projectId && projectId === graphOwnerProjectId && graph != null;

  useEffect(() => {
    if (!inSync || !projectId || !graph) {
      setReport(null);
      setRiskScores([]);
      return;
    }

    const nodes = graph.nodes ?? [];
    const depsOnly = nodes.filter((n) => n.id !== 'root');
    const high = depsOnly.filter((n) => n.riskLevel === 'high_risk').length;
    const suspicious = depsOnly.filter((n) => n.riskLevel === 'suspicious').length;
    const safe = depsOnly.filter((n) => n.riskLevel === 'safe').length;

    const r: ScanReport = {
      scanId: projectId,
      analysisId: projectId,
      projectId: projectId,
      riskId: projectId,
      createdAt: new Date().toISOString(),
      totalDependencies: depsOnly.length,
      highRiskCount: high,
      mediumRiskCount: suspicious,
      lowRiskCount: safe,
      scanType: graph.metadata?.scanType as string | undefined,
      summary: `Scan complete. ${high} high-risk, ${suspicious} suspicious, ${safe} safe.`,
    };

    const scores: RiskScore[] = depsOnly.slice(0, 2000).map((n) => ({
      riskId: `${projectId}:${n.name}`,
      packageName: n.name,
      totalScore: Math.max(0, Math.min(100, n.riskScore)),
      cvssComponent: 0,
      anomalyComponent: Math.max(0, Math.min(100, n.riskScore)),
      typosquatComponent: 0,
      maintainerComponent: 0,
      versionComponent: 0,
      finalRiskLevel: n.riskLevel,
      analysisId: projectId,
    }));

    setReport(r);
    setRiskScores(scores);
  }, [graph, inSync, projectId]);

  return { report, riskScores };
}
