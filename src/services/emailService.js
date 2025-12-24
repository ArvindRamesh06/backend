const nodemailer = require("nodemailer");
const logger = require("../config/logger");

let transporter;

async function createTransporter() {
    if (transporter) return transporter;

    try {
        const testAccount = await nodemailer.createTestAccount();

        transporter = nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });

        // Verify connection configuration
        await new Promise((resolve, reject) => {
            transporter.verify(function (error, success) {
                if (error) {
                    logger.error("Failed to create email transporter:", error);
                    reject(error);
                } else {
                    logger.info("Ethereal Email Ready");
                    logger.info(`   User: ${testAccount.user}`);
                    resolve(success);
                }
            });
        });

        return transporter;
    } catch (err) {
        logger.error("Failed to create email transporter:", err);
        return null; // Handle gracefully
    }
}

async function sendWelcomeEmail(toEmail, source = "newsletter", token = null) {
    try {
        const mailer = await createTransporter();
        if (!mailer) return;

        // Determine Base URL
        // In a real app, this should come from process.env.CLIENT_URL
        const isDev = process.env.NODE_ENV !== 'production';
        const baseUrl = process.env.CLIENT_URL || (isDev ? "http://127.0.0.1:5500" : "https://www.getcamped.com");

        let unsubscribeUrl = "#";
        if (token) {
            unsubscribeUrl = `${baseUrl}/unsubscribe.html?token=${token}`;
        }

        let subject = "Welcome to the Newsletter!";
        let text = "Thank you for subscribing to our newsletter. Stay tuned for updates!";
        let htmlHeader = "Welcome to the Newsletter!";
        let htmlBody = `
            <p>Hi there,</p>
            <p>Thank you for subscribing to our weekly newsletter.</p>
            <p>You'll receive the latest updates, tips, and insights directly in your inbox.</p>
        `;
        let senderName = "GetCamped Support";

        // Logic to customize based on source
        if (source && source.includes("community")) {
            subject = "Welcome to the Community!";
            text = "Welcome to our community! We are excited to have you on board.";
            htmlHeader = "Welcome to the Community!";
            htmlBody = `
                <p>Hi there,</p>
                <p>We are thrilled to welcome you to our growing community of tech enthusiasts.</p>
                <p>Get ready for exclusive discussions, networking events, and more.</p>
            `;
            senderName = "GetCamped Community";
        }

        // Construct final HTML
        const html = `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                <h2>${htmlHeader}</h2>
                ${htmlBody}
                <br>
                <p>Cheers,<br>${senderName}</p>
                
                <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
                
                <p style="font-size: 12px; color: #999; text-align: center;">
                    You received this email because you signed up on our website.
                    <br>
                    <a href="${unsubscribeUrl}" style="color: #999; text-decoration: underline;">Unsubscribe</a>
                </p>
            </div>
        `;

        const info = await mailer.sendMail({
            from: '"GetCamped Support" <support@getcamped.com>', // sender address
            to: toEmail, // list of receivers
            subject: subject, // Subject line
            text: text, // plain text body
            html: html, // html body
        });

        logger.info(`Email sent: ${info.messageId}`);
        // Preview only available when sending through an Ethereal account
        logger.info("Preview URL: %s", nodemailer.getTestMessageUrl(info));

        return info;
    } catch (err) {
        logger.error("Error sending email:", err);
        // Don't throw, just log. Email failure shouldn't crash the app flow usually.
    }
}

module.exports = {
    sendWelcomeEmail
};
