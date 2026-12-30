const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ADD INSURANCE
router.post("/add", async (req, res) => {
  try {
    const {
      patient_id,
      provider_name,
      policy_number,
      coverage_amount,
      expiry_date,
      created_by
    } = req.body;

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
      created_by
    ]);

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});

// GET BY PATIENT ID
router.get("/patient/:id", async (req, res) => {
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