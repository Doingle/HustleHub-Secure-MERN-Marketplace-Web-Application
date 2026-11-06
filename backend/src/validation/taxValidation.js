const { z } = require('zod');
const { SUPPORTED_TAX_YEARS } = require('../config/taxTables');

//-----------------------------
//the only thing a freelancer can choose is the tax year, and only one that has rates. Any other query key is refused
const taxQuery = z.strictObject({
    taxYear: z.enum(SUPPORTED_TAX_YEARS, { error: `Tax year must be one of: ${SUPPORTED_TAX_YEARS.join(', ')}` }).optional(),
});

module.exports = { taxQuery };
