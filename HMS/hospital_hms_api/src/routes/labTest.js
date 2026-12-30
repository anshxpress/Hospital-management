const express = require('express');

const router = express.Router();

const db = require('../config/db');

const pool = db.promise();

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

//http://localhost:4000/labtest/updatelabtest
router.put('/updatelabtest', async (req, res) => {
  try {
    const {
      patient_id,
      patientname,
      testname,
      testdate,
      testtime,
      reportlink,
      referredby,
      performedby,
      reportdate,
      collectiondate,
      testid
    } = req.body;

    await pool.query(`
      UPDATE labtest
      SET
        patient_id = ?,
        patientname = ?,
        testname = ?,
        testdate = ?,
        testtime = ?,
        teststatus = 2,
        reportlink = ?,
        referredby = ?,
        performedby = ?,
        reportdate = ?,
        collectiondate = ?
      WHERE testid = ?
    `,
      [
        patient_id,
        patientname,
        testname,
        testdate,
        testtime,
        reportlink,
        referredby,
        performedby,
        reportdate,
        collectiondate,
        testid
      ]
    );

    res.json({ message: "Result added and test marked as completed" });
  } catch (err) {
    res.status(500).json(err);
  }
});

//http://localhost:4000/labtest/pendingtests
router.get('/pendingtests', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        testid,
        patientname,
        testname,
        referredby,
        priority
      FROM labtest
      WHERE teststatus IN (0,1)
      AND isactive = 1
      ORDER BY testdate DESC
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
      WHERE testid = ?`,
      [testid]
    );

    res.json(rows[0]);

  } catch (err) {

    res.status(500).json(err);

  }

});

// http://localhost:4000/labtest/removelabtest/:testid
router.delete('/removelabtest/:testid', async (req, res) => {
  try {
    const testid = req.params.testid;

    await db.promise().query(
      'UPDATE labtest SET isactive = 0 WHERE testid = ?',
      [testid]
    );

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