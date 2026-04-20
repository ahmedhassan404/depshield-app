const express = require('express');
const analysisController = require('../controllers/analysisController');

const router = express.Router();

router.get('/:scanId', analysisController.listByScan);

module.exports = router;
