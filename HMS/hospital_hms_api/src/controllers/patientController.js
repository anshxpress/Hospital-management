const db = require('../config/db');
const { handler, RequestError, validId, transaction } = require('../utils/transaction');

const fields = ['full_name','mobile','email','gender','date_of_birth','age','blood_group',
  'alternate_mobile','address_line1','address_line2','city_id','pincode','marital_status',
  'emergency_contact_name','emergency_contact_phone','emergency_contact_relation','allergies','chronic_diseases'];

function input(body) {
  const source = { ...body, full_name: body.full_name ?? body.name, mobile: body.mobile ?? body.phone };
  const values = {};
  for (const key of fields) {
    if (source[key] === undefined) continue;
    if (source[key] !== null && !['string', 'number'].includes(typeof source[key])) {
      throw new RequestError(400, 'Invalid patient field');
    }
    values[key] = typeof source[key] === 'string' ? source[key].trim() || null : source[key];
  }
  if (('full_name' in values && !values.full_name) || ('mobile' in values && !values.mobile) ||
      (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))) {
    throw new RequestError(400, 'Invalid patient name, mobile or email');
  }
  if (values.full_name) {
    if (typeof values.full_name !== 'string' || values.full_name.length > 150) throw new RequestError(400, 'Invalid patient name');
    values.full_name = values.full_name.replace(/\s+/g, ' ');
  }
  if (values.mobile) {
    const mobile = String(values.mobile).replace(/[\s().-]/g, '');
    if (!/^\+?\d{1,29}$/.test(mobile)) throw new RequestError(400, 'Invalid mobile number');
    values.mobile = mobile;
  }
  if (values.age != null && (!Number.isInteger(Number(values.age)) || Number(values.age) < 0 || Number(values.age) > 150)) {
    throw new RequestError(400, 'Invalid age');
  }
  if (values.city_id != null && !validId(values.city_id)) throw new RequestError(400, 'Invalid city ID');
  if (values.date_of_birth != null) {
    const dob = values.date_of_birth;
    if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || !Number.isFinite(Date.parse(dob)) ||
        new Date(dob).toISOString().slice(0,10) !== dob || Date.parse(dob) > Date.now()) {
      throw new RequestError(400, 'Invalid date of birth');
    }
  }
  return values;
}

function scope(user) {
  if (['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'].includes(user.user_type)) return { sql: '', args: [] };
  return {
    sql: ' AND EXISTS (SELECT 1 FROM patient_access x WHERE x.patient_id = p.patient_id AND x.user_id = ? AND x.user_type = ?)',
    args: [user.user_id, user.user_type]
  };
}

exports.requirePatient = handler(async (req, res, next) => {
  const id = req.params.id ?? req.body.patient_id;
  if (!validId(id)) throw new RequestError(400, 'Invalid patient');
  const access = scope(req.user);
  const [rows] = await db.promise().query('SELECT patient_id FROM patients p WHERE p.patient_id=? AND p.isactive=1' + access.sql, [id, ...access.args]);
  if (!rows.length) throw new RequestError(404, 'Patient not found');
  next();
});

function send(req, res, data, status = 200) {
  if (req.baseUrl === '/patients') return res.status(status).json(data);
  return res.status(status).json({ success: true, status, data });
}

async function list(req, res, single) {
  const access = scope(req.user);
  if (single && !validId(req.params.id)) throw new RequestError(400, 'Invalid patient ID');
  const columns = single && !['ACCOUNTANT', 'INSURANCE'].includes(req.user.user_type)
    ? ['patient_id', ...fields.map(key => key === 'date_of_birth' ? "DATE_FORMAT(date_of_birth,'%Y-%m-%d') AS date_of_birth" : key), 'created_at', 'isactive'] :
    ['patient_id', 'full_name', 'mobile', 'email', 'city_id', 'created_at', 'isactive'];
  const [rows] = await db.promise().query(
    'SELECT ' + columns.join(', ') + ' FROM patients p WHERE p.isactive=1' + access.sql +
    (single ? ' AND p.patient_id=?' : ' ORDER BY p.patient_id DESC'),
    single ? [...access.args, req.params.id] : access.args);
  if (single && !rows.length) throw new RequestError(404, 'Patient not found');
  const result = rows.map(row => ({ ...row, id: row.patient_id, name: row.full_name, phone: row.mobile, user_type: 'PATIENT' }));
  send(req, res, single ? result[0] : result);
}
exports.getAllPatients = handler((req, res) => list(req, res, false));
exports.getPatientById = handler((req, res) => list(req, res, true));

