const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const db = require("./../config/db");
const { generateUniqueUsername } = require("../utils/utilityFunctions");
const { allowedTypes } = require("../utils/constants");
const dynamicUpload = require("../middlwares/dynamicUpload");
const readBulkUserFile = require("../utils/readBulkUserFile");

// Multer setup for end-user live login photos
const loginPhotoUpload = multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
                if (!file.mimetype || !file.mimetype.startsWith("image/")) {
                        return cb(new Error("Only image uploads are allowed"));
                }
                cb(null, true);
        }
});
// POST http://localhost:4000/users/signup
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
                console.log(err);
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

    console.log("ADD USER BODY:", req.body);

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
        console.error(err);
        res.status(500).json({
            success: false,
            message: "Error adding user",
            error: err
        });
    }
});

// PUT http://localhost:4000/users/:user_id
router.put("/update-users/:user_id", async (req, res) => {
        const { user_id } = req.params;
        const { full_name, email, mobile, password, isactive, user_type } = req.body;

        console.log("UPDATE USER BODY:", req.body);

        const SECRET_SALT = Number(process.env.SECRET_SALT) || 10;

        try {
                if (!user_id) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "User ID is required",
                        });
                }

                if (!full_name || !email) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "Missing required fields",
                        });
                }

                let updateFields = `
            full_name = ?,
            email = ?,
            mobile = ?,
            isactive = ?,
            user_type = ?

        `;

                const values = [
                        full_name,
                        email,
                        mobile || null,
                        isactive ?? 1,
                        user_type || "USER"
                ];

                // Only update password if provided and not empty
                if (password && password.trim() !== "") {
                        const pepperedPassword = password + process.env.SECRET_KEY;
                        const password_hash = await bcrypt.hash(
                                pepperedPassword,
                                SECRET_SALT
                        );

                        updateFields += `, password_hash = ?`;
                        values.push(password_hash);
                }

                values.push(user_id);

                const [result] = await db
                        .promise()
                        .query(
                                `UPDATE users SET ${updateFields} WHERE user_id = ?`,
                                values
                        );

                if (result.affectedRows === 0) {
                        return res.status(404).json({
                                success: false,
                                status: 404,
                                message: "User not found",
                        });
                }

                res.status(200).json({
                        success: true,
                        status: 200,
                        message: "User updated successfully",
                });
        } catch (err) {
                console.error(err);
                res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Error updating user",
                        error: err,
                });
        }
});

//POST http://localhost:4000/users/login
router.post("/login", async (req, res) => {
        try {
                const { usernameOrEmail, password } = req.body;

                if (!usernameOrEmail || !password) {
                        return res.status(400).json({
                                message: "Username/email and password are required",
                                loginStatus: false
                        });
                }

                const query = `
            SELECT 
                user_id,
                username,
                email,
                mobile,
                password_hash,
                user_type,
                client_id
            FROM users
            WHERE isactive = 1
            AND (username = ? OR email = ? OR mobile = ?)
            LIMIT 1
        `;

                const [rows] = await db
                        .promise()
                        .query(query, [
                                usernameOrEmail,
                                usernameOrEmail,
                                usernameOrEmail
                        ]);

                if (rows.length === 0) {
                        return res.status(404).json({
                                status: 404,
                                message: "User not found",
                                loginStatus: false
                        });
                }

                const user = rows[0];

                const pepperedPassword = password + process.env.SECRET_KEY;

                const isPasswordValid = await bcrypt.compare(
                        pepperedPassword,
                        user.password_hash
                );
                if (!isPasswordValid) {
                        await db.promise().query(
                                `UPDATE users 
                 SET failed_login_attempts = failed_login_attempts + 1
                 WHERE user_id = ?`,
                                [user.user_id]
                        );
                }
                if (!isPasswordValid) {
                        return res.status(401).json({
                                message: "Incorrect password",
                                status: 401,
                                loginStatus: false
                        });
                }
                await db.promise().query(
                        `UPDATE users
             SET failed_login_attempts = 0,
                 last_login_at = NOW()
             WHERE user_id = ?`,
                        [user.user_id]
                );
                const tokenPayload = {
                        user_id: user.user_id,
                        username: user.username,
                        user_type: user.user_type
                };

                if (user.user_type === "CLIENT") {
                        tokenPayload.client_id = user.client_id;
                }

                const token = jwt.sign(
                        tokenPayload,
                        process.env.JWT_SECRET,
                        { expiresIn: "30d" }
                );

                const response = {
                        loginStatus: true,
                        token,
                        user_id: user.user_id,
                        user_type: user.user_type,
                        username: user.username
                };

                if (user.user_type === "CLIENT") {
                        response.client_id = user.client_id;
                }

                return res.status(200).json({
                        success: true,
                        status: 200,
                        message: "User Login Successful",
                        data: response
                });

        } catch (err) {
                console.error(err);
                return res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Please try again later",
                        error: err
                });
        }
});

