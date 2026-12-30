const express = require('express');
const router = express.Router();
const admindoctorController = require('../controllers/admindoctorController');

// GET all doctors
router.get('/', admindoctorController.getAllDoctors);

// GET doctor by ID
router.get('/:id', admindoctorController.getDoctorById);

// POST create doctor
router.post('/', admindoctorController.createDoctor);

// PUT update doctor by ID
router.put('/:id', admindoctorController.updateDoctor);

// DELETE doctor by ID
router.delete('/:id', admindoctorController.deleteDoctor);

module.exports = router;
