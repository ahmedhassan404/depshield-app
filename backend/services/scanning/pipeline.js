const mongoose = require('mongoose');
const Scan = require('../../models/Scan');
const Project = require('../../models/Project');
const Dependency = require('../../models/Dependency');
const Vulnerability = require('../../models/Vulnerability');
const Analysis = require('../../models/Analysis');
const { runParsingFromFile } = require('../../engines/parsingEngine');
const { runMetadataEngine } = require('../../engines/metadataEngine');
const { runVulnerabilityEngine } = require('../knownVulnerability/vulnerabilityEngine');
const { runAnalysisEngine } = require('../../engines/analysisEngine');
const { groupVulnerabilitiesByDependency } = require('../knownVulnerability/vulnerabilityUtils');
const { graphNodeId } = require('../../utils/shared/graphUtils');
const { computeRiskFromVulnerabilities } = require('../riskScoringService');
const { enrichGraphWithVulnerabilities } = require('../graph/graphBuilderCoordinator');
const historyLogger = require('../history/historyLogger');
const { saveGraphDocument, createProjectId } = require('../graph/graphPersistence');
const { appendHistoryLog } = require('./history');
const dependencyService = require('../dependencyService');
const { ScanPhase } = require('./manager/scanPhases');
const { clearScanArtifacts } = require('../../engines/parsingEngine');

async function getOrCreateDefaultProject(userId) {
  let p = await Project.findOne({ userId }).sort({ createdAt: 1 }).exec();
  if (!p) {
    p = await Project.create({
      userId,
      name: 'Default',
      description: 'Auto-created for uploads',
    });
  }
  return p;
}

async function assertProjectOwned(userId, projectId) {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return null;
  const p = await Project.findOne({ _id: projectId, userId }).exec();
  return p;
}

/**
 * Aggregate vulnerability + analysis metrics for Scan row.
 * @param {import('mongoose').Types.ObjectId} scanId
 */
async function computeScanMetrics(scanId) {
  const deps = await Dependency.find({ scanId }).select('_id').lean();
  const depIds = deps.map((d) => d._id);
  const dependencyCount = depIds.length;

  const [highRiskCount, mediumRiskCount, lowRiskCount, analyses] = await Promise.all([
    Vulnerability.countDocuments({
      dependencyId: { $in: depIds },
      severity: { $in: ['high', 'critical'] },
    }),
    Vulnerability.countDocuments({ dependencyId: { $in: depIds }, severity: 'medium' }),
    Vulnerability.countDocuments({ dependencyId: { $in: depIds }, severity: 'low' }),
    Analysis.find({ dependencyId: { $in: depIds } })
      .select('anomalyScore')
      .lean(),
  ]);

  const meanAnomaly =
    analyses.length > 0
      ? analyses.reduce((s, a) => s + (a.anomalyScore || 0), 0) / analyses.length
      : 0;
  const overallScore = Math.max(0, Math.min(100, Math.round(100 - meanAnomaly)));

  return {
    dependencyCount,
    highRiskCount,
    mediumRiskCount,
    lowRiskCount,
    overallScore,
  };
}

/**
 * Full pipeline: parse → DB deps → metadata → vulnerabilities → analysis → graph snapshot.
 */
