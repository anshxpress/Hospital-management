const db = require('../config/db').promise();
const { handler, RequestError } = require('../utils/transaction');

const assigned = ` FROM patient_access x JOIN patients p ON p.patient_id=x.patient_id AND p.isactive=1 `;
const scope = ' WHERE x.user_id=? AND x.user_type=? ';
const ongoing = " AND a.appointment_date>=CURDATE() AND a.status IN ('Scheduled','Confirmed','Checked In','Waiting')";
const appointments = assigned+' JOIN appointments a ON p.patient_id=a.patient_id ';
const policies = assigned+' JOIN patient_insurance i ON i.patient_id=p.patient_id ';
const plans = {
  DOCTOR: {
    counts: `SELECT COUNT(DISTINCT p.patient_id) AS patients, COUNT(a.appointment_id) AS visits,
      COUNT(IF(a.appointment_date=CURDATE(),1,NULL)) AS today ${assigned}
      LEFT JOIN doctor_accounts m ON m.user_id=x.user_id
      LEFT JOIN appointments a ON a.doctor_id=m.doctor_id AND a.patient_id=p.patient_id ${ongoing} ${scope}`,
    rows: `SELECT p.patient_id,p.full_name AS patient, DATE_FORMAT(MIN(TIMESTAMP(a.appointment_date,a.appointment_time)),'%Y-%m-%d %H:%i') AS next_visit
      ${assigned} LEFT JOIN doctor_accounts m ON m.user_id=x.user_id
      LEFT JOIN appointments a ON a.doctor_id=m.doctor_id AND a.patient_id=p.patient_id ${ongoing} ${scope}
      GROUP BY p.patient_id,p.full_name ORDER BY next_visit IS NULL,next_visit,p.patient_id LIMIT 10`
  },
  PATIENT: {
    counts: `SELECT COUNT(DISTINCT p.patient_id) AS profiles, COUNT(a.appointment_id) AS visits,
      COUNT(IF(a.appointment_date=CURDATE(),1,NULL)) AS today ${assigned}
      LEFT JOIN appointments a ON a.patient_id=p.patient_id ${ongoing} ${scope}`,
    rows: `SELECT p.full_name AS patient,d.full_name AS doctor,DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS date,
      TIME_FORMAT(a.appointment_time,'%H:%i') AS time,a.status ${appointments}
      JOIN doctors d ON d.doctor_id=a.doctor_id ${scope} ${ongoing} ORDER BY a.appointment_date,a.appointment_time LIMIT 10`
  },
  INSURANCE: {
    counts: `SELECT COUNT(DISTINCT p.patient_id) AS patients,COUNT(i.patient_id) AS policies,
      COUNT(IF(i.expiry_date BETWEEN CURDATE() AND CURDATE()+INTERVAL 30 DAY,1,NULL)) AS expiring
      ${assigned} LEFT JOIN patient_insurance i ON i.patient_id=p.patient_id ${scope}`,
    rows: `SELECT p.patient_id,p.full_name AS patient,i.provider_name AS provider,
      DATE_FORMAT(i.expiry_date,'%Y-%m-%d') AS expiry,
      CASE WHEN i.expiry_date IS NULL THEN 'Unknown' WHEN i.expiry_date<CURDATE() THEN 'Expired' ELSE 'Active' END AS status ${policies} ${scope} ORDER BY i.expiry_date LIMIT 10`
  },
  HR: {
    counts: `SELECT COUNT(*) AS departments, COUNT(IF(isactive=1,1,NULL)) AS active,
      COUNT(IF(isactive=1 AND hod_id IS NULL,1,NULL)) AS vacant FROM departments`,
    rows: `SELECT department_name AS department,department_code AS code,building_block AS building,
      floor_number AS floor,IF(hod_id IS NULL,'Unassigned','Assigned') AS head FROM departments
      WHERE isactive=1 ORDER BY department_name LIMIT 10`
  },
  ACCOUNTANT: {
    counts: `SELECT COUNT(*) AS invoices, COUNT(IF(payment_status='Paid',1,NULL)) AS paid,
      COUNT(IF(payment_status IN ('Pending','Overdue'),1,NULL)) AS unpaid,
      COUNT(IF(deposit_amount IS NULL,1,NULL)) AS review FROM billing WHERE isactive=1`,
    rows: `SELECT b.id,b.invoice_number AS invoice, p.full_name AS patient,DATE_FORMAT(b.bill_date,'%Y-%m-%d') AS date,
      b.net_amount AS amount,IF(b.deposit_amount IS NULL,'Review',b.payment_status) AS status
      FROM billing b JOIN patients p USING(patient_id) WHERE b.isactive=1 ORDER BY b.id DESC LIMIT 10`
  },
  PHARMACY: {
    counts: `SELECT COUNT(DISTINCT m.medicine_id) AS medicines,COUNT(b.batch_id) AS batches,
      COUNT(IF(b.quantity_available<=10,1,NULL)) AS low,
      COUNT(IF(b.expiry_date<=CURDATE()+INTERVAL 30 DAY,1,NULL)) AS expiring
      FROM medicines m LEFT JOIN medicine_batches b USING(medicine_id) WHERE m.is_active=1`,
    rows: `SELECT m.medicine_name AS medicine,b.batch_number AS batch,b.quantity_available AS remaining,
      DATE_FORMAT(b.expiry_date,'%Y-%m-%d') AS expiry FROM medicines m JOIN medicine_batches b USING(medicine_id)
      WHERE m.is_active=1 AND (b.quantity_available<=10 OR b.expiry_date<=CURDATE()+INTERVAL 30 DAY)
      ORDER BY b.expiry_date LIMIT 10`
  }
};

module.exports = handler(async (req,res) => {
  const { user_id, user_type } = req.user;
  const role = user_type === 'PHARMACIST' ? 'PHARMACY' : user_type === 'USER' ? 'PATIENT' : user_type;
  if (!Object.hasOwn(plans,role)) throw new RequestError(403,'Dashboard unavailable');
  const plan = plans[role];
  const args = ['PATIENT','DOCTOR','INSURANCE'].includes(role) ? [user_id,user_type] : [];
  const [[[counts]],[rows]] = await Promise.all([db.query(plan.counts,args),db.query(plan.rows,args)]);
  res.json({success:true,data:{counts,rows}});
});
