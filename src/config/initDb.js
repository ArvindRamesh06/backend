const pool = require("./database");
const logger = require("./logger");

async function initializeDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS assessment_leads (
                id SERIAL PRIMARY KEY,

                first_name VARCHAR(255) NOT NULL,
                last_name VARCHAR(255) NOT NULL,
                country_code VARCHAR(10) DEFAULT '+91',
                phone VARCHAR(50) NOT NULL, 
                email VARCHAR(255) NOT NULL,
                source VARCHAR(50) NOT NULL,

                score INTEGER,
                challenge_fear TEXT,
                result TEXT,

                submission_details JSONB,

                device_type VARCHAR(50),

                ip_address VARCHAR(50),
                country VARCHAR(50),
                region VARCHAR(50),
                city VARCHAR(50),
                timezone VARCHAR(50),
                latitude FLOAT,
                longitude FLOAT,

                crm_status BOOLEAN DEFAULT FALSE,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(phone, email) 
            );

            CREATE TABLE IF NOT EXISTS leads (
                id SERIAL PRIMARY KEY,

                first_name VARCHAR(255) NOT NULL,
                last_name VARCHAR(255) NOT NULL,
                country_code VARCHAR(10) DEFAULT '+91',
                phone VARCHAR(50) NOT NULL,
                email VARCHAR(255) NOT NULL,
                source VARCHAR(50) NOT NULL,

                device_type VARCHAR(50),

                ip_address VARCHAR(50),
                country VARCHAR(50),
                region VARCHAR(50),
                city VARCHAR(50),
                timezone VARCHAR(50),
                latitude FLOAT,
                longitude FLOAT,

                crm_status BOOLEAN DEFAULT FALSE,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                UNIQUE(email, source),
                UNIQUE(phone, source)
            );

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                status VARCHAR(20) DEFAULT 'subscribed',
                source TEXT[] DEFAULT '{}',
                unsubscribe_token VARCHAR(100),
                subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                unsubscribed_at TIMESTAMP NULL
            );

            CREATE TABLE IF NOT EXISTS api_keys (
                id SERIAL PRIMARY KEY,
                website_name VARCHAR(100) NOT NULL,
                key_hash VARCHAR(255) UNIQUE NOT NULL,
                allowed_origins TEXT[],
                rate_limit INTEGER DEFAULT 60,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS referral_leads (
                id SERIAL PRIMARY KEY,
                first_name VARCHAR(255) NOT NULL,
                last_name VARCHAR(255) NOT NULL,
                country_code VARCHAR(10) DEFAULT '+91',
                phone VARCHAR(50) NOT NULL,
                email VARCHAR(255) NOT NULL,
                training_interest BOOLEAN DEFAULT FALSE,
                device_type VARCHAR(50),
                ip_address VARCHAR(50),
                country VARCHAR(50),
                region VARCHAR(50),
                city VARCHAR(50),
                timezone VARCHAR(50),
                latitude FLOAT,
                longitude FLOAT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(email),
                UNIQUE(phone)
            );
        
        `);

        // Insert default test key if none exists
        // Key: pk_test_123
        // Hash (SHA-256): 16340ccfcaf8432c75ef638a6404cf550714fb491ac7696ea78db6cfb1991fe5
        const result = await pool.query("SELECT count(*) FROM api_keys");
        if (parseInt(result.rows[0].count) === 0) {
            logger.info("No API keys found. Please run 'node scripts/create-api-key.js' to generate one securely.");
        }

        logger.info("Database initialized successfully");
    } catch (err) {
        logger.error("DB Init Error:", err);
        process.exit(1);
    }
}

module.exports = initializeDatabase;
