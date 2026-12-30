const express = require('express');
const router = express.Router();
const otController = require('../controllers/otController');

// GET all OTs
router.get('/', otController.getAllOTs);

// GET OT by ID
router.get('/:id', otController.getOTById);

// POST create OT
router.post('/', otController.createOT);

// PUT update OT by ID
router.put('/:id', otController.updateOT);

// DELETE OT by ID
router.delete('/:id', otController.deleteOT);

module.exports = router;
