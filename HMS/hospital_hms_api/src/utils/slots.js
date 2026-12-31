const { RequestError, validId } = require('./transaction');

function doctorId(value) {
  const id = Number(String(value).replace(/^DOC-/i, ''));
  if (!validId(id)) throw new RequestError(400, 'Invalid doctor');
  return id;
}

const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const format = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

function openings(schedules, bookings, earliest) {
  const free = new Map();
  const occupied = bookings.map(row => ({ start:minutes(row.time), duration:Number(row.duration), doctor:row.sameDoctor !== 0 }));
  for (const s of schedules) {
    const start = minutes(s.start_time);
    const end = minutes(s.end_time);
    const step = Number(s.slot_duration);
    if (!Number.isInteger(step) || step < 1 || end > 1440) continue;
    if (s.max_patients > 0 && occupied.filter(n => n.doctor && n.start >= start && n.start < end).length >= s.max_patients) continue;
    for (let t = start; t + step <= end; t += step) {
      if (s.break_start && s.break_end && t < minutes(s.break_end) && t + step > minutes(s.break_start)) continue;
      if (occupied.some(n => t < n.start + (n.duration || step) && t + step > n.start) || format(t) < earliest) continue;
      free.set(format(t), step);
    }
  }
  return free;
}

function slots(...args) {
  return [...openings(...args).keys()].sort();
}

async function available(conn, doctor, date, exclude = 0, patient = null, lock = false) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) throw new RequestError(400, 'Invalid appointment date');
  const [[row]] = await conn.query(
    `SELECT DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today, TIME_FORMAT(NOW(),'%H:%i') AS nowTime
     FROM doctors WHERE doctor_id=? AND isactive=1 AND is_deleted=0 AND is_opd_available=1` + (lock ? ' FOR UPDATE' : ''), [doctor]);
  if (!row || row.today > date) return new Map();
  const [leave] = await conn.query("SELECT id FROM doctor_leave WHERE doctor_id=? AND status='Approved' AND ? BETWEEN start_date AND end_date",[doctor,date]);
  if (leave.length) return new Map();
  const [schedules] = await conn.query(
    `SELECT start_time,end_time,slot_duration,break_start,break_end,max_patients FROM doctor_schedules
     WHERE doctor_id=? AND is_opd=1 AND isactive=1 AND LOWER(day_of_week)=LOWER(DAYNAME(?))`, [doctor,date]);
  const [bookings] = await conn.query(
    `SELECT a.appointment_time AS time, a.doctor_id=? AS sameDoctor,
        COALESCE(a.slot_minutes, (SELECT MAX(s.slot_duration) FROM doctor_schedules s
          WHERE s.doctor_id=a.doctor_id AND s.is_opd=1 AND s.day_of_week=DAYNAME(a.appointment_date)
          AND a.appointment_time>=s.start_time AND a.appointment_time<s.end_time), 15) AS duration
     FROM appointments a WHERE (a.doctor_id=? OR a.patient_id=?) AND a.appointment_date=?
     AND a.status NOT IN ('Cancelled','No Show') AND a.appointment_id<>?`, [doctor,doctor,patient,date,exclude]);
  return openings(schedules, bookings, row.today === date ? row.nowTime : '00:00');
}

module.exports = { doctorId, available, slots };
