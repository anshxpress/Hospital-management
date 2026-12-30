const db = require("../config/db");

exports.admitPatient = async (req, res) => {
  const {
    patient_id,
    doctor_id,
    admission_type,
    reason,
    room_id,
    bed_id,
    attendant_name,
    attendant_phone,
    initial_deposit
  } = req.body;

  const connection = db.promise();

  try {
    await connection.beginTransaction();

    // Check if patient already admitted
    const [existingAdmission] = await connection.query(
      `SELECT admission_id
       FROM admissions
       WHERE patient_id = ?
       AND status = 'ADMITTED'`,
      [patient_id]
    );

    if (existingAdmission.length > 0) {
      await connection.rollback();
      return res.status(400).json({
        message: "Patient is already admitted"
      });
    }

    // Check if bed is available
    const [bed] = await connection.query(
      `SELECT status
       FROM beds
       WHERE bed_id = ?`,
      [bed_id]
    );

    if (!bed.length || bed[0].status !== "AVAILABLE") {
      await connection.rollback();
      return res.status(400).json({
        message: "Bed is not available"
      });
    }

    // Insert admission
    const [result] = await connection.query(
      `INSERT INTO admissions
      (
        patient_id,
        doctor_id,
        admission_date,
        admission_type,
        reason,
        room_id,
        bed_id,
        attendant_name,
        attendant_phone,
        initial_deposit,
        status
      )
      VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, 'ADMITTED')`,
      [
        patient_id,
        doctor_id,
        admission_type,
        reason,
        room_id,
        bed_id,
        attendant_name,
        attendant_phone,
        initial_deposit
      ]
    );

    const admission_id = result.insertId;

    // Update bed status
    await connection.query(
      `UPDATE beds
       SET status = 'OCCUPIED'
       WHERE bed_id = ?`,
      [bed_id]
    );

    await connection.commit();

    res.json({
      message: "Patient admitted successfully",
      admission_id: admission_id
    });

  } catch (error) {
    await connection.rollback();

    console.error(error);

    res.status(500).json({
      message: "Error admitting patient"
    });
  }
};

exports.getAdmissions = (req, res) => {

  const sql = `
  SELECT
    a.admission_id,
    p.full_name AS patient_name,
    d.full_name AS doctor_name,
    r.room_number,
    b.bed_number,
    a.admission_date,
    a.status
  FROM admissions a
  JOIN patients p ON p.patient_id = a.patient_id
  JOIN doctors d ON d.doctor_id = a.doctor_id
  LEFT JOIN rooms r ON r.room_id = a.room_id
  LEFT JOIN beds b ON b.bed_id = a.bed_id
  ORDER BY a.admission_date DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

exports.getAdmissionById = (req, res) => {

  const { id } = req.params;

  const sql = `
    SELECT *
    FROM admissions
    WHERE admission_id = ?
  `;

  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result[0]);
  });
};

exports.addTreatment = (req, res) => {

  const {
    admission_id,
    treatment_name,
    doctor_id,
    treatment_date,
    cost,
    notes
  } = req.body;

  const sql = `
  INSERT INTO ipd_treatments
  (admission_id, treatment_name, doctor_id, treatment_date, cost, notes)
  VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [admission_id, treatment_name, doctor_id, treatment_date, cost, notes],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Treatment added successfully" });
    }
  );
};

exports.addService = (req, res) => {

  const {
    admission_id,
    service_id,
    service_name,
    quantity,
    total_amount,
    service_date,
    doctor_id
  } = req.body;

  const sql = `
  INSERT INTO ipd_services
  (admission_id, service_id, service_name, quantity, total_amount, service_date, doctor_id)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      admission_id,
      service_id,
      service_name,
      quantity,
      total_amount,
      service_date,
      doctor_id
    ],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Service added successfully" });
    }
  );
};

exports.dischargePatient = (req, res) => {

  const { admission_id, bed_id } = req.body;

  const dischargeSql = `
    UPDATE admissions
    SET status='DISCHARGED', discharge_date=NOW()
    WHERE admission_id=?
  `;

  db.query(dischargeSql, [admission_id], (err) => {
    if (err) return res.status(500).json(err);

    const freeBed = `
      UPDATE beds
      SET status='AVAILABLE'
      WHERE bed_id=?
    `;

    db.query(freeBed, [bed_id]);

    res.json({ message: "Patient discharged successfully" });
  });
};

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
      b.bed_type,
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

exports.addBed = (req, res) => {

  const { room_id, bed_number, bed_type, daily_charge } = req.body

  const sql = `
    INSERT INTO beds
    (room_id, bed_number, bed_type, daily_charge, status)
    VALUES (?, ?, ?, ?, 'AVAILABLE')
  `

  db.query(
    sql,
    [room_id, bed_number, bed_type, daily_charge],
    (err) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Bed added successfully"
      })
    }
  )
}

exports.updateBed = (req, res) => {

  const { id } = req.params
  const { room_id, bed_number, bed_type, daily_charge } = req.body

  const sql = `
    UPDATE beds
    SET room_id=?, bed_number=?, bed_type=?, daily_charge=?
    WHERE bed_id=?
  `

  db.query(
    sql,
    [room_id, bed_number, bed_type, daily_charge, id],
    (err) => {
      if (err) return res.status(500).json(err)

      res.json({
        message: "Bed updated successfully"
      })
    }
  )
}

exports.deleteBed = (req, res) => {

  const { id } = req.params

  const sql = `
    DELETE FROM beds
    WHERE bed_id=?
  `

  db.query(sql, [id], (err) => {

    if (err) return res.status(500).json(err)

    res.json({
      message: "Bed deleted successfully"
    })

  })

}

exports.getIPDDoctors = (req, res) => {

  const sql = `
    SELECT doctor_id, full_name, specialization
    FROM doctors
    WHERE is_ipd_available = 1
    AND isactive = 1
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });

};