/**
 * Graph Health Validation — centralized, single-source-of-truth.
 *
 * All graph validation logic lives HERE. No component may duplicate this.
 * Import `validateGraphHealth` and render based on `GraphHealthReport`.
 */

import type { DependencyGraph, DependencyGraphEdge, DependencyGraphNode } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type IssueSeverity = 'critical' | 'high' | 'medium';

export interface GraphIssue {
  code: string;
  message: string;
  severity: IssueSeverity;
}

export interface GraphWarning {
  code: string;
  message: string;
}

export interface GraphStats {
  nodeCount: number;
  edgeCount: number;
  directEdges: number;
  transitiveEdges: number;
  orphanNodes: number;
  uniqueDepths: number[];
  maxDepth: number;
  edgeDensity: number; // edges / nodes
  directNodeCount: number;
}

export interface GraphHealthReport {
  /** 0.0 (broken) → 1.0 (perfect) */
  score: number;
  /** true when score >= HEALTHY_THRESHOLD and no critical issues */
  isHealthy: boolean;
  /** true when there are only medium/warnings — graph renders but with caveats */
  isPartial: boolean;
  issues: GraphIssue[];
  warnings: GraphWarning[];
  stats: GraphStats;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const HEALTHY_THRESHOLD = 0.65;
const PARTIAL_THRESHOLD = 0.4;

/**
 * Minimum ratio of edges to nodes expected for a "real" dependency graph.
 * A flat graph where every node connects only to root has ratio ≈ 1.0 (no transitive edges).
 * Real graphs typically have ratio ≥ 1.5.
 */
const MIN_EDGE_DENSITY = 1.1;

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Evaluate the health of a DependencyGraph before rendering it.
 *
 * @param graph - The graph object (may be malformed; we guard all accesses)
 * @returns GraphHealthReport
 */
export function validateGraphHealth(graph: DependencyGraph | null | undefined): GraphHealthReport {
  const issues: GraphIssue[] = [];
  const warnings: GraphWarning[] = [];

  // Safe extraction (graph may be null from a failed fetch)
  const nodes: DependencyGraphNode[] = Array.isArray(graph?.nodes) ? graph!.nodes : [];
  const edges: DependencyGraphEdge[] = Array.isArray(graph?.edges) ? graph!.edges : [];

  const nonRootNodes = nodes.filter(n => n.id !== 'root');
  const nodeCount = nonRootNodes.length;
  const edgeCount = edges.length;

  // ── Check 1: Empty graph ────────────────────────────────────────────────────
  if (nodeCount === 0) {
    issues.push({
      code: 'NO_NODES',
      message: 'The dependency graph contains no packages. The parser may have failed or the file is empty.',
      severity: 'critical',
    });
  }

  // ── Check 2: No edges ───────────────────────────────────────────────────────
  if (nodeCount > 0 && edgeCount === 0) {
    issues.push({
      code: 'NO_EDGES',
      message: `Found ${nodeCount} packages but no edges between them. The graph structure is broken.`,
      severity: 'critical',
    });
  }

  // Build sets for further analysis (only if we have data to analyze)
  const rootId = nodes.find(n => n.id === 'root')?.id ?? 'root';
  const rootEdges = edges.filter(e => e.source === rootId);
  const transitiveEdges = edges.filter(e => e.source !== rootId);
  const directNodeCount = rootEdges.length;

  // ── Check 3: Flat graph (all edges from root — no transitive relationships) ──
  if (nodeCount > 3 && edgeCount > 0 && transitiveEdges.length === 0) {
    issues.push({
      code: 'FLAT_GRAPH',
      message:
        'All dependency edges originate from the root (no transitive relationships detected). ' +
        'This indicates a broken lockfile parser — transitive edges are missing.',
      severity: 'high',
    });
  } else if (
    nodeCount > 10 &&
    transitiveEdges.length > 0 &&
    transitiveEdges.length < rootEdges.length * 0.2
  ) {
    // Very few transitive edges relative to direct — partial flat graph
    warnings.push({
      code: 'LOW_TRANSITIVE_RATIO',
      message: `Only ${transitiveEdges.length} transitive edges detected vs ${rootEdges.length} direct. The graph may be partially flat.`,
    });
  }

  // ── Check 4: No direct dependencies ─────────────────────────────────────────
  if (nodeCount > 0 && edgeCount > 0 && directNodeCount === 0) {
    issues.push({
      code: 'NO_DIRECT_DEPS',
      message:
        'No direct dependencies found. All packages appear to be transitive with no root connections. Check that your manifest file includes a dependencies section.',
      severity: 'high',
    });
  }

  // ── Check 5: Uniform depth (all nodes at same depth) ────────────────────────
  const uniqueDepths = [...new Set(nonRootNodes.map(n => n.depth ?? 1))].sort((a, b) => a - b);
  const maxDepth = uniqueDepths[uniqueDepths.length - 1] ?? 0;

  if (nodeCount > 5 && uniqueDepths.length === 1) {
    issues.push({
      code: 'UNIFORM_DEPTH',
      message: `All ${nodeCount} packages are at depth ${uniqueDepths[0]}. A real dependency graph should have varying depths.`,
      severity: 'high',
    });
  }

  // ── Check 6: Orphan nodes (nodes with no incoming edges) ────────────────────
  const hasIncoming = new Set<string>();
  for (const e of edges) {
    if (e.target) hasIncoming.add(e.target);
  }
  const orphans = nonRootNodes.filter(n => !hasIncoming.has(n.id) && n.id !== rootId);
  const orphanCount = orphans.length;

  if (orphanCount > 0 && nodeCount > 0) {
    const pct = Math.round((orphanCount / nodeCount) * 100);
    if (pct >= 40) {
      issues.push({
        code: 'MANY_ORPHAN_NODES',
        message: `${orphanCount} packages (${pct}%) are not connected to any parent. Root dependencies may be missing (e.g. devDependencies not included).`,
        severity: 'high',
      });
    } else if (orphanCount > 0) {
      warnings.push({
        code: 'SOME_ORPHAN_NODES',
        message: `${orphanCount} package(s) have no parent connection. The graph may be incomplete.`,
      });
    }
  }

  // ── Check 7: Edge density ────────────────────────────────────────────────────
  const edgeDensity = nodeCount > 0 ? edgeCount / nodeCount : 0;

  if (nodeCount > 10 && edgeDensity < MIN_EDGE_DENSITY) {
    warnings.push({
      code: 'LOW_EDGE_DENSITY',
      message: `Edge density is ${edgeDensity.toFixed(2)} (${edgeCount} edges / ${nodeCount} nodes). For real dependency graphs, this is typically > ${MIN_EDGE_DENSITY}. The parser may be producing an incomplete graph.`,
    });
  }

  // ── Compute health score ─────────────────────────────────────────────────────
  let score = 1.0;
  for (const issue of issues) {
    if (issue.severity === 'critical') score -= 0.4;
    else if (issue.severity === 'high') score -= 0.2;
    else score -= 0.1;
  }
  for (const _warning of warnings) {
    score -= 0.05;
  }
  score = Math.max(0, Math.min(1, score));

  const isHealthy = score >= HEALTHY_THRESHOLD && !issues.some(i => i.severity === 'critical');
  const isPartial = !isHealthy && score >= PARTIAL_THRESHOLD;

  const stats: GraphStats = {
    nodeCount,
    edgeCount,
    directEdges: directNodeCount,
    transitiveEdges: transitiveEdges.length,
    orphanNodes: orphanCount,
    uniqueDepths,
    maxDepth,
    edgeDensity,
    directNodeCount,
  };

  return { score, isHealthy, isPartial, issues, warnings, stats };
}

/**
 * Quick check — returns true only if the graph is safe to render.
 */
export function isGraphRenderable(graph: DependencyGraph | null | undefined): boolean {
  return validateGraphHealth(graph).isHealthy;
}
