const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET ALL SCHEDULES
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.promise().query(
            "SELECT * FROM doctor_schedules WHERE isactive = 1"
        );

        const formatted = rows.map(row => ({
            id: row.schedule_id,
            doctorId: row.doctor_id,
            day: row.day_of_week,
            startTime: row.start_time,
            endTime: row.end_time,
            breakStart: row.break_start,
            breakEnd: row.break_end,
            slotDuration: row.slot_duration,
            maxPatients: row.max_patients,
            isOPD: row.is_opd === 1,
            isIPD: row.is_ipd === 1,
            isActive: row.isactive === 1
        }));

        res.status(200).json({
            success: true,
            message: "Schedules fetched successfully",
            data: formatted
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
            "SELECT * FROM doctor_schedules WHERE schedule_id = ? AND isactive = 1",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found"
            });
        }

        const row = rows[0];

        res.status(200).json({
            success: true,
            message: "Schedule fetched",
            data: {
                id: row.schedule_id,
                doctorId: row.doctor_id,
                day: row.day_of_week,
                startTime: row.start_time,
                endTime: row.end_time,
                breakStart: row.break_start,
                breakEnd: row.break_end,
                slotDuration: row.slot_duration,
                maxPatients: row.max_patients,
                isOPD: row.is_opd === 1,
                isIPD: row.is_ipd === 1,
                isActive: row.isactive === 1
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.use((req, res, next) => {
    if (!['POST', 'PUT'].includes(req.method)) return next();
    const { start_time, end_time, slot_duration, break_start, break_end, day_of_week } = req.body;
    const clock = value => /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(value);
    if (!['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].includes(day_of_week) ||
        !clock(start_time) || !clock(end_time) || start_time >= end_time ||
        !Number.isInteger(Number(slot_duration)) || slot_duration < 1 || slot_duration > 1440 ||
        ((break_start || break_end) && (!clock(break_start) || !clock(break_end) ||
          break_start < start_time || break_start >= break_end || break_end > end_time))) {
        return res.status(400).json({ message: 'Invalid working hours, break or duration' });
    }
    next();
});

// CREATE
router.post("/", async (req, res) => {
    try {
        const {
            doctor_id,
            day_of_week,
            start_time,
            end_time,
            slot_duration,
            break_start,
            break_end,
            max_patients,
            is_opd,
            is_ipd
        } = req.body;

        // basic validation
        if (!doctor_id || !day_of_week || !start_time || !end_time || !slot_duration) {
            return res.status(400).json({
                success: false,
                message: "Required fields missing"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO doctor_schedules 
            (doctor_id, day_of_week, start_time, end_time, slot_duration, break_start, break_end, max_patients, is_opd, is_ipd, isactive)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
                doctor_id,
                day_of_week,
                start_time,
                end_time,
                slot_duration,
                break_start,
                break_end,
                max_patients,
                is_opd,
                is_ipd
            ]
        );

        res.status(201).json({
            success: true,
            message: "Schedule created",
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
            day_of_week,
            start_time,
            end_time,
            slot_duration,
            break_start,
            break_end,
            max_patients,
            is_opd,
            is_ipd
        } = req.body;

        const [result] = await db.promise().query(
            `UPDATE doctor_schedules 
            SET day_of_week=?, start_time=?, end_time=?, slot_duration=?, break_start=?, break_end=?, max_patients=?, is_opd=?, is_ipd=? 
            WHERE schedule_id=?`,
            [
                day_of_week,
                start_time,
                end_time,
                slot_duration,
                break_start,
                break_end,
                max_patients,
                is_opd,
                is_ipd,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Schedule updated"
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// DELETE (SOFT DELETE)
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.promise().query(
            "UPDATE doctor_schedules SET isactive = 0 WHERE schedule_id=?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Schedule deleted"
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;