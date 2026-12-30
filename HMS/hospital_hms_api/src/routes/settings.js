const express = require("express");
const router = express.Router();
const db = require("../config/db");

/**
 * CREATE SETTING
 * POST : /settings/create
 */
router.post("/create", async (req, res) => {
    try {
        const { setting_key, setting_value } = req.body;

        if (!setting_key || !setting_value) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Required fields missing"
            });
        }

        const [result] = await db.promise().query(
            "INSERT INTO settings (setting_key, setting_value, created_at) VALUES (?, ?, ?)",
            [setting_key, setting_value, new Date()]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Setting created successfully",
            data: {
                setting_id: result.insertId
            }
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error creating setting",
            error: err
        });
    }
});

/**
 * GET ALL SETTINGS
 * GET : /settings/all
 */
router.get("/all", async (req, res) => {
    try {
        const [data] = await db.promise().query(
            "SELECT * FROM settings"
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Settings fetched successfully",
            data
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error fetching settings",
            error: err
        });
    }
});

/**
 * UPDATE SETTING
 * PATCH : /settings/update/:setting_id
 */
router.patch("/update/:setting_id", async (req, res) => {
    try {
        const { setting_id } = req.params;
        const { setting_value } = req.body;

        await db.promise().query(
            "UPDATE settings SET setting_value = ? WHERE setting_id = ?",
            [setting_value, setting_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Setting updated successfully"
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error updating setting",
            error: err
        });
    }
});

/**
 * DELETE SETTING
 * DELETE : /settings/delete/:setting_id
 */
router.delete("/delete/:setting_id", async (req, res) => {
    try {
        const { setting_id } = req.params;

        await db.promise().query(
            "DELETE FROM settings WHERE setting_id = ?",
            [setting_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Setting deleted successfully"
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error deleting setting",
            error: err
        });
    }
});

module.exports = router;
