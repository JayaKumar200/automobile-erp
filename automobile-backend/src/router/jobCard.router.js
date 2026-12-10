const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const jobCardController = require('../controller/jobCard.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/next-number', jobCardController.getNextJobCardNumber);
router.get('/', jobCardController.listJobCards);
router.get('/:id', jobCardController.getJobCardById);
router.post('/', jobCardController.createJobCard);
router.put('/:id', jobCardController.updateJobCard);
router.patch('/:id/status', jobCardController.updateJobCardStatus);
router.delete('/:id', jobCardController.deleteJobCard);

module.exports = router;
