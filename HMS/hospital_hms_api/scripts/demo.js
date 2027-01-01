// Workstation demo only. The MySQL helper verifies its private data directory
// and overrides the database environment before any application module loads.
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { once } = require('node:events');
const express = require('express');
const bcrypt = require('bcryptjs');
const start = require('../test/mysql');
const roles = ['patient','doctor','admin','receptionist','accountant','lab','pharmacy','hr','insurance'];
const accountFile = path.resolve(__dirname,'../demo-accounts.local');
const ui = path.resolve(__dirname,'../../hospital_hms');
const origin = 'http://127.0.0.1:5184';
let cleanup,server,pool;
let closing=false;

async function stop() {
  if (closing) return;
  closing=true;
  if (server?.listening) await new Promise(resolve=>server.close(resolve));
  if (pool) await pool.end();
  if (cleanup) await cleanup();
}

async function main() {
  const sql=await start({after:cb=>{cleanup=cb;}});
  process.env.SECRET_KEY=randomBytes(16).toString('hex');
  process.env.FRONTEND_ORIGINS=origin;
  process.env.SECRET_SALT='10';
  const bundle=path.join(path.dirname(process.env.DB_PASSWORD_FILE),'demo-ui');
  execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--outDir',bundle],{
    cwd:ui,windowsHide:true,env:{...process.env,VITE_API_BASE_URL:origin,VITE_HMS_DEMO:'1',NODE_ENV:'production'}
  });
  if (!fs.existsSync(accountFile)) {
    const accounts=roles.map(role=>({role,email:role+'@demo.invalid',password:randomBytes(12).toString('base64url')}));
    fs.writeFileSync(accountFile,JSON.stringify(accounts,null,2)+'\n',{mode:0o600,flag:'wx'});
  }
  const accounts=JSON.parse(fs.readFileSync(accountFile,'utf8'));
  for (const role of roles) {
    const {email,password}=accounts.find(a=>a.role===role);
    if (email!==role+'@demo.invalid' || !password) throw Error('Invalid demo account file');
    const display=role==='patient'?'Alex Demo':role==='doctor'?'Dr Taylor Demo':'Demo '+role;
    const hash=await bcrypt.hash(password+process.env.SECRET_KEY,10);
    await sql.query('INSERT INTO users(username,full_name,email,user_type,password_hash) VALUES (?,?,?,?,?)',
      [role,display,email,role.toUpperCase(),hash]);
  }
  await sql.query(`
    INSERT INTO departments(department_name,department_code) VALUES ('General Medicine','GEN');
    INSERT INTO doctors(full_name,department_id,specialization,qualification,license_number)
      VALUES ('Dr Taylor Demo',1,'General Medicine','Demo only','DEMO-001');
    INSERT INTO doctor_accounts(user_id,doctor_id,linked_by) VALUES(2,1,3);
    INSERT INTO patients(full_name,mobile,email,date_of_birth) VALUES('Alex Demo','0000000000','patient@demo.invalid','1990-01-01');
    INSERT INTO patient_access(user_id,user_type,patient_id) SELECT user_id,user_type,1 FROM users WHERE user_type IN ('PATIENT','DOCTOR','INSURANCE');
    INSERT INTO appointments(patient_id,doctor_id,appointment_date,appointment_time,status,slot_minutes,fees)
      VALUES (1,1,CURDATE()-INTERVAL 3 DAY,'10:00','Completed',30,500),
             (1,1,CURDATE(),'10:30','Checked In',30,0),
             (1,1,CURDATE()+INTERVAL 1 DAY,'11:00','Scheduled',30,0);
    INSERT INTO consultations(appointment_id,author_id,complaint,findings,diagnosis,plan,medicines,signed_name,registration,signed_at)
      VALUES (1,2,'Sample visit','Synthetic entry','Demo only','Example follow-up',
        JSON_ARRAY(JSON_OBJECT('medicine','Sample item (demo only)','dose','Example','frequency','Example','duration','Example','route','Example','instructions','No actual treatment')),
        'Dr Taylor Demo','DEMO-001',NOW()-INTERVAL 3 DAY);
    INSERT INTO labtest(patient_id,patientname,testname,testcategory,priority,testdate,referredby,performedby,reportdate,reportlink,teststatus,isactive)
      VALUES(1,'Alex Demo','Demo report','Sample','Normal',CURDATE()-INTERVAL 3 DAY,'Dr Taylor Demo','Demo Lab',CURDATE()-INTERVAL 2 DAY,'/api/lab/reports/1',2,1);
    INSERT INTO clinical_orders(testid,appointment_id,ordered_by) VALUES(1,1,2);
    INSERT INTO billing(invoice_number,patient_id,doctor_id,appointment_id,bill_date,total_amount,net_amount,deposit_amount)
      VALUES('DEMO-INV-001',1,1,1,CURDATE()-INTERVAL 3 DAY,500,500,0);
    INSERT INTO billing_items(billing_id,description,quantity,unit_price,amount) VALUES(1,'Demo visit',1,500,500);
    INSERT INTO billing_entries(billing_id,kind,amount,method,request_id,recorded_by) VALUES(1,'payment',100,'Demo','demo-receipt',5);
  `);
  for (const day of ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']) {
    await sql.query("INSERT INTO doctor_schedules(doctor_id,day_of_week,start_time,end_time,slot_duration) VALUES(1,?,'09:00','17:00',30)",[day]);
  }
  await sql.query('INSERT INTO lab_reports(testid,document,uploaded_by) VALUES(1,?,6)',[sampleReport()]);
  const site=express();
  site.use((req,res,next)=>req.get('host')==='127.0.0.1:5184' ? next() : res.sendStatus(403));
  site.use(express.static(bundle,{index:false}));
  site.get('*',(req,res,next)=>req.get('accept')?.includes('text/html') ? res.sendFile(path.join(bundle,'index.html')) : next());
  site.use(require('../app'));
  pool=require('../src/config/db').promise();
  server=site.listen(5184,'127.0.0.1');
  await once(server,'listening');
  console.log('Synthetic demo ready at '+origin+'/login');
  console.log('Demo-only accounts in '+accountFile);
  console.log('Stop with Ctrl+C. Restarting resets all demo records.');
  for (const event of ['SIGINT','SIGTERM']) process.once(event,stop);
}

function sampleReport() {
  const line='BT /F1 16 Tf 54 730 Td (Synthetic report - demonstration only) Tj ET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+line.length+' >>\nstream\n'+line+'\nendstream'];
  let pdf='%PDF-1.4\n',refs='0000000000 65535 f \n';
  for(const [i,obj] of objects.entries()) {
    refs+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  }
  return Buffer.from(pdf+'xref\n0 6\n'+refs+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF');
}

main().catch(async error=>{
  console.error('Demo startup failed',error.code || error.name);
  await stop();
  process.exitCode=1;
});
