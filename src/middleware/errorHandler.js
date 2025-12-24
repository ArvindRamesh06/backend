const logger = require("../config/logger");

class AppError extends Error {
    constructor(message, statusCode, code) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;
    }
}

const errorHandler = (err, req, res, next) => {
    // If headers already sent, delegate to default handler
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // Log unexpected errors or critical failures
    if (statusCode >= 500) {
        logger.error(`[${req.method} ${req.originalUrl}] Server Error:`, err);
    } else {
        logger.warn(`[${req.method} ${req.originalUrl}] Client Error (${statusCode}): ${message}`);
    }

    res.status(statusCode).json({
        status: "error",
        message: message,
        code: err.code || "INTERNAL_ERROR"
    });
};

module.exports = { errorHandler, AppError };
