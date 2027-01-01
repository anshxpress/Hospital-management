const db = require('../config/db');
const { calculateInvoice, balance, entryBalance, cents, decimal } = require('../utils/billing');
const { handler, transaction, RequestError, validId, money } = require('../utils/transaction');
const { randomBytes } = require('crypto');

// Issue only the charges the accountant reviewed. The visit is locked before
// the first consistent read on issue, so concurrent issuers see the prior bill.
async function sources(conn, patientId, filter) {
    const [rows] = await conn.query(
      `SELECT 'appointment' AS kind, a.appointment_id AS id, a.doctor_id, 'Consultation' AS description,
              GREATEST(0,COALESCE(a.fees,0)-COALESCE(a.discount,0)) AS amount,
              0 AS deposit, NULL AS rate, NULL AS seconds
       FROM appointments a WHERE a.patient_id=? AND a.status='Completed'
         AND NOT EXISTS (SELECT 1 FROM billing b WHERE b.appointment_id=a.appointment_id AND b.isactive=1)
       UNION ALL
       SELECT 'admission', a.admission_id, a.doctor_id, c.description, c.amount,
              a.initial_deposit, a.bed_daily_rate,
              TIMESTAMPDIFF(SECOND,a.admission_date,a.discharge_date)
       FROM admissions a LEFT JOIN (
         SELECT admission_id, treatment_name AS description, cost AS amount FROM ipd_treatments
         UNION ALL SELECT admission_id, service_name, total_amount FROM ipd_services
       ) c ON c.admission_id=a.admission_id
       WHERE a.patient_id=? AND a.status='DISCHARGED'
         AND NOT EXISTS (SELECT 1 FROM billing b WHERE b.admission_id=a.admission_id AND b.isactive=1)
       ORDER BY kind, id, description, amount`, [patientId,patientId]);
    const grouped = new Map();
    for (const row of rows) {
        const key = row.kind + '-' + row.id;
        if (filter && key !== filter) continue;
        if (!grouped.has(key)) grouped.set(key, { key, kind:row.kind, id:row.id, doctor:row.doctor_id,
            deposit_amount: row.deposit, items:[], rate:row.rate, seconds:row.seconds });
        const source = grouped.get(key);
        if (row.description != null) {
            if (!money(row.amount)) source.review = true;
            source.items.push({ description:row.description, quantity:1, unit_price:row.amount, amount:row.amount });
        }
    }
    return [...grouped.values()].map(({rate,seconds,...source}) => {
        if (source.kind === 'admission') {
            if (!money(rate) || seconds == null || seconds < 0 || !money(source.deposit_amount)) source.review = true;
            else {
                const days = Math.max(1, Math.ceil(seconds / 86400));
                source.items.push({ description:'Bed charge (days)', quantity:days, unit_price:rate, amount:decimal(days*cents(rate)) });
            }
        }
        return source;
    });
}

exports.getSources = handler(async (req, res) => {
    const { patientId } = req.params;
    if (!validId(patientId)) throw new RequestError(400, 'Invalid patient');
    res.json({ success:true, data:await sources(db.promise(), patientId) });
});

const invoiceQuery = `SELECT b.*, EXISTS(SELECT 1 FROM payment_submissions s WHERE s.billing_id=b.id AND s.status='Pending') AS pending_reference, p.full_name AS patient_name, d.full_name AS doctor_name,
    COALESCE(e.received,0) AS received, COALESCE(e.returned,0) AS returned
    FROM billing b JOIN patients p ON p.patient_id=b.patient_id
    LEFT JOIN doctors d ON d.doctor_id=b.doctor_id
    LEFT JOIN (SELECT billing_id, SUM(IF(kind='payment',amount,0)) AS received,
      SUM(IF(kind='refund',amount,0)) AS returned FROM billing_entries GROUP BY billing_id) e ON e.billing_id=b.id
    WHERE b.isactive=1`;

exports.getAllInvoices = handler(async (_req, res) => {
    const [rows] = await db.promise().query(invoiceQuery + ' ORDER BY b.created_at DESC');
    const data = rows.map(({received,returned,...row}) => ({...row, ...balance(row,cents(received),cents(returned))}));
    res.json({ success:true, data });
});

