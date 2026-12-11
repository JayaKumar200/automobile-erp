const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const userController = require('../controller/user.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', userController.listUsers);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;

