/**
 * Graph Builder Coordinator
 * Centralizes graph building logic from various sources
 */

const { buildVisGraphFromScan } = require('../dependencyService');
const { buildVisGraph } = require('../graphBuilding/unifiedGraphBuilder');

/**
 * Builds a graph from a scan ID (reconstructs from DB)
 * @param {string} scanId
 * @param {string} rootLabel
 * @returns {Promise<Object>} Graph object
 */
async function buildGraphFromScan(scanId, rootLabel = 'project') {
  return buildVisGraphFromScan(scanId, rootLabel);
}

/**
 * Builds a graph from resolved dependencies
 * @param {Object} resolvedTree - Resolved dependency tree
 * @returns {Object} Graph object
 */
function buildGraphFromResolvedTree(resolvedTree) {
  return buildVisGraph(resolvedTree);
}

/**
 * Enriches an existing graph with vulnerability data
 * @param {Object} graph - Graph object
 * @param {Map} vulnsByDep - Vulnerabilities grouped by dependency
 * @param {Map} idByDep - Dependency IDs mapped to node IDs
 * @param {Function} computeRisk - Risk computation function
 * @returns {Object} Enriched graph
 */
function enrichGraphWithVulnerabilities(graph, vulnsByDep, idByDep, computeRisk) {
  const nameOnlyByDep = new Map();
  for (const [depId, nid] of idByDep) {
    const name = nid.split('@')[0];
    if (!nameOnlyByDep.has(name)) nameOnlyByDep.set(name, []);
    nameOnlyByDep.get(name).push(depId);
  }

  const parsedId = require('../../utils/packageNodeId').parsePackageNodeId;
  let matchedCount = 0;
  let fallbackMatchCount = 0;

  for (const node of graph.nodes) {
    if (node.type === 'root') continue;
    const parsed = parsedId(node.id);
    const key = parsed ? `${parsed.name}@${parsed.version}` : node.id;

    let depId = Array.from(idByDep.entries()).find(([, nid]) => nid === key)?.[0];
    if (!depId && parsed) {
      const fallbackIds = nameOnlyByDep.get(parsed.name);
      if (fallbackIds?.length === 1) {
        depId = fallbackIds[0];
        fallbackMatchCount++;
      }
    }

    if (depId && vulnsByDep.has(depId)) {
      node.vulns = vulnsByDep.get(depId);
      node.status = 'vulnerable';
      node.color = '#FF6B6B';
      matchedCount++;
    } else if (!node.vulns?.length) {
      node.status = depId ? 'safe' : 'unknown';
      node.color = depId ? '#51CF66' : '#ADB5BD';
    }

    // Apply risk scoring
    if (node.vulns?.length) {
      const risk = computeRisk(node.vulns);
      node.riskLevel = risk.level;
      node.riskScore = risk.score;
    } else if (node.status === 'unknown') {
      node.riskLevel = 'suspicious';
      node.riskScore = 50;
    } else {
      node.riskLevel = 'safe';
      node.riskScore = 10;
    }
  }

  console.log(`[graphBuilder] Vuln matching: exact=${matchedCount}, fallback=${fallbackMatchCount}, totalNodes=${graph.nodes.length}`);

  return graph;
}

module.exports = {
  buildGraphFromScan,
  buildGraphFromResolvedTree,
  enrichGraphWithVulnerabilities,
};