const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');

router.get('/', appointmentController.getAllAppointments);
router.get('/slots', appointmentController.getSlots);
router.get('/stats', appointmentController.getDashboardStats);
router.post('/', appointmentController.createAppointment);
router.get('/:id', appointmentController.getAppointmentById);
router.put('/:id', appointmentController.updateAppointment);
router.patch('/:id/status', appointmentController.updateStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
