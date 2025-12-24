const scoreService = require("./scoreService");
const logger = require("../../config/logger");

async function updateScore(req, res, next) {
    try {
        const updatedLead = await scoreService.processScoreUpdate(req.body);

        logger.info(`SCORE UPDATE REQUEST`, {
            leadId: req.body.leadId,
            score: `${req.body.score} / 14`,
            result: req.body.result || "N/A"
        });
        logger.info(`Score updated successfully`);
        logger.info(`Response: 200 OK`);

        res.json({
            status: "success",
            message: "Score updated successfully",
            data: updatedLead
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { updateScore };