// Serialize identity changes, including two inserts when no matching row exists yet.
// Inactive records are ignored. Missing DOB cannot rule out a match.
async function checkIdentity(conn, values, id = 0) {
  const [guard] = await conn.query('SELECT id FROM patient_registration_guard WHERE id=1 FOR UPDATE');
  if (!guard.length) throw new RequestError(503, 'Patient registration migration required');
  let identity = values;
  if (id) {
    const [rows] = await conn.query(
      "SELECT full_name, mobile, DATE_FORMAT(date_of_birth,'%Y-%m-%d') AS date_of_birth FROM patients WHERE patient_id=? AND isactive=1 FOR UPDATE", [id]);
    if (!rows.length) throw new RequestError(404, 'Active patient not found');
    if (!['full_name','mobile','date_of_birth'].some(k => k in values && values[k] !== rows[0][k])) return;
    identity = { ...rows[0], ...values };
  }
  const dob = identity.date_of_birth ?? null;
  const [existing] = await conn.query(
    `SELECT patient_id FROM patients WHERE isactive=1 AND patient_id<>?
      AND REGEXP_REPLACE(mobile,'[^0-9]','')=?
      AND LOWER(REGEXP_REPLACE(TRIM(full_name),'[[:space:]]+',' '))=LOWER(?)
      AND (date_of_birth IS NULL OR ? IS NULL OR date_of_birth=?) LIMIT 1`,
    [id, String(identity.mobile).replace(/\D/g,''), identity.full_name.trim().replace(/\s+/g,' '), dob, dob]);
  if (existing.length) throw new RequestError(409, 'Possible duplicate patient. Review the existing name, mobile and date of birth before saving.');
}

exports.createPatient = handler(async (req, res) => {
  const values = input(req.body);
  if (!values.full_name || !values.mobile) throw new RequestError(400, 'Name and mobile are required');
  const id = await transaction(async conn => {
    await checkIdentity(conn, values);
    const [result] = await conn.query('INSERT INTO patients SET ?', [{ ...values, isactive: 1, created_by: req.user.user_id }]);
    return result.insertId;
  });
  send(req, res, { id, insertId: id, name: values.full_name, phone: values.mobile, email: values.email }, 201);
});

exports.updatePatient = handler(async (req, res) => {
  const values = input(req.body);
  if (!validId(req.params.id) || !Object.keys(values).length) throw new RequestError(400, 'Invalid patient update');
  const result = await transaction(async conn => {
    await checkIdentity(conn, values, req.params.id);
    const [updated] = await conn.query('UPDATE patients SET ? WHERE patient_id=? AND isactive=1', [values, req.params.id]);
    return updated;
  });
  send(req, res, { affectedRows: result.affectedRows });
});

exports.deletePatient = handler(async (req, res) => {
  if (req.user.user_type !== 'ADMIN') throw new RequestError(403, 'Administrator access required');
  if (!validId(req.params.id)) throw new RequestError(400, 'Invalid patient ID');
  const [result] = await db.promise().query(
    "UPDATE patients SET isactive=0 WHERE patient_id=? AND isactive=1 AND NOT EXISTS (SELECT 1 FROM admissions WHERE patient_id=? AND status='ADMITTED')",
    [req.params.id, req.params.id]);
  if (!result.affectedRows) throw new RequestError(409, 'Patient missing, inactive or currently admitted');
  send(req, res, { affectedRows: result.affectedRows });
});
