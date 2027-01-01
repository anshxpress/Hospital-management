const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const start = require('./mysql');

test('HMS workflows on disposable MySQL', { timeout: 120000 }, async t => {
  const sql = await start(t, async conn => {
    await conn.query("INSERT INTO billing(invoice_number,patient_id,bill_date,net_amount,payment_status,isactive) VALUES ('PRE-UPGRADE',1,CURDATE(),12.34,'Paid',0)");
    await conn.query("INSERT INTO admissions(admission_id,admission_date,initial_deposit,status) VALUES (500,NOW(),5.75,'DISCHARGED')");
  });
  const [[legacy]] = await sql.query("SELECT net_amount,payment_status,deposit_amount FROM billing WHERE invoice_number='PRE-UPGRADE'");
  assert.deepEqual(legacy, {net_amount:'12.34',payment_status:'Paid',deposit_amount:null});
  const [[oldStay]] = await sql.query('SELECT initial_deposit,bed_daily_rate FROM admissions WHERE admission_id=500');
  assert.deepEqual(oldStay, {initial_deposit:'5.75',bed_daily_rate:null});
  await sql.query('DELETE FROM admissions WHERE admission_id=500; ALTER TABLE admissions AUTO_INCREMENT=1');
  const app = require('../app');
  const db = require('../src/config/db');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  let token, cookie;
  async function request(method, route, status, body, auth = token) {
    const res = await fetch(base + route, {
      method, headers: { 'Content-Type':'application/json', Authorization: 'Bearer ' + (auth || ''), Cookie:cookie || '' },
      body:body && JSON.stringify(body)
    });
    const data = await res.json();
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    if (status) assert.equal(res.status, status, method + ' ' + route + ' ' + data.message);
    return { ...data, responseStatus:res.status };
  }
  const password = 'synthetic-example';
  async function login(role) {
    const result = await request('POST','/auth/login',200,{usernameOrEmail:role, password});
    return result.data.accessToken;
  }
  try {
    await t.test('upgrade checks against information_schema', async () => {
      const checkSchema = require('../scripts/check_schema');
      assert.deepEqual(await checkSchema(sql), []);
    });
    const hash = await bcrypt.hash(password + process.env.SECRET_KEY, 4);
    for (const role of ['ADMIN','PATIENT','DOCTOR','RECEPTIONIST','LAB','HR','INSURANCE','PHARMACY','ACCOUNTANT']) {
      await sql.query('INSERT INTO users(username, user_type, password_hash) VALUES (?,?,?)',[role,role,hash]);
    }
    await t.test('login, cookie refresh, logout and role enforcement', async () => {
      await request('GET','/api/patients',401);
      const lab = await login('LAB');
      await request('GET','/api/billing',403,null,lab);
      await request('GET','/labtest/pendingtests',200,null,lab);
      const refresh = await request('GET','/auth/refresh',200);
      await request('POST','/auth/logout',200);
      await request('GET','/labtest/pendingtests',401,null,refresh.data.accessToken);
      await request('GET','/auth/refresh',401);
    });
    await t.test('role access matrix for staff', async () => {
      for (const [role, allowed, denied] of [
        ['ACCOUNTANT','/api/billing','/labtest/results'],
        ['INSURANCE','/patients/allpatients','/api/ipd/list'],
        ['DOCTOR','/patients/allpatients','/users/allusers'],
        ['RECEPTIONIST','/api/appointments','/api/billing'],
        ['HR','/api/departments','/patients/allpatients'],
        ['PHARMACY',null,'/api/patients']
      ]) {
        const staff = await login(role);
        if (allowed) await request('GET', allowed, 200, null, staff);
        await request('GET', denied, 403, null, staff);
      }
    });
    token = await login('ADMIN');
    await t.test('auxiliary routers work with the development baseline', async () => {
      for (const path of ['/users/userdetails/1','/cities/getcities','/contacts','/notice/getnotices','/testimonial/gettestimonials','/complaints/getcomplaints','/settings/all','/api/ots','/api/ot-equipments']) {
        await request('GET', path, 200)
      }
    });
    const patient = { name:'Example patient', phone:'1234567', email:'example@example.invalid' };
    await t.test('patient contracts and assigned record access', async () => {
      await request('POST','/api/patients',201,patient);
      await request('POST','/api/patients',409,patient);
      await request('POST','/patients/add_patients',201,{full_name:'Second',mobile:'9876543'});
      await request('PUT','/patients/updatepatient/1',200,{full_name:'Updated'});
      assert.equal((await request('GET','/api/patients/1',200)).data.name,'Updated');
      const viewer = await login('PATIENT');
      await request('GET','/api/patients/1',404,null,viewer);
      await request('PUT','/users/2/patients/1',403,{},viewer);
      await request('PUT','/users/2/patients/1',200,{});
      await request('GET','/api/patients/1',200,null,viewer);
      await request('GET','/api/patients/2',404,null,viewer);
      await request('DELETE','/api/patients/1',403,null,viewer);
      await request('DELETE','/users/2/patients/1',200);
      await request('GET','/api/patients/1',404,null,viewer);
      await request('PUT','/users/update-status/2',200,{isactive:2});
      await request('GET','/auth/refresh',401);
    });
    await t.test('registration matches formatted phones and partial updates across both patient APIs', async () => {
      await request('POST','/patients/add_patients',409,{name:' updated ',phone:'+123-4567',date_of_birth:'2000-01-01'});
      await request('PUT','/api/patients/2',409,{full_name:'Updated',mobile:'1234567'});
      await request('PUT','/api/patients/1',200,{date_of_birth:'2000-01-01'});
      await request('POST','/api/patients',409,{name:'Updated',phone:'1234567'});
      const other = {name:'Updated',phone:'1234567',date_of_birth:'2001-01-01'};
      const results = await Promise.all([1,2].map(()=>request('POST','/api/patients',0,other)));
      assert.deepEqual(results.map(x=>x.responseStatus).sort(),[201,409]);
      const id = results.find(x=>x.responseStatus===201).data.id;
      await request('PUT','/patients/updatepatient/'+id,409,{date_of_birth:null});
      await request('PUT','/api/patients/'+id,409,{date_of_birth:'2000-01-01'});
      assert.equal((await request('GET','/api/patients/'+id,200)).data.date_of_birth,'2001-01-01');
    });
    await sql.query("INSERT INTO departments(department_name) VALUES ('General')");
    await t.test('doctor registration is supplied by staff and unique on create and edit', async () => {
      const doctor = {name:'Example doctor',department:'General',specialization:'General'};
      await request('POST','/api/doctors',400,doctor);
      await request('POST','/api/doctors',400,{...doctor,licenseNumber:'LIC-1234567890123-4321'});
      await request('POST','/api/doctors',201,{...doctor,licenseNumber:' reg-001 '});
      await request('POST','/api/doctors',409,{...doctor,licenseNumber:'REG-001'});
      assert.equal((await request('GET','/api/doctors/1',200)).data.licenseNumber,'REG-001');
      await request('PUT','/api/doctors/1',400,{licenseNumber:''});
      await request('PUT','/api/doctors/1',200,{licenseNumber:'REG-002'});
      const second = await request('POST','/api/doctors',201,{...doctor,licenseNumber:'REG-003'});
      await request('PUT','/api/doctors/'+second.data.id,409,{licenseNumber:'REG-002'});
    });
    await request('POST','/api/schedules',201,{doctor_id:1,day_of_week:'Monday',start_time:'09:00',end_time:'10:00',slot_duration:15,break_start:'09:30',break_end:'09:45',is_opd:1,is_ipd:0});
    assert.equal((await request('GET','/api/doctors',200)).data[0].id,'DOC-001');
    await t.test('role changes clear assignments and revoke the old session', async () => {
      const staff = await login('DOCTOR');
      await request('PUT','/users/3/patients/1',200,{});
      await request('GET','/api/patients/1',200,null,staff);
      await request('PUT','/users/update-users/3',200,{full_name:'Assigned Staff',email:'staff@example.invalid',user_type:'HR'});
      await request('GET','/api/patients/1',401,null,staff);
      await request('GET','/auth/refresh',401);
      assert.equal((await sql.query('SELECT patient_id FROM patient_access WHERE user_id=3'))[0].length,0);
    });
    await t.test('breaks and simultaneous slot requests', async () => {
      const visit = {doctor_id:'DOC-001',patient_id:1,date:'2099-01-05',time:'09:00'};
      const get = () => request('GET','/api/appointments/slots?doctor_id=1&date='+visit.date,200);
      assert.deepEqual((await get()).data,['09:00','09:15','09:45']);
      const results = await Promise.all([1,2].map(patient_id => request('POST','/api/appointments',0,{...visit,patient_id})));
      assert.deepEqual(results.map(x=>x.responseStatus).sort(),[201,409]);
      await request('PATCH','/api/appointments/1/status',409,{status:'Checked In'});
      await request('DELETE','/api/appointments/1',200);
      assert.equal((await get()).data.length,3);
    });
    await t.test('admission, charges and atomic bed release', async () => {
      await sql.query("INSERT INTO wards(ward_name) VALUES ('A'); INSERT INTO rooms(ward_id,room_number,total_beds,status) VALUES (1,'A1',2,'AVAILABLE')");
      const bed = {room_id:1,bed_number:'B1',daily_charge:'25.00',bed_type:'General'};
      await request('POST','/api/ipd/beds',201,bed);
      await request('POST','/api/ipd/beds',201,{...bed,bed_number:'B2'});
      await request('PUT','/api/ipd/beds/2',200,{...bed,bed_number:'B3'});
      await request('DELETE','/api/ipd/beds/2',200);
      const stay = {doctor_id:1,admission_type:'EMERGENCY',room_id:1,bed_id:1};
      const results = await Promise.all([1,2].map(patient_id => request('POST','/api/ipd/admit',0,{...stay,patient_id})));
      assert.deepEqual(results.map(x=>x.responseStatus).sort(),[201,409]);
      const assigned = (await request('GET','/api/ipd/1',200)).patient_id;
      await request('POST','/api/ipd/admit',409,{...stay,patient_id:assigned});
      await request('POST','/api/ipd/add-treatment',201,{admission_id:1,treatment_name:'Example',treatment_date:'2025-01-01',cost:'10.10'});
      assert.equal((await request('GET','/api/ipd/1',200)).charges.length,1);
      await request('DELETE','/api/ipd/beds/1',409);
      await sql.query("CREATE TRIGGER fail_discharge BEFORE UPDATE ON admissions FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='simulated failure'");
      await request('POST','/api/ipd/discharge',500,{admission_id:1});
      assert.equal((await request('GET','/api/ipd/beds',200))[0].status,'OCCUPIED');
      await sql.query('DROP TRIGGER fail_discharge');
      await request('POST','/api/ipd/discharge',200,{admission_id:1,bed_id:999});
      await request('POST','/api/ipd/discharge',409,{admission_id:1});
      const { data } = await request('GET','/api/billing/sources/'+assigned,200);
      assert.equal(data[0].items[0].unit_price,'10.10');
      assert.deepEqual(data[0].items[1],{description:'Bed charge (days)',quantity:1,unit_price:'25.00',amount:'25.00'});
      const bill = { patient_id:assigned, doctor_id:1, admission_id:1, bill_date:'2026-01-01', items:data[0].items };
      await request('POST','/api/billing',409,{...bill,items:bill.items.slice(0,1)});
      await request('POST','/api/billing',409,{...bill,deposit_amount:'99.00'});
      const issued = await request('POST','/api/billing',201,bill);
      await request('POST','/api/billing',409,bill);
      await request('DELETE','/api/billing/'+issued.data.id,200);
      assert.equal((await request('GET','/api/ipd/discharges',200))[0].discharge_id,1);
      assert.equal((await request('GET','/api/ipd/beds',200))[0].status,'AVAILABLE');
    });
    await t.test('lab result keeps original patient and cannot be overwritten', async () => {
      await request('POST','/labtest/requests',201,{patient_id:1,testname:'Example',testcategory:'Demo',referredby:'Test',priority:'Normal'});
      const result = {testid:1,patient_id:2,performedby:'Example',reportdate:'2099-01-01',reportlink:'https://example.invalid/report'};
      await request('PUT','/labtest/updatelabtest',200,result);
      await request('PUT','/labtest/updatelabtest',409,result);
      assert.equal((await request('GET','/labtest/gettest/1',200)).patient_id,1);
    });
    await t.test('invoice totals are calculated and inactive invoices are hidden', async () => {
      const invoice = await request('POST','/api/billing',201,{patient_id:1,bill_date:'2026-01-01',discount:1,items:[{description:'Test',quantity:3,unit_price:'1.10',amount:'1000'}]});
      assert.equal((await request('GET','/api/billing/'+invoice.data.id,200)).data.net_amount,'2.30');
      await request('DELETE','/api/billing/'+invoice.data.id,200);
      await request('GET','/api/billing/'+invoice.data.id,404);
      assert.deepEqual((await request('GET','/api/billing',200)).data,[]);
    });
    await t.test('partial receipts, safe retry, simultaneous payments and immutable settlement', async () => {
      const bill = {patient_id:1,bill_date:'2026-01-01',items:[{description:'Example',quantity:1,unit_price:'20.05'}]};
      await request('POST','/api/billing',400,{...bill,payment_status:'Paid'});
      await request('POST','/api/billing',400,{...bill,deposit_amount:10});
      const issued = await request('POST','/api/billing',201,bill);
      const path = '/api/billing/'+issued.data.id;
      const post = (entry,status) => request('POST',path+'/entries',status,entry);
      await request('PUT',path,409,{payment_status:'Paid'});
      const entry = {kind:'payment',amount:'10.04',method:'Cash',request_id:'receipt-001'};
      assert.equal((await post(entry,200)).data.balance_due,'10.01');
      assert.equal((await post(entry,200)).data.balance_due,'10.01');
      await post({...entry,amount:'0.01'},409);
      await post({...entry,kind:'refund',request_id:'refund-001'},409);
      await post({...entry,amount:'0.001'},400);
      await request('DELETE',path,409);
      const simultaneous = await Promise.all(['receipt-002','receipt-003'].map(request_id =>
        post({...entry,request_id,amount:'10.01'},0)));
      assert.deepEqual(simultaneous.map(x=>x.responseStatus).sort(),[200,409]);
      const {data} = await request('GET',path,200);
      assert.equal(data.entries.length,2);
      assert.equal(data.balance_due,'0.00');
      assert.equal(data.payment_status,'Paid');
      assert.equal(data.payments,'20.05');
      await request('PUT',path,200,{notes:'Checked'});
      await request('DELETE',path,409);
    });
    await t.test('bed-only stay, fixed rate across price changes, deposit credit and refund', async () => {
      const stay = await request('POST','/api/ipd/admit',201,{doctor_id:1,patient_id:1,admission_type:'EMERGENCY',
        room_id:1,bed_id:1,initial_deposit:'61.20'});
      const id = stay.admission_id;
      await request('POST','/api/ipd/discharge',200,{admission_id:id});
      await sql.query("UPDATE beds SET daily_charge=90 WHERE bed_id=1");
      await sql.query("UPDATE admissions SET admission_date=discharge_date - INTERVAL 86401 SECOND WHERE admission_id=?", [id]);
      const source = (await request('GET','/api/billing/sources/1',200)).data.find(row=>row.key==='admission-'+id);
      assert.equal(source.items.length,1);
      assert.equal(source.items[0].quantity,2);
      assert.equal(source.items[0].amount,'50.00');
      const bill = {patient_id:1,doctor_id:1,admission_id:id,bill_date:'2026-01-01',items:source.items,discount:'0.05',tax_amount:'1.00'};
      const results = await Promise.all([1,2].map(()=>request('POST','/api/billing',0,bill)));
      assert.deepEqual(results.map(x=>x.responseStatus).sort(),[201,409]);
      const path = '/api/billing/'+results.find(x=>x.responseStatus===201).data.id;
      assert.equal((await request('GET',path,200)).data.refund_due,'10.25');
      const entry = {kind:'refund',amount:'10.26',method:'Cash',request_id:'refund-001'};
      await request('POST',path+'/entries',409,entry);
      await request('POST',path+'/entries',200,{...entry,amount:'10.25'});
      await request('DELETE',path,409);
      const {data} = await request('GET',path,200);
      assert.equal(data.balance_due,'0.00');
      assert.equal(data.refund_due,'0.00');
      assert.equal(data.refunds,'10.25');
      assert.equal(data.deposit_amount,'61.20');
      assert.equal((await request('GET','/api/billing',200)).data.find(row=>row.id===data.id).refund_due,'0.00');
    });
    await t.test('no inferred historical rates or receipts', async () => {
      await sql.query("UPDATE admissions SET bed_daily_rate=NULL WHERE admission_id=1");
      const [[stay]] = await sql.query('SELECT patient_id FROM admissions WHERE admission_id=1');
      const old = (await request('GET','/api/billing/sources/'+stay.patient_id,200)).data.find(x=>x.key==='admission-1');
      assert.equal(old.review,true);
      await request('POST','/api/billing',409,{patient_id:stay.patient_id,doctor_id:1,admission_id:1,bill_date:'2026-01-01',items:old.items});
      const [legacy] = await sql.query("INSERT INTO billing(invoice_number,patient_id,bill_date,net_amount,payment_status) VALUES ('OLD',1,CURDATE(),50,'Paid')");
      const path = '/api/billing/'+legacy.insertId;
      assert.equal((await request('GET',path,200)).data.needs_review,true);
      await request('DELETE',path,409);
      await request('POST',path+'/entries',409,{kind:'payment',amount:'50',method:'Cash',request_id:'receipt-old'});
    });
    await t.test('overlapping schedules and same patient across doctors, including rescheduling', async () => {
      const [[other]] = await sql.query("SELECT doctor_id FROM doctors WHERE license_number='REG-003'");
      const shift = {doctor_id:other.doctor_id,day_of_week:'Monday',start_time:'09:00',end_time:'11:00',slot_duration:30};
      const shifts = await Promise.all([1,2].map(()=>request('POST','/api/schedules',0,shift)));
      assert.deepEqual(shifts.map(x=>x.responseStatus).sort(),[201,409]);
      const edge = await request('POST','/api/schedules',201,{...shift,start_time:'11:00',end_time:'12:00'});
      await request('PUT','/api/schedules/'+edge.id,409,{...shift,start_time:'10:45',end_time:'11:45'});
      const visit = {patient_id:1,date:'2099-01-05',doctor_id:other.doctor_id,time:'09:00'};
      const a = await request('POST','/api/appointments',201,visit);
      const get = () => request('GET','/api/appointments/slots?doctor_id=1&date=2099-01-05&patient_id=1',200);
      assert.deepEqual((await get()).data,['09:45']);
      const earlier = {...visit,doctor_id:1,time:'09:15'};
      await request('POST','/api/appointments',409,earlier);
      const b = await request('POST','/api/appointments',201,{...earlier,time:'09:45'});
      await request('PUT','/api/appointments/'+b.data.id,409,earlier);
      await request('DELETE','/api/appointments/'+a.data.id,200);
      await request('PUT','/api/appointments/'+b.data.id,200,earlier);
      const bookings = await Promise.all([visit,earlier].map(v=>request('POST','/api/appointments',0,{...v,patient_id:2})));
      assert.deepEqual(bookings.map(x=>x.responseStatus).sort(),[201,409]);
    });
    await t.test('dashboards use only assigned patients and real account data', async () => {
      await sql.query("UPDATE users SET user_type='DOCTOR' WHERE user_id=3; UPDATE users SET isactive=1 WHERE user_id=2");
      for (const [role,id] of [['PATIENT',2],['DOCTOR',3],['INSURANCE',7]]) {
        const staff = await login(role);
        const dashboard = async () => (await request('GET','/api/dashboard?user_id=1',200,null,staff)).data;
        assert.deepEqual((await dashboard()).rows,[]);
        await request('PUT','/users/'+id+'/patients/1',200,{});
        if (role==='INSURANCE') await request('POST','/insurance/add',201,{patient_id:1,provider_name:'Example',policy_number:'P1',coverage_amount:50,expiry_date:'2099-01-01'},staff);
        const summary = await dashboard();
        assert.ok(summary.rows.length);
        assert.ok(summary.rows.every(x=>x.patient==='Updated'));
        await request('DELETE','/users/'+id+'/patients/1',200);
        assert.deepEqual((await dashboard()).rows,[]);
      }
      for (const role of ['ACCOUNTANT','HR','PHARMACY']) {
        const result = await request('GET','/api/dashboard',200,null,await login(role));
        assert.ok(Object.keys(result.data.counts).length);
      }
      const response = await fetch(base+'/api/ipd/list',{headers:{Authorization:'Bearer '+token,'X-HMS-Envelope':'1'}});
      const result = await response.json();
      assert.ok(result.success && result.status===200 && Array.isArray(result.data));
    });
    await t.test('inventory receipt, stale count, insufficient stock and role enforcement', async () => {
      const staff = await login('PHARMACY');
      const pharmacy = (method,path,status,body) => request(method,'/api/medicines'+path,status,body,staff);
      await request('GET','/api/medicines',403,null,await login('DOCTOR'));
      const {data:{medicine_id}} = await pharmacy('POST','',201,{medicine_name:'Example item'});
      const lot = {medicine_id,batch_number:'X1',quantity_total:12,expiry_date:'2099-01-01'};
      await pharmacy('POST','/batches',400,{...lot,expiry_date:'2000-01-01'});
      const {data:{batch_id}} = await pharmacy('POST','/batches',201,lot);
      await pharmacy('POST','/batches',409,lot);
      const path = '/batches/'+batch_id+'/adjust';
      const change = {expected_quantity:12,quantity_delta:-4,reason:'Count correction'};
      await pharmacy('POST',path,409,{...change,quantity_delta:-13});
      const attempts = await Promise.all([1,2].map(()=>pharmacy('POST',path,0,change)));
      assert.deepEqual(attempts.map(x=>x.responseStatus).sort(),[200,409]);
      assert.equal((await pharmacy('GET','/batches',200)).data[0].quantity_available,8);
      assert.equal((await pharmacy('GET','/movements',200)).data.length,2);
      await pharmacy('DELETE','/deleteMedicine/'+medicine_id,409);
      assert.equal((await request('GET','/api/dashboard',200,null,staff)).data.counts.low,1);
    });
    await t.test('PDF report upload, immutable result and authorized retrieval', async () => {
      const lab = await login('LAB');
      const {data:{testid}} = await request('POST','/api/lab/requests',201,{patient_id:1,testname:'PDF',testcategory:'Example',referredby:'Example',priority:'Normal'},lab);
      const pdf = '%PDF-1.4\nExample\n%%EOF';
      async function send(bytes) {
        const form = new FormData();
        form.set('report',new Blob([bytes],{type:'application/pdf'}),'test.pdf');
        form.set('testid',testid);
        form.set('performedby','Lab');
        form.set('reportdate','2099-01-05');
        return (await fetch(base+'/api/lab/updatelabtest',{method:'PUT',headers:{Authorization:'Bearer '+lab},body:form})).status;
      }
      assert.equal(await send('invalid'),400);
      assert.equal(await send(pdf),200);
      assert.equal(await send(pdf),409);
      const path = '/api/lab/reports/'+testid;
      await request('GET',path,403,null,await login('RECEPTIONIST'));
      const file = await fetch(base+path,{headers:{Authorization:'Bearer '+lab}});
      assert.match(file.headers.get('content-disposition'),/attachment/);
      assert.equal(await file.text(),pdf);
    });
    await t.test('recovery requires confirmation, expires, is single use and revokes sessions',async () => {
      const sent = [];
      app.locals.recoveryMail = {origin:'https://test.invalid',send:(to,link)=>sent.push({to,link})};
      const email='pharmacy@example.invalid';
      await sql.query('UPDATE users SET email=? WHERE user_id=8',[email]);
      const send = address => request('POST','/auth/forgot-password',202,{email:address});
      assert.deepEqual(await send(email),await send('unknown@example.invalid'));
      assert.equal(sent.length,0);
      await request('PUT','/users/8/recovery-email',200,{email,verified:true});
      const staff = await login('PHARMACY');
      await send(email);
      assert.equal(sent[0].to,email);
      const reset = {token:sent[0].link.split('#')[1],password:'different-example-password'};
      await sql.query('UPDATE password_resets SET expires_at=NOW()-INTERVAL 1 MINUTE,created_at=NOW()-INTERVAL 20 MINUTE');
      await request('POST','/auth/reset-password',400,reset);
      await send(email);
      reset.token = sent[1].link.split('#')[1];
      await request('POST','/auth/reset-password',200,reset);
      await request('POST','/auth/reset-password',400,reset);
      await request('GET','/api/dashboard',401,null,staff);
      await request('GET','/auth/refresh',401);
      await request('POST','/auth/login',200,{usernameOrEmail:email,password:reset.password});
    });
    await require('./clinical')(t,sql,request,login,base);
    await require('./portal')(t,sql,request,login,base);
    await require('./departments')(t,sql,request,login);
    await t.test('an admin can provision a fresh login and the new account can refresh its session', async () => {
      const admin = await login('ADMIN');
      const account = {fullName:'New Local User', email:'fresh@hms.test', mobile:'0000000001',
        password:'synthetic-new-password', role:'RECEPTIONIST'};
      const created = await request('POST','/users/adduser',200,account,admin);
      const signed = await request('POST','/auth/login',200,{usernameOrEmail:account.email,password:account.password});
      assert.equal(signed.data.user.id,String(created.user_id));
      assert.equal(signed.data.user.role,'receptionist');
      const restored = await request('GET','/auth/refresh',200);
      assert.equal(restored.data.user.email,account.email);
      await request('POST','/auth/logout',200);
    });
  } finally {
    server.close();
    await db.promise().end();
  }
});
