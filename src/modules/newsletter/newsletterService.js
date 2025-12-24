const newsletterRepo = require("./newsletterRepo");
const emailService = require("../../services/emailService");
const logger = require("../../config/logger");
const crypto = require("crypto");
const NewsletterDTO = require("./newsletterDto");
const { AppError } = require("../../middleware/errorHandler");

async function subscribe(rawEmail, rawSource) {
    // 1. Validate
    const validation = NewsletterDTO.validate({ email: rawEmail, source: rawSource });
    if (!validation.isValid) {
        throw new AppError("Invalid email address", 400, "INVALID_EMAIL");
    }
    const { email, source } = validation.dto;

    // Generate secure token
    const token = crypto.randomBytes(32).toString("hex");

    // Check if already subscribed to this SPECIFIC source (interest)
    const existingSubscriber = await newsletterRepo.getSubscriber(email);
    if (existingSubscriber) {
        // If status is subscribed AND source is already present in the list
        if (existingSubscriber.status === 'subscribed' &&
            existingSubscriber.source &&
            existingSubscriber.source.includes(source)) {
            throw new AppError("Already subscribed to this list.", 400, "ALREADY_SUBSCRIBED");
        }
    }

    const result = await newsletterRepo.addSubscriber(email, token, source);

    // Send Welcome Email (Non-blocking)
    emailService.sendWelcomeEmail(email, source, token).catch(err => console.error("Email send failed:", err));

    return result;
}

async function unsubscribe(token) {
    if (!token) {
        throw new AppError("Missing token", 400, "INVALID_TOKEN");
    }
    return await newsletterRepo.removeSubscriber(token);
}

module.exports = {
    subscribe,
    unsubscribe
};
