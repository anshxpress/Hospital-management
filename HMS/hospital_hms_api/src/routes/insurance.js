const express = require("express");
const router = express.Router();
const db = require("../config/db");

const { requirePatient } = require('../controllers/patientController');
router.post("/add", requirePatient, async (req, res) => {
  try {
    const {
      patient_id,
      provider_name,
      policy_number,
      coverage_amount,
      expiry_date
    } = req.body;

    if (!provider_name || !policy_number || !expiry_date || !require('../utils/transaction').money(coverage_amount)) {
      return res.status(400).json({ message: 'Invalid insurance information' });
    }
    const [result] = await db.promise().query(`
      INSERT INTO patient_insurance
      (patient_id, provider_name, policy_number, coverage_amount, expiry_date, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      patient_id,
      provider_name,
      policy_number,
      coverage_amount,
      expiry_date,
      req.user.user_id
    ]);

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});

// GET BY PATIENT ID
router.get("/patient/:id", requirePatient, async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      "SELECT * FROM patient_insurance WHERE patient_id = ?",
      [req.params.id]
    );

    res.json(rows);
  } catch (err) {
    res.status(400).json(err);
  }
});

module.exports = router;