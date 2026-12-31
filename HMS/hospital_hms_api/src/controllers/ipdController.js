const db = require('../config/db');
const { transaction, handler, RequestError, validId, money } = require('../utils/transaction');

exports.admitPatient = handler(async (req, res) => {
  const { patient_id, doctor_id, room_id, bed_id, admission_type, reason, attendant_name, attendant_phone } = req.body;
  const deposit = req.body.initial_deposit === '' ? 0 : req.body.initial_deposit ?? 0;
  if (![patient_id, doctor_id, room_id, bed_id].every(validId) ||
      !['SCHEDULED', 'EMERGENCY'].includes(admission_type) || !money(deposit)) {
    throw new RequestError(400, 'Invalid admission details');
  }
  const admission_id = await transaction(async conn => {
    // Serialize two concurrent admissions for the same patient even on different beds.
    const [patients] = await conn.query('SELECT patient_id FROM patients WHERE patient_id = ? AND isactive = 1 FOR UPDATE', [patient_id]);
    if (!patients.length) throw new RequestError(404, 'Active patient not found');
    // The patient row already serializes this check. Locking an absent admission here
    // would also lock unrelated insertion gaps and deadlock simultaneous bed claims.
    const [existing] = await conn.query("SELECT admission_id FROM admissions WHERE patient_id = ? AND status = 'ADMITTED'", [patient_id]);
    if (existing.length) throw new RequestError(409, 'Patient is already admitted');
    const [doctors] = await conn.query('SELECT doctor_id FROM doctors WHERE doctor_id = ? AND isactive = 1 AND is_ipd_available = 1 AND is_deleted = 0', [doctor_id]);
    if (!doctors.length) throw new RequestError(409, 'Doctor unavailable');
    const [bed] = await conn.query(
      "UPDATE beds SET status = 'OCCUPIED' WHERE bed_id = ? AND room_id = ? AND status = 'AVAILABLE'", [bed_id, room_id]);
    if (!bed.affectedRows) throw new RequestError(409, 'Bed unavailable in selected room');
    const [[rate]] = await conn.query(
      'SELECT COALESCE(b.daily_charge,r.daily_charge) AS price FROM beds b JOIN rooms r ON r.room_id=b.room_id WHERE b.bed_id=? FOR UPDATE', [bed_id]);
    if (!rate || !money(rate.price)) throw new RequestError(409, 'Set a bed or room rate before admission');
    const [result] = await conn.query(
      `INSERT INTO admissions (patient_id, doctor_id, admission_date, admission_type, reason,
        room_id, bed_id, attendant_name, attendant_phone, initial_deposit, bed_daily_rate, status)
       VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, 'ADMITTED')`,
      [patient_id, doctor_id, admission_type, reason, room_id, bed_id, attendant_name, attendant_phone, deposit, rate.price]);
    return result.insertId;
  });
  res.status(201).json({ message: 'Patient admitted successfully', admission_id });
});

const overview = `SELECT a.admission_id, a.doctor_id, a.patient_id, p.full_name AS patient_name,
  d.full_name AS doctor_name, r.room_number, b.bed_number, a.admission_date, a.discharge_date, a.status
  FROM admissions a
  JOIN patients p ON p.patient_id = a.patient_id
  JOIN doctors d ON d.doctor_id = a.doctor_id
  LEFT JOIN rooms r ON r.room_id = a.room_id
  LEFT JOIN beds b ON b.bed_id = a.bed_id`;

exports.getAdmissions = handler(async (_req, res) => {
  const [rows] = await db.promise().query(overview + ' ORDER BY a.admission_date DESC');
  res.json(rows);
});

exports.getDischarges = handler(async (_req, res) => {
  const [rows] = await db.promise().query(overview + " WHERE a.status = 'DISCHARGED' ORDER BY a.discharge_date DESC");
  res.json(rows.map(row => ({ ...row, discharge_id: row.admission_id })));
});

exports.getAdmissionById = handler(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) throw new RequestError(400, 'Invalid admission');
  const [rows] = await db.promise().query(
    `SELECT summary.*, a.* FROM (${overview}) summary JOIN admissions a USING (admission_id) WHERE a.admission_id = ?`, [id]);
  if (!rows.length) throw new RequestError(404, 'Admission not found');
  const [charges] = await db.promise().query(
    `SELECT 'Treatment' AS kind, treatment_name AS name, cost AS amount, treatment_date AS date FROM ipd_treatments WHERE admission_id = ?
     UNION ALL SELECT 'Service', service_name, total_amount, service_date FROM ipd_services WHERE admission_id = ? ORDER BY date`, [id,id]);
  res.json({ ...rows[0], charges });
});

