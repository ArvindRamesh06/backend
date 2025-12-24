const leadRepo = require("../lead/leadRepo");
const ScoreDTO = require("./scoreDto");
const { AppError } = require("../../middleware/errorHandler");

async function processScoreUpdate(rawData) {
    // 1. Validate Input
    const validation = ScoreDTO.validate(rawData);
    if (!validation.isValid) {
        throw new AppError("Invalid leadId or score.", 400, "INVALID_INPUT");
    }

    const { leadId, score, challenge_fear, result, submission_details } = validation.dto;

    // 2. Check existence
    const existing = await leadRepo.getAssessmentLeadById(leadId);
    if (existing.rows.length === 0) {
        throw new AppError("Lead not found.", 404, "NOT_FOUND");
    }
    if (existing.rows[0].score !== null) {
        throw new AppError("Score already submitted.", 409, "ALREADY_SUBMITTED");
    }

    // 3. Update DB
    const updateResult = await leadRepo.updateScore(leadId, {
        score,
        challenge_fear: challenge_fear || null,
        result: result || null,
        submission_details: submission_details || null
    });

    return updateResult.rows[0];
}

module.exports = { processScoreUpdate };
