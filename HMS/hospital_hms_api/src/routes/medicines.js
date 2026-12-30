const express = require("express");
const router = express.Router();
const db = require("./../config/db");

router.get("/active-medicines", async (req, res) => {
  try {
    const query =
      "SELECT medicine_name, generic_name, brand_name, dosage_forms, composition, manufacturer, description, is_active, item_type, category_name where is_active = 1";
    const [rows] = db.promise().query(query);
    res.status(200).json({
      success: true,
      status: 200,
      message: "Active Medicines select query ran successfully",
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error getting medicines",
      error: err,
    });
  }
});

router.get("/getMedicine/:medicine_id", async (req, res) => {
  try {
    const { medicine_id } = req.params;
    const query =
      "SELECT medicine_name, generic_name, brand_name, dosage_forms, composition, manufacturer, description, item_type, category_name FROM medicines WHERE medicine_id = ?";
    const [rows] = await db.promise().query(query, [medicine_id]);
    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine select query ran successfully",
      data: rows,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error getting medicine",
      error: error,
    });
  }
});

router.get("/getMedicineBatch/:batch_id", async (req, res) => {
  try {
    const { batch_id } = req.params;
    const query =
      "SELECT mb.batch_number, m.medicine_name, mb.expiry_date, mb.manufacture_date, mb.purchase_price, mb.selling_price, mb.mrp, mb.quantity_total, mb.quantity_available, mb.rack_location, mb.gst_percentage, mb.discount_percentage FROM medicine_batches mb JOIN medicines m ON mb.medicine_id = m.medicine_id where mb.batch_id = ?";
    const [rows] = await db.promise().query(query, [batch_id]);
    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine Batch select query ran successfully",
      data: rows,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error getting medicine batch",
      error: error,
    });
  }
});

router.post("/addMedicine", async (req, res) => {
  try {
    const {
      medicine_name,
      generic_name,
      brand_name,
      dosage_forms,
      composition,
      manufacturer,
      description,
      item_type,
      category_name,
    } = req.body;

    const query =
      "INSERT INTO medicines (medicine_name, generic_name, brand_name, dosage_forms, composition, manufacturer, description, item_type, category_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

    await db
      .promise()
      .query(query, [
        medicine_name,
        generic_name,
        brand_name,
        dosage_forms,
        composition,
        manufacturer,
        description,
        item_type,
        category_name,
      ]);

    res.status(201).json({
      success: true,
      status: 201,
      message: "Medicine added successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error adding medicine",
      error: error,
    });
  }
});

router.delete("/deleteMedicine/:medicine_id", async (req, res) => {
  try {
    const { medicine_id } = req.params;
    const query = "DELETE FROM medicines WHERE medicine_id = ?";
    await db.promise().query(query, [medicine_id]);
    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error deleting medicine",
      error: error,
    });
  }
});

router.put("/editMedicine/:medicine_id", async (req, res) => {
  try {
    const { medicine_id } = req.params;
    const {
      medicine_name,
      generic_name,
      brand_name,
      dosage_forms,
      composition,
      manufacturer,
      description,
      item_type,
      category_name,
    } = req.body;

    const query =
      "UPDATE medicines SET medicine_name = ?, generic_name = ?, brand_name = ?, dosage_forms = ?, composition = ?, manufacturer = ?, description = ?, item_type = ?, category_name = ? WHERE medicine_id = ?";

    await db
      .promise()
      .query(query, [
        medicine_name,
        generic_name,
        brand_name,
        dosage_forms,
        composition,
        manufacturer,
        description,
        item_type,
        category_name,
        medicine_id,
      ]);

    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error updating medicine",
      error: error,
    });
  }
});

router.delete("/deleteMedicineBatch/:batch_id", async (req, res) => {
  try {
    const { batch_id } = req.params;
    const query = "DELETE FROM medicine_batches WHERE batch_id = ?";
    await db.promise().query(query, [batch_id]);
    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine batch deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error deleting medicine batch",
      error: error,
    });
  }
});

router.put("/editMedicineBatch/:batch_id", async (req, res) => {
  try {
    const { batch_id } = req.params;
    const {
      medicine_id,
      batch_number,
      manufacture_date,
      expiry_date,
      purchase_price,
      selling_price,
      mrp,
      quantity_total,
      quantity_available,
      rack_location,
      gst_percentage,
      discount_percentage,
    } = req.body;

    const query =
      "UPDATE medicine_batches SET medicine_id = ?, batch_number = ?, manufacture_date = ?, expiry_date = ?, purchase_price = ?, selling_price = ?, mrp = ?, quantity_total = ?, quantity_available = ?, rack_location = ?, gst_percentage = ?, discount_percentage = ? WHERE batch_id = ?";

    await db
      .promise()
      .query(query, [
        medicine_id,
        batch_number,
        manufacture_date,
        expiry_date,
        purchase_price,
        selling_price,
        mrp,
        quantity_total,
        quantity_available,
        rack_location,
        gst_percentage,
        discount_percentage,
        batch_id,
      ]);

    res.status(200).json({
      success: true,
      status: 200,
      message: "Medicine batch updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      status: 400,
      message: "Error updating medicine batch",
      error: error,
    });
  }
});

module.exports = router;
