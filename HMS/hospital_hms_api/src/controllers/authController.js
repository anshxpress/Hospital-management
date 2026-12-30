const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const db = require("../config/db");

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";

// Helper to compute refresh token expiry date (keep in sync with REFRESH_TOKEN_EXPIRES_IN)
const getRefreshTokenExpiryDate = () => {
	const expires = new Date();
	expires.setDate(expires.getDate() + 7); // 7 days
	return expires;
};

const generateAccessToken = (user) => {
	return jwt.sign(
		{
			user_id: user.user_id,
			username: user.username,
			user_type: user.user_type,
		},
		process.env.ACCESS_TOKEN_SECRET,
		{ expiresIn: ACCESS_TOKEN_EXPIRES_IN }
	);
};

const generateRefreshToken = (user) => {
	return jwt.sign(
		{
			user_id: user.user_id,
			username: user.username,
			user_type: user.user_type,
		},
		process.env.REFRESH_TOKEN_SECRET,
		{ expiresIn: REFRESH_TOKEN_EXPIRES_IN }
	);
};

// Maps DB user_type → frontend Role string
const USER_TYPE_TO_ROLE = {
	ADMIN: "admin",
	DOCTOR: "doctor",
	USER: "patient",
	PATIENT: "patient",
	RECEPTIONIST: "receptionist",
	PHARMACIST: "pharmacy",
	PHARMACY: "pharmacy",
	ACCOUNTANT: "accountant",
	LAB: "lab",
	HR: "hr",
	INSURANCE: "insurance",
};

// POST /auth/login
// Body: { usernameOrEmail: string, password: string }
const login = async (req, res) => {
	try {
		const { usernameOrEmail, password } = req.body;

		if (!usernameOrEmail || !password) {
			return res.status(400).json({
				success: false,
				status: 400,
				message: "Username/email and password are required",
				loginStatus: false,
			});
		}

		const [rows] = await db
			.promise()
			.query(
				`SELECT user_id, username, full_name, email, mobile, password_hash, user_type
				 FROM users
				 WHERE isactive = 1
				   AND (username = ? OR email = ? OR mobile = ?)
				 LIMIT 1`,
				[usernameOrEmail, usernameOrEmail, usernameOrEmail]
			);

		if (rows.length === 0) {
			return res.status(404).json({
				success: false,
				status: 404,
				message: "User not found",
				loginStatus: false,
			});
		}

		const user = rows[0];
		const pepperedPassword = password + process.env.SECRET_KEY;
		const isPasswordValid = await bcrypt.compare(pepperedPassword, user.password_hash);

		if (!isPasswordValid) {
			return res.status(401).json({
				success: false,
				status: 401,
				message: "Incorrect password",
				loginStatus: false,
			});
		}

		// Update last login
		await db.promise().query(
			`UPDATE users SET last_login_at = NOW(), failed_login_attempts = 0 WHERE user_id = ?`,
			[user.user_id]
		);

		const accessToken = generateAccessToken(user);
		const refreshToken = generateRefreshToken(user);

		// Persist refresh token in DB
		const expiresAt = getRefreshTokenExpiryDate();
		const deviceInfo = req.headers["user-agent"] || null;
		const ipAddress = req.ip || (req.connection && req.connection.remoteAddress) || null;

		await db
			.promise()
			.query(
				`INSERT INTO refresh_tokens (user_id, token, expires_at, device_info, ip_address)
				 VALUES (?, ?, ?, ?, ?)`,
				[user.user_id, refreshToken, expiresAt, deviceInfo, ipAddress]
			);

		// Send refresh token as httpOnly cookie
		res.cookie("jwt", refreshToken, {
			httpOnly: true,
			secure: false,
			sameSite: "lax",
			maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
		});

		const role = USER_TYPE_TO_ROLE[user.user_type] || "patient";

		return res.status(200).json({
			success: true,
			status: 200,
			message: "Login successful",
			data: {
				loginStatus: true,
				accessToken,
				user: {
					id: String(user.user_id),
					name: user.full_name || user.username,
					email: user.email,
					role,
					phone: user.mobile || null,
					avatar: null,
					designation: null,
					specialization: null,
					department: null,
				},
			},
		});
	} catch (err) {
		console.error("Auth login error:", err);
		return res.status(500).json({
			success: false,
			status: 500,
			message: "Please try again later",
			error: err.message || err,
		});
	}
};

// GET /auth/refresh
// Uses refresh token from httpOnly cookie to issue new access token
const refresh = async (req, res) => {
	try {
		const cookies = req.cookies;

		if (!cookies?.jwt) {
			return res.status(401).json({
				success: false,
				status: 401,
				message: "Unauthorized: Refresh token cookie missing",
			});
		}

		const refreshToken = cookies.jwt;

		// Check if refresh token exists and is not revoked/expired in DB
		const [rows] = await db
			.promise()
			.query(
				`SELECT id, user_id, token, expires_at, is_revoked
				 FROM refresh_tokens
				 WHERE token = ?
				 LIMIT 1`,
				[refreshToken]
			);

		if (!rows.length || rows[0].is_revoked) {
			return res.status(403).json({
				success: false,
				status: 403,
				message: "Forbidden: Refresh token is not recognized",
			});
		}

		const tokenRecord = rows[0];
		const now = new Date();
		const expiresAt = new Date(tokenRecord.expires_at);

		if (expiresAt <= now) {
			return res.status(403).json({
				success: false,
				status: 403,
				message: "Forbidden: Refresh token has expired. Please log in again.",
			});
		}

		jwt.verify(
			refreshToken,
			process.env.REFRESH_TOKEN_SECRET,
			(err, decoded) => {
				if (err) {
					return res.status(403).json({
						success: false,
						status: 403,
						message: "Forbidden: Invalid or expired refresh token",
					});
				}

				const user = {
					user_id: decoded.user_id,
					username: decoded.username,
					user_type: decoded.user_type,
				};

				const newAccessToken = generateAccessToken(user);

				return res.status(200).json({
					success: true,
					status: 200,
					message: "Access token refreshed",
					data: { accessToken: newAccessToken },
				});
			}
		);
	} catch (err) {
		console.error("Auth refresh error:", err);
		return res.status(500).json({
			success: false,
			status: 500,
			message: "Please try again later",
			error: err.message || err,
		});
	}
};

// POST /auth/logout
// Clears the refresh token cookie and revokes token in DB
const logout = async (req, res) => {
	try {
		const cookies = req.cookies;

		if (!cookies?.jwt) {
			return res.sendStatus(204); // No Content
		}

		const refreshToken = cookies.jwt;

		// Mark the refresh token as revoked in DB
		await db
			.promise()
			.query(
				`UPDATE refresh_tokens
				 SET is_revoked = 1
				 WHERE token = ?`,
				[refreshToken]
			);

		res.clearCookie("jwt", {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "None",
		});

		return res.status(200).json({
			success: true,
			status: 200,
			message: "Logged out successfully",
		});
	} catch (err) {
		console.error("Auth logout error:", err);
		return res.status(500).json({
			success: false,
			status: 500,
			message: "Please try again later",
			error: err.message || err,
		});
	}
};

module.exports = {
	login,
	refresh,
	logout,
};
