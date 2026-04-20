const express = require('express');
const upload = require('../utils/upload');
const scanController = require('../controllers/scanController');

const router = express.Router();

router.post('/upload', upload.single('packageJson'), scanController.uploadScan);
router.get('/:scanId', scanController.getById);

module.exports = router;
