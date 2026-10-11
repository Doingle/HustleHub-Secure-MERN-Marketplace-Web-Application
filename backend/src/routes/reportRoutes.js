//-----------------------------------------------------------
//reportRoutes.js
//-----------------------------------------------------------

const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { reportLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createReportBody, reportGigParams } = require('../validation/reportValidation');
const { createReport } = require('../controllers/reportController');

//-----------------------------------------------------------
//mounted on /api/gigs ahead of the gig routes. Auth is applied per route (not router.use) so this router
//never intercepts requests that belong to the gig routes.
//admins review reports, they do not file them
router.post(
    '/:id/reports',
    requireAuth,
    requireRole('client', 'freelancer'),
    reportLimiter,
    validate({ params: reportGigParams, body: createReportBody }),
    createReport
);

module.exports = router;