// create a new patch api that make user type to admin only for backend 

// POST http://localhost:4000/users/user-login (end user login with live photo)
router.post(
        "/user-login",
        loginPhotoUpload.single("live_photo"),
        async (req, res) => {
                try {
                        const { usernameOrEmail, password } = req.body;

                        if (!usernameOrEmail || !password) {
                                return res.status(400).json({
                                        success: false,
                                        status: 400,
                                        message: "Username/email and password are required",
                                        loginStatus: false
                                });
                        }

                        if (!req.file) {
                                return res.status(400).json({
                                        success: false,
                                        status: 400,
                                        message: "live_photo is required",
                                        loginStatus: false
                                });
                        }

                        const [rows] = await db.promise().query(
                                `
            SELECT 
                user_id,
                username,
                email,
                mobile,
                password_hash,
                user_type,
                client_id,
                failed_login_attempts
            FROM users
            WHERE isactive = 1
              AND (username = ? OR email = ? OR mobile = ?)
            LIMIT 1
            `,
                                [usernameOrEmail, usernameOrEmail, usernameOrEmail]
                        );

                        if (rows.length === 0) {
                                return res.status(404).json({
                                        success: false,
                                        status: 404,
                                        message: "User not found",
                                        loginStatus: false
                                });
                        }

                        const user = rows[0];

                        if (user.user_type !== "USER") {
                                return res.status(403).json({
                                        success: false,
                                        status: 403,
                                        message: "Only end users can use this login",
                                        loginStatus: false
                                });
                        }

                        if ((user.failed_login_attempts || 0) >= 3) {
                                return res.status(423).json({
                                        success: false,
                                        status: 423,
                                        message: "Account locked after multiple failed attempts",
                                        loginStatus: false,
                                        locked: true
                                });
                        }

                        const pepperedPassword = password + process.env.SECRET_KEY;
                        const isPasswordValid = await bcrypt.compare(
                                pepperedPassword,
                                user.password_hash
                        );

                        if (!isPasswordValid) {
                                await db.promise().query(
                                        `UPDATE users 
                 SET failed_login_attempts = failed_login_attempts + 1
                 WHERE user_id = ?`,
                                        [user.user_id]
                                );

                                const [[attemptsRow]] = await db
                                        .promise()
                                        .query(
                                                `SELECT failed_login_attempts FROM users WHERE user_id = ?`,
                                                [user.user_id]
                                        );

                                const lockedNow = (attemptsRow?.failed_login_attempts || 0) >= 3;
                                const statusCode = lockedNow ? 423 : 401;

                                return res.status(statusCode).json({
                                        success: false,
                                        status: statusCode,
                                        message: lockedNow
                                                ? "Account locked after multiple failed attempts"
                                                : "Incorrect password",
                                        loginStatus: false,
                                        locked: lockedNow
                                });
                        }

                        const userDir = path.join(
                                "src",
                                "uploads",
                                "login_users",
                                String(user.user_id)
                        );

                        await fs.promises.mkdir(userDir, { recursive: true });

                        const ext = (path.extname(req.file.originalname || "") || ".jpg").toLowerCase();
                        const safeExt = ext.length > 5 ? ".jpg" : ext; // keep simple extensions only
                        const filename = `${Date.now()}-${user.user_id}${safeExt}`;
                        const savedPath = path.join(userDir, filename);

                        await fs.promises.writeFile(savedPath, req.file.buffer);

                        // Keep only the two most recent login photos per user
                        const fileNames = await fs.promises.readdir(userDir);
                        const fileStats = await Promise.all(
                                fileNames.map(async (name) => {
                                        const fullPath = path.join(userDir, name);
                                        const stat = await fs.promises.stat(fullPath);
                                        return { name, fullPath, mtime: stat.mtimeMs };
                                })
                        );

                        fileStats.sort((a, b) => b.mtime - a.mtime);
                        const staleFiles = fileStats.slice(2);

                        for (const stale of staleFiles) {
                                await fs.promises.unlink(stale.fullPath).catch(() => { });
                        }

                        const relativePath = path
                                .join("login_users", String(user.user_id), filename)
                                .replace(/\\/g, "/");

                        await db.promise().query(
                                `UPDATE users
             SET failed_login_attempts = 0,
                 last_login_at = NOW(),
                 last_login_user_img = ?
             WHERE user_id = ?`,
                                [relativePath, user.user_id]
                        );

                        const tokenPayload = {
                                user_id: user.user_id,
                                username: user.username,
                                user_type: user.user_type,
                                client_id: user.client_id
                        };

                        const token = jwt.sign(
                                tokenPayload,
                                process.env.JWT_SECRET,
                                { expiresIn: "30d" }
                        );

                        return res.status(200).json({
                                success: true,
                                status: 200,
                                message: "User login successful",
                                data: {
                                        loginStatus: true,
                                        token,
                                        user_id: user.user_id,
                                        user_type: user.user_type,
                                        username: user.username,
                                        client_id: user.client_id,
                                        last_login_user_img: relativePath
                                }
                        });
                } catch (err) {
                        console.error(err);

                        return res.status(500).json({
                                success: false,
                                status: 500,
                                message: "Please try again later",
                                error: err.message || err
                        });
                }
        }
);

