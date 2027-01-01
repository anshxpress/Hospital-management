const router = require('express').Router();
const { transaction, handler, RequestError, validId, money } = require('../utils/transaction');
const { entryBalance, cents } = require('../utils/billing');
const { available, doctorId } = require('../utils/slots');
const appointments = require('../controllers/appointmentController');

router.use((req,res,next) => {
  if (!['PATIENT','USER'].includes(req.user.user_type)) return res.status(403).json({message:'Patient account required'});
  next();
});

function check(condition, message, status=400) {
  if (!condition) throw new RequestError(status,message);
}
function id(n) {
  check(validId(n),'Invalid record number');
  return Number(n);
}

// Resolve the user's links on every request, including PDF downloads and payment submissions.
const links = ` FROM patient_access x JOIN patients p ON p.patient_id=x.patient_id AND p.isactive=1
  WHERE x.user_id=? AND x.user_type=?`;
function route(method,path,work) {
  router[method](path,handler(async (req,res)=>{
    const { user_id:uid, user_type:role } = req.user;
    const data=await transaction(async conn=>{
      const query=async (sql,args=[]) => (await conn.query(sql,args))[0];
      const one=async (sql,args=[]) => (await query(sql,args))[0];
      const patient= req.params.patient ? id(req.params.patient) : null;
      if (patient) {
        const lock = method==='get' ? '' : ' FOR UPDATE';
        check(await one('SELECT p.patient_id'+links+' AND p.patient_id=?'+lock,[uid,role,patient]),
          'Patient record unavailable',404);
      }
      return work({conn,query,one,uid,role,patient,params:req.params,body:req.body,filters:req.query});
    });
    if (Buffer.isBuffer(data)) return res.set('X-Content-Type-Options','nosniff').attachment('report-'+req.params.id+'.pdf').send(data);
    res.json({success:true,data:data ?? null});
  }));
}

route('get','/profiles',async ({query,one,uid,role})=>{
  const profiles=await query("SELECT p.patient_id,p.full_name,DATE_FORMAT(p.date_of_birth,'%Y-%m-%d') AS dob"+links+' ORDER BY p.patient_id',[uid,role]);
  const preferences=await one(`SELECT DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today,u.email,u.full_name,
    s.default_patient_id, COALESCE(s.appointment_reminders,1) AS reminders
    FROM users u LEFT JOIN patient_preferences s USING(user_id) WHERE u.user_id=?`,[uid]);
  if (!profiles.some(p=>p.patient_id===preferences.default_patient_id)) preferences.default_patient_id=null;
  return {...preferences,profiles};
});
route('put','/:patient/preferences',async ({query,uid,patient,body})=>{
  check(typeof body.reminders==='boolean','Choose a reminder preference');
  const flag=Number(body.reminders);
  await query(`INSERT INTO patient_preferences(user_id,default_patient_id,appointment_reminders)
    VALUES (?,?,?) ON DUPLICATE KEY UPDATE default_patient_id=?,appointment_reminders=?`,[uid,patient,flag,patient,flag]);
});

route('get','/:patient/doctors',({query,patient})=>query(
  `SELECT d.doctor_id,d.full_name,d.specialization,d.qualification,dept.department_name,d.is_opd_available,
    EXISTS(SELECT 1 FROM appointments a WHERE a.patient_id=? AND a.doctor_id=d.doctor_id AND a.status<>'Cancelled') AS known
    FROM doctors d LEFT JOIN departments dept USING(department_id)
    WHERE d.isactive=1 AND d.is_deleted=0 HAVING known=1 OR is_opd_available=1 ORDER BY known DESC,d.full_name`,[patient]));
route('get','/:patient/visits',({query,patient})=>query(
  `SELECT a.appointment_id,a.doctor_id,d.full_name AS doctor,a.status,a.appointment_type AS type,a.reason,
    DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS date,TIME_FORMAT(a.appointment_time,'%H:%i') AS time,
    TIMESTAMP(a.appointment_date,a.appointment_time)>NOW() AND a.status IN ('Scheduled','Confirmed') AS editable
    FROM appointments a JOIN doctors d USING(doctor_id) WHERE a.patient_id=?
    ORDER BY editable DESC,CASE WHEN editable THEN TIMESTAMP(a.appointment_date,a.appointment_time) END,
      a.appointment_date DESC,a.appointment_time DESC`,[patient]));
route('get','/:patient/slots',async ({conn,patient,one,filters})=>{
  const exclude=filters.exclude ? id(filters.exclude) : 0;
  if (exclude) check(await one("SELECT appointment_id FROM appointments WHERE appointment_id=? AND patient_id=? AND status IN ('Scheduled','Confirmed')",[exclude,patient]),'Visit unavailable',404);
  const times=await available(conn,doctorId(filters.doctor),filters.date,exclude,patient);
  return [...times.keys()].sort();
});
// Both booking paths share the staff slot locks, plus a patient link check inside the transaction.
router.post('/visits',appointments.createAppointment);
router.put('/visits/:id',appointments.updateAppointment);
route('delete','/:patient/visits/:id',async ({query,params,patient})=>{
  const result=await query(`UPDATE appointments SET status='Cancelled' WHERE appointment_id=? AND patient_id=?
    AND status IN ('Scheduled','Confirmed') AND TIMESTAMP(appointment_date,appointment_time)>NOW()`,[id(params.id),patient]);
  check(result.affectedRows,'Only upcoming visits can be cancelled',409);
});

