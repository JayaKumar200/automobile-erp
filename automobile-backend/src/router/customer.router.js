const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const customerController = require('../controller/customer.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', customerController.listCustomers);
router.post('/', customerController.createCustomer);
router.put('/:id', customerController.updateCustomer);
router.patch('/:id/lead-status', customerController.updateLeadStatus);
router.delete('/:id', customerController.deleteCustomer);

module.exports = router;
