const router = require('express').Router();
const db = require('../config/db').promise();
const { handler, validId, money, RequestError, transaction } = require('../utils/transaction');

function text(value, limit, required=false) {
  if (!required && (value == null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new RequestError(400,'Missing or invalid text field');
  }
  return value.trim();
}
function id(value) {
  if (!validId(value)) throw new RequestError(400,'Invalid identifier or quantity');
  return Number(value);
}
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10)!==value) {
    throw new RequestError(400,'Invalid batch date');
  }
  return value;
}
function metadata(body) {
  const fields = {};
  if ('rack_location' in body) fields.rack_location = text(body.rack_location,100);
  for (const field of ['purchase_price','selling_price','mrp','gst_percentage','discount_percentage']) {
    if (body[field] == null || body[field] === '') continue;
    if (!money(body[field]) || (field.endsWith('percentage') && Number(body[field]) > 100)) {
      throw new RequestError(400,'Invalid price or percentage');
    }
    fields[field] = body[field];
  }
  return fields;
}
const batches = `SELECT b.*,m.medicine_name, DATE_FORMAT(b.expiry_date,'%Y-%m-%d') AS expiry,
    DATEDIFF(b.expiry_date,CURDATE()) AS days_left FROM medicine_batches b JOIN medicines m USING(medicine_id)`;
router.get(['/','/active-medicines'],handler(async (_req,res) => {
  const [data] = await db.query('SELECT * FROM medicines WHERE is_active=1 ORDER BY medicine_name,medicine_id');
  res.json({success:true,data});
}));
router.get('/batches', handler(async (_req,res) => {
  const [data] = await db.query(batches+' WHERE m.is_active=1 ORDER BY b.expiry_date,b.batch_id');
  res.json({success:true,data});
}));
router.get('/movements', handler(async (_req,res) => {
  const [data] = await db.query(`SELECT s.id,s.created_at,s.quantity_delta,s.reason,s.recorded_by,
    m.medicine_name,b.batch_number FROM stock_movements s JOIN medicine_batches b USING(batch_id)
    JOIN medicines m USING(medicine_id) ORDER BY s.id DESC LIMIT 50`);
  res.json({success:true,data});
}));
router.get('/getMedicine/:medicine_id', handler(async (req,res) => {
  const [[data]] = await db.query('SELECT * FROM medicines WHERE medicine_id=? AND is_active=1',[id(req.params.medicine_id)]);
  if (!data) throw new RequestError(404,'Medicine unavailable');
  res.json({success:true,data});
}));
router.get('/getMedicineBatch/:batch_id',handler(async (req,res) => {
  const [[data]] = await db.query(batches+' WHERE b.batch_id=?',[id(req.params.batch_id)]);
  if (!data) throw new RequestError(404,'Batch unavailable');
  res.json({success:true,data});
}));

const save = handler(async (req,res) => {
  const fields = {medicine_name:text(req.body.medicine_name,150,true)};
  for (const [field,limit] of Object.entries({generic_name:150,brand_name:150,dosage_forms:150,
      composition:255,manufacturer:150,description:2048,item_type:80,category_name:100})) {
    if (field in req.body) fields[field] = text(req.body[field],limit);
  }
  if (req.method==='POST') {
    const [saved] = await db.query('INSERT INTO medicines SET ?', [fields]);
    return res.status(201).json({success:true,data:{medicine_id:saved.insertId}});
  }
  const [result] = await db.query('UPDATE medicines SET ? WHERE medicine_id=? AND is_active=1',[fields,id(req.params.medicine_id)]);
  if (!result.affectedRows) throw new RequestError(404,'Medicine unavailable');
  res.json({success:true});
});
router.post(['/','/addMedicine'],save);
router.put('/editMedicine/:medicine_id',save);
router.delete('/deleteMedicine/:medicine_id',handler(async (req,res) => {
  await transaction(async conn => {
    const key = id(req.params.medicine_id);
    const [[medicine]] = await conn.query('SELECT medicine_id FROM medicines WHERE medicine_id=? AND is_active=1 FOR UPDATE',[key]);
    if (!medicine) throw new RequestError(404,'Medicine unavailable');
    const [stock] = await conn.query('SELECT batch_id FROM medicine_batches WHERE medicine_id=? AND quantity_available>0',[key]);
    if (stock.length) throw new RequestError(409,'Record remaining stock before archiving');
    const [orders]=await conn.query("SELECT id FROM pharmacy_orders WHERE medicine_id=? AND status='Open'",[key]);
    if (orders.length) throw new RequestError(409,'Receive or cancel the open purchase orders before archiving');
    await conn.query('UPDATE medicines SET is_active=0 WHERE medicine_id=?',[key]);
  });
  res.json({success:true});
}));

