const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');

router.get('/', billingController.getAllInvoices);
router.get('/:id', billingController.getInvoiceById);
router.post('/', billingController.createInvoice);
router.put('/:id', billingController.updateInvoice);
router.delete('/:id', billingController.deleteInvoice);

module.exports = router;
