const { RequestError } = require('../utils/transaction');

module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error instanceof RequestError ? error.statusCode :
    error.type === 'entity.parse.failed' ? 400 :
    error.type === 'entity.too.large' ? 413 :
    error.code === 'ER_DUP_ENTRY' ? 409 : 500;
  if (status === 500) console.error('Request failed', req.method, req.route?.path, error.code || error.name);
  res.status(status).json({
    message: error instanceof RequestError ? error.message :
      status === 409 ? 'Duplicate record' : status === 413 ? 'Request too large' :
        status === 400 ? 'Invalid JSON' : 'Internal server error'
  });
};
