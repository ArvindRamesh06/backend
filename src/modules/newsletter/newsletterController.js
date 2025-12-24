const newsletterService = require("./newsletterService");
const logger = require("../../config/logger");

async function subscribe(req, res, next) {
    try {
        const { email, source } = req.body;
        const result = await newsletterService.subscribe(email, source); // Validation happens in service now

        logger.info(`Newsletter Subscription: ${email}`);

        res.json({
            status: "success",
            message: "Subscribed successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
}

async function unsubscribe(req, res, next) {
    try {
        const { token } = req.body;
        const result = await newsletterService.unsubscribe(token);

        if (!result) {
            // Service might resolve null if not found, let's treat it as 404 or justsuccess depending on logic
            // Assuming repo returns null if no row updated
            const err = new Error("Invalid token or subscriber not found");
            err.statusCode = 404;
            throw err;
        }

        logger.info(`Newsletter Unsubscribe Token: ${token.substring(0, 10)}...`);

        res.json({
            status: "success",
            message: "Unsubscribed successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    subscribe,
    unsubscribe
};
