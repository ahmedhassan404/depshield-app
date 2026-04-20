const express = require('express');
const dependencyController = require('../controllers/dependencyController');

const router = express.Router();

router.get('/:scanId', dependencyController.listByScan);

module.exports = router;
