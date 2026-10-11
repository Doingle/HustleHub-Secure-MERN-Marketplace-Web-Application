//-----------------------------------------------------------
//reportValidation.js
//-----------------------------------------------------------

const { z } = require('zod');
const { safeText } = require('./commonValidation');
const { objectId } = require('./adminValidation');
const { REPORT_REASONS, REPORT_DETAILS_MAX } = require('../models/reportModel');

//-----------------------------------------------------------
//POST /api/gigs/:id/reports
//strict: only these two fields are accepted, so a client can never set status, reporter or gig through the body
const createReportBody = z.strictObject({
    reason: z.enum(REPORT_REASONS, { error: 'Choose a reason' }),
    details: safeText('Details', 0, REPORT_DETAILS_MAX).optional(),
});

const reportGigParams = z.object({ id: objectId });

module.exports = { createReportBody, reportGigParams };
