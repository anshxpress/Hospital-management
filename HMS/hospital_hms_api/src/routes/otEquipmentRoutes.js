const express = require('express');
const router = express.Router();
const otEquipmentController = require('../controllers/otEquipmentController');

// GET all equipments
router.get('/', otEquipmentController.getAllEquipments);

// GET equipment by ID
router.get('/:id', otEquipmentController.getEquipmentById);

// POST create equipment
router.post('/', otEquipmentController.createEquipment);

// PUT update equipment by ID
router.put('/:id', otEquipmentController.updateEquipment);

// DELETE equipment by ID
router.delete('/:id', otEquipmentController.deleteEquipment);

module.exports = router;
