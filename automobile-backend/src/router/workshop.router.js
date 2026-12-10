const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const workshopController = require('../controller/workshop.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', workshopController.getWorkshopOverview);

router.post('/bays', workshopController.createBay);
router.put('/bays/:id', workshopController.updateBay);
router.delete('/bays/:id', workshopController.deleteBay);

router.post('/technicians', workshopController.createTechnician);
router.put('/technicians/:id', workshopController.updateTechnician);
router.delete('/technicians/:id', workshopController.deleteTechnician);

module.exports = router;
