const db = require("../config/db");

// Get all patients
const getAllPatients = async (req, res) => {
    try {
        const [patients] = await db.promise().query(
            "SELECT patient_id as id, full_name as name, email, mobile as phone, 'PATIENT' as user_type, created_at, isactive FROM patients WHERE isactive = 1 ORDER BY created_at DESC"
        );
        
        res.status(200).json({
            success: true,
            status: 200,
            message: "Patients retrieved successfully",
            data: patients
        });
    } catch (err) {
        console.error("Error fetching patients:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch patients",
            error: err.message
        });
    }
};

// Get patient by ID
const getPatientById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.promise().query(
            "SELECT patient_id as id, full_name as name, email, mobile as phone, 'PATIENT' as user_type, created_at, isactive FROM patients WHERE patient_id = ? AND isactive = 1",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Patient not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Patient retrieved successfully",
            data: rows[0]
        });
    } catch (err) {
        console.error("Error fetching patient:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch patient",
            error: err.message
        });
    }
};

// Create a new patient
const createPatient = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        
        // In a real app, we would hash the password and handle username generation
        // Reusing the logic from users signup if possible, but for now simple implementation
        const query = "INSERT INTO users (full_name, email, mobile, user_type, isactive, created_at) VALUES (?, ?, ?, 'PATIENT', 1, NOW())";
        const [result] = await db.promise().query(query, [name, email, phone]);

        res.status(201).json({
            success: true,
            status: 201,
            message: "Patient registered successfully",
            data: { id: result.insertId, name, email, phone }
        });
    } catch (err) {
        console.error("Error creating patient:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to register patient",
            error: err.message
        });
    }
};

// Update a patient
const updatePatient = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, isactive } = req.body;

        const [result] = await db.promise().query(
            "UPDATE users SET full_name = ?, email = ?, mobile = ?, isactive = ? WHERE user_id = ? AND user_type IN ('PATIENT', 'USER')",
            [name, email, phone, isactive ?? 1, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Patient not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Patient updated successfully"
        });
    } catch (err) {
        console.error("Error updating patient:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update patient",
            error: err.message
        });
    }
};

// Delete a patient (soft delete)
const deletePatient = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.promise().query(
            "UPDATE users SET isactive = 0 WHERE user_id = ? AND user_type IN ('PATIENT', 'USER')",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Patient not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Patient deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting patient:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to delete patient",
            error: err.message
        });
    }
};

module.exports = {
    getAllPatients,
    getPatientById,
    createPatient,
    updatePatient,
    deletePatient
};
