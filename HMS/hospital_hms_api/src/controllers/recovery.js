const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const db = require('../config/db');
const { transaction, handler, RequestError } = require('../utils/transaction');

const digest = token => createHash('sha256').update(token).digest('hex');
const invalid = () => new RequestError(400, 'This link has expired or was used. Request a new link.');
const limits = new Map();
setInterval(() => {
  for (const [key, row] of limits) if (row.until <= Date.now()) limits.delete(key);
}, 60000).unref();

function throttle(key, maximum) {
  let row = limits.get(key);
  if (!row || row.until <= Date.now()) {
    row = { count:0, until:Date.now()+900000 };
    limits.set(key, row);
  }
  if (++row.count > maximum) throw new RequestError(429,'Too many requests. Try later.');
}

function delivery(app) {
  if (process.env.NODE_ENV === 'test') return app.locals.recoveryMail;
  const { RECOVERY_ORIGIN:origin, SMTP_HOST:host, SMTP_USER:user, SMTP_PASSWORD:pass, SMTP_FROM:from } = process.env;
  if (!origin || !host || !user || !pass || !from) return;
  if (!URL.canParse(origin)) return;
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' &&
      url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname)))) return;
  const port = Number(process.env.SMTP_PORT || 587);
  const mail = nodemailer.createTransport({host,port,secure:port===465,requireTLS:true,auth:{user,pass}});
  return {origin, send: (to,link) => mail.sendMail({to,from,subject:'Reset your hospital account password',
    text:'Use this link within 15 minutes to set your password. If you did not request it, ignore this email.\n\n'+link})};
}

exports.requestReset = handler(async (req,res) => {
  const email = req.body.email;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    throw new RequestError(400,'Enter an email address');
  }
  throttle('request:'+req.ip, 10);
  const mailbox = delivery(req.app);
  if (!mailbox) throw new RequestError(503,'Password recovery is unavailable');
  const token = randomBytes(32).toString('hex');
  const hash = digest(token);
  const recipient = await transaction(async conn => {
    const [[user]] = await conn.query(
      'SELECT user_id,email FROM users WHERE email=? AND isactive=1 AND email_verified=1 FOR UPDATE',[email]);
    if (!user || user.email.toLowerCase() !== email.toLowerCase()) return;
    const [recent] = await conn.query(
      'SELECT user_id FROM password_resets WHERE user_id=? AND created_at>NOW()-INTERVAL 1 MINUTE',[user.user_id]);
    if (recent.length) return;
    await conn.query('DELETE FROM password_resets WHERE user_id=?',[user.user_id]);
    await conn.query('INSERT INTO password_resets(user_id,token_digest,expires_at) VALUES (?,?,NOW()+INTERVAL 15 MINUTE)',[user.user_id,hash]);
    return user.email;
  });
  res.status(202).json({success:true,message:'If this address is eligible, check your email for a reset link.'});
  if (recipient) {
    try {
      await mailbox.send(recipient, mailbox.origin+'/reset-password#'+token);
    } catch {
      console.error('Recovery delivery failed');
      await db.promise().query('DELETE FROM password_resets WHERE token_digest=?',[hash]).catch(() => {});
    }
  }
});

exports.reset = handler(async (req,res) => {
  throttle('reset:'+req.ip, 20);
  const {token,password} = req.body;
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) throw invalid();
  if (typeof password !== 'string' || password.trim().length < 12 || Buffer.byteLength(password) > 72) {
    throw new RequestError(400,'Use at least 12 characters and at most 72 bytes.');
  }
  const hash = digest(token);
  const [[row]] = await db.promise().query('SELECT user_id FROM password_resets WHERE token_digest=? AND expires_at>NOW()',[hash]);
  if (!row) throw invalid();
  const passwordHash = await bcrypt.hash(password+process.env.SECRET_KEY, 12);
  await transaction(async conn => {
    const [users] = await conn.query('SELECT user_id FROM users WHERE user_id=? AND isactive=1 AND email_verified=1 FOR UPDATE',[row.user_id]);
    if (!users.length) throw invalid();
    const [used] = await conn.query('DELETE FROM password_resets WHERE user_id=? AND token_digest=? AND expires_at>NOW()',[row.user_id,hash]);
    if (!used.affectedRows) throw invalid();
    await conn.query('UPDATE users SET password_hash=?, failed_login_attempts=0 WHERE user_id=?',[passwordHash,row.user_id]);
    await conn.query('UPDATE refresh_tokens SET is_revoked=1 WHERE user_id=?',[row.user_id]);
  });
  res.json({success:true,message:'Password updated. Sign in again.'});
});
