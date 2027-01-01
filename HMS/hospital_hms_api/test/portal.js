const assert=require('node:assert/strict');

module.exports=async (t,sql,request,login,base)=>{
  const patient=await login('PATIENT');
  const admin=await login('ADMIN');
  const accountant=await login('ACCOUNTANT');
  const call=(method,path,status=200,body)=>request(method,'/api/portal'+path,status,body,patient);
  const get=async path=>(await call('GET',path)).data;
  await t.test('patient portal restricts access to assigned, active records',async()=>{
    assert.deepEqual((await get('/profiles')).profiles.map(p=>p.patient_id),[1]);
    await request('GET','/api/portal/profiles',403,null,admin);
    for (const path of ['visits','records','labs','invoices','notifications','doctors','reports/1']) {
      await call('GET','/2/'+path,404);
    }
    const [note]=await get('/1/records');
    assert.equal(note.diagnosis,'Example diagnosis');
    assert.ok(note.withdrawn_at);
    assert.equal(note.addenda[0].note,'Correction');
    const [order]=await sql.query('SELECT testid FROM clinical_orders');
    const file=await fetch(base+'/api/portal/1/reports/'+order[0].testid,{headers:{Authorization:'Bearer '+patient}});
    assert.equal(file.status,200);
    assert.match(await file.text(),/^%PDF-/);
    assert.ok((await get('/1/labs')).every(r=>r.reportlink));
    assert.ok((await get('/1/doctors')).every(d=>!('email' in d)));
    await call('PUT','/1/preferences',200,{reminders:false});
    assert.equal((await get('/profiles')).reminders,0);
    assert.ok(!(await get('/1/notifications')).some(x=>x.kind==='Appointment'));
  });
  await t.test('patients book, move and cancel only their own future visits',async()=>{
    const visit={doctor_id:1,patient_id:1,date:'2099-01-12',time:'09:00',type:'General'};
    await call('POST','/visits',404,{...visit,patient_id:2});
    assert.ok((await get('/1/slots?doctor=1&date=2099-01-12')).includes('09:00'));
    const {data:{id}}=await call('POST','/visits',201,visit);
    await call('POST','/visits',409,visit);
    await call('PUT','/visits/'+id,404,{...visit,patient_id:2});
    const [other]=await sql.query("INSERT INTO appointments(patient_id,doctor_id,appointment_date,appointment_time,status) VALUES(2,1,'2099-01-12','09:45','Confirmed')");
    await call('PUT','/visits/'+other.insertId,409,{...visit,time:'09:15'});
    await call('DELETE','/1/visits/'+other.insertId,409);
    await call('GET','/1/slots?doctor=1&date=2099-01-12&exclude='+other.insertId,404);
    await call('PUT','/visits/'+id,200,{...visit,time:'09:15'});
    assert.equal((await get('/1/visits')).find(v=>String(v.appointment_id)===id).time,'09:15');
    await call('DELETE','/1/visits/'+id);
    await call('DELETE','/1/visits/'+id,409);
  });
  await t.test('only accounting can post an externally confirmed reference and retries never double post',async()=>{
    const bill=await request('POST','/api/billing',201,{patient_id:1,bill_date:'2026-01-01',items:[{description:'Portal demo',quantity:2,unit_price:'50.00'}]},accountant);
    const id=bill.data.id;
    const invoice=async()=> (await get('/1/invoices')).find(b=>b.id===id);
    const submit='/1/invoices/'+id+'/submissions';
    const body={reference_code:'EXAMPLE-123',amount:'30.25'};
    await call('POST',submit,409,{...body,amount:'100.01'});
    await call('POST',submit,200,body);
    await call('POST',submit,409,body);
    const pending=await invoice();
    assert.equal(pending.balance_due,'100.00');
    const review='/api/billing/'+id+'/submissions/'+pending.submissions[0].id;
    await request('PUT',review,403,{status:'Confirmed'},patient);
    const outcomes=await Promise.all([1,2].map(()=>request('PUT',review,0,{status:'Confirmed'},accountant)));
    assert.deepEqual(outcomes.map(r=>r.responseStatus).sort(),[200,409]);
    const settled=await invoice();
    assert.equal(settled.balance_due,'69.75');
    assert.equal(settled.entries.length,1);
    assert.equal(settled.submissions[0].status,'Confirmed');
    await call('POST',submit,409,body);
    await call('POST',submit,200,{...body,reference_code:'EXAMPLE-456'});
    const ref=(await invoice()).submissions[0];
    await request('PUT','/api/billing/'+id+'/submissions/'+ref.id,200,{status:'Declined'},accountant);
    assert.equal((await invoice()).balance_due,'69.75');
    await request('DELETE','/users/2/patients/1',200,null,admin);
    assert.deepEqual((await get('/profiles')).profiles,[]);
    await call('GET','/1/invoices',404);
    await call('GET','/1/records',404);
    await call('POST',submit,404,body);
  });
};
