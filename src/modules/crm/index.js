const zoho = require("./zohoAdapter");

const CRM_PROVIDER = process.env.CRM_PROVIDER || "zoho";

function getCRMAdapter() {
    if (CRM_PROVIDER === "zoho") {
        return zoho;
    }
    return zoho;
}

module.exports = getCRMAdapter();
