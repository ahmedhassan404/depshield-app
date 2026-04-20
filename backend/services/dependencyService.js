const Dependency = require('../models/Dependency');
const Vulnerability = require('../models/Vulnerability');
const Analysis = require('../models/Analysis');
const Project = require('../models/Project');
const { graphNodeId } = require('../utils/shared/graphUtils');

/**
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function listDependenciesByScan(scanId) {
  return Dependency.find({ scanId }).sort({ depth: 1, name: 1 }).lean();
}

/**
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function getVulnerabilitiesByScan(scanId) {
  const deps = await Dependency.find({ scanId }).select('_id').lean();
  const depIds = deps.map((d) => d._id);
  if (!depIds.length) return [];
  return Vulnerability.find({ dependencyId: { $in: depIds } })
    .populate('dependencyId', 'name version')
    .lean();
}

/**
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function getAnalysisByScan(scanId) {
  const deps = await Dependency.find({ scanId }).select('_id').lean();
  const depIds = deps.map((d) => d._id);
  if (!depIds.length) return [];
  return Analysis.find({ dependencyId: { $in: depIds } })
    .populate('dependencyId', 'name version')
    .lean();
}

/**
 * Build vis.js-style graph from normalized collections (for Graph persistence + UI).
 * @param {import('mongoose').Types.ObjectId} scanId
 * @param {string} rootLabel
 */
async function buildVisGraphFromScan(scanId, rootLabel = 'project') {
  const [deps, project] = await Promise.all([
    Dependency.find({ scanId }).lean(),
    (async () => {
      const d0 = await Dependency.findOne({ scanId }).select('projectId').lean();
      if (!d0?.projectId) return null;
      return Project.findById(d0.projectId).select('name').lean();
    })(),
  ]);

  const vulns = await Vulnerability.find({
    dependencyId: { $in: deps.map((d) => d._id) },
  }).lean();

  const vulnsByDep = new Map();
  for (const v of vulns) {
    const k = String(v.dependencyId);
    if (!vulnsByDep.has(k)) vulnsByDep.set(k, []);
    vulnsByDep.get(k).push({
      cveId: v.cveId,
      severity: v.severity,
      level: v.severity,
      score: v.cvssScore,
      cvss: {
        score: v.cvssScore,
        vector: v.cvssVector,
      },
      description: v.description,
      source: v.source,
    });
  }

  const analyses = await Analysis.find({
    dependencyId: { $in: deps.map((d) => d._id) },
  }).lean();
  const analysisByDep = new Map(analyses.map((a) => [String(a.dependencyId), a]));

  const idByDep = new Map(deps.map((d) => [String(d._id), graphNodeId(d)]));

  const rootName = project?.name || rootLabel;
  const rootId = rootName;

  const nodes = [];
  nodes.push({
    id: rootId,
    label: rootName,
    name: rootName,
    type: 'root',
    version: '',
    status: 'unknown',
    color: '#748FFC',
    size: 40,
    font: { color: '#fff', size: 16 },
    metadata: {},
  });

  for (const d of deps) {
    const gid = graphNodeId(d);
    const vlist = vulnsByDep.get(String(d._id)) || [];
    const an = analysisByDep.get(String(d._id));
    const status = vlist.length ? 'vulnerable' : 'safe';
    nodes.push({
      id: gid,
      label: d.name,
      name: d.name,
      type: 'dependency',
      version: d.version || '',
      status,
      color: status === 'vulnerable' ? '#FF6B6B' : '#51CF66',
      size: 30,
      font: { color: '#fff', size: 14 },
      metadata: {},
      vulns: vlist,
      anomalyScore: an?.anomalyScore,
      riskScore: an ? Math.max(0, 100 - an.anomalyScore) : undefined,
      analysis_meta: an ? { signals: an.signals, flags: an.flags } : undefined,
    });
  }

  const visEdges = [];
  for (const d of deps) {
    const toId = graphNodeId(d);
    const fromId = d.parent ? idByDep.get(String(d.parent)) : rootId;
    if (fromId) {
      visEdges.push({
        from: fromId,
        to: toId,
        label: d.version || '',
        arrows: 'to',
        color: { color: d.type === 'direct' ? '#666' : '#999' },
        width: d.type === 'direct' ? 4 : 1.5,
        type: d.type === 'direct' ? 'direct' : 'transitive',
      });
    }
  }

  return { nodes, edges: visEdges };
}

/**
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function summarizeGraph(scanId) {
  const deps = await Dependency.find({ scanId }).lean();
  const depIds = deps.map((d) => d._id);
  const n = deps.length;
  const direct = deps.filter((d) => d.type === 'direct').length;

  const vulns = await Vulnerability.find({
    dependencyId: { $in: depIds },
  }).lean();

  const vulnCounts = { critical: 0, high: 0, medium: 0, low: 0, total: vulns.length };
  for (const v of vulns) {
    const sev = v.severity?.toLowerCase();
    if (sev === 'critical') vulnCounts.critical++;
    else if (sev === 'high') vulnCounts.high++;
    else if (sev === 'medium') vulnCounts.medium++;
    else if (sev === 'low') vulnCounts.low++;
  }

  return {
    nodes: { 
      total: n, 
      vulnerable: vulnCounts.total > 0 ? vulnCounts.critical + vulnCounts.high + vulnCounts.medium : 0, 
      safe: n - (vulnCounts.critical + vulnCounts.high + vulnCounts.medium + vulnCounts.low),
      unknown: 0,
    },
    edges: { total: Math.max(0, n), direct, transitive: Math.max(0, n - direct) },
    severity: vulnCounts,
    fileType: null,
    directDependencies: deps.filter((d) => d.type === 'direct').length,
    totalPackages: n,
  };
}

module.exports = {
  graphNodeId,
  listDependenciesByScan,
  getVulnerabilitiesByScan,
  getAnalysisByScan,
  buildVisGraphFromScan,
  summarizeGraph,
};
