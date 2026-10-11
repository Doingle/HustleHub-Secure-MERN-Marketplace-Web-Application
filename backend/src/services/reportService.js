//-----------------------------------------------------------
//reportService.js
//-----------------------------------------------------------

const { Gig } = require('../models/gigModel');
const { Report } = require('../models/reportModel');
const { AppError } = require('../middleware/errorMiddleware');
const { isPublic } = require('./gigService');

const ALREADY_REPORTED = "You've already reported this gig. An admin will review it.";

//-----------------------------------------------------------
//a signed in client or freelancer flags a live gig for an admin to review
async function createReport(user, gigId, { reason, details }) {
    const gig = await Gig.findById(gigId).populate('freelancer', 'fullName role status');

    //hidden, draft, removed and deleted gigs look missing: nobody can probe for gigs they are not allowed to see
    if (!gig || !isPublic(gig)) {
        throw new AppError('Gig not found', 404);
    }
    if (String(gig.freelancer._id) === String(user.id)) {
        throw new AppError("You can't report your own gig.", 400);
    }
    if (await Report.exists({ gig: gig._id, reporter: user.id, status: 'open' })) {
        throw new AppError(ALREADY_REPORTED, 409);
    }

    try {
        const report = await Report.create({ gig: gig._id, reporter: user.id, reason, details: details || '' });
        return { id: String(report._id), status: report.status };
    } catch (err) {
        //two simultaneous reports can both pass the check above, the unique index decides
        if (err.code === 11000) {
            throw new AppError(ALREADY_REPORTED, 409);
        }
        throw err;
    }
}

module.exports = { createReport };
