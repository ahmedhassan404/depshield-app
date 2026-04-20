const fs = require('fs');
const apiRes = require('../utils/apiResponse');
const { createError } = require('../utils/errorDefinitions');
const {
  runScanPipeline,
  getScanForUser,
  getOrCreateDefaultProject,
  flattenVulnerabilitiesFromGraph,
} = require('../services/scan');

async function uploadScan(req, res) {
  // FIX B7: Create emitter once in outer scope so the catch block can reuse it
  // instead of creating a second emitter that may miss the original socket room.
  const scanManager = req.app.get('scanManager');
  const clientScanId = req.body?.scanId ? String(req.body.scanId).trim() : '';
  const responseFormat = req.query.responseFormat || 'full'; // 'full' or 'parse'
  const emitter =
    scanManager && typeof scanManager.createEmitter === 'function'
      ? scanManager.createEmitter(clientScanId || null)
      : null;

  try {
    if (!req.file) {
      return apiRes.error(res, createError('NO_FILE'));
    }

    emitter?.start?.();

    let projectMongoId = req.body?.projectId ? String(req.body.projectId).trim() : '';
    if (!projectMongoId) {
      const def = await getOrCreateDefaultProject(req.user._id);
      projectMongoId = def._id.toString();
    }

    const result = await runScanPipeline({
      userId: req.user._id,
      projectId: projectMongoId,
      filePath: req.file.path,
      originalFilename: req.file.originalname,
      clientScanId,
      emitter,
    });

    fs.unlink(req.file.path, () => {});

    const vulnsFlat = flattenVulnerabilitiesFromGraph(result.graph);

    if (responseFormat === 'parse') {
      // Return parse-package-json format
      return apiRes.success(res, {
        message: 'Package.json parsed successfully',
        data: {
          persisted: true,
          projectId: result.graphKey,
          mongoProjectId: projectMongoId,
          scanId: result.scan._id.toString(),
          projectName: result.projectName,
          fileType: result.fileType,
          scanType: result.scanType,
          summary: result.summary,
          graph: result.graph,
          vulnerabilities: vulnsFlat,
        },
      });
    }

    // Default full format
    emitter?.complete?.({
      projectId: result.graphKey,
      projectName: result.projectName,
      fileType: result.fileType,
      scanType: result.scanType,
      summary: result.summary,
      graph: result.graph,
      metadata: {},
      vulnerabilities: vulnsFlat,
      scanId: result.scan._id.toString(),
      mongoProjectId: projectMongoId,
    });

    return apiRes.success(res, {
      message: 'Scan completed',
      data: {
        persisted: true,
        projectId: result.graphKey,
        mongoProjectId: projectMongoId,
        scanId: result.scan._id.toString(),
        clientScanId: clientScanId || undefined,
        projectName: result.projectName,
        fileType: result.fileType,
        scanType: result.scanType,
        summary: result.summary,
        graph: result.graph,
      },
    });
  } catch (error) {
    console.error('[scanController.upload]', error);
    // FIX B7: Reuse the emitter created at the top instead of creating a new one
    emitter?.error?.({
      message: error?.message || 'Scan failed',
      progress: emitter?.lastProgress ?? 0,
    });
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    const msg = error?.message || 'Scan failed';
    if (msg === 'Project not found') {
      return apiRes.error(res, { message: msg, statusCode: 404, code: 'NOT_FOUND' });
    }
    if (
      msg.includes('Unsupported file type') ||
      msg.includes('No file') ||
      msg.includes('must contain')
    ) {
      return apiRes.error(res, { message: msg, statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    return apiRes.error(res, { message: msg, code: 'SCAN_FAILED' });
  }
}

async function getById(req, res) {
  try {
    const scan = await getScanForUser(req.params.scanId, req.user._id);
    if (!scan) {
      return apiRes.error(res, { message: 'Scan not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    const proj = scan.projectId;
    return apiRes.success(res, {
      message: 'Scan retrieved',
      data: {
        scan: {
          id: scan._id.toString(),
          userId: String(scan.userId),
          projectId: proj?._id ? String(proj._id) : String(scan.projectId),
          projectName: proj?.name || null,
          status: scan.status,
          scanType: scan.scanType || null,
          dependencyCount: scan.dependencyCount,
          highRiskCount: scan.highRiskCount,
          mediumRiskCount: scan.mediumRiskCount,
          lowRiskCount: scan.lowRiskCount,
          overallScore: scan.overallScore,
          reportLinks: scan.reportLinks || {},
          createdAt: scan.createdAt,
          updatedAt: scan.updatedAt,
        },
      },
    });
  } catch (err) {
    console.error('[scanController.getById]', err);
    return apiRes.error(res, { message: 'Failed to load scan', code: 'INTERNAL_ERROR' });
  }
}

module.exports = {
  uploadScan,
  getById,
};
