const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET ALL
router.get("/allpatients", async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      "SELECT * FROM patients WHERE isactive = 1"
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json(err);
  }
});

// ADD
router.post("/add_patients", async (req, res) => {
  try {
    const {
      full_name,
      gender,
      date_of_birth,
      age,
      blood_group,
      mobile,
      alternate_mobile,
      email,
      address_line1,
      address_line2,
      city_id,
      pincode,
      marital_status,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relation,
      allergies,
      chronic_diseases,
      created_by
    } = req.body;

    const [result] = await db.promise().query(`
      INSERT INTO patients (
        full_name, gender, date_of_birth, age, blood_group,
        mobile, alternate_mobile, email,
        address_line1, address_line2, city_id, pincode,
        marital_status,
        emergency_contact_name, emergency_contact_phone, emergency_contact_relation,
        allergies, chronic_diseases,
        isactive, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      full_name,
      gender,
      date_of_birth,
      age,
      blood_group,
      mobile,
      alternate_mobile,
      email,
      address_line1,
      address_line2,
      city_id,
      pincode,
      marital_status,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relation,
      allergies,
      chronic_diseases,
      1,
      created_by
    ]);

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});

// DELETE (soft)
router.delete("/removepatient/:id", async (req, res) => {
  try {
    const id = req.params.id;

    const [result] = await db.promise().query(
      "UPDATE patients SET isactive = 0 WHERE patient_id = ?",
      [id]
    );

    res.status(200).json(result);
  } catch (err) {
    res.status(400).json(err);
  }
});


// ✅🔥 ADD THIS UPDATE API (IMPORTANT)
router.put("/updatepatient/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const data = req.body;

    const [result] = await db.promise().query(
      "UPDATE patients SET ? WHERE patient_id = ?",
      [data, id]
    );

    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});


// VIEW SINGLE
// VIEW SINGLE (FIXED ✅)
router.get("/viewpatient/:id", async (req, res) => {
  try {
    const [rows] = await db.promise().query(
      "SELECT * FROM patients WHERE patient_id = ?",
      [req.params.id]
    );

    if (rows.length > 0) {
      res.status(200).json(rows[0]);
    } else {
      res.status(404).json({ message: "Patient not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(400).json(err);
  }
});

module.exports = router;