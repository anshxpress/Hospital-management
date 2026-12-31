require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mysql = require('mysql2');

function databasePassword() {
    if (!process.env.DB_PASSWORD_FILE) return process.env.DB_PASSWORD;
    // A selected secret file must be readable. Never fall back to a retired password.
    const value = require('node:fs').readFileSync(process.env.DB_PASSWORD_FILE, 'utf8').replace(/\r?\n$/, '');
    if (!value || /[\r\n]/.test(value)) throw new Error('Invalid database password file');
    return value;
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: databasePassword(),
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = db;