route('get','/:patient/records',async ({query,patient})=>{
  const rows=await query(`SELECT c.appointment_id,DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS date,c.signed_name,c.registration,
    c.complaint,c.findings,c.diagnosis,c.plan,DATE_FORMAT(c.follow_up,'%Y-%m-%d') AS follow_up,
    c.medicines,c.withdrawn_at,c.withdrawal_reason FROM consultations c JOIN appointments a USING(appointment_id)
    WHERE a.patient_id=? AND c.signed_at IS NOT NULL AND a.status='Completed' ORDER BY c.signed_at DESC`,[patient]);
  const notes=await query(`SELECT n.appointment_id,n.note,n.created_at FROM clinical_addenda n JOIN appointments a USING(appointment_id)
    WHERE a.patient_id=? ORDER BY n.id`,[patient]);
  return rows.map(r=>({...r,medicines:typeof r.medicines==='string' ? JSON.parse(r.medicines) : r.medicines,
    addenda:notes.filter(n=>n.appointment_id===r.appointment_id)}));
});
route('get','/:patient/labs',({query,patient})=>query(
  `SELECT testid,testname,testcategory,DATE_FORMAT(reportdate,'%Y-%m-%d') AS date,reportlink,performedby
    FROM labtest WHERE patient_id=? AND teststatus=2 AND isactive=1 ORDER BY reportdate DESC,testid DESC`,[patient]));
route('get','/:patient/reports/:id',async ({one,patient,params})=>{
  const data=await one(`SELECT r.document FROM lab_reports r JOIN labtest l USING(testid)
    WHERE l.testid=? AND l.patient_id=? AND l.teststatus=2 AND l.isactive=1`,[id(params.id),patient]);
  check(data,'Report unavailable',404);
  return data.document;
});

route('get','/:patient/invoices',async ({query,patient})=>{
  const bills=await query(`SELECT id,invoice_number,net_amount,total_amount,tax_amount,discount,deposit_amount,payment_status,
    DATE_FORMAT(bill_date,'%Y-%m-%d') AS date,DATE_FORMAT(due_date,'%Y-%m-%d') AS due
    FROM billing WHERE patient_id=? AND isactive=1 ORDER BY bill_date DESC,id DESC`,[patient]);
  if (!bills.length) return [];
  const ids=bills.map(b=>b.id);
  const items=await query('SELECT billing_id,description,quantity,unit_price,amount FROM billing_items WHERE billing_id IN (?) ORDER BY id',[ids]);
  const entries=await query('SELECT id,billing_id,kind,amount,method,created_at FROM billing_entries WHERE billing_id IN (?) ORDER BY id DESC',[ids]);
  const submissions=await query('SELECT id,billing_id,reference_code,amount,status,submitted_at FROM payment_submissions WHERE billing_id IN (?) ORDER BY id DESC',[ids]);
  return bills.map(b=>{
    const matches=row=>row.billing_id===b.id;
    const receipts=entries.filter(matches);
    return {...b,items:items.filter(matches),entries:receipts,submissions:submissions.filter(matches),...entryBalance(b,receipts)};
  });
});
route('post','/:patient/invoices/:id/submissions',async ({one,query,body,uid,patient,params})=>{
  const ref=body.reference_code;
  check(typeof ref==='string' && /^[A-Za-z0-9_-]{6,80}$/.test(ref) && money(body.amount) && cents(body.amount)>0,'Enter the transfer reference and a positive amount');
  const invoice=await one('SELECT * FROM billing WHERE id=? AND patient_id=? AND isactive=1 FOR UPDATE',[id(params.id),patient]);
  check(invoice,'Invoice unavailable',404);
  check(invoice.deposit_amount!=null && ['Pending','Overdue'].includes(invoice.payment_status),'Invoice is not open',409);
  const entries=await query('SELECT kind,amount FROM billing_entries WHERE billing_id=?',[invoice.id]);
  check(cents(body.amount)<=cents(entryBalance(invoice,entries).balance_due),'Amount exceeds the remaining balance',409);
  check(!await one("SELECT id FROM payment_submissions WHERE billing_id=? AND status='Pending'",[invoice.id]),'A reference is already under review',409);
  await query('INSERT INTO payment_submissions(billing_id,submitted_by,reference_code,amount) VALUES (?,?,?,?)',[invoice.id,uid,ref,body.amount]);
});

route('get','/:patient/notifications',async ({query,patient,uid})=>query(
  `SELECT 'Appointment' AS kind, CONCAT(d.full_name,' · ',DATE_FORMAT(a.appointment_date,'%Y-%m-%d'),' ',TIME_FORMAT(a.appointment_time,'%H:%i')) AS detail,
    'appointments' AS target FROM appointments a JOIN doctors d USING(doctor_id)
    WHERE a.patient_id=? AND a.status IN ('Scheduled','Confirmed') AND TIMESTAMP(a.appointment_date,a.appointment_time)>NOW()
      AND NOT EXISTS (SELECT 1 FROM patient_preferences WHERE user_id=? AND appointment_reminders=0)
   UNION ALL SELECT 'Report available',testname,'lab' FROM labtest WHERE patient_id=? AND teststatus=2 AND isactive=1
   UNION ALL SELECT 'Visit summary',c.signed_name,'records' FROM consultations c JOIN appointments a USING(appointment_id)
      WHERE a.patient_id=? AND c.signed_at IS NOT NULL
   UNION ALL SELECT 'Payment review',CONCAT(b.invoice_number,' · ',s.status),'payments' FROM payment_submissions s
     JOIN billing b ON b.id=s.billing_id WHERE b.patient_id=? AND b.isactive=1
   UNION ALL SELECT 'Invoice open',invoice_number,'invoices' FROM billing WHERE patient_id=? AND isactive=1 AND payment_status IN ('Pending','Overdue')`,
  [patient,uid,patient,patient,patient,patient]));
module.exports=router;
