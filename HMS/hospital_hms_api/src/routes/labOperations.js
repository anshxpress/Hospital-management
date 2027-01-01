const {department,check,number,text,date}=require('../utils/department');
const {router,route}=department('lab');
route('put','/requests/:id/start',async({query,params})=>{
  const result=await query('UPDATE labtest SET teststatus=1 WHERE testid=? AND teststatus=0 AND isactive=1',[number(params.id)]);
  check(result.affectedRows,'Only pending requests can be started',409);
});
const lotFields=`id,item,lot,unit,quantity,reorder_level,version,DATE_FORMAT(expiry,'%Y-%m-%d') AS expiry,
  DATEDIFF(expiry,CURDATE()) AS days`;
route('get','/stock',async({query})=>({
  lots:await query('SELECT '+lotFields+' FROM lab_lots ORDER BY expiry,id'),
  history:await query(`SELECT m.id,m.created_at,m.delta,m.balance,m.reason,l.item,l.lot,l.unit,u.full_name AS staff
    FROM lab_movements m JOIN lab_lots l ON l.id=m.lot_id JOIN users u ON m.recorded_by=u.user_id ORDER BY m.id DESC`)
}));
route('post','/stock',async({query,one,body,uid})=>{
  const quantity=number(body.quantity);
  const {today}=await one("SELECT DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today");
  check(date(body.expiry)>today,'A new lot must have a future expiry date');
  const {insertId}=await query('INSERT INTO lab_lots(item,lot,unit,expiry,quantity,reorder_level) VALUES(?,?,?,?,?,?)',
    [text(body.item,120),text(body.lot,80),text(body.unit,32),body.expiry,quantity,number(body.reorder_level,true)]);
  await query("INSERT INTO lab_movements(lot_id,delta,balance,reason,recorded_by) VALUES(?,?,?,'Received',?)",
    [insertId,quantity,quantity,uid]);
  return {id:insertId};
});
route('post','/stock/:id',async({query,one,body,uid,params})=>{
  const row=await one('SELECT '+lotFields+' FROM lab_lots WHERE id=? FOR UPDATE',[number(params.id)]);
  check(row && row.version===number(body.version),'Stock changed. Refresh before trying again.',409);
  check(['Received','Used','Discarded'].includes(body.action),'Select a stock movement');
  check(row.days>0 || body.action==='Discarded','Expired lots can only be discarded',409);
  const delta=number(body.quantity)*(body.action==='Received'?1:-1);
  const balance=row.quantity+delta;
  check(balance>=0 && balance<=2147483647,'Check available quantity',409);
  await query('UPDATE lab_lots SET quantity=?,version=version+1 WHERE id=?',[balance,row.id]);
  await query('INSERT INTO lab_movements(lot_id,delta,balance,reason,recorded_by) VALUES(?,?,?,?,?)',
    [row.id,delta,balance,body.action+' - '+text(body.note,180),uid]);
});
const equipmentFields=`id,asset_tag,name,location,status,version,DATE_FORMAT(service_due,'%Y-%m-%d') AS service_due,
  DATEDIFF(service_due,CURDATE()) AS days`;
route('get','/equipment',async({query})=>({
  assets:await query('SELECT '+equipmentFields+' FROM lab_equipment ORDER BY service_due,id'),
  history:await query(`SELECT e.id,e.created_at,e.status,e.note,e.location,DATE_FORMAT(e.service_due,'%Y-%m-%d') AS service_due,
    a.asset_tag,u.full_name AS staff FROM lab_service_events e JOIN lab_equipment a ON e.equipment_id=a.id
    JOIN users u ON e.recorded_by=u.user_id ORDER BY e.id DESC`)
}));
async function equipment({query,one,params,body,uid}) {
  const status=body.status, location=text(body.location,100), due=date(body.service_due);
  check(['Available','Maintenance','Out of service','Retired'].includes(status),'Choose a valid equipment status');
  let id;
  if (params.id) {
    id=number(params.id);
    const result=await query(`UPDATE lab_equipment SET location=?,status=?,service_due=?,version=version+1
      WHERE id=? AND version=? AND status<>'Retired'`,[location,status,due,id,number(body.version)]);
    check(result.affectedRows,'Equipment changed or retired. Refresh before editing.',409);
  } else {
    check(status!=='Retired','Select an initial status');
    const added=await query('INSERT INTO lab_equipment(asset_tag,name,location,status,service_due) VALUES(?,?,?,?,?)',
      [text(body.asset_tag,60),text(body.name,120),location,status,due]);
    id=added.insertId;
  }
  await query('INSERT INTO lab_service_events(equipment_id,status,location,service_due,note,recorded_by) VALUES(?,?,?,?,?,?)',
    [id,status,location,due,text(body.note,300),uid]);
  return {id};
}
route('post','/equipment',equipment);
route('put','/equipment/:id',equipment);

route('get','/reports',async({query,filters})=>{
  const args=[], conditions=['isactive=1','teststatus IN (0,1,2)'];
  for (const [key,op] of [['from','>='],['to','<=']]) {
    if (filters[key]) {
      conditions.push('testdate '+op+' ?');
      args.push(date(filters[key]));
    }
  }
  check(!filters.from || !filters.to || filters.from<=filters.to,'Start date must precede end date');
  return query(`SELECT testcategory AS category,COUNT(*) AS total,SUM(teststatus=0) AS pending,
    SUM(teststatus=1) AS active,SUM(teststatus=2) AS completed,SUM(priority='Urgent' AND teststatus<>2) AS urgent,
    ROUND(AVG(IF(teststatus=2 AND reportdate>=testdate,DATEDIFF(reportdate,testdate),NULL)),1) AS days
    FROM labtest WHERE ${conditions.join(' AND ')} GROUP BY testcategory ORDER BY total DESC,category`,args);
});
route('get','/notifications',async({settings,query})=>{
  const prefs=await settings();
  const stock=await query(`SELECT CONCAT(item,' / ',lot) AS title,'stock' AS target,
    CONCAT(quantity,' ',unit,' remaining, expiry ',expiry) AS detail FROM lab_lots
    WHERE quantity>0 AND DATEDIFF(expiry,CURDATE())<=? OR quantity<=reorder_level ORDER BY expiry`,[prefs.warning_days]);
  const service=await query(`SELECT CONCAT(asset_tag,' / ',name) AS title,'equipment' AS target,
    CONCAT(status,', service due ',service_due) AS detail FROM lab_equipment
    WHERE status<>'Retired' AND (status<>'Available' OR DATEDIFF(service_due,CURDATE())<=?) ORDER BY service_due`,[prefs.warning_days]);
  const queue=prefs.show_queue ? await query(`SELECT CONCAT(priority,' requests') AS title,'tests' AS target,
    CONCAT(COUNT(*),' awaiting completion') AS detail FROM labtest WHERE isactive=1 AND teststatus IN (0,1)
    GROUP BY priority ORDER BY priority='Urgent' DESC`) : [];
  return [...queue,...service,...stock];
});
module.exports=router;
