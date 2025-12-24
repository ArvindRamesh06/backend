const leadService = require("./leadService");
const logger = require("../../config/logger");

async function createLead(req, res, next) {
    try {
        const lead = await leadService.processNewLead(req.body, req.ip);

        logger.info("Response: 200 OK");
        res.status(200).json({
            status: "success",
            message: "Lead captured successfully",
            data: lead
        });
    } catch (error) {
        // Postgres Unique Constraint
        if (error.code === "23505") {
            // We can technically catch this in Service too, but Repo errors bubble up.
            // Let's create a custom AppError for it here or let global handler handle it?
            // Ideally global handler handles DB errors, but for specific 409 message:
            logger.info("Lead validation failed | Reason: DUPLICATE_ENTRY");
            return res.status(409).json({
                status: "error",
                message: "This email or phone number is already registered."
            });
        }
        next(error);
    }
}

module.exports = { createLead };
