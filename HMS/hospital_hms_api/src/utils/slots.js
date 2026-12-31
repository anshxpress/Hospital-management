const { RequestError, validId } = require('./transaction');

function doctorId(value) {
  const id = Number(String(value).replace(/^DOC-/i, ''));
  if (!validId(id)) throw new RequestError(400, 'Invalid doctor');
  return id;
}

const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const format = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

function slots(schedules, bookings, earliest) {
  const free = new Set();
  const occupied = bookings.map(row => minutes(row.time));
  for (const s of schedules) {
    const start = minutes(s.start_time);
    const end = minutes(s.end_time);
    const step = Number(s.slot_duration);
    if (!Number.isInteger(step) || step < 1 || end > 1440) continue;
    if (s.max_patients > 0 && occupied.filter(n => n >= start && n < end).length >= s.max_patients) continue;
    for (let t = start; t + step <= end; t += step) {
      if (s.break_start && s.break_end && t < minutes(s.break_end) && t + step > minutes(s.break_start)) continue;
      if (occupied.some(n => Math.abs(t - n) < step) || format(t) < earliest) continue;
      free.add(format(t));
    }
  }
  return [...free].sort();
}

async function available(conn, doctor, date, exclude = 0, lock = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) throw new RequestError(400, 'Invalid appointment date');
  const [[row]] = await conn.query(
    `SELECT DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today, TIME_FORMAT(NOW(),'%H:%i') AS nowTime
     FROM doctors WHERE doctor_id=? AND isactive=1 AND is_deleted=0 AND is_opd_available=1` + (lock ? ' FOR UPDATE' : ''), [doctor]);
  if (!row || row.today > date) return [];
  const [schedules] = await conn.query(
    `SELECT start_time,end_time,slot_duration,break_start,break_end,max_patients FROM doctor_schedules
     WHERE doctor_id=? AND is_opd=1 AND isactive=1 AND LOWER(day_of_week)=LOWER(DAYNAME(?))`, [doctor,date]);
  const [bookings] = await conn.query(
    `SELECT appointment_time AS time FROM appointments WHERE doctor_id=? AND appointment_date=?
     AND status <> 'Cancelled' AND appointment_id<>?` + (lock ? ' FOR UPDATE' : ''), [doctor,date,exclude]);
  return slots(schedules, bookings, row.today === date ? row.nowTime : '00:00');
}

module.exports = { doctorId, available, slots };
