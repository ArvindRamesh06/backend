const { z } = require("zod");

const newsletterSchema = z.object({
    email: z.string().email("Invalid email address"),
    source: z.string().optional()
});

class NewsletterDTO {
    constructor(data) {
        this.email = data.email;
        this.source = data.source;
    }

    static validate(data) {
        const result = newsletterSchema.safeParse(data);

        if (!result.success) {
            const errors = result.error.errors.map(e => e.message);
            // Maintain existing error message structure expected by controller/service if strictly checking string "INVALID_EMAIL"
            // But my service now logs the error message.
            // I'll stick to the interface.
            return { isValid: false, errors, dto: null };
        }
        return {
            isValid: true,
            errors: [],
            dto: new NewsletterDTO(result.data)
        };
    }
}

module.exports = NewsletterDTO;
