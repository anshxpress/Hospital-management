const router = require('express').Router();
const { handler, transaction, RequestError, validId } = require('../utils/transaction');

function check(condition, message, status = 400) {
  if (!condition) throw new RequestError(status, message);
}
function id(value) {
  check(validId(value), 'Invalid record number');
  return Number(value);
}
function field(value, limit = 4000, required = true) {
  if (value == null && !required) return '';
  check(typeof value === 'string' && value.length <= limit && (!required || value.trim()), 'Check required fields and their lengths');
  return value.trim();
}
function date(value) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0,10) === value, 'Invalid date');
  return value;
}

const profile = `SELECT d.doctor_id,d.full_name,d.specialization,d.license_number,d.qualification,
  COALESCE(pref.visit_filter,'Today') AS visit_filter, DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today
  FROM doctor_accounts m JOIN doctors d USING(doctor_id)
  JOIN users u ON u.user_id=m.user_id AND u.isactive=1 AND u.user_type='DOCTOR'
  LEFT JOIN doctor_preferences pref ON pref.user_id=m.user_id
  WHERE m.user_id=? AND d.isactive=1 AND d.is_deleted=0`;

// Resolve the signed-in identity on the same connection as the clinical work.
// Writes serialize with account relinking, patient revocation and visit transitions.
function route(method,path,roles,work) {
  router[method](path,handler(async (req,res) => {
    const {user_id:uid,user_type:role} = req.user;
    check(roles.includes(role),'Access denied',403);
    const data = await transaction(async conn => {
      const query = async (sql,args=[]) => (await conn.query(sql,args))[0];
      const one = async (sql,args=[]) => (await query(sql,args))[0];
      const lock = method === 'get' ? '' : ' FOR UPDATE';
      const doctor = role === 'DOCTOR' ? await one(profile+lock,[uid]) : null;
      if (role === 'DOCTOR' && path !== '/profile') check(doctor,'Ask an administrator to link your active doctor profile.',409);
      return work({query,one,lock,uid,role,doctor,body:req.body,params:req.params,filters:req.query});
    });
    if (Buffer.isBuffer(data)) return res.set('X-Content-Type-Options','nosniff').attachment('report-'+req.params.id+'.pdf').send(data);
    res.json({success:true,data:data ?? null});
  }));
}
const admin = ['ADMIN'], clinicians = ['DOCTOR'], patients = ['PATIENT','USER'];
const both = ['ADMIN','DOCTOR'];

route('get','/accounts/:id',admin,({one,params}) =>
  one('SELECT doctor_id FROM doctor_accounts WHERE user_id=?',[id(params.id)]));
route('put','/accounts/:id',admin,async ({one,query,params,body,uid}) => {
  const user = id(params.id);
  check(await one("SELECT user_id FROM users WHERE user_id=? AND user_type='DOCTOR' AND isactive=1 FOR UPDATE",[user]),'Doctor account unavailable',404);
  const current = await one('SELECT doctor_id FROM doctor_accounts WHERE user_id=? FOR UPDATE',[user]);
  const next = body.doctor_id === null ? null : id(body.doctor_id);
  if ((current?.doctor_id ?? null) === next) return current;
  if (current) {
    await query('DELETE FROM doctor_accounts WHERE user_id=?',[user]);
    await query("DELETE FROM patient_access WHERE user_id=? AND user_type='DOCTOR'",[user]);
    await query('UPDATE refresh_tokens SET is_revoked=1 WHERE user_id=?',[user]);
  }
  if (next) {
    check(await one('SELECT doctor_id FROM doctors WHERE doctor_id=? AND isactive=1 AND is_deleted=0 FOR UPDATE',[next]),'Inactive doctor',409);
    check(!await one('SELECT user_id FROM doctor_accounts WHERE doctor_id=?',[next]),'Doctor already linked to another account',409);
    await query('INSERT INTO doctor_accounts(user_id,doctor_id,linked_by) VALUES (?,?,?)',[user,next,uid]);
  }
  return {doctor_id:next};
});
route('get','/profile',clinicians,({doctor})=>doctor);
route('put','/preferences',clinicians,async ({query,uid,body})=>{
  check(['Today','Upcoming','All'].includes(body.visit_filter),'Unknown visit filter');
  await query('INSERT INTO doctor_preferences(user_id,visit_filter) VALUES (?,?) ON DUPLICATE KEY UPDATE visit_filter=?',
    [uid,body.visit_filter,body.visit_filter]);
});
route('get','/schedule',clinicians,({query,doctor})=>query(
  `SELECT schedule_id,day_of_week,start_time,end_time,slot_duration,break_start,break_end,max_patients,is_opd,is_ipd
   FROM doctor_schedules WHERE doctor_id=? AND isactive=1
   ORDER BY FIELD(day_of_week,'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'),start_time`,[doctor.doctor_id]));

