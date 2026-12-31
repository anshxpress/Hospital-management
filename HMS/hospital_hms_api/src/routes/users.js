const express = require("express");
const { handler, validId, RequestError, transaction } = require('../utils/transaction');
const bcrypt = require("bcryptjs");
const router = express.Router();
const db = require("./../config/db");
const { generateUniqueUsername } = require("../utils/utilityFunctions");
const multer = require('multer');
const readBulkUserFile = require("../utils/readBulkUserFile");

router.post("/signup", async (req, res) => {
        const { full_name, email, mobile, password, client_id, user_type } = req.body;
        const SECRET_SALT = Number(process.env.SECRET_SALT) || 10;
        try {
                if (!full_name || !email || !password) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "Missing required fields"

                        });
                }
                const finalUserType = user_type || "USER";
                const username = await generateUniqueUsername(full_name, db);
                const pepperedPassword = password + process.env.SECRET_KEY;
                const password_hash = await bcrypt.hash(pepperedPassword, SECRET_SALT);
                const [result] = await db.promise().query(
                        "INSERT INTO users (username, full_name, email, mobile, password_hash,client_id, user_type, isactive, created_at) VALUES (?, ?, ?, ?, ?, ?, ?,?, ?)",
                        [username, full_name, email, mobile, password_hash, client_id, finalUserType, 1, new Date()]
                );
                res.status(200).json({ message: "User added successfully", user_id: result.insertId });
        } catch (err) {
                console.error('User request failed', err.code || err.name);
                res.status(400).json({
                        success: false,
                        status: 400,
                        message: "Error adding user",
                        error: err
                });
        }
});

