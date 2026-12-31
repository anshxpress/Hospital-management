const db = require('../config/db');

class RequestError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function transaction(work) {
  const conn = await db.promise().getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

const handler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const validId = value => ['number', 'string'].includes(typeof value) && /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value));
const money = value => ['number', 'string'].includes(typeof value) && /^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(String(value));

module.exports = { transaction, handler, RequestError, validId, money };