const access = ` JOIN patients p ON p.patient_id=a.patient_id AND p.isactive=1
  JOIN patient_access x ON x.patient_id=p.patient_id AND x.user_id=? AND x.user_type='DOCTOR' `;
const visitFields = `a.appointment_id,a.patient_id,a.doctor_id,p.full_name AS patient,
  DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS date,TIME_FORMAT(a.appointment_time,'%H:%i') AS time,
  a.status,a.reason,a.appointment_type AS type,a.appointment_date=CURDATE() AS today`;
const noteFields = `c.version,c.complaint,c.findings,c.diagnosis,c.plan,c.medicines,c.started_at,c.signed_at,
  DATE_FORMAT(c.follow_up,'%Y-%m-%d') AS follow_up,c.signed_name,c.registration,c.withdrawn_at,c.withdrawal_reason`;
function parseNote(row) {
  if (typeof row.medicines === 'string') row.medicines = JSON.parse(row.medicines);
  return row;
}
async function visit({uid,doctor,one,lock,params}) {
  const data = await one(`SELECT ${visitFields},${noteFields},p.allergies,p.chronic_diseases,p.gender,p.blood_group,
    DATE_FORMAT(p.date_of_birth,'%Y-%m-%d') AS dob FROM appointments a ${access}
    LEFT JOIN consultations c USING(appointment_id) WHERE a.doctor_id=? AND a.appointment_id=?`+lock,
    [uid,doctor.doctor_id,id(params.id)]);
  check(data,'Appointment unavailable',404);
  return parseNote(data);
}
route('get','/visits',clinicians,({query,uid,doctor})=>query(
  `SELECT ${visitFields},c.version,c.signed_at FROM appointments a ${access}
   LEFT JOIN consultations c USING(appointment_id) WHERE a.doctor_id=?
   ORDER BY a.appointment_date,a.appointment_time`,[uid,doctor.doctor_id]));
route('get','/visits/:id',clinicians,visit);

function medication(item) {
  check(item && typeof item === 'object','Invalid prescription item');
  const units=item.units==null || item.units==='' ? null : item.units;
  check(units===null || (validId(units) && Number(units)<=2147483647),'Supply quantity must be a positive whole number');
  return {...(units===null?{}:{units:String(units)}),medicine:field(item.medicine,150),dose:field(item.dose,100),route:field(item.route,80),
    frequency:field(item.frequency,120),duration:field(item.duration,100),instructions:field(item.instructions,500,false)};
}
function editable(row) {
  check(!row.signed_at && ['Checked In','Waiting'].includes(row.status) && (row.today || row.version),
    'Start with a checked-in visit today or resume an existing draft.',409);
}
route('put','/visits/:id',clinicians,async ctx=>{
  const row = await visit(ctx);
  editable(row);
  const {body,query,uid,doctor} = ctx;
  check(body.version === (row.version || 0),'This consultation changed. Reload before saving.',409);
  check(typeof body.sign === 'boolean' && Array.isArray(body.items) && body.items.length<=30,'Invalid consultation');
  const items = body.items.map(medication);
  const values = {
    complaint:field(body.complaint,4000,body.sign),findings:field(body.findings,6000,false),
    diagnosis:field(body.diagnosis,4000,body.sign),plan:field(body.plan,6000,body.sign),
    follow_up:body.follow_up ? date(body.follow_up) : null,medicines:JSON.stringify(items),
    version:body.version+1
  };
  check(!values.follow_up || values.follow_up>=row.date,'Follow-up cannot precede the appointment');
  if (body.sign) {
    check(doctor.license_number && !/^LIC-\d{13}-\d+$/i.test(doctor.license_number),'Confirm the doctor registration with an administrator before signing.',409);
    values.signed_name = doctor.full_name;
    values.registration = doctor.license_number;
  }
  if (row.version) await query('UPDATE consultations SET ? WHERE appointment_id=?',[values,row.appointment_id]);
  else await query('INSERT INTO consultations SET ?',[{...values,appointment_id:row.appointment_id,author_id:uid}]);
  if (body.sign) {
    await query('UPDATE consultations SET signed_at=NOW(),author_id=? WHERE appointment_id=?',[uid,row.appointment_id]);
    await query("UPDATE appointments SET status='Completed' WHERE appointment_id=?",[row.appointment_id]);
  }
  return {version:values.version,signed:body.sign};
});
route('post','/visits/:id/addenda',clinicians,async ctx=>{
  const row = await visit(ctx);
  check(row.signed_at,'Only signed records accept addenda',409);
  await ctx.query('INSERT INTO clinical_addenda(appointment_id,author_id,note) VALUES (?,?,?)',
    [row.appointment_id,ctx.uid,field(ctx.body.note)]);
});
route('post','/visits/:id/withdraw',clinicians,async ctx=>{
  const row = await visit(ctx);
  check(row.signed_at && row.medicines.length && !row.withdrawn_at,'No active prescription',409);
  await ctx.query('UPDATE consultations SET withdrawn_at=NOW(),withdrawn_by=?,withdrawal_reason=? WHERE appointment_id=?',
    [ctx.uid,field(ctx.body.reason,500),row.appointment_id]);
});

