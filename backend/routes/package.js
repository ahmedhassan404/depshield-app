const express = require('express');
const packageMetadataController = require('../controllers/packageMetadataController');

const router = express.Router();

router.get('/:name', packageMetadataController.getByName);
router.get('/:name/typosquat', packageMetadataController.checkTyposquat);

module.exports = router;
