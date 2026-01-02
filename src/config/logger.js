const winston = require('winston');
const path = require('path');
const { getStore } = require('./context');

const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format((info) => {
        const store = getStore();
        if (store) {
            const clientId = store.get('clientId');
            const clientName = store.get('clientName');
            if (clientName) {
                // Add to the message or as separate property
                // Currently adding to message for readability in plain text logs
                info.message = `[Client: ${clientName}] ${info.message}`;
                // Also add as meta for JSON logs if needed
                info.clientId = clientId;
                info.clientName = clientName;
            }
        }
        return info;
    })(),
    winston.format.json()
);

const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: logFormat,
    transports: [
        //
        // - separate logs by level
        //
        new winston.transports.File({
            filename: path.join(__dirname, '../../logs/error.log'),
            level: 'error'
        }),
        new winston.transports.File({
            filename: path.join(__dirname, '../../logs/warning.log'),
            level: 'warn',
            format: winston.format.combine(
                winston.format((info) => info.level === 'warn' ? info : false)(),
                logFormat
            )
        }),
    ],
});

// Add Info file log ONLY in production to avoid Live Server reload loops in dev
if (process.env.NODE_ENV === 'production') {
    logger.add(new winston.transports.File({
        filename: path.join(__dirname, '../../logs/info.log'),
        level: 'info',
        format: winston.format.combine(
            winston.format((info) => info.level === 'info' ? info : false)(),
            logFormat
        )
    }));
}

//
// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
//
//
// Log to the `console` in all environments.
// Cloud providers (Render, AWS, Heroku) capture stdout/stderr.
//
logger.add(new winston.transports.Console({
    format: winston.format.combine(
        winston.format.colorize(), // Optional: might want to disable color in prod if it messes up logs, but usually fine
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
            // If meta object is empty, don't print it
            const metaString = Object.keys(meta).length ? JSON.stringify(meta) : '';
            return `${timestamp} [${level}]: ${message} ${metaString}`;
        })
    ),
}));

module.exports = logger;
