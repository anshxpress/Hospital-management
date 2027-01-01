const assert = require('node:assert/strict');

module.exports = async (t,sql,request,login,base) => {
  const admin = await login('ADMIN');
  const doctor = await login('DOCTOR');
  const lab = await login('LAB');
  const patient = await login('PATIENT');
  const call = async (method,path,status,body,who=doctor) =>
    (await request(method,'/api/clinical'+path,status,body,who)).data;
  const get = (path,who) => call('GET',path,200,null,who);
  const [appt] = await sql.query(`INSERT INTO appointments(patient_id,doctor_id,appointment_date,appointment_time,status)
    VALUES(1,1,CURDATE(),'10:00','Checked In'),(2,1,CURDATE(),'11:00','Checked In'),
    (1,(SELECT MAX(doctor_id) FROM doctors),CURDATE(),'12:00','Checked In'),(1,1,CURDATE(),'13:00','Scheduled')`);
  const key=appt.insertId;
  const path='/visits/'+key;
  const draft={complaint:'Example complaint',findings:'Test findings',diagnosis:'Example diagnosis',plan:'Test plan',
    sign:false,version:0,items:[{medicine:'Example item',dose:'Test dose',route:'Example route',frequency:'Example frequency',duration:'Example duration'}]};

  await t.test('explicit clinical mapping, own appointments and assigned records only',async()=>{
    assert.equal(await get('/profile'),null);
    await call('GET','/visits',409);
    await call('PUT','/accounts/3',403,{doctor_id:1});
    await call('PUT','/accounts/3',200,{doctor_id:1},admin);
    assert.equal((await get('/profile')).doctor_id,1);
    assert.equal((await get('/visits')).length,0);
    await request('PUT','/users/3/patients/1',200,{},admin);
    assert.equal((await get('/visits')).filter(v=>v.today).length,2);
    await call('GET',path,403,null,lab);
    await call('GET','/visits/'+(key+1),404);
    await call('GET','/visits/'+(key+2),404);
    await call('PUT','/visits/'+(key+3),409,draft);
    await call('PUT','/preferences',200,{visit_filter:'All'});
    assert.equal((await get('/profile')).visit_filter,'All');
    assert.ok((await get('/schedule')).length);
    const hours={day_of_week:'Thursday',start_time:'09:00',end_time:'10:00',slot_duration:20};
    await request('POST','/api/schedules',403,{...hours,doctor_id:999},doctor);
    const created=await request('POST','/api/schedules',201,{...hours,doctor_id:1},doctor);
    await request('DELETE','/api/schedules/'+created.id,200,null,doctor);
  });
  await t.test('draft conflict and protected appointment state',async()=>{
    await call('PUT',path,400,{...draft,items:[{medicine:'Incomplete'}]});
    await call('PUT',path,400,{...draft,items:[{...draft.items[0],units:'-1'}]});
    assert.equal((await call('PUT',path,200,draft)).version,1);
    await call('PUT',path,409,draft);
    assert.equal((await get(path)).medicines[0].medicine,'Example item');
    assert.equal((await get('/records')).length,0);
    await request('PATCH','/api/appointments/'+key+'/status',409,{status:'Completed'},admin);
    await request('DELETE','/api/appointments/'+key,409,null,admin);
    await call('PUT',path,400,{...draft,sign:true,version:1,diagnosis:''});
  });
  let testid;
  await t.test('clinical order enters lab queue and is bound to the visit',async()=>{
    const order={testname:'Ordered test',testcategory:'Example',priority:'Normal',patient_id:2};
    testid=(await call('POST',path+'/orders',200,order)).testid;
    await call('POST',path+'/orders',409,order);
    assert.equal((await get('/orders'))[0].patient_id,1);
    await call('PUT','/orders/'+testid+'/review',409,{});
    await call('GET','/reports/'+testid,404);
  });
  await t.test('sign once, complete visit, preserve prescription, add dated correction and withdraw',async()=>{
    const sign={...draft,version:1,sign:true};
    const outcomes=await Promise.all([1,2].map(()=>request('PUT','/api/clinical'+path,0,sign,doctor)));
    assert.deepEqual(outcomes.map(x=>x.responseStatus).sort(),[200,409]);
    assert.equal((await get(path)).status,'Completed');
    await call('PUT',path,409,{...draft,version:2});
    await call('POST',path+'/addenda',200,{note:'Correction'});
    const signed=(await get('/records?patient=1'))[0];
    assert.equal(signed.addenda[0].note,'Correction');
    assert.equal(signed.medicines[0].medicine,'Example item');
    assert.ok(signed.registration);
    await call('POST',path+'/withdraw',200,{reason:'Corrected'});
    await call('POST',path+'/withdraw',409,{reason:'Duplicate'});
    assert.ok((await get('/records'))[0].withdrawn_at);
  });
  await t.test('review PDF after signing and enforce reassignment on every read',async()=>{
    const form=new FormData();
    const bytes='%PDF-1.4\nSynthetic clinical result\n%%EOF';
    form.set('report',new Blob([bytes],{type:'application/pdf'}),'report.pdf');
    form.set('testid',testid);
    form.set('performedby','Lab');
    form.set('reportdate','2099-01-05');
    assert.equal((await fetch(base+'/api/lab/updatelabtest',{method:'PUT',headers:{Authorization:'Bearer '+lab},body:form})).status,200);
    const file=await fetch(base+'/api/clinical/reports/'+testid,{headers:{Authorization:'Bearer '+doctor}});
    assert.equal(await file.text(),bytes);
    await call('PUT','/orders/'+testid+'/review',200,{});
    assert.ok((await get('/orders'))[0].reviewed_at);
    await request('DELETE','/users/3/patients/1',200,null,admin);
    assert.equal((await get('/records')).length,0);
    assert.equal((await get('/orders')).length,0);
    await call('GET','/reports/'+testid,404);
    await call('POST',path+'/addenda',404,{note:'Unavailable'});
  });
  await t.test('only linked patients may review completed visits once',async()=>{
    const data={rating:4,feedback:'Test feedback'};
    await call('POST','/feedback/'+key,409,data,patient);
    await request('PUT','/users/2/patients/1',200,{},admin);
    assert.ok((await get('/feedback',patient)).some(r=>r.appointment_id===key));
    await call('POST','/feedback/'+key,200,data,patient);
    await call('POST','/feedback/'+key,409,data,patient);
    assert.equal((await get('/reviews'))[0].rating,4);
    assert.equal((await request('GET','/api/doctors/1',200,null,admin)).data.rating,4);
  });
  await t.test('leave approval blocks availability and conflicts with existing visits',async()=>{
    const leave = day => call('POST','/leaves',200,{start_date:day,end_date:day,reason:'Example'});
    await leave('2099-01-05');
    const decide = async (status,expected,actor=admin) => call('PUT','/leaves/'+(await get('/leaves'))[0].id,expected,{status},actor);
    await decide('Approved',409);
    await decide('Cancelled',200,doctor);
    await leave('2099-01-12');
    await decide('Approved',403,doctor);
    const slots=async()=> (await request('GET','/api/appointments/slots?doctor_id=1&date=2099-01-12',200,null,admin)).data;
    assert.ok((await slots()).length);
    await decide('Approved',200);
    assert.deepEqual(await slots(),[]);
    await decide('Cancelled',200);
    assert.ok((await slots()).length);
    await call('PUT','/accounts/3',200,{doctor_id:null},admin);
    await call('GET','/visits',401);
  });
};
