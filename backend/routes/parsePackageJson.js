const express = require('express');
const upload = require('../utils/upload');
const scanController = require('../controllers/scanController');

const router = express.Router();

/**
 * POST /api/parse-package-json
 *
 * Redirects to /api/scans/upload with responseFormat=parse for backward compatibility
 */
router.post('/', upload.single('packageJson'), (req, res) => {
  // Add query param for parse format
  req.query.responseFormat = 'parse';
  return scanController.uploadScan(req, res);
});

module.exports = router;