//POST http://localhost:4000/users/bulk-upload-users
router.post(
        "/bulk-upload-users",
        dynamicUpload({
                basePath: "src/uploads/user_bulk_uploads",
                fieldName: "file",
                maxSizeMB: 50,
        }),
        async (req, res) => {

                if (!req.file) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "File not uploaded",
                        });
                }

                try {
                        const rows = await readBulkUserFile(req.file.path);

                        if (!rows || rows.length === 0) {
                                return res.status(400).json({
                                        success: false,
                                        status: 400,
                                        message: "Uploaded file is empty",
                                });
                        }

                        const SECRET_SALT = Number(process.env.SECRET_SALT) || 10;
                        const results = { inserted: 0, failed: [] };

                        for (const row of rows) {
                                const full_name = row.full_name || row.fullname || row.name;
                                const email = row.email || row.Email;
                                const mobile = row.mobile || row.phone || null;
                                const password = row.password;
                                const client_id = row.client_id || null;
                                const user_type = row.user_type || "USER";
                                const isactive = row.isactive !== undefined ? Number(row.isactive) : 1;

                                if (!full_name || !email || !password) {
                                        results.failed.push({ row, reason: "Missing required fields (full_name, email, password)" });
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
                                                        isactive || 1,
                                                        new Date(),
                                                ]
                                        );

                                        results.inserted += 1;
                                } catch (err) {
                                        results.failed.push({ row, reason: err.code || err.message || "Insert failed" });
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
                                message: err.message || "Failed to process file",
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
router.put("/update-status/:user_id", async (req, res) => {
        try {
                const { user_id } = req.params;
                let { isactive } = req.body;

                if (!user_id) {
                        return res.status(400).json({
                                success: false,
                                status: 400,
                                message: "User ID and valid isactive value are required"
                        });
                }

                const [result] = await db.promise().query(`UPDATE users SET isactive = ? WHERE user_id = ?`, [isactive, user_id]);

                if (result.affectedRows === 0) {
                        return res.status(404).json({
                                success: false,
                                status: 404,
                                message: "User not found"
                        });
                }

                return res.status(200).json({
                        success: true,
                        status: 200,
                        message: "User status updated successfully"
                });

        } catch (err) {
                console.error("Update user status error:", err);
                return res.status(400).json({
                        success: false,
                        status: 400,
                        message: "Error updating user status",
                        error: err
                });
        }
});

// http://localhost:4000/users/removeuser/:userid
router.delete("/removeuser/:userid", async (req, res) => {
        try {
                const userid = req.params.userid;
                const response = await db.promise().query(`
      UPDATE users SET isactive = 0 WHERE user_id = '${userid}'
    `);
                res.status(200).json(response[0]);
        } catch (err) {
                res.status(400).json(err);
        }
});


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
                console.error(err);
                res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Error fetching user details",
                        error: err,
                });
        }
});



module.exports = router;