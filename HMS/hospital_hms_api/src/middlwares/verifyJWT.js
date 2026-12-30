const jwt = require("jsonwebtoken");

// Middleware to verify short-lived Access Tokens sent in the
// Authorization: Bearer <token> header
const verifyJWT = (req, res, next) => {
	const authHeader = req.headers["authorization"] || req.headers["Authorization"]; // case-insensitive

	if (!authHeader || !authHeader.startsWith("Bearer ")) {
		return res.status(401).json({
			success: false,
			status: 401,
			message: "Unauthorized: Access token missing",
		});
	}

	const token = authHeader.split(" ")[1];

	jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
		if (err) {
			return res.status(403).json({
				success: false,
				status: 403,
				message: "Forbidden: Invalid or expired access token",
			});
		}

		// Attach decoded payload so downstream handlers can use it
		req.user = decoded;
		return next();
	});
};

module.exports = verifyJWT;