route('get','/records',clinicians,async ({query,uid,doctor,filters})=>{
  const patient = filters.patient ? id(filters.patient) : null;
  const args = [uid,patient,patient];
  const rows = await query(`SELECT ${visitFields},${noteFields},a.doctor_id=? AS own,
    DATE_FORMAT(p.date_of_birth,'%Y-%m-%d') AS dob FROM appointments a ${access}
    JOIN consultations c USING(appointment_id) WHERE c.signed_at IS NOT NULL AND (? IS NULL OR a.patient_id=?)
    ORDER BY c.signed_at DESC`,[doctor.doctor_id,...args]);
  const notes = await query(`SELECT n.appointment_id,n.note,n.created_at FROM appointments a ${access}
    JOIN clinical_addenda n USING(appointment_id) WHERE (? IS NULL OR a.patient_id=?) ORDER BY n.id`,args);
  return rows.map(row=>({...parseNote(row),addenda:notes.filter(n=>n.appointment_id===row.appointment_id)}));
});

route('post','/visits/:id/orders',clinicians,async ctx=>{
  const row = await visit(ctx);
  editable(row);
  check(row.version,'Save a consultation draft first',409);
  const testname = field(ctx.body.testname,150);
  const category = field(ctx.body.testcategory,150);
  const priority = ctx.body.priority;
  check(['Normal','Urgent'].includes(priority),'Invalid priority');
  const duplicate = await ctx.one(`SELECT l.testid FROM clinical_orders o JOIN labtest l USING(testid)
    WHERE o.appointment_id=? AND l.testname=? AND l.testcategory=? AND l.isactive=1 AND l.teststatus IN (0,1)`,
    [row.appointment_id,testname,category]);
  check(!duplicate,'This test is already pending',409);
  const test = await ctx.query(`INSERT INTO labtest
    (patient_id,patientname,testname,testcategory,referredby,priority,testdate,testtime,teststatus,isactive)
    VALUES (?,?,?,?,?,?,CURDATE(),CURTIME(),0,1)`,[row.patient_id,row.patient,testname,category,ctx.doctor.full_name,priority]);
  await ctx.query('INSERT INTO clinical_orders(testid,appointment_id,ordered_by) VALUES (?,?,?)',
    [test.insertId,row.appointment_id,ctx.uid]);
  return {testid:test.insertId};
});
const orderFrom = ` FROM clinical_orders o JOIN appointments a USING(appointment_id) ${access}
  JOIN labtest l ON l.testid=o.testid AND l.patient_id=a.patient_id `;
route('get','/orders',clinicians,({query,uid,doctor,filters})=>{
  const patient = filters.patient ? id(filters.patient) : null;
  return query(`SELECT l.testid,l.testname,l.testcategory,l.priority,l.teststatus,l.performedby,
    l.reportlink,DATE_FORMAT(l.testdate,'%Y-%m-%d') AS ordered,DATE_FORMAT(l.reportdate,'%Y-%m-%d') AS reported,
    o.appointment_id,o.reviewed_at,p.patient_id,p.full_name AS patient ${orderFrom}
    WHERE a.doctor_id=? AND (? IS NULL OR a.patient_id=?) ORDER BY l.testid DESC`,[uid,doctor.doctor_id,patient,patient]);
});
route('get','/reports/:id',clinicians,async ({uid,doctor,params,one})=>{
  const file = await one(`SELECT r.document ${orderFrom} JOIN lab_reports r ON r.testid=l.testid
    WHERE a.doctor_id=? AND l.testid=? AND l.teststatus=2 AND l.isactive=1`,[uid,doctor.doctor_id,id(params.id)]);
  check(file,'Report unavailable',404);
  return file.document;
});
route('put','/orders/:id/review',clinicians,async ({uid,doctor,params,one,query})=>{
  const row = await one(`SELECT l.testid ${orderFrom} WHERE a.doctor_id=? AND l.testid=?
    AND l.teststatus=2 AND l.isactive=1 AND o.reviewed_at IS NULL FOR UPDATE`,[uid,doctor.doctor_id,id(params.id)]);
  check(row,'No result awaiting review',409);
  await query('UPDATE clinical_orders SET reviewed_at=NOW(),reviewed_by=? WHERE testid=?',[uid,row.testid]);
});

