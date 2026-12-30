const jwt = require("jsonwebtoken");
// const db = require("../config/db");

const verifyJwtAdmin = async (req, res, next) => {
        try {
                let temptoken = req.headers["x-access-token"];

                if (!temptoken) {
                        return res.status(400).json({ err: "Token Missing" });
                }

                jwt.verify(temptoken, process.env.JWT_SECRET, async (err, decoded) => {
                        if (err) {
                                console.log("JWT Verification Error:", err);
                                return res.status(400).json({
                                        success: false,
                                        status: 400,
                                        message: "Invalid Token or Token Expired. Please login again.", 
                                        err: "Invalid Token or Token Expired. Please login again." });
                        }

                        try {
                                // const [rows] = await db.promise().query("SELECT * FROM tokens WHERE token = ?", [temptoken]);

                                // if (rows.length === 0) {
                                //     return res.status(400).json({ err: "Invalid Token. Please login again." });
                                // }

                                // In our tokens we store `user_type`, not `usertype`
                                if (decoded.user_type === "ADMIN") {
                                        return next();
                                } else {
                                        return res.status(403).json({
                                                success: false,
                                                status: 401,
                                                message: "user is not authorized to perform this operation.",
                                                error: "You are not authorized to perform this operation."});
                                }
                        } catch (err) {
                                console.error("Error:", err);
                                return res.status(500).json({ 
                                        success: false,
                                        status: 500,
                                        message: "Internal Server Error",
                                        err: "Please try again later." 
                                });
                        }
                });
        } catch (error) {
                console.error("Server Error:", error);
                return res.status(500).json({
                        success: false,
                        status: 500,
                        message: "Please try again later",
                        err: error
                 });
        }
};

module.exports = verifyJwtAdmin;