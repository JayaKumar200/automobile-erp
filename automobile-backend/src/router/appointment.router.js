const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const appointmentController = require('../controller/appointment.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', appointmentController.listAppointments);
router.post('/', appointmentController.createAppointment);
router.patch('/:id/status', appointmentController.updateAppointmentStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
