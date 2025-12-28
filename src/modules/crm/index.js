const zoho = require("./zohoAdapter");
const logger = require("../../config/logger");

const CRM_PROVIDER = process.env.CRM_PROVIDER || "zoho"; // default to zoho

function getCRMAdapter() {
    logger.info(`Initializing CRM Adapter: ${CRM_PROVIDER}`);

    switch (CRM_PROVIDER.toLowerCase()) {
        case "zoho":
            return zoho;
        default:
            logger.warn(`Unknown CRM_PROVIDER '${CRM_PROVIDER}', falling back to 'zoho'`);
            return zoho;
    }
}

module.exports = getCRMAdapter();