// POST http://localhost:4000/users/adduser
router.post("/adduser", async (req, res) => {
    const { fullName, email, mobile, password, role } = req.body;


    const SECRET_SALT = Number(process.env.SECRET_SALT) || 10;

    try {
        if (!fullName?.trim() || !email?.trim() || !password?.trim() || !role?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields"
            });
        }

        const username = await generateUniqueUsername(fullName, db);

        const pepperedPassword = password + process.env.SECRET_KEY;
        const password_hash = await bcrypt.hash(pepperedPassword, SECRET_SALT);

        const [result] = await db.promise().query(
            `INSERT INTO users 
            (username, full_name, email, mobile, password_hash, user_type, isactive, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                username,
                fullName,
                email,
                mobile,
                password_hash,
                role,   // 👈 mapping role → user_type
                1,
                new Date()
            ]
        );

        res.status(200).json({
            success: true,
            message: "User added successfully",
            user_id: result.insertId
        });

    } catch (err) {
        console.error('User request failed', err.code || err.name);
        res.status(500).json({
            success: false,
            message: "Error adding user",
            error: err
        });
    }
});

// PUT http://localhost:4000/users/:user_id
router.put('/update-users/:user_id', handler(async (req, res) => {
    const { user_id } = req.params;
    const { full_name, email, mobile, password, isactive, user_type } = req.body;
    if (!validId(user_id) || !full_name || !email || (isactive != null && ![1, 2].includes(isactive))) {
        throw new RequestError(400, 'Invalid account details');
    }
    const fields = { full_name, email, mobile: mobile || null };
    if (isactive != null) fields.isactive = isactive;
    if (user_type) fields.user_type = user_type;
    if (password) {
        if (typeof password !== 'string' || password.trim().length < 6) throw new RequestError(400, 'Invalid password');
        fields.password_hash = await bcrypt.hash(password + process.env.SECRET_KEY, Number(process.env.SECRET_SALT) || 10);
    }
    await transaction(async conn => {
        const [[user]] = await conn.query('SELECT user_type,email FROM users WHERE user_id=? AND isactive<>0 FOR UPDATE', [user_id]);
        if (!user) throw new RequestError(404, 'User not found');
        if (email !== user.email) fields.email_verified = 0;
        await conn.query('UPDATE users SET ? WHERE user_id=?', [fields, user_id]);
        const changedRole = user_type && user_type !== user.user_type;
        if (changedRole) await conn.query('DELETE FROM doctor_accounts WHERE user_id=?',[user_id]);
        if (changedRole) await conn.query('DELETE FROM patient_access WHERE user_id=?', [user_id]);
        if (changedRole || password || isactive === 2 || email !== user.email) {
            await conn.query('DELETE FROM password_resets WHERE user_id=?',[user_id]);
            await conn.query('UPDATE refresh_tokens SET is_revoked=1 WHERE user_id=?', [user_id]);
        }
    });
    res.json({ success: true, status: 200, message: 'User updated successfully' });
}));

router.put('/:id/recovery-email', handler(async (req,res) => {
    const { email, verified } = req.body;
    if (!validId(req.params.id) || typeof email !== 'string' || !email || typeof verified !== 'boolean') {
        throw new RequestError(400,'Confirm the account and address');
    }
    await transaction(async conn => {
        const [updated] = await conn.query('UPDATE users SET email_verified=? WHERE user_id=? AND email=? AND isactive=1',
            [Number(verified),req.params.id,email]);
        if (!updated.affectedRows) throw new RequestError(409,'Account changed. Refresh users.');
        await conn.query('DELETE FROM password_resets WHERE user_id=?',[req.params.id]);
    });
    res.json({success:true});
}));

// This router is restricted to administrators at its mount point.

router.get('/:userId/patients', handler(async (req, res) => {
    if (!validId(req.params.userId)) throw new RequestError(400, 'Invalid user');
    const [rows] = await db.promise().query(
        `SELECT x.patient_id FROM patient_access x JOIN users u ON u.user_id=x.user_id AND u.user_type=x.user_type
         JOIN patients p ON x.patient_id=p.patient_id WHERE u.user_id=? AND u.isactive=1 AND p.isactive=1`,
        [req.params.userId]);
    res.json({ success: true, data: rows.map(row => row.patient_id) });
}));
router.put('/:userId/patients/:patientId', handler(async (req, res) => {
    const { userId, patientId } = req.params;
    if (![userId,patientId].every(validId)) throw new RequestError(400, 'Invalid assignment');
    const [result] = await db.promise().query(
        `INSERT INTO patient_access (user_id, user_type, patient_id)
         SELECT u.user_id, u.user_type, p.patient_id FROM users u JOIN patients p ON p.patient_id=?
         WHERE u.user_id=? AND u.user_type IN ('USER','PATIENT','DOCTOR','INSURANCE')
           AND u.isactive=1 AND p.isactive=1
         ON DUPLICATE KEY UPDATE patient_access.user_type=u.user_type`, [patientId,userId]);
    if (!result.affectedRows) throw new RequestError(404, 'Eligible user or patient not found');
    res.json({ success: true });
}));
router.delete('/:userId/patients/:patientId', handler(async (req, res) => {
    const { userId, patientId } = req.params;
    if (![userId,patientId].every(validId)) throw new RequestError(400, 'Invalid assignment');
    await db.promise().query('DELETE FROM patient_access WHERE user_id=? AND patient_id=?', [userId,patientId]);
    res.json({ success: true });
}));

// Bulk import
router.post(
        "/bulk-upload-users",
        multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }).single('file'),
        async (req, res) => {

                if (!req.file) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "File not uploaded",
                        });
                }

                try {
                        const rows = await readBulkUserFile(req.file);

                        if (!rows || rows.length === 0) {
                                return res.status(400).json({
                                        success: false,
                                        status: 400,
                                        message: "Uploaded file is empty",
                                });
                        }

                        const SECRET_SALT = Number(process.env.SECRET_SALT) || 10;
                        const results = { inserted: 0, failed: [] };

                        for (const [index, row] of rows.entries()) {
                                const full_name = row.full_name || row.fullname || row.name;
                                const email = row.email || row.Email;
                                const mobile = row.mobile || row.phone || null;
                                const password = row.password;
                                const client_id = row.client_id || null;
                                const user_type = row.user_type || "USER";
                                const isactive = row.isactive !== undefined ? Number(row.isactive) : 1;

                                if (!full_name || !email || !password) {
                                        results.failed.push({ row: index + 2, reason: "Missing required fields (full_name, email, password)" });
                                        continue;
                                }

                                try {
                                        const username = await generateUniqueUsername(full_name, db);
                                        const pepperedPassword = password + process.env.SECRET_KEY;
                                        const password_hash = await bcrypt.hash(pepperedPassword, SECRET_SALT);

                                        await db.promise().query(
                                                "INSERT INTO users (username, full_name, email, mobile, password_hash, client_id, user_type, isactive, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                                [
                                                        username,
                                                        full_name,
                                                        email,
                                                        mobile,
                                                        password_hash,
                                                        client_id,
                                                        user_type,
                                                        isactive,
                                                        new Date(),
                                                ]
                                        );

                                        results.inserted += 1;
                                } catch (err) {
                                        results.failed.push({ row: index + 2, reason: err.code || "Insert failed" });
                                }
                        }

                        return res.status(200).json({
                                success: true,
                                status: 200,
                                message: "Bulk upload processed",
                                data: results,
                        });
                } catch (err) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "Failed to process file",
                                error: err,
                        });
                }
        }
);
//GET http://localhost:4000/users/allusers
router.get("/allusers", async (req, res) => {
        try {
                const page = parseInt(req.query.page, 10) || 1;
                const limit = parseInt(req.query.limit, 10) || 50;
                const search = req.query.search?.trim() || "";
                const offset = (page - 1) * limit;

                let whereClause = "WHERE isactive != 0";
                const params = [];

                if (search) {
                        whereClause += `
        AND (
          full_name LIKE ?
          OR email LIKE ?
          OR username LIKE ?
          OR mobile LIKE ?
          OR user_type LIKE ?
        )
      `;
                        const searchValue = `%${search}%`;
                        params.push(
                                searchValue,
                                searchValue,
                                searchValue,
                                searchValue,
                                searchValue
                        );
                }

                // 🔹 Count query (IMPORTANT for pagination)
                const [countResult] = await db.promise().query(
                        `SELECT COUNT(*) as total FROM users ${whereClause}`,
                        params
                );

                const totalRecords = countResult[0].total;
                const totalPages = Math.ceil(totalRecords / limit);

                // 🔹 Data query
                const [users] = await db.promise().query(
                        `
      SELECT 
        user_id,
        full_name,
        email,
        email_verified,
        mobile,
        user_type,
        isactive
      FROM users
      ${whereClause}
      ORDER BY user_id DESC
      LIMIT ? OFFSET ?
      `,
                        [...params, limit, offset]
                );

                res.status(200).json({
                        success: true,
                        status: 200,
                        message: "Users fetched successfully",
                        data: users,
                        pagination: {
                                currentPage: page,
                                totalPages,
                                totalRecords,
                                recordPerPage: limit,
                        },
                });
        } catch (err) {
                res.status(400).json({
                        success: false,
                        status: 400,
                        message: "Error fetching users",
                        error: err.message || err,
                });
        }
});

// GET http://localhost:4000/users/stats
router.get("/stats", async (_req, res) => {
        try {
                const activeFilter = "isactive != 0";

                const [totalResult, todayResult, yesterdayResult] = await Promise.all([
                        db.promise().query(
                                `SELECT COUNT(*) AS totalUsers FROM users WHERE ${activeFilter}`
                        ),
                        db.promise().query(
                                `SELECT COUNT(*) AS todayJoined FROM users WHERE ${activeFilter} AND DATE(created_at) = CURDATE()`
                        ),
                        db.promise().query(
                                `SELECT COUNT(*) AS yesterdayJoined FROM users WHERE ${activeFilter} AND DATE(created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`
                        ),
                ]);

                const totalUsers = totalResult[0][0]?.totalUsers || 0;
                const todayJoined = todayResult[0][0]?.todayJoined || 0;
                const yesterdayJoined = yesterdayResult[0][0]?.yesterdayJoined || 0;

                const change = todayJoined - yesterdayJoined;
                const percentChange = yesterdayJoined === 0
                        ? (todayJoined > 0 ? 100 : 0)
                        : Number(((change / yesterdayJoined) * 100).toFixed(1));

                const trend = change > 0 ? "up" : change < 0 ? "down" : "flat";

                return res.status(200).json({
                        success: true,
                        status: 200,
                        message: "User stats fetched successfully",
                        data: {
                                totalUsers,
                                todayJoined,
                                yesterdayJoined,
                                change,
                                percentChange,
                                trend,
                        },
                });
        } catch (err) {
                console.error("Error fetching user stats:", err);
                return res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Error fetching user stats",
                        error: err?.message || err,
                });
        }
});


// http://localhost:4000/users/removeuser/:userid
const changeAccountStatus = handler(async (req, res) => {
    const id = req.params.user_id ?? req.params.userid;
    const deleted = req.method === 'DELETE';
    const status = deleted ? 0 : req.body.isactive;
    if (!validId(id) || (!deleted && ![1,2].includes(status))) throw new RequestError(400, 'Invalid account status');
    await transaction(async conn => {
        const [result] = await conn.query('UPDATE users SET isactive=? WHERE user_id=? AND isactive<>0', [status,id]);
        if (!result.affectedRows) throw new RequestError(404, 'User not found');
        if (status !== 1) await conn.query('DELETE FROM password_resets WHERE user_id=?',[id]);
        if (status !== 1) await conn.query('UPDATE refresh_tokens SET is_revoked=1 WHERE user_id=?', [id]);
        if (deleted) await conn.query('DELETE FROM doctor_accounts WHERE user_id=?',[id]);
        if (deleted) await conn.query('DELETE FROM patient_access WHERE user_id=?', [id]);
    });
    res.json({ success:true, status:200, message:'User status updated successfully' });
});
router.put('/update-status/:user_id', changeAccountStatus);
router.delete('/removeuser/:userid', changeAccountStatus);

// GET http://localhost:4000/user/userdetails/:user_id
router.get("/userdetails/:user_id", async (req, res) => {
        const { user_id } = req.params;

        try {
                if (!user_id) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "User ID is required",
                        });
                }

                const [rows] = await db.promise().query(
                        `
            SELECT 
                u.user_id,
                u.client_id,
                u.username,
                u.full_name,
                u.email,
                u.email_verified,
                u.mobile,
                u.mobile_verified,
                u.isactive,
                u.last_login_at,
                u.last_login_user_img,
                u.failed_login_attempts,
                u.user_type,
                u.created_at,

                ud.profile_id,
                ud.gender,
                ud.date_of_birth,
                ud.address,
                ud.city_id,
                ud.institution_name,
                ud.qualification,
                ud.passing_year,
                ud.profile_pic,

                cd.organization_name,
                cd.organization_logo,

                c.city_name,
                c.state,
                c.country,
                c.zipcode

            FROM users u
            LEFT JOIN userdetails ud ON ud.user_id = u.user_id
            LEFT JOIN client_details cd ON cd.client_id = u.client_id
            LEFT JOIN cities c ON c.city_id = ud.city_id
            WHERE u.user_id = ?
            `,
                        [user_id]
                );

                if (rows.length === 0) {
                        return res.status(404).json({
                                success: false,
                                status: 404,
                                message: "User not found",
                        });
                }

                res.status(200).json({
                        success: true,
                        status: 200,
                        message: "User details fetched successfully",
                        data: rows[0],
                });
        } catch (err) {
                console.error('User request failed', err.code || err.name);
                res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Error fetching user details",
                        error: err,
                });
        }
});



module.exports = router;