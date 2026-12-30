const crypto = require("crypto");

function generateUsername(fullName) {
        const namePart = fullName
                .replace(/[^a-zA-Z]/g, "")
                .substring(0, 5)
                .toLowerCase();

        const randomPart = Math.floor(10000 + Math.random() * 90000);

        return `${namePart}${randomPart}`;
}

async function generateUniqueUsername(fullName, db) {
        let username;
        let exists = true;

        while (exists) {
                username = generateUsername(fullName);

                const [rows] = await db.promise().query(
                        "SELECT user_id FROM users WHERE username = ?",
                        [username]
                );

                exists = rows.length > 0;
        }

        return username;
}

function generatePassword(secretKey) {
        return crypto
                .randomBytes(8)
                .toString("hex")
                .slice(0, 10) + secretKey.slice(0, 4);
}

module.exports = { generateUniqueUsername, generatePassword };
