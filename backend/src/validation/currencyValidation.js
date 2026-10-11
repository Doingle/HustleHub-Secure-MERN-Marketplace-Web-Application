const { z } = require('zod');
const { CURRENCY_CODES } = require('../config/currencies');

//-----------------------------
//only codes on the allowlist are accepted, z.enum also rejects objects like { "$ne": null } and numbers
//strict object so nothing else (e.g. a "rate" or "price") can ride along with the request
const preferenceBody = z.strictObject({
    currency: z.preprocess(
        (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
        z.enum(CURRENCY_CODES, { error: 'Currency must be one of the supported currency codes' })
    ),
});

module.exports = { preferenceBody };

//------------------------------EOF-----------------------------\\