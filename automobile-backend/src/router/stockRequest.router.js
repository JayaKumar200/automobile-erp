const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const stockRequestController = require('../controller/stockRequest.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', stockRequestController.listStockRequests);
router.post('/', stockRequestController.createStockRequest);
router.patch('/:id/approve', stockRequestController.approveStockRequest);
router.patch('/:id/reject', stockRequestController.rejectStockRequest);
router.patch('/:id/transfer', stockRequestController.markTransferredStockRequest);
router.patch('/:id/confirm', stockRequestController.confirmIncomingStock);
router.patch('/:id/cancel', stockRequestController.cancelIncomingStock);

module.exports = router;
