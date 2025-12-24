const pool = require("../../config/database");

async function createLead(data) {
    const query = `
        INSERT INTO leads (
            name, country_code, phone, email, source, device_type,
            ip_address, city, region, country, timezone, latitude, longitude
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *;
    `;

    const values = [
        data.name,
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
            name, country_code, phone, email, device_type,
            ip_address, city, region, country, timezone, latitude, longitude
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *;
    `;

    const values = [
        data.name,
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

module.exports = {
    createLead,
    createAssessmentLead,
    getAssessmentLeadById,
    updateScore
};