router.post(['/batches','/addMedicineBatch'],handler(async (req,res) => {
  const body = req.body;
  const medicine_id = id(body.medicine_id);
  const quantity = id(body.quantity_total);
  const expiry_date = date(body.expiry_date);
  const manufacture_date = body.manufacture_date ? date(body.manufacture_date) : null;
  if (quantity > 2147483647 || (manufacture_date && manufacture_date >= expiry_date)) {
    throw new RequestError(400,'Check batch quantity and dates');
  }
  const batch_id = await transaction(async conn => {
    const [[medicine]] = await conn.query("SELECT medicine_id,DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS today FROM medicines WHERE medicine_id=? AND is_active=1 FOR UPDATE",[medicine_id]);
    if (!medicine) throw new RequestError(404,'Medicine unavailable');
    if (expiry_date <= medicine.today || manufacture_date > medicine.today) throw new RequestError(400,'Check manufacture and expiry dates');
    const [batch] = await conn.query('INSERT INTO medicine_batches SET ?', [{...metadata(body),medicine_id,
      batch_number:text(body.batch_number,80,true),expiry_date,manufacture_date,quantity_total:quantity,quantity_available:quantity}]);
    await conn.query("INSERT INTO stock_movements(batch_id,quantity_delta,reason,recorded_by) VALUES (?,?,'Received',?)",
      [batch.insertId,quantity,req.user.user_id]);
    return batch.insertId;
  });
  res.status(201).json({success:true,data:{batch_id}});
}));

router.post('/batches/:id/adjust',handler(async (req,res) => {
  const key = id(req.params.id);
  const {quantity_delta:delta,expected_quantity:previous} = req.body;
  const reason = text(req.body.reason,200,true);
  if (!Number.isSafeInteger(delta) || !delta || !Number.isInteger(previous)) throw new RequestError(400,'Enter a whole stock change and current quantity');
  const quantity_available = await transaction(async conn => {
    const [[batch]] = await conn.query('SELECT * FROM medicine_batches WHERE batch_id=? FOR UPDATE',[key]);
    if (!batch) throw new RequestError(404,'Batch unavailable');
    const next = batch.quantity_available + delta;
    if (previous !== batch.quantity_available || next < 0 || next > batch.quantity_total) {
      throw new RequestError(409,'Stock changed or quantity exceeds batch limits. Refresh and review.');
    }
    if (delta > 0) {
      const [[active]] = await conn.query('SELECT medicine_id FROM medicines WHERE medicine_id=? AND is_active=1 FOR UPDATE',[batch.medicine_id]);
      if (!active) throw new RequestError(409,'Medicine archived');
    }
    await conn.query('UPDATE medicine_batches SET quantity_available=? WHERE batch_id=?',[next,key]);
    await conn.query('INSERT INTO stock_movements(batch_id,quantity_delta,reason,recorded_by) VALUES (?,?,?,?)',
      [key,delta,reason,req.user.user_id]);
    return next;
  });
  res.json({success:true,data:{quantity_available}});
}));
router.put('/editMedicineBatch/:batch_id',handler(async (req,res) => {
  if (Object.keys(req.body).some(key => !['purchase_price','selling_price','mrp','rack_location','gst_percentage','discount_percentage'].includes(key))) {
    throw new RequestError(400,'Only location and prices are editable. Record stock adjustments separately.');
  }
  const fields = metadata(req.body);
  if (!Object.keys(fields).length) throw new RequestError(400,'No batch details supplied');
  const [result] = await db.query('UPDATE medicine_batches SET ? WHERE batch_id=?',[fields,id(req.params.batch_id)]);
  if (!result.affectedRows) throw new RequestError(404,'Batch unavailable');
  res.json({success:true});
}));
router.delete('/deleteMedicineBatch/:batch_id',(_req,res) => res.status(409).json({message:'Batch history is retained. Record an adjustment instead.'}));
module.exports = router;