exports.getInvoiceById = handler(async (req, res) => {
    if (!validId(req.params.id)) throw new RequestError(400, 'Invalid invoice');
    const data = await transaction(async conn => {
        const [rows] = await conn.query(`SELECT b.*, p.full_name AS patient_name, p.mobile AS patient_phone,
          p.email AS patient_email, d.full_name AS doctor_name FROM billing b
          JOIN patients p ON p.patient_id=b.patient_id LEFT JOIN doctors d ON d.doctor_id=b.doctor_id
          WHERE b.id=? AND b.isactive=1`, [req.params.id]);
        if (!rows.length) throw new RequestError(404, 'Invoice not found');
        const [items] = await conn.query('SELECT * FROM billing_items WHERE billing_id=? ORDER BY id', [req.params.id]);
        const [entries] = await conn.query('SELECT * FROM billing_entries WHERE billing_id=? ORDER BY id', [req.params.id]);
        const [submissions] = await conn.query("SELECT id,amount,reference_code,status,submitted_at FROM payment_submissions WHERE billing_id=? ORDER BY id DESC",[req.params.id]);
        return {...rows[0], items, entries, submissions, ...entryBalance(rows[0], entries)};
    });
    res.json({ success:true, data });
});

exports.createInvoice = handler(async (req, res) => {
    const invoice = calculateInvoice(req.body);
    const { items, total_amount, discount, tax_amount, net_amount } = invoice;
    const { patient_id, bill_date, due_date, payment_status, notes, appointment_id, admission_id } = req.body;
    const doctor = req.body.doctor_id ? Number(String(req.body.doctor_id).replace(/^DOC-/, '')) : null;
    if ((req.body.doctor_id && !validId(doctor)) || (appointment_id && !validId(appointment_id)) ||
        (admission_id && !validId(admission_id))) throw new RequestError(400, 'Invalid billing reference');
    if (appointment_id && admission_id) throw new RequestError(400, 'Choose one source per invoice');
    if (!admission_id && req.body.deposit_amount != null &&
        (!money(req.body.deposit_amount) || cents(req.body.deposit_amount) !== 0)) {
        throw new RequestError(400, 'Only an admission can supply a deposit');
    }
    if (payment_status && payment_status !== 'Pending') throw new RequestError(400, 'Record payments on the issued invoice');
    const invoice_number = 'INV-' + randomBytes(8).toString('hex').toUpperCase();
    const id = await transaction(async conn => {
        let deposit_amount = '0.00';
        if (admission_id || appointment_id) {
            const kind = admission_id ? 'admission' : 'appointment';
            const ref = admission_id || appointment_id;
            const [rows] = await conn.query('SELECT doctor_id FROM ?? WHERE ??=? AND patient_id=? FOR UPDATE',
                [kind+'s',kind+'_id',ref,patient_id]);
            if (!rows.length || rows[0].doctor_id !== doctor) throw new RequestError(400, 'Visit does not match patient and doctor');
            const [source] = await sources(conn, patient_id, kind+'-'+ref);
            if (!source || source.review) throw new RequestError(409, 'Visit already billed, incomplete or needs rate review');
            const expected = calculateInvoice({...req.body,items:source.items});
            if (JSON.stringify(items) !== JSON.stringify(expected.items) ||
                (req.body.deposit_amount != null && (!money(req.body.deposit_amount) || cents(req.body.deposit_amount) !== cents(source.deposit_amount)))) {
                throw new RequestError(409, 'Charges or deposit changed. Import the visit again.');
            }
            deposit_amount = source.deposit_amount;
        }
        const [patients] = await conn.query('SELECT patient_id FROM patients WHERE patient_id=? AND isactive=1', [patient_id]);
        if (!patients.length) throw new RequestError(404, 'Patient not found');
        if (doctor) {
            const [doctors] = await conn.query('SELECT doctor_id FROM doctors WHERE doctor_id=? AND is_deleted=0', [doctor]);
            if (!doctors.length) throw new RequestError(404, 'Doctor not found');
        }
        const [result] = await conn.query('INSERT INTO billing SET ?', [{
            invoice_number, patient_id, doctor_id: doctor, appointment_id: appointment_id || null, admission_id: admission_id || null,
            bill_date, due_date: due_date || null, total_amount, discount, tax_amount, net_amount, deposit_amount,
            payment_status: cents(deposit_amount) >= cents(net_amount) ? 'Paid' : 'Pending', notes: notes || null
        }]);
        const values = items.map(item => [result.insertId, item.description, item.quantity, item.unit_price, item.amount]);
        await conn.query('INSERT INTO billing_items (billing_id,description,quantity,unit_price,amount) VALUES ?', [values]);
        return result.insertId;
    });
    res.status(201).json({ success:true, data:{ id, invoice_number } });
});

async function lockInvoice(conn, id) {
    if (!validId(id)) throw new RequestError(400, 'Invalid invoice');
    const [[invoice]] = await conn.query('SELECT * FROM billing WHERE id=? AND isactive=1 FOR UPDATE', [id]);
    if (!invoice) throw new RequestError(404, 'Invoice not found');
    if (invoice.deposit_amount == null || invoice.payment_status === 'Cancelled') {
        throw new RequestError(409, 'Historical or cancelled invoice requires manual review');
    }
    return invoice;
}

