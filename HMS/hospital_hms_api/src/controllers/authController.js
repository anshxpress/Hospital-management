const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { randomUUID, createHash } = require('crypto');
const db = require('../config/db');
const { handler } = require('../utils/transaction');

const roles = {
  ADMIN: 'admin', DOCTOR: 'doctor', USER: 'patient', PATIENT: 'patient',
  RECEPTIONIST: 'receptionist', PHARMACIST: 'pharmacy', PHARMACY: 'pharmacy',
  ACCOUNTANT: 'accountant', LAB: 'lab', HR: 'hr', INSURANCE: 'insurance'
};
const cookie = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };
const week = 7 * 86400000;
const digest = value => createHash('sha256').update(value).digest('hex');
const unauthorized = res => res.status(401).json({ success: false, message: 'Please sign in again' });

function sessionData(user, sessionId) {
  const accessToken = jwt.sign({
    user_id: user.user_id, username: user.username, user_type: user.user_type, sid: sessionId
  }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '15m', algorithm: 'HS256' });
  return {
    loginStatus: true, accessToken,
    user: {
      id: String(user.user_id), name: user.full_name || user.username, email: user.email,
      role: roles[user.user_type], phone: user.mobile || null,
      avatar: null, designation: null, specialization: null, department: null
    }
  };
}

// Per-process limit for the development API. Apply a shared limit at the gateway for replicas.
const attempts = new Map();
const windowMs = 15 * 60000;
setInterval(() => {
  for (const [key, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(key);
}, windowMs).unref();

exports.login = handler(async (req, res) => {
  const { usernameOrEmail, password } = req.body;
  if (typeof usernameOrEmail !== 'string' || !usernameOrEmail.trim() || usernameOrEmail.length > 254 ||
      typeof password !== 'string' || !password || password.length > 1024) {
    return res.status(400).json({ success: false, message: 'Enter your username or email and password' });
  }
  const id = usernameOrEmail.trim();
  const key = req.ip;
  let entry = attempts.get(key);
  if (!entry || entry.until <= Date.now()) {
    entry = { count: 0, until: Date.now() + windowMs };
    attempts.set(key, entry);
  }
  if (++entry.count > 20) {
    res.set('Retry-After', String(Math.ceil((entry.until - Date.now()) / 1000)));
    return res.status(429).json({ success: false, message: 'Too many attempts. Try again later.' });
  }
  const [[user]] = await db.promise().query(
    `SELECT user_id, username, full_name, email, mobile, password_hash, user_type
     FROM users WHERE isactive = 1 AND (username = ? OR email = ? OR mobile = ?) LIMIT 1`, [id, id, id]);
  if (!user || !roles[user.user_type] || !user.password_hash ||
      !(await bcrypt.compare(password + process.env.SECRET_KEY, user.password_hash))) {
    return res.status(401).json({ success: false, message: 'Invalid login credentials' });
  }
  attempts.delete(key);
  const token = jwt.sign({ user_id: user.user_id }, process.env.REFRESH_TOKEN_SECRET,
    { algorithm: 'HS256', expiresIn: '7d', jwtid: randomUUID() });
  const [session] = await db.promise().query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at, device_info, ip_address)
     SELECT user_id, ?, ?, ?, ? FROM users WHERE user_id=? AND isactive=1 AND password_hash=? AND user_type=?`,
    [digest(token), new Date(Date.now() + week), req.get('user-agent')?.slice(0, 250) || null, req.ip, user.user_id, user.password_hash, user.user_type]);
  if (!session.affectedRows) return unauthorized(res);
  await db.promise().query('UPDATE users SET last_login_at = NOW(), failed_login_attempts = 0 WHERE user_id = ?', [user.user_id]);
  res.cookie('jwt', token, { ...cookie, maxAge: week });
  res.json({ success: true, status: 200, message: 'Login successful', data: sessionData(user, session.insertId) });
});

exports.refresh = handler(async (req, res) => {
  const token = req.cookies.jwt;
  if (!token) return unauthorized(res);
  let claims;
  try {
    claims = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, { algorithms: ['HS256'] });
  } catch {
    return unauthorized(res);
  }
  const [[user]] = await db.promise().query(
    `SELECT s.id AS sid, u.user_id, u.username, u.full_name, u.email, u.mobile, u.user_type
     FROM refresh_tokens s JOIN users u ON s.user_id = u.user_id
     WHERE s.token = ? AND s.user_id = ? AND s.is_revoked = 0 AND s.expires_at > NOW()
       AND u.isactive = 1 LIMIT 1`, [digest(token), claims.user_id]);
  if (!user || !roles[user.user_type]) return unauthorized(res);
  res.json({ success: true, status: 200, data: sessionData(user, user.sid) });
});

exports.logout = handler(async (req, res) => {
  res.clearCookie('jwt', cookie);
  if (req.cookies.jwt) {
    await db.promise().query('UPDATE refresh_tokens SET is_revoked = 1 WHERE token = ?', [digest(req.cookies.jwt)]);
  }
  res.json({ success: true, status: 200, message: 'Logged out successfully' });
});
