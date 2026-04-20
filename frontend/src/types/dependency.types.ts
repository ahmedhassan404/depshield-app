import type { Vulnerability, VulnerabilityAnalysisMeta } from './vulnerability.types';

/** UI dependency kind; backend may emit `direct-root` on edges (treated as direct). */
export type DependencyType = 'direct' | 'transitive';

export interface Dependency {
  dependencyId: string;
  projectId: string;
  packageName: string;
  version: string;
  repositoryUrl?: string;
  isDevDependency: boolean;
  depth: number;
  dependents: string[];
}

export interface DependencyGraphNode {
  id: string;
  /** Logical npm package name (for display and /package/:name routes). */
  name: string;
  version: string;
  riskLevel: 'safe' | 'suspicious' | 'high_risk';
  riskScore: number;
  isDev: boolean;
  depth: number;
  x?: number;
  y?: number;
  /** When present, from persisted graph scan (OSV/GHSA-shaped). */
  vulnerabilities?: Vulnerability[];
  analysisMeta?: VulnerabilityAnalysisMeta;
  /** Optional explainability payload from backend when engines populate it. */
  explanation?: Record<string, unknown>;
  anomalyScore?: number;
}

export interface DependencyGraphEdge {
  source: string;
  target: string;
  /** Backend Graph edge `type` (e.g. registry-resolved graphs use `direct-root`). */
  edgeType?: 'direct' | 'direct-root' | 'transitive';
  isDev?: boolean;
}

export interface DependencyGraph {
  nodes: DependencyGraphNode[];
  edges: DependencyGraphEdge[];
  metadata?: Record<string, unknown>;
}

export interface PackageMetadata {
  packageName: string;
  version: string;
  description: string;
  author: string;
  license: string;
  dependenciesCount: number;
  maintainers?: any[];
  versionHistory?: any[];
}
