const jwt = require("jsonwebtoken");

const VerifyJwtUser = async (req, res, next) => {
    try {
        const temptoken = req.headers["x-access-token"];

        if (!temptoken) {
            return res.status(400).json({
                success: false,
                message: "Token Missing"
            });
        }

        jwt.verify(temptoken, process.env.JWT_SECRET, (err, decoded) => {
            if (err) {
                console.log("JWT Verification Error:", err);
                return res.status(401).json({
                    success: false,
                    message: "Invalid Token or Token Expired. Please login again."
                });
            }

            // ✅ USER authorization check
            if (decoded.usertype === "USER") {
                req.user = decoded; // optional but recommended
                next();
            } else {
                return res.status(403).json({
                    success: false,
                    message: "User is not authorized to access this resource."
                });
            }
        });

    } catch (error) {
        console.error("Server Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

module.exports = VerifyJwtUser;
