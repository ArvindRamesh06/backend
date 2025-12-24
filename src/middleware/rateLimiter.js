const rateLimit = require("express-rate-limit");

const leadLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: (req) => {
        return req.website?.rate_limit || 2;
    },
    keyGenerator: (req) => {
        return req.website?.id ? `site_${req.website.id}` : req.ip;
    },
    validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many attempts. Please wait 1 minute."
    }
});

const scoreLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many score update attempts."
    }
});

const newsletterLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 requests per minute
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many newsletter requests. Please try again later."
    }
});

module.exports = { leadLimiter, scoreLimiter, newsletterLimiter };
