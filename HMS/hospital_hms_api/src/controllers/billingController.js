const db = require('../config/db');

// Get all invoices
exports.getAllInvoices = async (req, res) => {
    try {
        const query = `
            SELECT b.*, p.full_name as patient_name, d.full_name as doctor_name
            FROM billing b
            JOIN patients p ON p.patient_id = b.patient_id
            LEFT JOIN doctors d ON d.doctor_id = b.doctor_id
            ORDER BY b.created_at DESC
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
            WHERE b.id = ?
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
exports.createInvoice = async (req, res) => {
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const {
            patient_id, doctor_id, appointment_id, admission_id,
            bill_date, due_date, discount, tax_amount, payment_status,
            payment_method, notes, items
        } = req.body;
        
        // Calculate totals based on items
        let total_amount = 0;
        items.forEach(item => {
            total_amount += Number(item.amount);
        });
        const net_amount = total_amount - Number(discount || 0) + Number(tax_amount || 0);
        
        let doc_id = doctor_id || null;
        if (doc_id && typeof doc_id === 'string' && doc_id.startsWith('DOC-')) {
            doc_id = parseInt(doc_id.replace('DOC-', ''), 10);
        }

        // Generate Invoice Number
        const invoice_number = 'INV-' + Date.now();
        
        const insertQuery = `
            INSERT INTO billing (
                invoice_number, patient_id, doctor_id, appointment_id, admission_id,
                bill_date, due_date, total_amount, discount, tax_amount, net_amount,
                payment_status, payment_method, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await connection.query(insertQuery, [
            invoice_number, patient_id, doc_id, appointment_id || null, admission_id || null,
            bill_date, due_date, total_amount, discount || 0, tax_amount || 0, net_amount,
            payment_status || 'Pending', payment_method || null, notes || null
        ]);
        
        const billing_id = result.insertId;
        
        // Insert items
        if (items && items.length > 0) {
            const itemValues = items.map(item => [
                billing_id, item.description, item.quantity, item.unit_price, item.amount
            ]);
            const insertItemQuery = `INSERT INTO billing_items (billing_id, description, quantity, unit_price, amount) VALUES ?`;
            await connection.query(insertItemQuery, [itemValues]);
        }
        
        await connection.commit();
        res.status(201).json({
            success: true,
            message: "Invoice created successfully",
            data: { id: billing_id, invoice_number }
        });
    } catch (error) {
        await connection.rollback();
        console.error("Error creating invoice:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create invoice",
            error: error.message
        });
    } finally {
        if (connection) connection.release();
    }
};

// Update an invoice
exports.updateInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        const { payment_status, payment_method, notes } = req.body;
        
        const updateQuery = `
            UPDATE billing
            SET payment_status = ?, payment_method = ?, notes = ?
            WHERE id = ?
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
        const updateQuery = `UPDATE billing SET isactive = 0 WHERE id = ?`;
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
