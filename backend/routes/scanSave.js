'use strict';

const express = require('express');
const scanSaveController = require('../controllers/scanSaveController');

const router = express.Router();

router.post('/save', scanSaveController.saveScan);

module.exports = router;
