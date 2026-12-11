const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const roleController = require('../controller/role.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', roleController.listRoles);
router.post('/', roleController.createRole);
router.put('/:id', roleController.updateRole);
router.delete('/:id', roleController.deleteRole);

module.exports = router;
