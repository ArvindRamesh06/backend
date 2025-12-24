const pool = require("./src/config/database");

async function checkSubscribers() {
    try {
        console.log("Fetching last 5 subscribers...");
        // Removed ORDER BY created_at
        const res = await pool.query("SELECT * FROM newsletter_subscribers LIMIT 5");
        console.table(res.rows);
    } catch (err) {
        console.error("Error fetching subscribers:", err);
    } finally {
        pool.end();
    }
}

checkSubscribers();
