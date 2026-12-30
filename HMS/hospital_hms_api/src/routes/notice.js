const express = require("express");
const router = express.Router();
const db = require("../config/db");

/**
 * CREATE NOTICE (ADMIN)
 * POST : notice/create-notice
 */
router.post("/create-notice", async (req, res) => {
    try {
        const {
            notice_type,
            target_user_type,
            start_at,
            end_at,
            created_by
        } = req.body;

        if (!notice_type || !target_user_type || !created_by) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Required fields missing"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO notices
            (notice_type, target_user_type, start_at, end_at, isactive, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                notice_type,
                target_user_type,
                start_at || null,
                end_at || null,
                1,
                created_by,
                new Date()
            ]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notice created successfully",
            data: {
                notice_id: result.insertId
            }
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error creating notice",
            error: err
        });
    }
});

/**
 * CREATE NOTICE (CLIENT)
 * POST : notice/create-client-notice
 */
router.post("/create-client-notice", async (req, res) => {
    try {
        const {
            notice_type,
            client_id,
            start_at,
            end_at,
            created_by
        } = req.body;

        if (!notice_type || !client_id || !created_by) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Required fields missing"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO notices
            (notice_type, target_user_type, client_id, start_at, end_at, isactive, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                notice_type,
                "CLIENT",
                client_id,
                start_at || null,
                end_at || null,
                1,
                created_by,
                new Date()
            ]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Client notice created successfully",
            data: {
                notice_id: result.insertId
            }
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error creating client notice",
            error: err
        });
    }
});

/**
 * UPDATE NOTICE
 * PATCH : notice/update-notice/:notice_id
 */
router.patch("/update-notice/:notice_id", async (req, res) => {
    try {
        const { notice_id } = req.params;
        const { notice_type, target_user_type, start_at, end_at } = req.body;

        await db.promise().query(
            `UPDATE notices
             SET notice_type = ?, target_user_type = ?, start_at = ?, end_at = ?
             WHERE notice_id = ?`,
            [notice_type, target_user_type, start_at, end_at, notice_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notice updated successfully"
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error updating notice",
            error: err
        });
    }
});

/**
 * GET ALL NOTICES (PAGINATION)
 * GET : notice/getnotices?page=1&limit=10
 */
router.get("/getnotices", async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const [count] = await db.promise().query(
            "SELECT COUNT(*) AS total FROM notices"
        );

        const total = count[0].total;
        const totalPages = Math.ceil(total / limit);

        const [data] = await db.promise().query(
            `SELECT * FROM notices
             ORDER BY notice_id DESC
             LIMIT ? OFFSET ?`,
            [limit, offset]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notices fetched successfully",
            data,
            pagination: {
                currentPage: page,
                totalPages,
                totalUsers: total,
                usersPerPage: limit
            }
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error fetching notices",
            error: err
        });
    }
});

/**
 * GET SINGLE NOTICE
 * GET : notice/getnotice/:notice_id
 */
router.get("/getnotice/:notice_id", async (req, res) => {
    try {
        const { notice_id } = req.params;

        const [data] = await db.promise().query(
            "SELECT * FROM notices WHERE notice_id = ?",
            [notice_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notice fetched successfully",
            data: data[0]
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error fetching notice",
            error: err
        });
    }
});

/**
 * MY NOTICE (CLIENT / USER / ADMIN)
 * GET : notice/mynotice
 */
router.get("/mynotice", async (req, res) => {
    try {
        const { target_user_type, client_id } = req.query;

        let query = "SELECT * FROM notices WHERE isactive = 1";
        let params = [];

        if (target_user_type) {
            query += " AND target_user_type = ?";
            params.push(target_user_type);
        }

        if (client_id) {
            query += " AND client_id = ?";
            params.push(client_id);
        }

        const [data] = await db.promise().query(query, params);

        res.status(200).json({
            success: true,
            status: 200,
            message: "My notices fetched successfully",
            data
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error fetching my notices",
            error: err
        });
    }
});

/**
 * EXPIRE NOTICE (SOFT DELETE)
 * PATCH : notice/update-status/:notice_id
 */
router.patch("/update-status/:notice_id", async (req, res) => {
    try {
        const { notice_id } = req.params;

        await db.promise().query(
            "UPDATE notices SET isactive = 0 WHERE notice_id = ?",
            [notice_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notice expired successfully"
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error updating notice status",
            error: err
        });
    }
});

/**
 * DELETE NOTICE (HARD DELETE)
 * DELETE : notice/delete-notice/:notice_id
 */
router.delete("/delete-notice/:notice_id", async (req, res) => {
    try {
        const { notice_id } = req.params;

        await db.promise().query(
            "DELETE FROM notices WHERE notice_id = ?",
            [notice_id]
        );

        res.status(200).json({
            success: true,
            status: 200,
            message: "Notice deleted successfully"
        });

    } catch (err) {
        res.status(400).json({
            success: false,
            status: 400,
            message: "Error deleting notice",
            error: err
        });
    }
});

module.exports = router;
