const { UnifiedDependencyResolver } = require('../services/resolvers/unifiedResolver');
const { UnifiedGraphBuilder } = require('../services/graphBuilding/unifiedGraphBuilder');
const Dependency = require('../models/Dependency');
const DependencyEdge = require('../models/DependencyEdge');
const PackageMetadata = require('../models/PackageMetadata');
const Vulnerability = require('../models/Vulnerability');
const Analysis = require('../models/Analysis');

/**
 * Remove all persisted artifacts for a scan (retry / cleanup).
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function clearScanArtifacts(scanId) {
  const deps = await Dependency.find({ scanId }).select('_id').lean();
  const depIds = deps.map((d) => d._id);
  if (depIds.length) {
    await PackageMetadata.deleteMany({ dependencyId: { $in: depIds } });
    await Vulnerability.deleteMany({ dependencyId: { $in: depIds } });
    await Analysis.deleteMany({ dependencyId: { $in: depIds } });
  }
  await DependencyEdge.deleteMany({ scanId });
  await Dependency.deleteMany({ scanId });
}

/**
 * @param {string} nodeId
 * @param {{ id?: string, name?: string, label?: string, version?: string, type?: string }} node
 */
function nodeLabel(nodeId, node) {
  if (node?.name && String(node.name).trim()) return String(node.name).trim();
  if (node?.label && String(node.label).trim()) return String(node.label).trim();
  return String(nodeId);
}

/**
 * S2 FIX: Sanitize user-supplied package names before DB insert.
 * Strips MongoDB operators (keys starting with $) and limits length.
 */
function sanitizeName(raw) {
  if (typeof raw !== 'string') return 'unknown';
  const trimmed = raw.trim().slice(0, 214); // npm max name length
  if (trimmed.startsWith('$') || trimmed.includes('\0')) {
    return '_sanitized_' + trimmed.replace(/^\$+/, '').replace(/\0/g, '');
  }
  return trimmed || 'unknown';
}

function sanitizeVersion(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/[\$\0]/g, '').slice(0, 256);
}

/**
 * Persist vis.js-style graph into Dependency + DependencyEdge collections.
 * Skips the synthetic root node; only npm packages are stored.
 * Q3 FIX: Uses insertMany for bulk inserts instead of sequential create() calls.
 *
 * @param {{ scanId: import('mongoose').Types.ObjectId, projectId: import('mongoose').Types.ObjectId, graph: { nodes?: any[], edges?: any[] } }} params
 */
async function persistGraphToDatabase({ scanId, projectId, graph }) {
  await clearScanArtifacts(scanId);

  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  const rootNode = nodes.find((n) => n && n.type === 'root') || nodes[0];
  const rootId = rootNode?.id != null ? String(rootNode.id) : null;
  if (!rootId) {
    return { dependencyCount: 0, edgeCount: 0 };
  }

  const nodeByGraphId = new Map();
  for (const n of nodes) {
    if (!n || n.type === 'root') continue;
    const gid = String(n.id);
    nodeByGraphId.set(gid, n);
  }

  /** @type {Map<string, { graphId: string, parentGraphId: string|null, depth: number, depType: 'direct'|'transitive' }>} */
  const plan = new Map();

  const queue = [];
  for (const e of edges) {
    if (!e || e.from == null || e.to == null) continue;
    const from = String(e.from);
    const to = String(e.to);
    if (from === rootId && nodeByGraphId.has(to) && !plan.has(to)) {
      plan.set(to, { graphId: to, parentGraphId: null, depth: 1, depType: 'direct' });
      queue.push(to);
    }
  }

  let qi = 0;
  while (qi < queue.length) {
    const cur = queue[qi++];
    const curEntry = plan.get(cur);
    for (const e of edges) {
      if (!e || e.from == null || e.to == null) continue;
      const from = String(e.from);
      const to = String(e.to);
      if (from !== cur || !nodeByGraphId.has(to) || plan.has(to)) continue;
      plan.set(to, {
        graphId: to,
        parentGraphId: cur,
        depth: (curEntry?.depth || 1) + 1,
        depType: 'transitive',
      });
      queue.push(to);
    }
  }

  for (const gid of nodeByGraphId.keys()) {
    if (!plan.has(gid)) {
      plan.set(gid, { graphId: gid, parentGraphId: null, depth: 0, depType: 'transitive' });
    }
  }

  // Q3 FIX: Build all dependency docs first, then insertMany in one DB round-trip
  const mongoose = require('mongoose');
  const planEntries = Array.from(plan.entries());
  const depDocs = planEntries.map(([gid, meta]) => {
    const n = nodeByGraphId.get(gid);
    const name = sanitizeName(nodeLabel(gid, n));
    const version = sanitizeVersion(n?.version != null ? String(n.version) : '');
    return {
      _id: new mongoose.Types.ObjectId(),
      scanId,
      projectId,
      name,
      version,
      type: meta.depType,
      depth: meta.depth,
      parent: null,
    };
  });

  // Create a map from graphId -> generated _id
  const mongooseIds = new Map();
  planEntries.forEach(([gid], idx) => {
    mongooseIds.set(gid, depDocs[idx]._id);
  });

  // Set parent references before inserting
  for (const [gid, meta] of planEntries) {
    if (meta.parentGraphId && mongooseIds.has(meta.parentGraphId)) {
      const docIdx = planEntries.findIndex(([g]) => g === gid);
      if (docIdx >= 0) {
        depDocs[docIdx].parent = mongooseIds.get(meta.parentGraphId);
      }
    }
  }

  // Bulk insert all dependencies in a single round-trip
  if (depDocs.length) {
    await Dependency.insertMany(depDocs, { ordered: false });
  }

  const edgeDocs = [];
  for (const e of edges) {
    if (!e || e.from == null || e.to == null) continue;
    const from = String(e.from);
    const to = String(e.to);
    if (from === rootId || to === rootId) continue;
    const fromId = mongooseIds.get(from);
    const toId = mongooseIds.get(to);
    if (fromId && toId) {
      edgeDocs.push({ scanId, from: fromId, to: toId });
    }
  }
  if (edgeDocs.length) {
    await DependencyEdge.insertMany(edgeDocs, { ordered: false });
  }

  return { dependencyCount: mongooseIds.size, edgeCount: edgeDocs.length };
}

