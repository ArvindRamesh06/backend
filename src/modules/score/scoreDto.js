const { z } = require("zod");

const scoreSchema = z.object({
    leadId: z.number({ required_error: "leadId is required", invalid_type_error: "leadId must be a number" }).int(),
    score: z.number({ required_error: "score is required", invalid_type_error: "score must be a number" })
        .int()
        .min(0, "Score must be at least 0")
        .max(14, "Score must be at most 14"),
    result: z.string().optional().nullable(),
    challenge_fear: z.string().optional().nullable(),
    submission_details: z.any().optional()
});

class ScoreDTO {
    constructor(data) {
        this.leadId = data.leadId;
        this.score = data.score;
        this.result = data.result;
        this.challenge_fear = data.challenge_fear;
        this.submission_details = data.submission_details;
    }

    static validate(data) {
        const result = scoreSchema.safeParse(data);

        if (!result.success) {
            const errors = result.error.errors.map(e => e.message);
            return {
                isValid: false,
                errors,
                // Maintain the "error" string property if consumer relied on it for specific checks (e.g. "INVALID_INPUT")
                // The service checks: if (validation.error === "INVALID_INPUT")
                // So I should populate that.
                error: "INVALID_INPUT",
                dto: null
            };
        }

        return {
            isValid: true,
            errors: [],
            dto: new ScoreDTO(result.data)
        };
    }
}

module.exports = ScoreDTO;
