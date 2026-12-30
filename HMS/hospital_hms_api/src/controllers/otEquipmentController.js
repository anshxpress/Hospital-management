const db = require("../config/db");

// Get all equipments
const getAllEquipments = async (req, res) => {
    try {
        const query = `
            SELECT e.*, o.ot_name 
            FROM ot_equipments e 
            LEFT JOIN ots o ON e.ot_id = o.ot_id 
            ORDER BY e.created_at DESC
        `;
        const [equipments] = await db.promise().query(query);
        
        res.status(200).json({
            success: true,
            status: 200,
            message: "Equipments retrieved successfully",
            data: equipments
        });
    } catch (err) {
        console.error("Error fetching equipments:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch equipments",
            error: err.message
        });
    }
};

// Get equipment by ID
const getEquipmentById = async (req, res) => {
    try {
        const { id } = req.params;
        const query = `
            SELECT e.*, o.ot_name 
            FROM ot_equipments e 
            LEFT JOIN ots o ON e.ot_id = o.ot_id 
            WHERE e.equipment_id = ?
        `;
        const [rows] = await db.promise().query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Equipment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Equipment retrieved successfully",
            data: rows[0]
        });
    } catch (err) {
        console.error("Error fetching equipment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch equipment",
            error: err.message
        });
    }
};

// Create a new equipment
const createEquipment = async (req, res) => {
    try {
        const { equipment_name, ot_id, ot_condition, status } = req.body;
        
        if (!equipment_name) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Equipment name is required"
            });
        }

        const [result] = await db.promise().query(
            "INSERT INTO ot_equipments (equipment_name, ot_id, ot_condition, status) VALUES (?, ?, ?, ?)",
            [equipment_name, ot_id || null, ot_condition || 'Good', status || 'Available']
        );

        res.status(201).json({
            success: true,
            status: 201,
            message: "Equipment created successfully",
            data: { equipment_id: result.insertId, equipment_name, ot_id, ot_condition, status }
        });
    } catch (err) {
        console.error("Error creating equipment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to create equipment",
            error: err.message
        });
    }
};

// Update an equipment
const updateEquipment = async (req, res) => {
    try {
        const { id } = req.params;
        const { equipment_name, ot_id, ot_condition, status } = req.body;

        const updateFields = [];
        const values = [];

        if (equipment_name) { updateFields.push("equipment_name = ?"); values.push(equipment_name); }
        if (ot_id !== undefined) { updateFields.push("ot_id = ?"); values.push(ot_id); }
        if (ot_condition) { updateFields.push("ot_condition = ?"); values.push(ot_condition); }
        if (status) { updateFields.push("status = ?"); values.push(status); }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "No fields to update"
            });
        }

        values.push(id);
        const query = `UPDATE ot_equipments SET ${updateFields.join(", ")} WHERE equipment_id = ?`;
        
        const [result] = await db.promise().query(query, values);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Equipment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Equipment updated successfully"
        });
    } catch (err) {
        console.error("Error updating equipment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update equipment",
            error: err.message
        });
    }
};

// Delete an equipment
const deleteEquipment = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [result] = await db.promise().query("DELETE FROM ot_equipments WHERE equipment_id = ?", [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Equipment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Equipment deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting equipment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to delete equipment",
            error: err.message
        });
    }
};

module.exports = {
    getAllEquipments,
    getEquipmentById,
    createEquipment,
    updateEquipment,
    deleteEquipment
};