async function runScanPipeline({
  userId,
  projectId,
  filePath,
  originalFilename,
  clientScanId,
  emitter,
}) {
  const project = await assertProjectOwned(userId, projectId);
  if (!project) {
    throw new Error('Project not found');
  }

  const graphKey = createProjectId();

  // Create scan row; scanType will be set after parsing identifies the file type
  const scan = await Scan.create({
    userId,
    projectId: project._id,
    graphKey,
    status: 'processing',
  });

  try {
    emitter?.setPhase?.(ScanPhase.PARSING);
    const parsed = await runParsingFromFile({
      filePath,
      scanId: scan._id,
      projectId: project._id,
      emitter,
    });

    const scanType = parsed.scanType || 'lock';

    // Persist resolution metadata on the Scan document early
    // This allows unified pipeline to track how dependencies were resolved
    await Scan.findByIdAndUpdate(scan._id, {
      $set: {
        scanType,
        resolutionStrategy: parsed.resolutionStrategy || null,
        resolutionMethod: parsed.resolutionMethod || null,
        fileType: parsed.fileType || null,          // Task 8: persist file type
        dependencyDepth: parsed.dependencyDepth || 0,
        totalDependencies: parsed.totalDependencies || 0,
      },
    });

    emitter?.setPhase?.(ScanPhase.COLLECTING_METADATA);
    await runMetadataEngine(scan._id, {
      onProgress: ({ current, total, name }) => {
        emitter?.progress?.({
          intraPhase: total ? current / total : 1,
          message: `Metadata ${current}/${total}: ${name}`,
          processedPackages: current,
          totalPackages: total,
        });
      },
    });

    emitter?.setPhase?.(ScanPhase.SCANNING_VULNERABILITIES);
    await runVulnerabilityEngine(scan._id);

    emitter?.setPhase?.(ScanPhase.ANALYZING);
    await runAnalysisEngine(scan._id);

    const graph = parsed.graph;
    const deps = await Dependency.find({ scanId: scan._id }).lean();
    const vulns = await Vulnerability.find({
      dependencyId: { $in: deps.map((d) => d._id) },
    }).lean();

    const vulnsByDepRaw = groupVulnerabilitiesByDependency(vulns);
    const vulnsByDep = new Map();
    for (const [depId, vulnList] of vulnsByDepRaw) {
      vulnsByDep.set(depId, vulnList.map(v => ({
        cveId: v.cveId,
        severity: v.severity,
        level: v.severity,
        score: v.cvssScore,
        cvss: { score: v.cvssScore, vector: v.cvssVector },
        description: v.description,
        source: v.source,
      })));
    }

    const idByDep = new Map(deps.map((d) => [String(d._id), graphNodeId(d)]));

    // Enrich graph with vulnerabilities and risk scoring
    enrichGraphWithVulnerabilities(graph, vulnsByDep, idByDep, computeRiskFromVulnerabilities);

    const summary = await dependencyService.summarizeGraph(scan._id);
    summary.nodes.total = graph.nodes.filter((n) => n.type !== 'root').length;
    summary.edges.total = graph.edges.length;

    await saveGraphDocument({
      ownerId: userId,
      projectId: graphKey,
      projectName: parsed.projectName,
      fileType: parsed.fileType,
      version: parsed.version || '',
      graph,
      summary,
      metadata: {
        ...(parsed.metadata || {}),
        scanId: String(scan._id),
        mongoProjectId: String(project._id),
        scanType,
        resolutionStrategy: parsed.resolutionStrategy || null,
        resolutionMethod: parsed.resolutionMethod || null,
        dependencyDepth: parsed.dependencyDepth || 0,
        totalDependencies: parsed.totalDependencies || 0,
      },
    });

    const metrics = await computeScanMetrics(scan._id);
    const reportLinks = {
      graphJson: `/api/graphs/${graphKey}`,
      exportCsv: `/api/graphs/${graphKey}/export/csv`,
      sbom: null,
    };

    await Scan.findByIdAndUpdate(scan._id, {
      $set: {
        status: 'completed',
        ...metrics,
        reportLinks,
      },
    });

    await Project.findByIdAndUpdate(project._id, { lastScanId: scan._id });

    try {
      await historyLogger.logUpload({
        userId,
        projectId: graphKey,
        scanId: scan._id,
        metadata: {
          mongoProjectId: String(project._id),
          scanType,
          resolutionStrategy: parsed.resolutionStrategy || null,
          resolutionMethod: parsed.resolutionMethod || null,
          totalDependencies: parsed.totalDependencies || 0,
        },
      });
      await historyLogger.logScan({
        userId,
        projectId: graphKey,
        scanId: scan._id,
        metadata: {
          mongoProjectId: String(project._id),
          scanType,
          resolutionStrategy: parsed.resolutionStrategy || null,
          resolutionMethod: parsed.resolutionMethod || null,
          totalDependencies: parsed.totalDependencies || 0,
        },
      });
    } catch (e) {
      console.error('[scan/pipeline] history:', e.message);
    }

    return {
      scan,
      graphKey,
      graph,
      summary,
      projectName: parsed.projectName,
      fileType: parsed.fileType,
      scanType,
      clientScanId: clientScanId || undefined,
    };
  } catch (err) {
    await Scan.findByIdAndUpdate(scan._id, {
      $set: { status: 'failed', dependencyCount: 0, overallScore: 0 },
    });
    throw err;
  }
}

async function getScanForUser(scanId, userId) {
  if (!mongoose.Types.ObjectId.isValid(scanId)) return null;
  return Scan.findOne({ _id: scanId, userId }).populate('projectId', 'name description').lean();
}

async function userOwnsScan(userId, scanId) {
  if (!mongoose.Types.ObjectId.isValid(scanId)) return false;
  return Boolean(await Scan.exists({ _id: scanId, userId }));
}

function flattenVulnerabilitiesFromGraph(graph) {
  const vulnsFlat = [];
  for (const n of graph?.nodes || []) {
    if (Array.isArray(n.vulns)) {
      for (const v of n.vulns) {
        vulnsFlat.push({ package: n.name, ...v });
      }
    }
  }
  return vulnsFlat;
}

/**
 * Deletes normalized scan rows (dependencies, vulns, …) and Scan documents tied to a saved graph key.
 * @param {import('mongoose').Types.ObjectId} userId
 * @param {string} graphProjectKey Graph.document `projectId` string (UUID)
 */
async function deleteScansForGraphKey(userId, graphProjectKey) {
  const graphPath = `/api/graphs/${graphProjectKey}`;
  const scans = await Scan.find({ userId, 'reportLinks.graphJson': graphPath }).select('_id').lean();
  const ids = scans.map((s) => s._id);
  for (const id of ids) {
    await clearScanArtifacts(id);
  }
  if (ids.length) {
    await Scan.deleteMany({ _id: { $in: ids } });
  }
  return { deletedScans: ids.length };
}

module.exports = {
  getOrCreateDefaultProject,
  assertProjectOwned,
  runScanPipeline,
  getScanForUser,
  userOwnsScan,
  flattenVulnerabilitiesFromGraph,
  computeScanMetrics,
  deleteScansForGraphKey,
};
