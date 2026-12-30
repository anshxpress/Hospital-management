const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all contacts with pagination - GET /contacts?page=1&limit=10&search=query
router.get("/", async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.search || "";

        // Build search condition
        let searchCondition = "WHERE isactive = 1";
        const queryParams = [];

        if (search) {
            searchCondition += " AND (name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)";
            const searchPattern = `%${search}%`;
            queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
        }

        // Get total count
        const [countResult] = await db.promise().query(
            `SELECT COUNT(*) as total FROM contacts ${searchCondition}`,
            queryParams
        );
        const totalRecords = countResult[0].total;
        const totalPages = Math.ceil(totalRecords / limit);

        // Get paginated data
        const [rows] = await db.promise().query(
            `SELECT
                                contact_id,
                                user_id,
                                name,
                                email,
                                mobile,
                                subject,
                                status,
                                message,
                                created_at,
                                updated_at,
                                isactive
                        FROM contacts
                        ${searchCondition}
                        ORDER BY created_at DESC
                        LIMIT ? OFFSET ?`,
            [...queryParams, limit, offset]
        );

        res.status(200).json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: totalPages,
                totalRecords: totalRecords,
                recordPerPage: limit
            }
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

// GET contact stats - GET /contacts/stats
router.get("/stats", async (req, res) => {
    try {
        const [totalResult] = await db.promise().query(
            `SELECT COUNT(*) as total FROM contacts WHERE isactive = 1`
        );

        const [todayResult] = await db.promise().query(
            `SELECT COUNT(*) as total FROM contacts 
                        WHERE DATE(created_at) = CURDATE() AND isactive = 1`
        );

        const [activeResult] = await db.promise().query(
            `SELECT COUNT(*) as total FROM contacts 
                        WHERE status = 'ACTIVE' AND isactive = 1`
        );

        const [closedResult] = await db.promise().query(
            `SELECT COUNT(*) as total FROM contacts 
                        WHERE status = 'CLOSED' AND isactive = 1`
        );

        res.status(200).json({
            success: true,
            data: {
                totalContacts: totalResult[0].total,
                newToday: todayResult[0].total,
                activeContacts: activeResult[0].total,
                closedContacts: closedResult[0].total
            }
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

// GET single contact - GET /contacts/:contact_id
router.get("/:contact_id", async (req, res) => {
    try {
        const { contact_id } = req.params;

        const [rows] = await db.promise().query(
            `SELECT * FROM contacts WHERE contact_id = ? AND isactive = 1`,
            [contact_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

// Create contact - POST /contacts/create
router.post("/create", async (req, res) => {
    try {
        const {
            user_id,
            name,
            email,
            mobile,
            subject,
            message,
            status
        } = req.body;

        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: "Name, email, subject and message are required"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO contacts
                        (user_id, name, email, mobile, subject, message, status, created_at, isactive)
                        VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), 1)`,
            [
                user_id || null,
                name,
                email,
                mobile || null,
                subject,
                message,
                status || 'ACTIVE'
            ]
        );

        res.status(200).json({
            success: true,
            message: "Contact created successfully",
            contact_id: result.insertId
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

// UPDATE contacts - PUT /contacts/update/:contact_id
router.put("/update/:contact_id", async (req, res) => {
    try {
        const { contact_id } = req.params;
        const {
            name,
            email,
            mobile,
            subject,
            message,
            status
        } = req.body;

        const [result] = await db.promise().query(
            `UPDATE contacts
                        SET name = ?,
                                email = ?,
                                mobile = ?,
                                subject = ?,
                                message = ?,
                                status = ?,
                                updated_at = NOW()
                        WHERE contact_id = ? AND isactive = 1`,
            [
                name,
                email,
                mobile,
                subject,
                message,
                status,
                contact_id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Contact updated successfully"
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});


// UPDATE contacts status - PUT /contacts/status/:contact_id
router.put("/status/:contact_id", async (req, res) => {
    try {
        const { contact_id } = req.params;
        const { status } = req.body;

        if (!status || !['ACTIVE', 'INACTIVE', 'BLOCKED', 'CLOSED'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Valid status is required (ACTIVE, INACTIVE, BLOCKED, CLOSED)"
            });
        }

        const [result] = await db.promise().query(
            `UPDATE contacts
                        SET status = ?,
                                updated_at = NOW()
                        WHERE contact_id = ? AND isactive = 1`,
            [status, contact_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Contact status updated successfully"
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

// Delete contact  - DELETE /contacts/delete/:contact_id
router.delete("/delete/:contact_id", async (req, res) => {
    try {
        const { contact_id } = req.params;

        const [result] = await db.promise().query(
            `UPDATE contacts SET isactive = 0, updated_at = NOW() WHERE contact_id = ?`,
            [contact_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Contact deleted successfully"
        });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: err.message });
    }
});

module.exports = router;