async function activeStay(conn, id) {
  if (!validId(id)) throw new RequestError(400, 'Invalid admission');
  const [stays] = await conn.query("SELECT bed_id, doctor_id FROM admissions WHERE admission_id = ? AND status = 'ADMITTED' FOR UPDATE", [id]);
  if (!stays.length) throw new RequestError(409, 'No active admission found');
  return stays[0];
}

function charge(service) {
  return handler(async (req, res) => {
    const body = req.body;
    const name = service ? body.service_name : body.treatment_name;
    const amount = service ? body.total_amount : body.cost;
    const date = service ? body.service_date : body.treatment_date;
    if (typeof name !== 'string' || !name.trim() || !money(amount) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        (service && ![body.service_id, body.quantity].every(validId))) {
      throw new RequestError(400, 'Invalid charge details');
    }
    await transaction(async conn => {
      const stay = await activeStay(conn, body.admission_id);
      if (service) {
        await conn.query(`INSERT INTO ipd_services (admission_id, service_id, service_name, quantity, total_amount, service_date, doctor_id)
          VALUES (?, ?, ?, ?, ?, ?, ?)`, [body.admission_id, body.service_id, name, body.quantity, amount, date, stay.doctor_id]);
      } else {
        await conn.query(`INSERT INTO ipd_treatments (admission_id, treatment_name, doctor_id, treatment_date, cost, notes)
          VALUES (?, ?, ?, ?, ?, ?)`, [body.admission_id, name, stay.doctor_id, date, amount, body.notes]);
      }
    });
    res.status(201).json({ message: 'Charge recorded' });
  });
}
exports.addTreatment = charge(false);
exports.addService = charge(true);

exports.dischargePatient = handler(async (req, res) => {
  const { admission_id } = req.body;
  await transaction(async conn => {
    const stay = await activeStay(conn, admission_id);
    const [bed] = await conn.query("UPDATE beds SET status='AVAILABLE' WHERE bed_id=? AND status='OCCUPIED'", [stay.bed_id]);
    if (!bed.affectedRows) throw new RequestError(409, 'Bed status does not match admission');
    await conn.query("UPDATE admissions SET status='DISCHARGED', discharge_date=NOW() WHERE admission_id=?", [admission_id]);
  });
  res.json({ message: 'Patient discharged successfully' });
});

exports.getWards = (req, res) => {

  const sql = `
    SELECT ward_id, ward_name, ward_type, floor_number
    FROM wards
    WHERE isactive = 1
    ORDER BY ward_name
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};

exports.addWard = (req, res) => {

  const { ward_name, ward_type, floor_number } = req.body

  const sql = `
    INSERT INTO wards
    (ward_name, ward_type, floor_number, isactive)
    VALUES (?, ?, ?, 1)
  `

  db.query(
    sql,
    [ward_name, ward_type, floor_number],
    (err, result) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Ward added successfully",
        ward_id: result.insertId
      })
    }
  )
}

exports.updateWard = (req, res) => {

  const { id } = req.params
  const { ward_name, ward_type, floor_number } = req.body

  const sql = `
    UPDATE wards
    SET ward_name = ?, ward_type = ?, floor_number = ?
    WHERE ward_id = ?
  `

  db.query(
    sql,
    [ward_name, ward_type, floor_number, id],
    (err, result) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Ward updated successfully"
      })
    }
  )
}

exports.deleteWard = (req, res) => {

  const { id } = req.params

  const sql = `
    UPDATE wards
    SET isactive = 0
    WHERE ward_id = ?
  `

  db.query(sql, [id], (err, result) => {

    if (err) return res.status(500).json(err)

    res.json({
      message: "Ward deleted successfully"
    })

  })

}

exports.getRoomsByWard = (req, res) => {

  const { ward_id } = req.params;

  const sql = `
    SELECT room_id, room_number, room_type, total_beds, daily_charge
    FROM rooms
    WHERE ward_id = ? AND status = 'AVAILABLE'
    ORDER BY room_number
  `;

  db.query(sql, [ward_id], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};

exports.getRooms = (req, res) => {

  const sql = `
    SELECT
      r.room_id,
      r.ward_id,
      r.room_number,
      r.room_type,
      r.total_beds,
      r.daily_charge,
      w.ward_name
    FROM rooms r
    JOIN wards w ON w.ward_id = r.ward_id
    ORDER BY r.room_number
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};

