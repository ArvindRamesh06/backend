const pool = require("../../config/database");

async function addSubscriber(email, token, source = 'newsletter') {
    // 1. Try to INSERT with initial source
    const insertQuery = `
        INSERT INTO newsletter_subscribers(email, status, unsubscribe_token, source)
VALUES($1, 'subscribed', $2, ARRAY[$3:: text])
        ON CONFLICT(email) 
        DO UPDATE SET
status = 'subscribed',
    unsubscribed_at = NULL,
    unsubscribe_token = $2,
    source = (
        SELECT array_agg(DISTINCT elem)
                FROM unnest(COALESCE(newsletter_subscribers.source, '{}') || ARRAY[$3:: text]) AS elem
            )
RETURNING *;
`;

    // Note: The logic above appends the new source to the array and removes duplicates (DISTINCT)
    // However, we want to know if it was *already* there to avoid re-sending email?
    // Actually, "array_agg(DISTINCT...)" reorders elements usually.
    // A simpler way:
    // array_append(newsletter_subscribers.interests, $3) but we need uniqueness.

    // Let's rely on the service to check "interests" before calling this? 
    // Or we can return the OLD row to compare?
    // Let's just do the upsert. The service can check the returned row.
    // Wait, if I do DO UPDATE, it always returns the NEW row.
    // If the array didn't change, we might want to know.

    // Alternative:
    // Check if exists first (service does this).
    // If exists, update array.

    // Let's stick to a robust UPSERT and return the row. The Service will handle the "Already Subscribed" (duplicate interest) check by comparing previous state if needed, or we just trust the flow.
    // Actually, simpler flow:
    // SERVICE checks `getSubscriber`.
    // If it exists AND `interests` includes current source -> THROW ALREADY_SUBSCRIBED.
    // Else -> Call `addInterest(email, source)`.

    // So `addSubscriber` effectively becomes "Upsert and Add Interest".

    // Use single source parameter reused in query
    const result = await pool.query(insertQuery, [email, token, source]);
    return result.rows[0];
}

async function removeSubscriber(token) {
    const query = `
        UPDATE newsletter_subscribers
        SET status = 'unsubscribed', unsubscribed_at = CURRENT_TIMESTAMP
        WHERE unsubscribe_token = $1
RETURNING *;
`;
    const result = await pool.query(query, [token]);
    return result.rows[0];
}

async function getSubscriber(email) {
    const query = `
SELECT * FROM newsletter_subscribers WHERE email = $1;
`;
    const result = await pool.query(query, [email]);
    return result.rows[0];
}

module.exports = {
    addSubscriber,
    removeSubscriber,
    getSubscriber
};
