const axios = require("axios");
const logger = require("../../config/logger");

let accessToken = null;
let tokenExpiry = null;

async function getValidAccessToken() {
    // Check if we have a valid token (add 5-minute buffer to handle clock drift)
    if (accessToken && tokenExpiry && Date.now() < tokenExpiry - 300000) {
        logger.info("Using cached Zoho access token");
        return accessToken;
    }

    logger.info("Refreshing Zoho access token...");
    try {
        const params = new URLSearchParams();
        params.append("refresh_token", process.env.ZOHO_REFRESH_TOKEN);
        params.append("client_id", process.env.ZOHO_CLIENT_ID);
        params.append("client_secret", process.env.ZOHO_CLIENT_SECRET);
        params.append("grant_type", "refresh_token");

        const response = await axios.post(
            "https://accounts.zoho.in/oauth/v2/token",
            params
        );

        if (response.data.error) {
            throw new Error(`Zoho Token Error: ${JSON.stringify(response.data)}`);
        }

        accessToken = response.data.access_token;
        // Zoho tokens typically expire in 1 hour (3600 seconds)
        // Set expiry based on response (expires_in is in seconds)
        const expiresIn = response.data.expires_in_sec || response.data.expires_in || 3600;
        tokenExpiry = Date.now() + (expiresIn * 1000);

        logger.info("Successfully refreshed Zoho access token");
        return accessToken;
    } catch (error) {
        logger.error("Failed to refresh Zoho token:", error.response?.data || error.message);
        throw error;
    }
}

async function pushLead(lead, isRetry = false) {
    /*
      lead = {
        name,
        email,
        phone,
        country_code,
        score,
        device_type,
        source
      }
    */

    const makeRequest = async (forceRefresh = false) => {
        // If forceRefresh is true, we invalidate the current token mechanism
        if (forceRefresh) {
            accessToken = null;
            tokenExpiry = null;
        }

        const token = await getValidAccessToken();

        const payload = {
            data: [
                {
                    First_Name: lead.firstName,
                    Last_Name: lead.lastName,
                    Email: lead.email,
                    Phone: `${lead.country_code}${lead.phone}`,
                    Lead_Source: lead.source || "Website",
                    Description: `Score: ${lead.score ?? "NA"} | Device: ${lead.device_type}`
                }
            ]
        };

        return axios.post(
            "https://www.zohoapis.in/crm/v2/Leads",
            payload,
            {
                headers: {
                    Authorization: `Zoho-oauthtoken ${token}`
                }
            }
        );
    };

    try {
        // Pass isRetry (which is true on recursion) to force token refresh
        const res = await makeRequest(isRetry);
        return res.data;
    } catch (error) {
        // Check if error is 401 INVALID_TOKEN
        if (error.response && error.response.status === 401 && !isRetry) {
            logger.info("Zoho API returned 401. Retrying with fresh token...");
            try {
                // Retry once with forced refresh
                // Retry original request with new token
                const retryRes = await pushLead(lead, true); // Pass original lead and set isRetry to true
                logger.info("Retry successful");
                return retryRes; // Return the result of the retry
            } catch (retryError) {
                logger.error("Retry failed:", retryError.response?.data || retryError.message);
                throw retryError; // Re-throw the error from the retry attempt
            }
        }

        logger.error("Error pushing lead to Zoho:", error.response?.data || error.message);
        throw error;
    }
}

module.exports = { pushLead };
