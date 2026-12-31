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

const { transaction, handler, RequestError, validId } = require('../utils/transaction');
const { doctorId } = require('../utils/slots');

function hours(body) {
    const { start_time, end_time, slot_duration, day_of_week, max_patients } = body;
    const { break_start, break_end } = body;
    const clock = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(value);
    const minutes = value => Number(value.slice(0,2))*60 + Number(value.slice(3,5));
    if (!['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].includes(day_of_week) ||
        !clock(start_time) || !clock(end_time) || !validId(slot_duration) ||
        minutes(end_time)-minutes(start_time) < Number(slot_duration) ||
        (max_patients != null && (!Number.isInteger(Number(max_patients)) || max_patients < 0 || max_patients > 1440)) ||
        ((break_start || break_end) && (!clock(break_start) || !clock(break_end) ||
          minutes(break_start) < minutes(start_time) || minutes(break_start) >= minutes(break_end) ||
          minutes(break_end) > minutes(end_time)))) {
        throw new RequestError(400,'Invalid working hours, break or duration');
    }
    const flags = [body.is_opd ?? 1, body.is_ipd ?? 0];
    if (flags.some(value => ![0,1,'0','1',true,false].includes(value)) || !flags.some(value=>Number(value)===1)) {
        throw new RequestError(400,'Select outpatient or inpatient hours');
    }
    return { day_of_week, start_time, end_time, slot_duration, max_patients:max_patients || null,
        break_start:break_start || null, break_end:break_end || null,
        is_opd:Number(body.is_opd ?? 1) === 1 ? 1 : 0, is_ipd:Number(body.is_ipd) === 1 ? 1 : 0 };
}

const change = handler(async (req,res) => {
    const create = req.method === 'POST';
    const remove = req.method === 'DELETE';
    const id = req.params.id || 0;
    if (!create && !validId(id)) throw new RequestError(400,'Invalid schedule');
    const values = remove ? null : hours(req.body);
    const saved = await transaction(async conn => {
        // All changes for a doctor serialize with booking and other schedule writes.
        let doctor;
        if (create) doctor = doctorId(req.body.doctor_id);
        else {
            const [[row]] = await conn.query('SELECT doctor_id FROM doctor_schedules WHERE schedule_id=? AND isactive=1 FOR UPDATE',[id]);
            if (!row) throw new RequestError(404,'Schedule not found');
            doctor = row.doctor_id;
        }
        if (req.user.user_type==='DOCTOR') {
            const [[linked]] = await conn.query('SELECT doctor_id FROM doctor_accounts WHERE user_id=? AND doctor_id=? FOR UPDATE',[req.user.user_id,doctor]);
            if (!linked || (values && (!values.is_opd || values.is_ipd))) throw new RequestError(403,'Only your own outpatient hours can be changed');
            if (!create) {
                const [[own]] = await conn.query('SELECT schedule_id FROM doctor_schedules WHERE schedule_id=? AND is_opd=1 AND is_ipd=0',[id]);
                if (!own) throw new RequestError(403,'Contact administration to change inpatient hours');
            }
        }
        const [[exists]] = await conn.query('SELECT doctor_id FROM doctors WHERE doctor_id=? AND isactive=1 AND is_deleted=0 FOR UPDATE',[doctor]);
        if (!exists) throw new RequestError(404,'Doctor not found');
        if (remove) {
            await conn.query('UPDATE doctor_schedules SET isactive=0 WHERE schedule_id=?',[id]);
            return id;
        }
        const [overlap] = await conn.query(
            `SELECT schedule_id FROM doctor_schedules WHERE doctor_id=? AND isactive=1 AND schedule_id<>?
             AND day_of_week=? AND start_time<? AND end_time>? LIMIT 1`,
            [doctor,id,values.day_of_week,values.end_time,values.start_time]);
        if (overlap.length) throw new RequestError(409,'These hours overlap an existing schedule for this doctor.');
        if (create) {
            const [result] = await conn.query('INSERT INTO doctor_schedules SET ?', [{...values,doctor_id:doctor,isactive:1}]);
            return result.insertId;
        }
        await conn.query('UPDATE doctor_schedules SET ? WHERE schedule_id=?',[values,id]);
        return id;
    });
    res.status(create ? 201 : 200).json({success:true,id:saved,data:{id:saved}});
});
router.post('/',change);
router.put('/:id',change);
router.delete('/:id',change);

module.exports = router;