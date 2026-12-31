const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const start = require('./mysql');

test('HMS workflows on disposable MySQL', { timeout: 120000 }, async t => {
  const sql = await start(t);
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
    await sql.query("INSERT INTO departments(department_name) VALUES ('General')");
    await request('POST','/api/doctors',201,{name:'Example doctor',department:'General',specialization:'General'});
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
      const bill = { patient_id:assigned, doctor_id:1, admission_id:1, bill_date:'2026-01-01', items:data[0].items };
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
  } finally {
    server.close();
    await db.promise().end();
  }
});
