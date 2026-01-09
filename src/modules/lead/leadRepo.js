const pool = require("../../config/database");

async function createLead(data) {
    const query = `
        INSERT INTO leads (
            first_name, last_name, country_code, phone, email, source, device_type,
            ip_address, city, region, country, timezone, latitude, longitude
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *;
    `;

    const values = [
        data.first_name,
        data.last_name,
        data.country_code,
        data.phone,
        data.email,
        data.source,
        data.device_type,
        data.ip_address,
        data.city,
        data.region,
        data.country,
        data.timezone,
        data.latitude,
        data.longitude
    ];

    return await pool.query(query, values);
}

async function createAssessmentLead(data) {
    // Note: score, challenge_fear, result, submission_details are optional/nullable
    // and not passed in the initial lead capture phase handled by leadService.js
    const query = `
        INSERT INTO assessment_leads (
            first_name, last_name, country_code, phone, email, device_type,
            ip_address, city, region, country, timezone, latitude, longitude, source
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *;
    `;

    const values = [
        data.first_name,
        data.last_name,
        data.country_code,
        data.phone,
        data.email,
        data.device_type,
        data.ip_address,
        data.city,
        data.region,
        data.country,
        data.timezone,
        data.latitude,
        data.longitude,
        data.source
    ];

    return await pool.query(query, values);
}

async function createReferralLead(data) {
    const query = `
        INSERT INTO referral_leads (
            first_name, last_name, country_code, phone, email, training_interest, device_type,
            ip_address, city, region, country, timezone, latitude, longitude
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *;
    `;

    const values = [
        data.first_name,
        data.last_name,
        data.country_code,
        data.phone,
        data.email,
        data.training_interest,
        data.device_type,
        data.ip_address,
        data.city,
        data.region,
        data.country,
        data.timezone,
        data.latitude,
        data.longitude
    ];

    return await pool.query(query, values);
}

async function getAssessmentLeadById(id) {
    const query = `SELECT * FROM assessment_leads WHERE id = $1`;
    return await pool.query(query, [id]);
}

async function updateScore(id, data) {
    const query = `
        UPDATE assessment_leads
        SET score = $2, challenge_fear = $3, result = $4, submission_details = $5
        WHERE id = $1
        RETURNING *;
    `;
    const values = [
        id,
        data.score,
        data.challenge_fear,
        data.result,
        data.submission_details
    ];
    return await pool.query(query, values);
}

async function updateCrmStatus(table, id, status) {
    // Basic validation to prevent SQL injection on table name
    const allowedTables = ['leads', 'assessment_leads'];
    if (!allowedTables.includes(table)) {
        throw new Error("Invalid table name for CRM status update");
    }
    const query = `UPDATE ${table} SET crm_status = $1 WHERE id = $2`;
    await pool.query(query, [status, id]);
}

module.exports = {
    createLead,
    createAssessmentLead,
    getAssessmentLeadById,
    updateScore,
    updateCrmStatus,
    createReferralLead
};
