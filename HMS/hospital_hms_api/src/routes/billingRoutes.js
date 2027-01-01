const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');

router.get('/', billingController.getAllInvoices);
router.get('/sources/:patientId', billingController.getSources);
router.get('/:id', billingController.getInvoiceById);
router.put('/:id/submissions/:submission',billingController.reviewSubmission);
router.post('/:id/entries', billingController.recordEntry);
router.post('/', billingController.createInvoice);
router.put('/:id', billingController.updateInvoice);
router.delete('/:id', billingController.deleteInvoice);

module.exports = router;
