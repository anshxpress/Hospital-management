const express = require('express');

const router = express.Router();

const db = require('../config/db');

const pool = db.promise();
router.use(require('./labOperations'));

//http://localhost:4000/labtest/dashboarddata
router.get('/dashboarddata', async (req, res) => {
  try {
    const [stats, tests, categories] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) as total,
          SUM(teststatus = 0) as pending,
          SUM(teststatus = 1) as active,
          SUM(teststatus = 2) as completed,
          SUM(YEAR(testdate)=YEAR(CURDATE()) AND MONTH(testdate)=MONTH(CURDATE())) AS monthly,
          SUM(DATE(testdate) = CURDATE()) as today
        FROM labtest
        WHERE isactive = 1
      `),

      pool.query(`
        SELECT 
          testid,
          patientname,
          testname,
          referredby,
          priority,
          CASE
            WHEN teststatus = 0 THEN 'Pending'
            WHEN teststatus = 1 THEN 'Active'
            WHEN teststatus = 2 THEN 'Completed'
            WHEN teststatus = 3 THEN 'Cancelled'
          END as teststatus
        FROM labtest
        WHERE isactive = 1
        AND teststatus IN (0,1)
        ORDER BY testdate DESC
        LIMIT 5
      `),

      pool.query(`
        SELECT 
          testcategory,
          COUNT(*) as count
        FROM labtest
        WHERE isactive = 1
        GROUP BY testcategory
      `)
    ]);

    res.json({
      stats: stats[0][0],
      tests: tests[0],
      categories: categories[0]
    });
  } catch (err) {
    res.status(500).json(err);
  }
});

const { handler, RequestError, validId, transaction } = require('../utils/transaction');

router.post('/requests', handler(async (req, res) => {
  const { patient_id, testname, testcategory, referredby, priority } = req.body;
  if (!validId(patient_id) || ![testname, testcategory, referredby].every(s => typeof s === 'string' && s.trim()) ||
      !['Normal','Urgent'].includes(priority)) throw new RequestError(400, 'Invalid test request');
  const [result] = await pool.query(
    `INSERT INTO labtest (patient_id,patientname,testname,testcategory,referredby,priority,testdate,testtime,teststatus,isactive)
     SELECT patient_id,full_name,?,?,?,?,CURDATE(),CURTIME(),0,1 FROM patients WHERE patient_id=? AND isactive=1`,
    [testname,testcategory,referredby,priority,patient_id]);
  if (!result.affectedRows) throw new RequestError(404, 'Active patient not found');
  res.status(201).json({ success:true, data:{ testid:result.insertId } });
}));

const upload = require('multer')({
  limits:{fileSize:5*1024*1024, files:1, fields:4, fieldSize:1024, parts:6}
}).single('report');

router.put('/updatelabtest', (req,res,next) => upload(req,res,err => {
  if (!err) return next();
  next(new RequestError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400,'Upload one PDF up to 5 MB'));
}), handler(async (req,res) => {
  const { performedby, reportlink, reportdate, testid } = req.body;
  const pdf = req.file;
  if (!validId(testid) || typeof performedby !== 'string' || !performedby.trim() || performedby.length > 150 ||
      typeof reportdate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(reportdate) ||
      !Number.isFinite(Date.parse(reportdate)) || new Date(reportdate).toISOString().slice(0,10) !== reportdate) {
    throw new RequestError(400,'Invalid report details');
  }
  if (pdf) {
    if (reportlink || pdf.mimetype !== 'application/pdf' || pdf.buffer.subarray(0,5).toString() !== '%PDF-' ||
        !pdf.buffer.subarray(-1024).includes('%%EOF')) throw new RequestError(400,'Choose a valid PDF without a separate URL');
  } else if (typeof reportlink !== 'string' || !/^https?:\/\/[^\s]+$/i.test(reportlink) || reportlink.length > 2048) {
    throw new RequestError(400,'Select a PDF or enter a report URL');
  }
  await transaction(async conn => {
    const [result] = await conn.query(
      `UPDATE labtest SET teststatus=2, reportlink=?, performedby=?, reportdate=?
       WHERE testid=? AND isactive=1 AND teststatus IN (0,1) AND testdate<=?`,
      [pdf ? '/api/lab/reports/'+testid : reportlink, performedby.trim(), reportdate, testid, reportdate]);
    if (!result.affectedRows) throw new RequestError(409,'Test is unavailable, already completed or dated after the report');
    if (pdf) await conn.query('INSERT INTO lab_reports(testid, document, uploaded_by) VALUES (?,?,?)',
      [testid,pdf.buffer,req.user.user_id]);
  });
  res.json({success:true,message:'Result recorded'});
}));

router.get('/reports/:id',handler(async (req,res) => {
  if (!validId(req.params.id)) throw new RequestError(400,'Invalid test');
  const [[row]] = await pool.query(
    'SELECT r.document FROM lab_reports r JOIN labtest l USING(testid) WHERE l.testid=? AND l.isactive=1 AND l.teststatus=2',
    [req.params.id]);
  if (!row) throw new RequestError(404,'Report unavailable');
  res.set('X-Content-Type-Options','nosniff').attachment('report-'+req.params.id+'.pdf').send(row.document);
}));

//http://localhost:4000/labtest/pendingtests
router.get('/pendingtests', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        testid,
        patientname,
        testname,
        referredby,
        teststatus,
        priority
      FROM labtest
      WHERE teststatus IN (0,1)
      AND isactive = 1
      ORDER BY priority='Urgent' DESC, testdate, testid
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json(err);
  }
});

//http://localhost:4000/labtest/results
router.get('/results', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        testid,
        patientname,
        testname,
        testcategory,
        priority,
        referredby,
        performedby,
        reportdate,
        reportlink,
        'Completed' as teststatus
      FROM labtest
      WHERE teststatus = 2
      AND isactive = 1
      ORDER BY reportdate DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json(err);
  }
});

// http://localhost:4000/labtest/gettest/:testid
router.get('/gettest/:testid', async (req, res) => {

  try {

    const testid = req.params.testid;

    const [rows] = await db.promise().query(
      `SELECT 
        testid,
        patient_id,
        patientname,
        testname,
        testcategory,
        priority,
        testdate,
        testtime,
        referredby,
        performedby,
        reportdate,
        reportlink,
        teststatus
      FROM labtest
      WHERE testid = ? AND isactive = 1`,
      [testid]
    );

    if (!rows.length) return res.status(404).json({ message: 'Test not found' });
    res.json(rows[0]);

  } catch (err) {

    res.status(500).json(err);

  }

});

// http://localhost:4000/labtest/removelabtest/:testid
router.delete('/removelabtest/:testid', async (req, res) => {
  try {
    const testid = req.params.testid;

    const [result] = await db.promise().query(
      'UPDATE labtest SET isactive = 0, teststatus = 3 WHERE testid = ? AND teststatus IN (0,1) AND isactive=1',
      [testid]
    );

    if (!result.affectedRows) return res.status(409).json({ message: 'Test cannot be cancelled' });
    res.json({ message: "Test cancelled successfully" });
  } catch (err) {
    res.status(500).json(err);
  }
});

// http://localhost:4000/labtest/patients
router.get('/patients', async (req, res) => {

  try {

    const [rows] = await pool.query(`
      SELECT
        patient_id,
        patientname,
        COUNT(*) as total_tests,
        MAX(testdate) as last_test_date
      FROM labtest
      WHERE isactive = 1
      GROUP BY patient_id, patientname
      ORDER BY last_test_date DESC
    `);

    res.json(rows);

  } catch (err) {

    res.status(500).json(err);

  }

});

// http://localhost:4000/labtest/patienthistory/:patient_id
router.get('/patienthistory/:patient_id', async (req, res) => {

  try {

    const patient_id = req.params.patient_id;

    const [rows] = await pool.query(`
      SELECT
        testid,
        testname,
        referredby,
        testdate,
        reportdate,
        teststatus,
        reportlink
      FROM labtest
      WHERE patient_id = ?
      AND isactive = 1
      ORDER BY testdate DESC
    `, [patient_id]);

    res.json(rows);

  } catch (err) {

    res.status(500).json(err);

  }

});

module.exports = router;