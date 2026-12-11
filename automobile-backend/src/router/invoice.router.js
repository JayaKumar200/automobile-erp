const express = require('express');
const { authenticateToken } = require('../middleware/auth.middleware');
const invoiceController = require('../controller/invoice.controller');

const router = express.Router();

router.use(authenticateToken);

router.get('/', invoiceController.listInvoices);
router.post('/', invoiceController.saveInvoice);
router.delete('/:id', invoiceController.deleteInvoice);

module.exports = router;
