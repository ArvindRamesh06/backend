const leadRepo = require("./leadRepo");
const geoService = require("../../services/geoService");
const crm = require("../crm/index");
const logger = require("../../config/logger");
const LeadDTO = require("./leadDto");
const { AppError } = require("../../middleware/errorHandler");

function logLeadCreation(type, data) {
    logger.info(`NEW ${type.toUpperCase()} CREATED`, {
        name: `${data.first_name} ${data.last_name}`,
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
        first_name: dto.firstName,
        last_name: dto.lastName,
        country_code: dto.country_code || "+91",
        phone: dto.phone,
        email: dto.email,
        device_type: dto.device_type || "Unknown",
        source: dto.source || "Assessment",
        ip_address: ip,
        ...geoData,
        training_interest: dto.training_interest || false
    };

    // (DTO currently doesn't normalize phone in constructor, let's trust it or clean it again here if needed)
    // Actually, lead.dto.js constructor just copies. Logic was "phone.replace" in controller.
    // Let's rely on DTO having clean data OR clean it here.
    // Previous logic: const normalizedPhone = phone?.replace(/\s+/g, "");
    // Detailed DTO should probably handle this transformation, but for now I will apply it here.
    leadData.phone = leadData.phone.replace(/\s+/g, "");

    let result;
    let duplicateLeadId = null;

    if (leadData.source && (leadData.source.includes("exclusive-form") || leadData.source.includes("waitlist-form") || leadData.source.includes("junior-page-form") || leadData.source.includes("popup-lead") || leadData.source.includes("direct-lead"))) {
        result = await leadRepo.createLead(leadData);
        logLeadCreation("exclusive lead", result.rows[0]);
    } else if (leadData.source && leadData.source.includes("Referral-register")) {
        // NEW LOGIC FOR REFERRALS
        result = await leadRepo.createReferralLead(leadData);
        logLeadCreation("referral lead", result.rows[0]);

        if (leadData.training_interest) {
            try {
                const dupResult = await leadRepo.createLead(leadData);
                duplicateLeadId = dupResult.rows[0].id;
                logger.info(`Also inserted referral lead into main 'leads' table (Training Interest = True)`);
            } catch (err) {
                logger.warn(`Skipped duplicate insert into leads table: ${err.message}`);
            }
        }
        // Note: keeping it separate, so NO backup copy in leads/assessment_leads
    } else {
        result = await leadRepo.createAssessmentLead(leadData);
        logLeadCreation("assessment lead", result.rows[0]);

        // Also insert into leads table (Requested Feature)
        try {
            const dupResult = await leadRepo.createLead({ ...leadData, source: leadData.source || "Assessment" });
            duplicateLeadId = dupResult.rows[0].id;
            logger.info(`Also inserted into leads table as '${leadData.source || "Assessment"}'`);
        } catch (err) {
            logger.warn(`Skipped duplicate insert into leads table: ${err.message}`);
        }
    }

    logger.info(`Lead inserted into database (${leadData.source && (leadData.source.includes("exclusive-form") || leadData.source.includes("waitlist-form") || leadData.source.includes("junior-page-form") || leadData.source.includes("popup-lead")) ? "leads" : "assessment_leads"})`);

    // Side Effect: CRM Sync (Fire and Forget but track status)
    if (!leadData.source || !leadData.source.includes("Referral-register") || leadData.training_interest) {

        let targetTable = (leadData.source && (leadData.source.includes("exclusive-form") || leadData.source.includes("waitlist-form") || leadData.source.includes("junior-page-form") || leadData.source.includes("popup-lead") || leadData.source.includes("direct-lead"))) ? "leads" : "assessment_leads";
        let recordId = result.rows[0].id;

        if (leadData.source && leadData.source.includes("Referral-register")) {
            targetTable = "leads";
            recordId = duplicateLeadId;
        }

        crm.pushLead({
            firstName: leadData.first_name,
            lastName: leadData.last_name,
            email: leadData.email,
            phone: leadData.phone,
            country_code: leadData.country_code,
            device_type: leadData.device_type,
            source: leadData.source || "Assessment"
        })
            .then(() => {
                logger.info("Lead pushed to Zoho CRM");
                const p1 = leadRepo.updateCrmStatus(targetTable, recordId, true);
                // If we have a duplicate lead, update it too
                const p2 = duplicateLeadId ? leadRepo.updateCrmStatus('leads', duplicateLeadId, true) : Promise.resolve();
                return Promise.all([p1, p2]);
            })
            .catch((e) => {
                logger.error("CRM push failed (non-blocking)", e);
                const p1 = leadRepo.updateCrmStatus(targetTable, recordId, false);
                // If we have a duplicate lead, update it too
                const p2 = duplicateLeadId ? leadRepo.updateCrmStatus('leads', duplicateLeadId, false) : Promise.resolve();
                return Promise.all([p1, p2]);
            });

    }

    return result.rows[0];
}

module.exports = { processNewLead };
