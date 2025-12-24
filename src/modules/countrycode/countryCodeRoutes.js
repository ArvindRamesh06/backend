const express = require('express');
const router = express.Router();
const { getCountries, getCountryCallingCode } = require("libphonenumber-js");

// This function processes the data
const getCountryCodes = () => {
    return getCountries().map((country) => {
        const flag = country.toUpperCase().replace(/./g, char =>
            String.fromCodePoint(char.charCodeAt(0) + 127397)
        );
        return {
            country,
            code: `+${getCountryCallingCode(country)}`,
            flag
        };
    });
};

// GET route to fetch the codes
router.get('/country-codes', (req, res) => {
    try {
        const data = getCountryCodes();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch country codes" });
    }
});

module.exports = router;
