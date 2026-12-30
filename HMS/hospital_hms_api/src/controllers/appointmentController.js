const db = require("../config/db");

// Get all appointments (with patient and doctor details)
const getAllAppointments = async (req, res) => {
    try {
        const query = `
            SELECT 
                a.appointment_id as id,
                CONCAT('TK-', a.appointment_id) as token,
                p.full_name as patientName,
                d.full_name as doctorName,
                DATE_FORMAT(a.appointment_date, '%Y-%m-%d') as date,
                a.appointment_time as time,
                a.status
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.patient_id
            LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
            WHERE a.appointment_date >= CURDATE()
            ORDER BY a.appointment_date, a.appointment_time
        `;
        const [appointments] = await db.promise().query(query);

        res.status(200).json({
            success: true,
            status: 200,
            message: "Appointments retrieved successfully",
            data: appointments
        });
    } catch (err) {
        console.error("Error fetching appointments:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch appointments",
            error: err.message
        });
    }
};

// Create a new appointment
const createAppointment = async (req, res) => {
    try {
        const { patient_id, doctor_id, date, time, notes } = req.body;
        
        const query = "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason) VALUES (?, ?, ?, ?, 'Scheduled', ?)";
        const [result] = await db.promise().query(query, [patient_id, doctor_id, date, time, notes]);

        res.status(201).json({
            success: true,
            status: 201,
            message: "Appointment booked successfully",
            data: { id: result.insertId, token: `TK-${result.insertId}` }
        });
    } catch (err) {
        console.error("Error creating appointment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to book appointment",
            error: err.message
        });
    }
};

// Update appointment status (Check-in, Complete, Cancel)
const updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const [result] = await db.promise().query(
            "UPDATE appointments SET status = ? WHERE appointment_id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: `Appointment status updated to ${status}`
        });
    } catch (err) {
        console.error("Error updating appointment status:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update status",
            error: err.message
        });
    }
};

// Get Dashboard Stats for Receptionist
const getDashboardStats = async (req, res) => {
    try {
        const [stats] = await db.promise().query(`
            SELECT 
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE()) as todayAppointments,
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE() AND status = 'Checked In') as checkedIn,
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE() AND status = 'Waiting') as waiting,
                (SELECT COUNT(*) FROM patients WHERE DATE(created_at) = CURDATE()) as newPatients,
                (SELECT COUNT(*) FROM patients) as totalPatients,
                (SELECT COUNT(*) FROM doctors) as totalDoctors,
                (SELECT COALESCE(SUM(fees - COALESCE(discount, 0)), 0) FROM appointments WHERE status = 'Completed') as totalRevenue
        `);

        const [deptStats] = await db.promise().query(`
            SELECT 
                d.specialization as label,
                COUNT(a.appointment_id) as value
            FROM doctors d
            LEFT JOIN appointments a ON d.doctor_id = a.doctor_id
            GROUP BY d.specialization
        `);

        res.status(200).json({
            success: true,
            status: 200,
            message: "Dashboard stats retrieved successfully",
            data: {
                ...stats[0],
                departmentStats: deptStats
            }
        });
    } catch (err) {
        console.error("Error fetching dashboard stats:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch stats",
            error: err.message
        });
    }
};

// Get a single appointment by ID
const getAppointmentById = async (req, res) => {
    try {
        const { id } = req.params;
        const query = `
            SELECT 
                a.appointment_id as id,
                CONCAT('TK-', a.appointment_id) as token,
                p.patient_id as patientId,
                p.full_name as patientName,
                d.doctor_id as doctorId,
                d.full_name as doctorName,
                d.specialization as department,
                DATE_FORMAT(a.appointment_date, '%Y-%m-%d') as date,
                a.appointment_time as time,
                a.status,
                a.reason as notes
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.patient_id
            LEFT JOIN doctors d ON a.doctor_id = d.doctor_id
            WHERE a.appointment_id = ?
        `;
        const [appointments] = await db.promise().query(query, [id]);

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Appointment details retrieved successfully",
            data: appointments[0]
        });
    } catch (err) {
        console.error("Error fetching appointment by ID:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch appointment",
            error: err.message
        });
    }
};

// Update an existing appointment
const updateAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const { patient_id, doctor_id, date, time, status, notes } = req.body;

        const [result] = await db.promise().query(
            "UPDATE appointments SET patient_id = COALESCE(?, patient_id), doctor_id = COALESCE(?, doctor_id), appointment_date = COALESCE(?, appointment_date), appointment_time = COALESCE(?, appointment_time), status = COALESCE(?, status), reason = COALESCE(?, reason) WHERE appointment_id = ?",
            [patient_id, doctor_id, date, time, status, notes, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Appointment updated successfully"
        });
    } catch (err) {
        console.error("Error updating appointment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update appointment",
            error: err.message
        });
    }
};

// Delete an appointment
const deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.promise().query(
            "DELETE FROM appointments WHERE appointment_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Appointment deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting appointment:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to delete appointment",
            error: err.message
        });
    }
};

module.exports = {
    getAllAppointments,
    createAppointment,
    updateStatus,
    getDashboardStats,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
};

