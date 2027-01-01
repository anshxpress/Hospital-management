const db = require('../config/db');
const { handler, transaction, RequestError, validId } = require('../utils/transaction');
const { available, doctorId } = require('../utils/slots');

const details = `SELECT CAST(a.appointment_id AS CHAR) AS id, CONCAT('TK-', a.appointment_id) AS token,
  p.patient_id AS patientId, p.full_name AS patientName, d.doctor_id AS doctorId, d.full_name AS doctorName,
  d.specialization AS department, DATE_FORMAT(a.appointment_date, '%Y-%m-%d') AS date,
  TIME_FORMAT(a.appointment_time, '%H:%i') AS time, a.status, a.reason AS notes,
  a.appointment_type AS type, a.appointment_date=CURDATE() AS isToday
  FROM appointments a LEFT JOIN patients p ON p.patient_id=a.patient_id LEFT JOIN doctors d ON d.doctor_id=a.doctor_id`;

const getAllAppointments = handler(async (req, res) => {
  const filter = req.query.range === 'history' ? '<' : req.query.range === 'today' ? '=' : '>=';
  const sort = filter === '<' ? 'DESC' : 'ASC';
  const doctor = req.query.doctor ? doctorId(req.query.doctor) : null;
  const [data] = await db.promise().query(details + ' WHERE a.appointment_date ' + filter +
    ' CURDATE()' + (doctor ? ' AND a.doctor_id=?' : '') + ' ORDER BY a.appointment_date ' + sort + ', a.appointment_time', doctor ? [doctor] : []);
  res.json({ success: true, status: 200, data });
});

const getAppointmentById = handler(async (req, res) => {
  const [[data]] = await db.promise().query(details + ' WHERE a.appointment_id=?', [req.params.id]);
  if (!data) throw new RequestError(404, 'Appointment not found');
  res.json({ success: true, status: 200, data });
});

const getSlots = handler(async (req, res) => {
  const { date, doctor_id, exclude, patient_id } = req.query;
  if (patient_id && !validId(patient_id)) throw new RequestError(400, 'Invalid patient');
  const times = await available(db.promise(), doctorId(doctor_id), date, validId(exclude) ? exclude : 0, patient_id || null);
  const data = [...times.keys()].sort();
  res.json({ success: true, data });
});

function saveAppointment(edit) {
  return handler(async (req, res) => {
    const { id } = req.params;
    const { patient_id, doctor_id, date, time, notes, type = 'General' } = req.body;
    const doctor = doctorId(doctor_id);
    const selfService = ['PATIENT','USER'].includes(req.user.user_type);
    if (selfService && (!['General','Follow-up','Consultation','Routine'].includes(type) ||
        (notes != null && (typeof notes !== 'string' || notes.length>1000)))) {
      throw new RequestError(400,'Choose a routine visit type and a reason of up to 1000 characters');
    }
    if (!validId(patient_id) || (edit && !validId(id)) || typeof time !== 'string' || !/^\d\d:\d\d(:00)?$/.test(time) ||
      !['General','Follow-up','Consultation','Emergency','Routine'].includes(type)) {
      throw new RequestError(400, 'Invalid appointment details');
    }
    const key = await transaction(async conn => {
      // Acquire both locks before the first snapshot read, even for different doctors.
      const [patients] = await conn.query('SELECT patient_id FROM patients WHERE patient_id=? AND isactive=1 FOR UPDATE', [patient_id]);
      if (!patients.length) throw new RequestError(404, selfService ? 'Patient not found' : 'Active patient not found');
      if (selfService) {
        const [links] = await conn.query(
          'SELECT patient_id FROM patient_access WHERE patient_id=? AND user_id=? AND user_type=? FOR UPDATE',
          [patient_id, req.user.user_id, req.user.user_type]);
        if (!links.length) throw new RequestError(404,'Patient not found');
        if (edit) {
          const [visits] = await conn.query(`SELECT appointment_id FROM appointments WHERE appointment_id=? AND patient_id=?
            AND status IN ('Scheduled','Confirmed') AND TIMESTAMP(appointment_date,appointment_time)>NOW() FOR UPDATE`,[id,patient_id]);
          if (!visits.length) throw new RequestError(409,'Only upcoming appointments for this patient can be rescheduled');
        }
      }
      const times = await available(conn, doctor, date, edit ? id : 0, patient_id, true);
      const duration = times.get(time.slice(0,5));
      if (!duration) throw new RequestError(409, 'Doctor or patient is unavailable. Choose another time.');
      const values = { slot_minutes:duration, patient_id, doctor_id: doctor, appointment_date: date, appointment_time: time, appointment_type: type, reason: notes || null };
      if (edit) {
        if (selfService) values.status = 'Scheduled';
        const [result] = await conn.query("UPDATE appointments SET ? WHERE appointment_id=? AND status IN ('Scheduled','Confirmed')", [values, id]);
        if (!result.affectedRows) throw new RequestError(409, 'Appointment cannot be rescheduled');
        return id;
      }
      const [result] = await conn.query('INSERT INTO appointments SET ?', [{ ...values, status: 'Scheduled' }]);
      return result.insertId;
    });
    res.status(edit ? 200 : 201).json({ success: true, data: { id: String(key), token: 'TK-' + key } });
  });
}
const createAppointment = saveAppointment(false);
const updateAppointment = saveAppointment(true);

