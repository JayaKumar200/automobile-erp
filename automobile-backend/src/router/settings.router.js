const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const settingsController = require('../controller/settings.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', settingsController.getSettings);
router.put('/', settingsController.updateSettings);

module.exports = router;
