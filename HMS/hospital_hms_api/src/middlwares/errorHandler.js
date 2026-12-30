const fs = require("fs");
const path = require("path");

const errorHandler = (err, req, res, next) => {
  const logsDir = path.join(__dirname, "../logs");
  const logFile = path.join(logsDir, "error.log");

  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
  }

  const logMessage = `
Time: ${new Date().toISOString()}
Method: ${req.method}
URL: ${req.originalUrl}
Error: ${err.message}
----------------------------------------
`;

  try {
    fs.appendFileSync(logFile, logMessage);
  } catch (e) {
    // silent fail on log write
  }

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};

module.exports = errorHandler;
