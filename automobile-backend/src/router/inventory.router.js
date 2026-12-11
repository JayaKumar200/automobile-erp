const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const inventoryController = require('../controller/inventory.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/parts', inventoryController.listParts);
router.post('/parts', inventoryController.createPart);
router.patch('/parts/:id/adjust', inventoryController.adjustPart);

router.get('/stock-transfers', inventoryController.listTransfers);
router.post('/stock-transfers', inventoryController.createTransfer);
router.patch(
  '/stock-transfers/:id/status',
  inventoryController.updateTransferStatus,
);
router.patch(
  '/stock-transfers/:id/respond',
  inventoryController.respondTransfer,
);

module.exports = router;
