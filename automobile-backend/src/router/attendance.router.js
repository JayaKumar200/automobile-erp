const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const attendanceController = require('../controller/attendance.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', attendanceController.getAttendanceOverview);
router.post('/mark', attendanceController.markAttendance);
router.delete('/records/:id', attendanceController.deleteAttendanceRecord);
router.post('/leaves', attendanceController.createLeaveRequest);
router.patch('/leaves/:id/approve', attendanceController.approveLeaveRequest);
router.patch('/leaves/:id/reject', attendanceController.rejectLeaveRequest);

module.exports = router;
