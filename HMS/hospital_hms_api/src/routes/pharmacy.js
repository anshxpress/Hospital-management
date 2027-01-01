const {department,check,number,text,price,date}=require('../utils/department');
const {router,route}=department('pharmacy');
const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const items=value=>typeof value==='string'?JSON.parse(value):value;
const signed=`FROM consultations c JOIN appointments a USING(appointment_id)
  JOIN patients p USING(patient_id) WHERE a.status='Completed' AND p.isactive=1
  AND c.signed_at IS NOT NULL AND c.withdrawn_at IS NULL AND JSON_LENGTH(c.medicines)>0`;

async function pending(query) {
  const prescriptions=await query(`SELECT c.appointment_id,c.signed_at,c.signed_name,c.registration,
    c.medicines,p.patient_id,p.full_name ${signed} ORDER BY c.signed_at`);
  const fills=await query(`SELECT d.appointment_id,d.line_number FROM pharmacy_dispenses d
    JOIN consultations c USING(appointment_id) WHERE c.withdrawn_at IS NULL`);
  const used=new Set(fills.map(r=>r.appointment_id+'-'+r.line_number));
  return prescriptions.flatMap(({medicines,...rx})=>items(medicines).map((line,i)=>({
    ...rx,line_number:i+1,...line
  })).filter(row=>!used.has(row.appointment_id+'-'+row.line_number)));
}
route('get','/prescriptions',async({query})=>({
  lines:await pending(query),
  batches:await query(`SELECT b.batch_id,b.batch_number,b.quantity_available,b.selling_price,
    DATE_FORMAT(b.expiry_date,'%Y-%m-%d') AS expiry,m.medicine_name,m.dosage_forms
    FROM medicine_batches b JOIN medicines m USING(medicine_id)
    WHERE m.is_active=1 AND b.quantity_available>0 AND b.expiry_date>CURDATE()
      AND b.selling_price IS NOT NULL ORDER BY b.expiry_date,b.batch_id`)
}));

route('post','/dispense',async({body,one,query,uid})=>{
  const visit=number(body.appointment_id), line=number(body.line_number), batch=number(body.batch_id);
  const qty=number(body.quantity), method=body.method;
  check(body.verified===true,'Verify the patient, medicine, strength and quantity before dispensing');
  // Serialize with signing/withdrawal, then lock the selected lot before pricing and posting.
  const rx=await one('SELECT c.medicines '+signed+' AND c.appointment_id=? FOR UPDATE',[visit]);
  check(rx,'Active signed prescription unavailable',409);
  const item=items(rx.medicines)[line-1];
  check(item?.medicine,'Unknown prescription item',404);
  check(!item.units || qty===Number(item.units),'Quantity must match the signed supply',409);
  const stock=await one(`SELECT b.*,m.medicine_name,m.dosage_forms FROM medicine_batches b JOIN medicines m USING(medicine_id)
    WHERE b.batch_id=? AND m.is_active=1 AND b.expiry_date>CURDATE() FOR UPDATE`,[batch]);
  check(stock && stock.quantity_available>=qty,'Insufficient or expired stock',409);
  const label=[stock.medicine_name,stock.dosage_forms].filter(Boolean).join(' ');
  check(normalize(label)===normalize(item.medicine),'Medicine does not match the prescription',409);
  check(stock.selling_price!=null && price(body.unit_price)===price(stock.selling_price),'Review the current batch price',409);
  check(Number(stock.selling_price)===0 ? method==='No charge' : ['Cash','Card','Transfer'].includes(method),'Invalid payment method');
  const result=await query(`INSERT INTO pharmacy_dispenses
    (appointment_id,line_number,prescribed,batch_id,quantity,unit_price,method,recorded_by)
    VALUES(?,?,?,?,?,?,?,?)`,[visit,line,item.medicine,batch,qty,stock.selling_price,method,uid]);
  await query('UPDATE medicine_batches SET quantity_available=quantity_available-? WHERE batch_id=?',[qty,batch]);
  await query('INSERT INTO stock_movements(batch_id,quantity_delta,reason,recorded_by) VALUES(?,?,?,?)',
    [batch,-qty,'Dispense #'+result.insertId,uid]);
  return {id:result.insertId};
});
route('get','/dispense',({query})=>query(`SELECT d.*,p.patient_id,p.full_name,b.batch_number,
  DATE_FORMAT(b.expiry_date,'%Y-%m-%d') AS expiry,c.withdrawn_at,u.full_name AS staff,
  d.quantity*d.unit_price AS total,DATE_FORMAT(d.created_at,'%Y-%m-%d') AS sale_date
  FROM pharmacy_dispenses d JOIN medicine_batches b USING(batch_id)
  JOIN consultations c USING(appointment_id) JOIN appointments a USING(appointment_id)
  JOIN patients p USING(patient_id) JOIN users u ON u.user_id=d.recorded_by ORDER BY d.id DESC`));

