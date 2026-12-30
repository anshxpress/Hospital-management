const db = require("../config/db");

// Get all OTs
const getAllOTs = async (req, res) => {
    try {
        const [ots] = await db.promise().query("SELECT * FROM ots ORDER BY created_at DESC");
        
        res.status(200).json({
            success: true,
            status: 200,
            message: "OTs retrieved successfully",
            data: ots
        });
    } catch (err) {
        console.error("Error fetching OTs:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch OTs",
            error: err.message
        });
    }
};

// Get OT by ID
const getOTById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.promise().query("SELECT * FROM ots WHERE ot_id = ?", [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "OT not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "OT retrieved successfully",
            data: rows[0]
        });
    } catch (err) {
        console.error("Error fetching OT:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch OT",
            error: err.message
        });
    }
};

// Create a new OT
const createOT = async (req, res) => {
    try {
        const { ot_name, location, status } = req.body;
        
        if (!ot_name) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "OT name is required"
            });
        }

        const [result] = await db.promise().query(
            "INSERT INTO ots (ot_name, location, status) VALUES (?, ?, ?)",
            [ot_name, location, status || 'Available']
        );

        res.status(201).json({
            success: true,
            status: 201,
            message: "OT created successfully",
            data: { ot_id: result.insertId, ot_name, location, status: status || 'Available' }
        });
    } catch (err) {
        console.error("Error creating OT:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to create OT",
            error: err.message
        });
    }
};

// Update an OT
const updateOT = async (req, res) => {
    try {
        const { id } = req.params;
        const { ot_name, location, status } = req.body;

        const updateFields = [];
        const values = [];

        if (ot_name) { updateFields.push("ot_name = ?"); values.push(ot_name); }
        if (location) { updateFields.push("location = ?"); values.push(location); }
        if (status) { updateFields.push("status = ?"); values.push(status); }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "No fields to update"
            });
        }

        values.push(id);
        const query = `UPDATE ots SET ${updateFields.join(", ")} WHERE ot_id = ?`;
        
        const [result] = await db.promise().query(query, values);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "OT not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "OT updated successfully"
        });
    } catch (err) {
        console.error("Error updating OT:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update OT",
            error: err.message
        });
    }
};

// Delete an OT
const deleteOT = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if there are equipments linked to this OT
        const [equipments] = await db.promise().query("SELECT * FROM ot_equipments WHERE ot_id = ?", [id]);
        if (equipments.length > 0) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Cannot delete OT with linked equipments. Please unassign them first."
            });
        }

        const [result] = await db.promise().query("DELETE FROM ots WHERE ot_id = ?", [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "OT not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "OT deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting OT:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to delete OT",
            error: err.message
        });
    }
};

module.exports = {
    getAllOTs,
    getOTById,
    createOT,
    updateOT,
    deleteOT
};
