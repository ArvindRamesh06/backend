require("dotenv").config(); // Load .env from CWD (backend root)
const crypto = require("crypto");
const pool = require("../src/config/database");

async function main() {
    const args = process.argv.slice(2);
    const flags = {};

    // 1. Simple Manual Argument Parser
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith("--")) {
            const key = arg.replace(/^--/, "");
            const value = args[i + 1];
            if (value && !value.startsWith("--")) {
                flags[key] = value;
                i++; // Skip next arg since it's the value
            }
        }
    }

    // 2. Validate Inputs
    if (!flags.website) {
        console.error("[ERROR] Missing --website argument");
        console.log("Usage: node scripts/create-api-key.js --website \"Name\" --origin \"http://a.com,http://b.com\" --rate 100");
        process.exit(1);
    }

    // Default origin if not provided (allow localhost for safety during dev)
    const rawOrigins = flags.origin || "http://localhost:5001";
    const allowedOrigins = rawOrigins.split(",").map(o => o.trim());

    // Default rate limit
    const rateLimit = parseInt(flags.rate) || 60;

    // 3. Generate Secure Key
    // Format: pk_live_<random_hex_string>
    const randomBytes = crypto.randomBytes(16).toString("hex");
    const apiKey = `pk_live_${randomBytes}`;

    // 4. Hash the Key
    const keyHash = crypto
        .createHash("sha256")
        .update(apiKey)
        .digest("hex");

    console.log(`\n[INFO] Generating API Key for: "${flags.website}"...`);
    console.log(`   Allowed Origins: ${allowedOrigins.join(", ")}`);
    console.log(`   Rate Limit: ${rateLimit} req/min`);

    // 5. Insert into Database
    try {
        const query = `
            INSERT INTO api_keys (website_name, key_hash, allowed_origins, rate_limit, is_active)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id;
        `;
        const values = [flags.website, keyHash, allowedOrigins, rateLimit, true];

        const res = await pool.query(query, values);

        console.log("\n[SUCCESS] API Key Created Successfully!");
        console.log("=========================================");
        console.log("API KEY: " + apiKey);
        console.log("=========================================");
        console.log("[WARNING] COPY THIS KEY NOW. You will not be able to see it again.");
        console.log("-----------------------------------------");
        console.log(`ID: ${res.rows[0].id} | Database stored secure hash only.`);

    } catch (err) {
        if (err.code === '23505') { // Unique violation
            console.error("\n[ERROR] An API key like this already exists (Hash collision? Very unlikely). Try again.");
        } else {
            console.error("\n[ERROR] Database Error:", err.message);
        }
    } finally {
        await pool.end();
    }
}

main();
