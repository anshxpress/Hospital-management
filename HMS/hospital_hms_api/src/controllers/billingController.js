const db = require('../config/db');

const { calculateInvoice, statuses } = require('../utils/billing');
const { handler, transaction, RequestError, validId } = require('../utils/transaction');
const { randomBytes } = require('crypto');

// Return charge descriptions for billing without exposing the clinical record.
exports.getSources = handler(async (req, res) => {
    const { patientId } = req.params;
    if (!validId(patientId)) throw new RequestError(400, 'Invalid patient');
    const [rows] = await db.promise().query(
      `SELECT 'appointment' AS kind, a.appointment_id AS id, a.doctor_id, 'Consultation' AS description,
              GREATEST(0,COALESCE(a.fees,0)-COALESCE(a.discount,0)) AS amount
       FROM appointments a WHERE a.patient_id=? AND a.status='Completed'
         AND NOT EXISTS (SELECT 1 FROM billing b WHERE b.appointment_id=a.appointment_id AND b.isactive=1)
       UNION ALL
       SELECT 'admission', a.admission_id, a.doctor_id, c.description, c.amount
       FROM admissions a JOIN (
         SELECT admission_id, treatment_name AS description, cost AS amount FROM ipd_treatments
         UNION ALL SELECT admission_id, service_name, total_amount FROM ipd_services
       ) c ON c.admission_id=a.admission_id
       WHERE a.patient_id=? AND a.status='DISCHARGED'
         AND NOT EXISTS (SELECT 1 FROM billing b WHERE b.admission_id=a.admission_id AND b.isactive=1)`,
       [patientId,patientId]);
    const sources = new Map();
    for (const row of rows) {
        const key = row.kind + '-' + row.id;
        if (!sources.has(key)) sources.set(key, { key, kind:row.kind, id:row.id, doctor:row.doctor_id, items:[] });
        sources.get(key).items.push({ description:row.description, quantity:1, unit_price:row.amount, amount:row.amount });
    }
    res.json({ success:true, data:[...sources.values()] });
});

// Get all invoices
exports.getAllInvoices = async (req, res) => {
    try {
        const query = `
            SELECT b.*, p.full_name as patient_name, d.full_name as doctor_name
            FROM billing b
            JOIN patients p ON p.patient_id = b.patient_id
            LEFT JOIN doctors d ON d.doctor_id = b.doctor_id
            WHERE b.isactive = 1 ORDER BY b.created_at DESC
        `;
        const [invoices] = await db.promise().query(query);
        
        res.status(200).json({
            success: true,
            data: invoices
        });
    } catch (error) {
        console.error("Error fetching invoices:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch invoices",
            error: error.message
        });
    }
};

// Get invoice by ID
exports.getInvoiceById = async (req, res) => {
    try {
        const { id } = req.params;
        const query = `
            SELECT b.*, p.full_name as patient_name, p.mobile as patient_phone, p.email as patient_email, d.full_name as doctor_name
            FROM billing b
            JOIN patients p ON p.patient_id = b.patient_id
            LEFT JOIN doctors d ON d.doctor_id = b.doctor_id
            WHERE b.id = ? AND b.isactive = 1
        `;
        const [invoice] = await db.promise().query(query, [id]);
        
        if (invoice.length === 0) {
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        
        const itemsQuery = `SELECT * FROM billing_items WHERE billing_id = ?`;
        const [items] = await db.promise().query(itemsQuery, [id]);
        
        res.status(200).json({
            success: true,
            data: {
                ...invoice[0],
                items
            }
        });
    } catch (error) {
        console.error("Error fetching invoice details:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch invoice details",
            error: error.message
        });
    }
};

// Create an invoice
exports.createInvoice = handler(async (req, res) => {
    const { items, total_amount, discount, tax_amount, net_amount } = calculateInvoice(req.body);
    const { patient_id, bill_date, due_date, payment_status, payment_method, notes, appointment_id, admission_id } = req.body;
    const doctor = req.body.doctor_id ? Number(String(req.body.doctor_id).replace(/^DOC-/, '')) : null;
    if ((req.body.doctor_id && !validId(doctor)) || (appointment_id && !validId(appointment_id)) ||
        (admission_id && !validId(admission_id))) throw new RequestError(400, 'Invalid billing reference');
    if (appointment_id && admission_id) throw new RequestError(400, 'Choose one source per invoice');
    const invoice_number = 'INV-' + randomBytes(8).toString('hex').toUpperCase();
    const id = await transaction(async conn => {
        const [patients] = await conn.query('SELECT patient_id FROM patients WHERE patient_id=? AND isactive=1', [patient_id]);
        if (!patients.length) throw new RequestError(404, 'Patient not found');
        if (doctor) {
            const [doctors] = await conn.query('SELECT doctor_id FROM doctors WHERE doctor_id=? AND is_deleted=0', [doctor]);
            if (!doctors.length) throw new RequestError(404, 'Doctor not found');
        }
        for (const [table, key, ref] of [['appointments', 'appointment_id', appointment_id], ['admissions', 'admission_id', admission_id]]) {
            if (!ref) continue;
            const [rows] = await conn.query('SELECT doctor_id, status FROM ?? WHERE ??=? AND patient_id=? FOR UPDATE', [table, key, ref, patient_id]);
            const expected = key === 'appointment_id' ? 'Completed' : 'DISCHARGED';
            if (!rows.length || rows[0].status !== expected || Number(rows[0].doctor_id) !== doctor) {
                throw new RequestError(400, 'Billing source is incomplete or does not match patient and doctor');
            }
            const [billed] = await conn.query('SELECT id FROM billing WHERE ??=? AND isactive=1 FOR UPDATE', [key,ref]);
            if (billed.length) throw new RequestError(409, 'This visit has already been billed');
        }
        const [result] = await conn.query('INSERT INTO billing SET ?', [{
            invoice_number, patient_id, doctor_id: doctor, appointment_id: appointment_id || null, admission_id: admission_id || null,
            bill_date, due_date: due_date || null, total_amount, discount, tax_amount, net_amount,
            payment_status: payment_status || 'Pending', payment_method: payment_method || null, notes: notes || null
        }]);
        const values = items.map(item => [result.insertId, item.description, item.quantity, item.unit_price, item.amount]);
        await conn.query('INSERT INTO billing_items (billing_id,description,quantity,unit_price,amount) VALUES ?', [values]);
        return result.insertId;
    });
    res.status(201).json({ success: true, message: 'Invoice created successfully', data: { id, invoice_number } });
});

// Update an invoice
exports.updateInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        const { payment_status, payment_method, notes } = req.body;
        if (!statuses.includes(payment_status)) return res.status(400).json({ message: 'Invalid payment status' });
        
        const updateQuery = `
            UPDATE billing
            SET payment_status = ?, payment_method = ?, notes = ?
            WHERE id = ? AND isactive = 1
        `;
        const [result] = await db.promise().query(updateQuery, [payment_status, payment_method, notes, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        
        res.status(200).json({
            success: true,
            message: "Invoice updated successfully"
        });
    } catch (error) {
        console.error("Error updating invoice:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update invoice",
            error: error.message
        });
    }
};

// Delete an invoice
exports.deleteInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        // Soft deleting
        const updateQuery = `UPDATE billing SET isactive = 0 WHERE id = ? AND isactive = 1`;
        const [result] = await db.promise().query(updateQuery, [id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Invoice not found" });
        }
        
        res.status(200).json({
            success: true,
            message: "Invoice deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting invoice:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete invoice",
            error: error.message
        });
    }
};