route('get','/leaves',both,({doctor,query})=>query(
  `SELECT l.id,d.full_name AS doctor,l.reason,l.status,DATE_FORMAT(l.start_date,'%Y-%m-%d') AS start_date,
    DATE_FORMAT(l.end_date,'%Y-%m-%d') AS end_date FROM doctor_leave l JOIN doctors d USING(doctor_id)
    WHERE (? IS NULL OR l.doctor_id=?) ORDER BY l.id DESC`,[doctor?.doctor_id ?? null,doctor?.doctor_id ?? null]));
route('post','/leaves',clinicians,async ({doctor,uid,body,one,query})=>{
  const start = date(body.start_date), end = date(body.end_date);
  check(start>=doctor.today && end>=start,'Select a valid current or future leave period');
  const conflict = await one(`SELECT id FROM doctor_leave WHERE doctor_id=? AND status IN ('Pending','Approved')
    AND start_date<=? AND end_date>=?`,[doctor.doctor_id,end,start]);
  check(!conflict,'Leave dates overlap',409);
  await query('INSERT INTO doctor_leave(doctor_id,requested_by,start_date,end_date,reason) VALUES (?,?,?,?,?)',
    [doctor.doctor_id,uid,start,end,field(body.reason,500)]);
});
route('put','/leaves/:id',both,async ({doctor,uid,params,body,one,query})=>{
  const status = body.status;
  check(doctor ? status==='Cancelled' : ['Approved','Declined','Cancelled'].includes(status),'Invalid leave decision',403);
  const leave = await one(`SELECT * FROM doctor_leave WHERE id=? AND (? IS NULL OR doctor_id=?) FOR UPDATE`,
    [id(params.id),doctor?.doctor_id ?? null,doctor?.doctor_id ?? null]);
  check(leave && (leave.status==='Pending' || (!doctor && status==='Cancelled' && leave.status==='Approved')),'Leave unavailable',409);
  if (status==='Approved') {
    await one('SELECT doctor_id FROM doctors WHERE doctor_id=? FOR UPDATE',[leave.doctor_id]);
    const booked = await one(`SELECT a.appointment_id FROM appointments a JOIN doctor_leave l USING(doctor_id)
      WHERE l.id=? AND a.appointment_date BETWEEN l.start_date AND l.end_date
      AND a.status IN ('Scheduled','Confirmed','Checked In','Waiting') LIMIT 1 FOR UPDATE`,[leave.id]);
    check(!booked,'Reschedule active appointments before approval',409);
  }
  await query('UPDATE doctor_leave SET status=?,decided_by=? WHERE id=?',[status,uid,leave.id]);
});

const eligible = ` FROM appointments a JOIN patient_access x USING(patient_id) JOIN patients p USING(patient_id)
  JOIN doctors d ON d.doctor_id=a.doctor_id WHERE x.user_id=? AND x.user_type=? AND p.isactive=1
  AND a.status='Completed' AND NOT EXISTS (SELECT 1 FROM visit_reviews r WHERE r.appointment_id=a.appointment_id)`;
route('get','/feedback',patients,({query,uid,role})=>query(
  `SELECT a.appointment_id,p.full_name AS patient,d.full_name AS doctor,DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS date
   ${eligible} ORDER BY a.appointment_date DESC LIMIT 20`,[uid,role]));
route('post','/feedback/:id',patients,async ({one,query,uid,role,body,params})=>{
  const key = id(params.id);
  check(Number.isInteger(body.rating) && body.rating>=1 && body.rating<=5,'Choose a rating');
  check(await one('SELECT a.appointment_id'+eligible+' AND a.appointment_id=? FOR UPDATE',[uid,role,key]),'Visit unavailable',409);
  await query('INSERT INTO visit_reviews(appointment_id,user_id,rating,feedback) VALUES (?,?,?,?)',
    [key,uid,body.rating,field(body.feedback,1000,false)]);
});
route('get','/reviews',clinicians,({query,doctor})=>query(
  `SELECT rating,feedback,DATE_FORMAT(r.created_at,'%Y-%m-%d') AS date FROM visit_reviews r
   JOIN appointments a USING(appointment_id) WHERE a.doctor_id=? ORDER BY r.created_at DESC`,[doctor.doctor_id]));

module.exports = router;
