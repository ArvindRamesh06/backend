const { z } = require("zod");

const leadSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
    country_code: z.string().optional().default("+91"),
    source: z.string().optional(),
    device_type: z.string().optional(),
    ip_address: z.string().optional()
});

class LeadDTO {
    constructor(data) {
        this.name = data.name;
        this.email = data.email;
        this.phone = data.phone;
        this.country_code = data.country_code;
        this.source = data.source;
        this.device_type = data.device_type;
        this.ip_address = data.ip_address;
    }

    static validate(data) {
        // Pre-process phone to remove spaces before Zod sees it, 
        // OR let Zod transform it. Let's use Zod transform for cleaner code.
        // Actually, schema above expects 10 digits.
        // I'll make a more permissive schema that transforms input.

        const refinedSchema = z.object({
            name: z.string().min(3, "Name must be more than 2 characters"),
            email: z.string().email("Invalid email address"),
            phone: z.string()
                .transform(val => val.replace(/\s+/g, ""))
                .pipe(z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits")),
            country_code: z.string().optional().default("+91"),
            source: z.string().optional(),
            device_type: z.string().optional(),
            ip_address: z.string().optional()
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
