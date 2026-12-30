const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET ALL
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.promise().query(
            "SELECT * FROM departments WHERE isactive = 1"
        );

        res.status(200).json({
            success: true,
            message: "Departments fetched successfully",
            data: rows
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET BY ID
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await db.promise().query(
            "SELECT * FROM departments WHERE department_id = ? AND isactive = 1",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Department fetched successfully",
            data: rows[0]
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// CREATE
router.post("/", async (req, res) => {
    try {
        const {
            department_name,
            department_code,
            description,
            department_type,
            hod_id,
            contact_number,
            email,
            floor_number,
            building_block,
            created_by
        } = req.body;

        if (!department_name || !department_code) {
            return res.status(400).json({
                success: false,
                message: "Name and code required"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO departments 
            (department_name, department_code, description, department_type, hod_id, contact_number, email, floor_number, building_block, isactive, created_by) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
            [
                department_name,
                department_code,
                description,
                department_type,
                hod_id,
                contact_number,
                email,
                floor_number,
                building_block,
                created_by || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Department created successfully",
            id: result.insertId
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// UPDATE
router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const {
            department_name,
            department_code,
            description,
            department_type,
            hod_id,
            contact_number,
            email,
            floor_number,
            building_block,
            updated_by
        } = req.body;

        const [result] = await db.promise().query(
            `UPDATE departments 
            SET department_name=?, department_code=?, description=?, department_type=?, hod_id=?, contact_number=?, email=?, floor_number=?, building_block=?, updated_by=? 
            WHERE department_id=?`,
            [
                department_name,
                department_code,
                description,
                department_type,
                hod_id,
                contact_number,
                email,
                floor_number,
                building_block,
                updated_by || null,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Department updated successfully"
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// DELETE (Soft Delete)
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.promise().query(
            "UPDATE departments SET isactive = 0 WHERE department_id=?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Department deleted successfully"
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;