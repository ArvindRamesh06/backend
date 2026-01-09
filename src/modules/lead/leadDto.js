const { z } = require("zod");

const leadSchema = z.object({
    firstName: z.string().min(2, "First Name must be at least 2 characters"),
    lastName: z.string().min(1, "Last Name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
    country_code: z.string().optional().default("+91"),
    source: z.string().optional(),
    device_type: z.string().optional(),
    ip_address: z.string().optional(),
    training_interest: z.boolean().optional().default(false)
});

class LeadDTO {
    constructor(data) {
        this.firstName = data.firstName;
        this.lastName = data.lastName;
        this.email = data.email;
        this.phone = data.phone;
        this.country_code = data.country_code;
        this.source = data.source;
        this.device_type = data.device_type;
        this.ip_address = data.ip_address;
        this.training_interest = data.training_interest;
    }

    static validate(data) {
        const refinedSchema = z.object({
            firstName: z.string().min(2, "First Name must be at least 2 characters"),
            lastName: z.string().min(1, "Last Name is required"),
            email: z.string().email("Invalid email address"),
            phone: z.string()
                .transform(val => val.replace(/\s+/g, ""))
                .pipe(z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits")),
            country_code: z.string().optional().default("+91"),
            source: z.string().optional(),
            device_type: z.string().optional(),
            ip_address: z.string().optional(),
            training_interest: z.boolean().optional().default(false)
        });

        const result = refinedSchema.safeParse(data);

        if (!result.success) {
            const errors = result.error.errors.map(e => e.message);
            return { isValid: false, errors, dto: null };
        }

        return {
            isValid: true,
            errors: [],
            dto: new LeadDTO(result.data)
        };
    }
}

module.exports = LeadDTO;
