const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const authController = require('../controller/auth.controller');

const router = express.Router();

router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticateToken, authController.me);

module.exports = router;
