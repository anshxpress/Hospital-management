// Compatibility routes use the same records, validation and access checks as /api/patients.
const router = require('express').Router();
const patients = require('../controllers/patientController');

router.get('/allpatients', patients.getAllPatients);
router.get('/viewpatient/:id', patients.getPatientById);
router.post('/add_patients', patients.createPatient);
router.put('/updatepatient/:id', patients.updatePatient);
router.delete('/removepatient/:id', patients.deletePatient);

module.exports = router;
