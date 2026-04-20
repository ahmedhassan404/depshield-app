const Dependency = require('../models/Dependency');
const PackageMetadata = require('../models/PackageMetadata');
const Vulnerability = require('../models/Vulnerability');
const Analysis = require('../models/Analysis');
const { computeAnalysisSignals } = require('../utils/riskScoring');
const { groupVulnerabilitiesByDependency } = require('../services/knownVulnerability/vulnerabilityUtils');

/**
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function runAnalysisEngine(scanId) {
  const deps = await Dependency.find({ scanId }).lean();
  const depIds = deps.map((d) => d._id);

  const [metaList, vulnList] = await Promise.all([
    PackageMetadata.find({ dependencyId: { $in: depIds } }).lean(),
    Vulnerability.find({ dependencyId: { $in: depIds } }).lean(),
  ]);

  const metaByDep = new Map(metaList.map((m) => [String(m.dependencyId), m]));
  const vulnsByDep = groupVulnerabilitiesByDependency(vulnList);

  await Analysis.deleteMany({ dependencyId: { $in: depIds } });

  // B4 FIX: Bulk insert all analysis docs instead of sequential create()
  const bulk = deps.map((dep) => {
    const key = String(dep._id);
    const computed = computeAnalysisSignals({
      dependency: dep,
      metadata: metaByDep.get(key) || null,
      vulnerabilities: vulnsByDep.get(key) || [],
    });
    return {
      dependencyId: dep._id,
      anomalyScore: computed.anomalyScore,
      signals: computed.signals,
      flags: computed.flags,
    };
  });

  if (bulk.length) {
    await Analysis.insertMany(bulk, { ordered: false });
  }

  return { analyzed: deps.length };
}

module.exports = { runAnalysisEngine };
