const fs = require('fs');
const apiRes = require('../utils/apiResponse');
const {
  runScanPipeline,
  getOrCreateDefaultProject,
  flattenVulnerabilitiesFromGraph,
} = require('../services/scan');

async function parseUploadedPackageJson(req, res) {
  try {
    if (!req.file) {
      return apiRes.error(res, { message: 'No file uploaded', statusCode: 400, code: 'NO_FILE' });
    }

    // Resolve a default project for this user
    const project = await getOrCreateDefaultProject(req.user._id);
    const projectMongoId = project._id.toString();

    // Run through the UNIFIED pipeline (same as /api/scans/upload)
    const result = await runScanPipeline({
      userId: req.user._id,
      projectId: projectMongoId,
      filePath: req.file.path,
      originalFilename: req.file.originalname,
      clientScanId: '',
      emitter: null,
    });

    fs.unlink(req.file.path, () => {});

    const vulnsFlat = flattenVulnerabilitiesFromGraph(result.graph);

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
  } catch (error) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
    // eslint-disable-next-line no-console
    console.error('[parse-package-json] Error:', error);
    const message = error?.message || 'Failed to resolve package.json';
    const status =
      message.includes('Invalid JSON') || message.includes('must contain') ? 400 : 500;
    return apiRes.error(res, { message, statusCode: status, code: 'PARSE_FAILED' });
  }
}

module.exports = {
  parseUploadedPackageJson,
};