async function pending(conn,invoice) {
    const [[row]]=await conn.query("SELECT * FROM payment_submissions WHERE billing_id=? AND status='Pending' FOR UPDATE",[invoice.id]);
    return row;
}

exports.reviewSubmission = handler(async (req,res) => {
    const decision=req.body.status;
    if (!validId(req.params.submission) || !['Confirmed','Declined'].includes(decision)) throw new RequestError(400,'Invalid decision');
    await transaction(async conn=>{
        const invoice=await lockInvoice(conn,req.params.id);
        const reference=await pending(conn,invoice);
        if (!reference || reference.id!==Number(req.params.submission)) throw new RequestError(409,'Reference already reviewed or unavailable');
        if (decision==='Confirmed') {
            const [entries]=await conn.query('SELECT * FROM billing_entries WHERE billing_id=?',[invoice.id]);
            await appendEntry(conn,invoice,entries,{billing_id:invoice.id,kind:'payment',amount:reference.amount,
                method:'Bank transfer',request_id:'portal-transfer-'+reference.id,recorded_by:req.user.user_id});
        }
        await conn.query('UPDATE payment_submissions SET status=?, reviewed_by=?, reviewed_at=NOW() WHERE id=?',[decision,req.user.user_id,reference.id]);
    });
    res.json({success:true});
});

async function appendEntry(conn,invoice,entries,entry) {
    const current=entryBalance(invoice,entries);
    const limit=entry.kind==='payment' ? current.balance_due : current.refund_due;
    if (cents(entry.amount)>cents(limit)) throw new RequestError(409,'Amount exceeds the current '+entry.kind+' due');
    await conn.query('INSERT INTO billing_entries SET ?', [entry]);
    const result=entryBalance(invoice,[...entries,entry]);
    await conn.query('UPDATE billing SET payment_status=?, payment_method=? WHERE id=?',
        [cents(result.balance_due) ? 'Pending' : 'Paid', entry.method, invoice.id]);
    return result;
}

exports.recordEntry = handler(async (req, res) => {
    const { kind, amount, method, request_id } = req.body;
    if (!['payment','refund'].includes(kind) || !money(amount) || !cents(amount) ||
        typeof method !== 'string' || !method.trim() || method.length > 50 ||
        typeof request_id !== 'string' || /^portal-transfer-/i.test(request_id) || !/^[a-zA-Z0-9_-]{8,64}$/.test(request_id)) {
        throw new RequestError(400, 'Provide an amount, payment method, entry type and unique request ID');
    }
    const data = await transaction(async conn => {
        const invoice = await lockInvoice(conn, req.params.id);
        const [entries] = await conn.query('SELECT * FROM billing_entries WHERE billing_id=?', [invoice.id]);
        const prior = entries.find(row => row.request_id.toLowerCase() === request_id.toLowerCase());
        if (prior) {
            if (prior.kind !== kind || cents(prior.amount) !== cents(amount) || prior.method !== method.trim()) {
                throw new RequestError(409, 'Request ID used for another entry');
            }
            return entryBalance(invoice,entries);
        }
        if (await pending(conn,invoice)) throw new RequestError(409,'Review the submitted payment reference first');
        return appendEntry(conn,invoice,entries,{billing_id:invoice.id,kind,amount,method:method.trim(),request_id,recorded_by:req.user.user_id});
    });
    res.json({ success:true, data });
});

exports.updateInvoice = handler(async (req, res) => {
    await transaction(async conn => {
        const invoice = await lockInvoice(conn, req.params.id);
        if (req.body.payment_status != null && req.body.payment_status !== invoice.payment_status) {
            throw new RequestError(409, 'Payment status is calculated from recorded entries');
        }
        if (typeof req.body.notes !== 'string') throw new RequestError(400, 'Provide invoice notes');
        await conn.query('UPDATE billing SET notes=? WHERE id=?', [req.body.notes, invoice.id]);
    });
    res.json({success:true});
});

exports.deleteInvoice = handler(async (req, res) => {
    await transaction(async conn => {
        const invoice = await lockInvoice(conn, req.params.id);
        const [entries] = await conn.query('SELECT id FROM billing_entries WHERE billing_id=? LIMIT 1', [invoice.id]);
        const [references]=await conn.query('SELECT id FROM payment_submissions WHERE billing_id=? LIMIT 1',[invoice.id]);
        if (references.length || entries.length || cents(invoice.deposit_amount) || invoice.payment_status === 'Paid') {
            throw new RequestError(409, 'Cannot delete an invoice with funds applied');
        }
        await conn.query('UPDATE billing SET isactive=0 WHERE id=?', [invoice.id]);
    });
    res.json({success:true});
});