exports.addRoom = (req, res) => {

  const { ward_id, room_number, room_type, total_beds, daily_charge } = req.body

  const sql = `
    INSERT INTO rooms
    (ward_id, room_number, room_type, total_beds, daily_charge, status)
    VALUES (?, ?, ?, ?, ?, 'AVAILABLE')
  `

  db.query(
    sql,
    [ward_id, room_number, room_type, total_beds, daily_charge],
    (err, result) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Room added successfully"
      })
    }
  )
}

exports.updateRoom = (req, res) => {

  const { id } = req.params
  const { ward_id, room_number, room_type, total_beds, daily_charge } = req.body

  const sql = `
    UPDATE rooms
    SET ward_id=?, room_number=?, room_type=?, total_beds=?, daily_charge=?
    WHERE room_id=?
  `

  db.query(
    sql,
    [ward_id, room_number, room_type, total_beds, daily_charge, id],
    (err, result) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Room updated successfully"
      })
    }
  )
}

exports.deleteRoom = (req, res) => {

  const { id } = req.params

  const sql = `
    DELETE FROM rooms
    WHERE room_id = ?
  `

  db.query(sql, [id], (err) => {
    if (err) return res.status(500).json(err)

    res.json({
      message: "Room deleted successfully"
    })
  })
}

exports.getAvailableBeds = (req, res) => {

  const { room_id } = req.params;

  const sql = `
    SELECT bed_id, bed_number, bed_type, daily_charge
    FROM beds
    WHERE room_id = ?
    AND status = 'AVAILABLE'
  `;

  db.query(sql, [room_id], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};

exports.getBeds = (req, res) => {

  const sql = `
    SELECT
      b.bed_id,
      b.bed_number,
      b.bed_type, b.room_id, b.daily_charge,
      b.status,
      r.room_number,
      w.ward_name
    FROM beds b
    JOIN rooms r ON r.room_id = b.room_id
    JOIN wards w ON w.ward_id = r.ward_id
    ORDER BY b.bed_number
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};

function saveBed(edit) {
  return handler(async (req, res) => {
    const { room_id, bed_number, bed_type, daily_charge } = req.body;
    if (!validId(room_id) || !String(bed_number || '').trim() || !bed_type || !money(daily_charge)) {
      throw new RequestError(400, 'Invalid bed details');
    }
    await transaction(async conn => {
      const [[room]] = await conn.query("SELECT total_beds FROM rooms WHERE room_id=? AND status='AVAILABLE' FOR UPDATE", [room_id]);
      if (!room) throw new RequestError(409, 'Room unavailable');
      const [[count]] = await conn.query('SELECT COUNT(*) AS n FROM beds WHERE room_id=? AND bed_id<>?', [room_id, req.params.id || 0]);
      if (count.n >= room.total_beds) throw new RequestError(409, 'Room at capacity');
      const values = { room_id, bed_number, bed_type, daily_charge };
      if (edit) {
        const [result] = await conn.query("UPDATE beds SET ? WHERE bed_id=? AND status='AVAILABLE'", [values, req.params.id]);
        if (!result.affectedRows) throw new RequestError(409, 'Only available beds can be changed');
      } else {
        await conn.query("INSERT INTO beds SET ?", [{ ...values, status:'AVAILABLE' }]);
      }
    });
    res.status(edit ? 200 : 201).json({ message: 'Bed saved' });
  });
}

exports.addBed = saveBed(false);
exports.updateBed = saveBed(true);
exports.deleteBed = handler(async (req, res) => {
  const [result] = await db.promise().query(
    "DELETE FROM beds WHERE bed_id=? AND status='AVAILABLE' AND NOT EXISTS (SELECT 1 FROM admissions WHERE bed_id=?)",
    [req.params.id, req.params.id]);
  if (!result.affectedRows) throw new RequestError(409, 'Only unused, available beds can be removed');
  res.json({ message: 'Bed removed' });
});

exports.getIPDDoctors = (req, res) => {

  const sql = `
    SELECT doctor_id, full_name, specialization
    FROM doctors
    WHERE is_ipd_available = 1 AND is_deleted = 0
    AND isactive = 1
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};