/**
 * Parse uploaded manifest / lockfile and persist dependencies for a scan.
 * Uses unified resolver to ensure consistent results regardless of input type.
 * Does not run vulnerability or ML phases (handled by downstream engines).
 *
 * @param {{ filePath: string, scanId: import('mongoose').Types.ObjectId, projectId: import('mongoose').Types.ObjectId, emitter?: import('../services/scan/manager/ScanEmitter')|null }} params
 */
async function runParsingFromFile({ filePath, scanId, projectId, emitter }) {
  // UNIFIED ENTRY POINT: Use single resolver for all input types
  const resolver = new UnifiedDependencyResolver();

  // Step 1: Resolve dependencies to unified tree (handles both package.json and lock files)
  const resolvedTree = await resolver.resolveFile(filePath, {
    includeDevDependencies: true,
    onProgress: (p) => {
      emitter?.progress?.({
        intraPhase: Math.min(1, p.processedPackages / Math.max(p.totalPackages, 1)),
        message: p.message,
        currentPackage: p.currentPackage,
        totalPackages: p.totalPackages,
        processedPackages: p.processedPackages,
      });
    },
  });

  // Step 2: Build vis.js graph from unified tree (SINGLE implementation for all sources)
  const graph = UnifiedGraphBuilder.buildVisGraph(resolvedTree);

  // Step 3: Persist graph to database
  const persist = await persistGraphToDatabase({ scanId, projectId, graph });

  // Step 4: Determine scanType from resolution strategy
  const scanType = resolvedTree.resolutionStrategy === 'lock-direct'
    ? 'lock'
    : 'resolved-from-package-json';

  // Step 5: Collect metadata for scan record
  const maxDepth = resolvedTree.getMaxDepth();
  const totalDeps = resolvedTree.dependencies.size;
  const resolutionMethods = new Set(
    Array.from(resolvedTree.dependencies.values()).map(d => d.resolutionMethod)
  );

  return {
    graph,
    projectName: resolvedTree.projectName,
    fileType: resolvedTree.originalFileType,
    scanType,
    version: resolvedTree.projectVersion,
    resolutionStrategy: resolvedTree.resolutionStrategy,
    resolutionMethod: Array.from(resolutionMethods)[0] || 'unknown',
    dependencyDepth: maxDepth,
    totalDependencies: totalDeps,
    metadata: {
      ...resolvedTree.sourceMetadata,
      resolutionStrategy: resolvedTree.resolutionStrategy,
      resolutionMethod: Array.from(resolutionMethods)[0] || 'unknown',
      dependencyDepth: maxDepth,
      totalDependencies: totalDeps,
      scanId: String(scanId),
      mongoProjectId: String(projectId),
    },
    summary: {
      nodes: graph.nodes?.length || 0,
      edges: graph.edges?.length || 0,
      persistedDependencies: persist.dependencyCount,
      directDependencies: resolvedTree.getDirect().length,
      transitiveDependencies: resolvedTree.getTransitive().length,
      devDependencies: Array.from(resolvedTree.dependencies.values()).filter(d => d.isDevDependency).length,
    },
  };
}

module.exports = {
  runParsingFromFile,
  persistGraphToDatabase,
  clearScanArtifacts,
};
