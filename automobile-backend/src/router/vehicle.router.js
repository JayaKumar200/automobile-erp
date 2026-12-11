const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const vehicleController = require('../controller/vehicle.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', vehicleController.listVehicles);
router.post('/', vehicleController.createVehicle);
router.put('/:id', vehicleController.updateVehicle);
router.delete('/:id', vehicleController.deleteVehicle);

module.exports = router;
