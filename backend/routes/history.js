'use strict';

const express = require('express');
const historyController = require('../controllers/historyController');

const router = express.Router();

router.get('/user/:userId', historyController.getUserHistory);
router.get('/project/:projectId', historyController.getProjectHistory);
router.post('/log', historyController.postLog);

module.exports = router;
