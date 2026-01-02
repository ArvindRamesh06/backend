const crypto = require("crypto");
const pool = require("../config/database");
const logger = require("../config/logger");
const NodeCache = require("node-cache");

// Simple in-memory cache
const apiKeyCache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

async function validateApiKey(req, res, next) {
    if (req.method === "OPTIONS") return next();

    const rawKey = req.headers["x-api-key"];

    if (!rawKey) {
        return res.status(401).json({
            status: "error",
            message: "Missing x-api-key header"
        });
    }

    // Hash the key
    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

    logger.debug(`[Auth Debug] Key: ${rawKey} | Hash: ${keyHash}`);

    // 1. Check Cache
    const cachedKey = apiKeyCache.get(keyHash);
    if (cachedKey) {
        logger.debug("[Auth Debug] Cache Hit");
        return validateOrigin(req, res, next, cachedKey);
    }
    logger.debug("[Auth Debug] Cache Expired");

    // 2. Check DB if not in cache
    try {
        logger.debug("[Auth Debug] Checking DB...");
        const result = await pool.query(
            "SELECT * FROM api_keys WHERE key_hash = $1",
            [keyHash]
        );

        if (result.rows.length === 0) {
            logger.warn("[Auth Debug] Key not found in DB");
            return res.status(401).json({
                status: "error",
                message: "Invalid API Key"
            });
        }

        const keyData = result.rows[0];
        logger.info(`[Auth Debug] Key Found: ${keyData.website_name}`);

        // Cache it
        apiKeyCache.set(keyHash, keyData);

        return validateOrigin(req, res, next, keyData);

    } catch (error) {
        logger.error("Auth Middleware DB Error:", error);
        return res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
}

function validateOrigin(req, res, next, keyData) {
    if (!keyData.is_active) {
        return res.status(403).json({
            status: "error",
            message: "API Key is inactive"
        });
    }

    const origin = req.get("Origin");

    if (keyData.allowed_origins && keyData.allowed_origins.length > 0) {
        // Allow if wildcard '*' is present
        if (keyData.allowed_origins.includes("*")) {
            // pass
        }
        // Otherwise strictly check the origin
        else if (!origin || !keyData.allowed_origins.includes(origin)) {
            logger.warn(`[Auth] Blocked Origin: ${origin} for Key: ${keyData.website_name}`);
            return res.status(403).json({
                status: "error",
                message: "Origin not allowed"
            });
        }
    }

    // Attach website info to request
    req.website = {
        id: keyData.id,
        name: keyData.website_name,
        rate_limit: keyData.rate_limit
    };

    // Store in Context for Logging
    const { getStore } = require('../config/context');
    const store = getStore();
    if (store) {
        store.set('clientId', keyData.id);
        store.set('clientName', keyData.website_name);
    }

    next();
}

module.exports = validateApiKey;