route('get','/orders',({query})=>query(`SELECT o.*,m.medicine_name,b.batch_number,o.quantity*o.unit_cost AS total
  FROM pharmacy_orders o JOIN medicines m ON o.medicine_id=m.medicine_id
  LEFT JOIN medicine_batches b ON b.batch_id=o.batch_id ORDER BY o.id DESC`));
route('post','/orders',async({query,one,body,uid})=>{
  const id=number(body.medicine_id);
  check(await one('SELECT medicine_id FROM medicines WHERE medicine_id=? AND is_active=1 FOR UPDATE',[id]),'Inactive medicine',409);
  const result=await query('INSERT INTO pharmacy_orders(medicine_id,supplier,quantity,unit_cost,created_by) VALUES(?,?,?,?,?)',
    [id,text(body.supplier,150),number(body.quantity),price(body.unit_cost),uid]);
  return {id:result.insertId};
});
route('put','/orders/:id',async({query,one,body,uid,params})=>{
  const order=await one(`SELECT *,DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today FROM pharmacy_orders WHERE id=? FOR UPDATE`,[number(params.id)]);
  check(order?.status==='Open','Order already closed or unavailable',409);
  check(['Cancelled','Received'].includes(body.status),'Select receive or cancel');
  let batch=null;
  if (body.status==='Received') {
    check(date(body.expiry_date)>order.today,'Enter a future expiry date');
    check(await one('SELECT medicine_id FROM medicines WHERE medicine_id=? AND is_active=1 FOR UPDATE',[order.medicine_id]),'Inactive medicine',409);
    const result=await query(`INSERT INTO medicine_batches(medicine_id,batch_number,expiry_date,purchase_price,selling_price,quantity_total,quantity_available)
      VALUES(?,?,?,?,?,?,?)`,[order.medicine_id,text(body.batch_number,80),body.expiry_date,order.unit_cost,price(body.selling_price),order.quantity,order.quantity]);
    batch=result.insertId;
    await query('INSERT INTO stock_movements(batch_id,quantity_delta,reason,recorded_by) VALUES(?,?,?,?)',
      [batch,order.quantity,'Purchase order #'+order.id,uid]);
  }
  await query('UPDATE pharmacy_orders SET status=?,batch_id=?,closed_at=NOW(),closed_by=? WHERE id=?',
    [body.status,batch,uid,order.id]);
  return {batch_id:batch};
});
route('get','/notifications',async({query,settings})=>{
  const prefs=await settings();
  const alerts=await query(`SELECT CONCAT(m.medicine_name,' / ',b.batch_number) AS title, 'stock' AS target,
    CONCAT(b.quantity_available,' remaining, expiry ',b.expiry_date) AS detail
    FROM medicine_batches b JOIN medicines m USING(medicine_id)
    WHERE m.is_active=1 AND (b.quantity_available<=10 OR DATEDIFF(b.expiry_date,CURDATE())<=?) ORDER BY b.expiry_date`,[prefs.warning_days]);
  if (prefs.show_queue) {
    const lines=await pending(query);
    if(lines.length) alerts.unshift({title:'Prescriptions',detail:lines.length+' unfilled items',target:'prescriptions'});
    alerts.push(...await query(`SELECT CONCAT('Order #',id) AS title,supplier AS detail,'orders' AS target FROM pharmacy_orders WHERE status='Open'`));
  }
  return alerts;
});
module.exports=router;
