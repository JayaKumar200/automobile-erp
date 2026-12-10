const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const vehicleSaleController = require('../controller/vehicleSale.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/next-number', vehicleSaleController.getNextDealNumber);
router.get('/', vehicleSaleController.listVehicleSales);
router.get('/:id', vehicleSaleController.getVehicleSaleById);
router.post('/', vehicleSaleController.createVehicleSale);
router.put('/:id', vehicleSaleController.updateVehicleSale);
router.patch('/:id/stage', vehicleSaleController.updateVehicleSaleStage);
router.delete('/:id', vehicleSaleController.deleteVehicleSale);

module.exports = router;
