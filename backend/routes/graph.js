'use strict';

const express = require('express');
const graphController = require('../controllers/graphController');

const router = express.Router();

router.post('/', graphController.create);
router.get('/', graphController.list);
router.get('/:projectId/export/csv', graphController.exportCsv);
router.get('/:projectId', graphController.getByProjectId);
router.put('/:projectId', graphController.update);
router.delete('/:projectId', graphController.remove);

module.exports = router;
