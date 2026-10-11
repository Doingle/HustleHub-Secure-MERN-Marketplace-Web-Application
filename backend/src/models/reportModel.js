//-----------------------------------------------------------
//reportModel.js
//-----------------------------------------------------------

const mongoose = require('mongoose');
const { JSON_OPTIONS } = require('./modelHelpers');

//-----------------------------------------------------------
//reasons match the options the frontend offers
const REPORT_REASONS = ['Misleading claims', 'Academic dishonesty', 'Spam or scam', 'Offensive content', 'Something else'];
//open: waiting for an admin, dismissed: admin found nothing wrong, actioned: the gig was removed
const REPORT_STATUSES = ['open', 'dismissed', 'actioned'];
const REPORT_DETAILS_MAX = 300;

const reportSchema = new mongoose.Schema(
    {
        gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true, immutable: true },
        reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        reason: { type: String, required: true, enum: REPORT_REASONS, immutable: true },
        details: { type: String, trim: true, maxlength: REPORT_DETAILS_MAX, default: '', immutable: true },
        status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    },
    { timestamps: true, toJSON: JSON_OPTIONS }
);

//-----------------------------------------------------------
//one OPEN report per person per gig, enforced by the database so two simultaneous requests cannot both succeed
reportSchema.index({ gig: 1, reporter: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });
reportSchema.index({ status: 1, createdAt: -1 });

const Report = mongoose.models.Report || mongoose.model('Report', reportSchema);

module.exports = { Report, REPORT_REASONS, REPORT_STATUSES, REPORT_DETAILS_MAX };
