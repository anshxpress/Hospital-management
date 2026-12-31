const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { handler, RequestError } = require('../utils/transaction');

module.exports = handler(async (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('authorization') || '')?.[1];
  let claims;
  try {
    claims = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new RequestError(401, 'Please sign in again');
  }
  if (!claims.sid || !claims.user_id) throw new RequestError(401, 'Session required');
  const [[user]] = await db.promise().query(
    `SELECT u.user_id, u.username, u.user_type FROM users u
     JOIN refresh_tokens s ON s.user_id = u.user_id WHERE u.user_id = ? AND u.isactive = 1
     AND s.id = ? AND s.is_revoked = 0 AND s.expires_at > NOW() LIMIT 1`, [claims.user_id, claims.sid]);
  if (!user || user.user_type !== claims.user_type) throw new RequestError(401, 'Session expired');
  req.user = user;
  next();
});
