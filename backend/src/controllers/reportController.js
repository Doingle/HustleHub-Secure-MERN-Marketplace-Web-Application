//-----------------------------------------------------------
//reportController.js
//-----------------------------------------------------------

const reportService = require('../services/reportService');

//POST /api/gigs/:id/reports -> 201 { report: { id, status } }
async function createReport(req, res, next) {
    try {
        const report = await reportService.createReport(req.user, req.params.id, req.body);
        res.status(201).json({ report });
    } catch (err) {
        next(err);
    }
}

module.exports = { createReport };