const transitions = {
  Confirmed: ['Scheduled'],
  'Checked In': ['Scheduled','Confirmed'],
  Waiting: ['Checked In'],
  Completed: ['Waiting','Checked In'],
  Cancelled: ['Scheduled','Confirmed','Waiting','Checked In'],
  'No Show': ['Scheduled','Confirmed']
};
const updateStatus = handler(async (req, res) => {
  const status = req.method === 'DELETE' ? 'Cancelled' : req.body.status;
  if (!Object.hasOwn(transitions,status)) throw new RequestError(400, 'Invalid status');
  const today = ['Checked In', 'Waiting', 'Completed'].includes(status);
  const [result] = await db.promise().query(
    'UPDATE appointments SET status=? WHERE appointment_id=? AND status IN (?)' +
    (['Cancelled','Completed','No Show'].includes(status) ?
      ' AND NOT EXISTS (SELECT 1 FROM consultations c WHERE c.appointment_id=appointments.appointment_id)' : '') +
    (today ? ' AND appointment_date=CURDATE()' : status === 'No Show' ? ' AND appointment_date<=CURDATE()' : ''),
    [status, req.params.id, transitions[status]]);
  if (!result.affectedRows) throw new RequestError(409, 'Appointment status or date does not allow this change');
  res.json({ success: true, message: 'Appointment updated' });
});

// Get Dashboard Stats for Receptionist
const getDashboardStats = async (req, res) => {
    try {
        const [stats] = await db.promise().query(`
            SELECT 
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE()) as todayAppointments,
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE() AND status = 'Checked In') as checkedIn,
                (SELECT COUNT(*) FROM appointments WHERE DATE(appointment_date) = CURDATE() AND status = 'Waiting') as waiting,
                (SELECT COUNT(*) FROM patients WHERE DATE(created_at) = CURDATE()) as newPatients,
                (SELECT COUNT(*) FROM patients WHERE isactive=1) as totalPatients,
                (SELECT COUNT(*) FROM doctors WHERE isactive=1 AND is_deleted=0) as totalDoctors,
                (SELECT COALESCE(SUM(net_amount), 0) FROM billing WHERE isactive=1 AND payment_status='Paid') as totalRevenue
        `);

        if (req.user.user_type === 'RECEPTIONIST') {
            const { todayAppointments, checkedIn, waiting, newPatients } = stats[0];
            return res.json({ success: true, data: { todayAppointments, checkedIn, waiting, newPatients } });
        }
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

module.exports = { getAllAppointments, getAppointmentById, getSlots, getDashboardStats, createAppointment, updateAppointment, updateStatus, deleteAppointment: updateStatus };
