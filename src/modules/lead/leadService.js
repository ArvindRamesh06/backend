const leadRepo = require("./leadRepo");
const geoService = require("../../services/geoService");
const crm = require("../crm/index");
const logger = require("../../config/logger");
const LeadDTO = require("./leadDto");
const { AppError } = require("../../middleware/errorHandler");

function logLeadCreation(type, data) {
    logger.info(`NEW ${type.toUpperCase()} CREATED`, {
        name: data.name,
        countryCode: data.country_code,
        phone: data.phone,
        email: data.email,
        device: data.device_type,
        ip: data.ip_address,
        location: [data.city, data.region, data.country].filter(Boolean).join(", ") || "-",
        createdAt: data.created_at
    });
}

async function processNewLead(rawData, ip) {
    // 1. Validate Input using DTO
    const validation = LeadDTO.validate(rawData);
    if (!validation.isValid) {
        throw new AppError(`Invalid input: ${validation.errors.join(", ")}`, 400, "INVALID_INPUT");
    }

    // 2. Prepare Data (DTO + IP/Defaults)
    const dto = validation.dto;
    const geoData = geoService.getGeoInfo(ip);

    const leadData = {
        name: dto.name,
        country_code: dto.country_code || "+91",
        phone: dto.phone, // Normalized in DTO or assumed clean? DTO constructor should handle cleaning ideally, or here.
        email: dto.email,
        device_type: dto.device_type || "Unknown",
        source: dto.source,
        ip_address: ip,
        ...geoData
    };

    // (DTO currently doesn't normalize phone in constructor, let's trust it or clean it again here if needed)
    // Actually, lead.dto.js constructor just copies. Logic was "phone.replace" in controller.
    // Let's rely on DTO having clean data OR clean it here.
    // Previous logic: const normalizedPhone = phone?.replace(/\s+/g, "");
    // Detailed DTO should probably handle this transformation, but for now I will apply it here.
    leadData.phone = leadData.phone.replace(/\s+/g, "");

    let result;
    if (leadData.source && (leadData.source.includes("exclusive-form") || leadData.source.includes("waitlist-form") || leadData.source.includes("junior-page-form"))) {
        result = await leadRepo.createLead(leadData);
        logLeadCreation("exclusive lead", result.rows[0]);
    } else {
        result = await leadRepo.createAssessmentLead(leadData);
        logLeadCreation("assessment lead", result.rows[0]);

        // Also insert into leads table (Requested Feature)
        try {
            await leadRepo.createLead({ ...leadData, source: leadData.source || "Assessment" });
            logger.info(`Also inserted into leads table as '${leadData.source || "Assessment"}'`);
        } catch (err) {
            logger.warn(`Skipped duplicate insert into leads table: ${err.message}`);
        }
    }

    logger.info(`Lead inserted into database (${leadData.source && (leadData.source.includes("exclusive-form") || leadData.source.includes("waitlist-form") || leadData.source.includes("junior-page-form")) ? "leads" : "assessment_leads"})`);

    // Side Effect: CRM Sync (Fire and Forget)

    crm.pushLead({
        name: leadData.name,
        email: leadData.email,
        phone: leadData.phone,
        country_code: leadData.country_code,
        device_type: leadData.device_type,
        source: leadData.source || "Assessment"
    })
        .then(() => logger.info("Lead pushed to Zoho CRM"))
        .catch((e) => {
            logger.error("CRM push failed (non-blocking)", e);
        });

    return result.rows[0];
}

module.exports = { processNewLead };
