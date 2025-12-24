const logger = require('../config/logger');

function requestLogger(req, res, next) {
    const websiteContext = req.headers['host'] || 'unknown';
    // User requested format: POST /lead | Website: getcamped.com | IP: 103.21.45.88

    // Log after response is finished to capture status code and ensure Context is populated
    res.on('finish', () => {
        const websiteContext = req.headers['host'] || 'unknown';
        const status = res.statusCode;
        // e.g. POST /lead | Website: localhost:5001 | IP: ::1 | Status: 200
        logger.info(`${req.method} ${req.originalUrl || req.url} | Website: ${websiteContext} | IP: ${req.ip} | Status: ${status}`);
    });

    next();
}

module.exports = requestLogger;
