//-----------------------------------------------------------
//adminService.js
//-----------------------------------------------------------

const { Gig } = require('../models/gigModel');
const { Booking } = require('../models/bookingModel');
const { Transaction, CURRENCY } = require('../models/transactionModel');
const { Report } = require('../models/reportModel');
const { AppError } = require('../middleware/errorMiddleware');
const { publicUser } = require('../utils/publicUser');
const { cutPercentFor, SIZE_TIERS } = require('../utils/platformCut');
const { startOfMonth, monthLabel } = require('../utils/dates');

//only paid records count as volume, a refunded booking is shown in the list but never added to the totals (same rule as income)
const COUNTED_STATUS = 'paid_simulated';
const OWNER_FIELDS = 'fullName role status';

//-----------------------------------------------------------
//the admin screens read displayName on every from/to/owner, so a deleted account must still produce an object
const DELETED_USER = { id: null, displayName: 'Deleted user', role: 'unknown' };
const card = (user) => publicUser(user) || DELETED_USER;

const fromPrice = (gig) => {
    const prices = gig.packages.map((pkg) => pkg.price).filter((price) => Number.isInteger(price));
    return prices.length ? Math.min(...prices) : null;
};

function gigAdminView(gig, { bookingsCount = 0, openReports = 0 } = {}) {
    const cover = gig.images[0];
    const owner = gig.freelancer && gig.freelancer.fullName !== undefined ? gig.freelancer : null;
    return {
        id: String(gig._id),
        title: gig.title,
        category: gig.category,
        sizeTier: gig.sizeTier,
        status: gig.status,
        coverUrl: cover ? cover.src : null,
        coverAlt: cover ? cover.alt : '',
        coverRatio: gig.coverRatio,
        fromPrice: fromPrice(gig),
        createdAt: gig.createdAt,
        updatedAt: gig.updatedAt,
        owner: card(owner),
        ownerStatus: owner ? owner.status || 'active' : 'deleted',
        bookingsCount,
        openReports,
    };
}

//-----------------------------------------------------------
//per gig counters in one query each (not one query per gig)
async function countsFor(gigIds) {
    const [bookings, reports] = await Promise.all([
        Booking.aggregate([{ $match: { gig: { $in: gigIds }, status: { $ne: 'cancelled' } } }, { $group: { _id: '$gig', count: { $sum: 1 } } }]),
        Report.aggregate([{ $match: { gig: { $in: gigIds }, status: 'open' } }, { $group: { _id: '$gig', count: { $sum: 1 } } }]),
    ]);
    return {
        bookings: new Map(bookings.map((row) => [String(row._id), row.count])),
        reports: new Map(reports.map((row) => [String(row._id), row.count])),
    };
}

//===========================================================
//TRANSACTIONS + PLATFORM CUT
//===========================================================
function transactionView(txn) {
    const booking = txn.booking && txn.booking.reference ? txn.booking : null;
    return {
        //the screens show these two as the readable references, so they are the TXN-/BKG- codes, not database ids
        id: txn.reference,
        bookingId: booking ? booking.reference : '—',
        gigTitle: booking ? booking.gigTitle : '—',
        amount: txn.amount,
        currency: txn.currency,
        status: txn.status,
        sizeTier: txn.sizeTier,
        platformCutPercent: txn.platformCutPercent,
        platformCutAmount: txn.platformCutAmount,
        freelancerEarnings: txn.freelancerEarnings,
        createdAt: txn.createdAt,
        from: card(txn.client),
        to: card(txn.freelancer),
    };
}

//all totals in whole cents, computed by the database over EVERY transaction (the page only limits the rows returned)
async function transactionSummary() {
    const monthStart = startOfMonth();
    const paid = { $match: { status: COUNTED_STATUS } };

    const [result] = await Transaction.aggregate([
        {
            $facet: {
                totals: [
                    paid,
                    {
                        $group: {
                            _id: null,
                            volume: { $sum: '$amount' },
                            cut: { $sum: '$platformCutAmount' },
                            earnings: { $sum: '$freelancerEarnings' },
                            monthVolume: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, '$amount', 0] } },
                            monthCut: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, '$platformCutAmount', 0] } },
                            paidCount: { $sum: 1 },
                        },
                    },
                ],
                byTier: [paid, { $group: { _id: '$sizeTier', count: { $sum: 1 }, volume: { $sum: '$amount' }, cut: { $sum: '$platformCutAmount' } } }],
                byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            },
        },
    ]);

    const totals = result.totals[0] || { volume: 0, cut: 0, earnings: 0, monthVolume: 0, monthCut: 0, paidCount: 0 };
    const statusCounts = Object.fromEntries(result.byStatus.map((row) => [row._id, row.count]));
    const tierRows = new Map(result.byTier.map((row) => [row._id, row]));

    return {
        unit: 'cents',
        currency: CURRENCY,
        totalVolume: totals.volume,
        monthVolume: totals.monthVolume,
        monthLabel: monthLabel(),
        //count is every record (what the table lists), paidCount is what the money totals are made of
        count: Object.values(statusCounts).reduce((sum, n) => sum + n, 0),
        paidCount: totals.paidCount,
        refundedCount: statusCounts.refunded_simulated || 0,
        totalCut: totals.cut,
        monthCut: totals.monthCut,
        totalFreelancerEarnings: totals.earnings,
        //one row per tier even when it has no sales yet, so the breakdown always shows the whole rule
        byTier: SIZE_TIERS.map((tier) => {
            const row = tierRows.get(tier);
            return { sizeTier: tier, cutPercent: cutPercentFor(tier), count: row ? row.count : 0, volume: row ? row.volume : 0, cut: row ? row.cut : 0 };
        }),
    };
}

async function listTransactions({ status, page, pageSize }) {
    const filter = status ? { status } : {};
    const [rows, summary, total] = await Promise.all([
        Transaction.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * pageSize)
            .limit(pageSize)
            .populate('booking', 'reference gigTitle')
            .populate('client', OWNER_FIELDS)
            .populate('freelancer', OWNER_FIELDS),
        transactionSummary(),
        Transaction.countDocuments(filter),
    ]);
    return { transactions: rows.map(transactionView), summary, page, pageSize, hasMore: page * pageSize < total };
}

//===========================================================
//GIGS (moderation)
//===========================================================
async function listGigs({ status, page, pageSize }) {
    //deleted gigs were removed by their owner and are gone for everyone, admins included
    const filter = status ? { status } : { status: { $ne: 'deleted' } };

    const [gigs, total] = await Promise.all([
        Gig.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * pageSize)
            .limit(pageSize)
            .populate('freelancer', OWNER_FIELDS),
        Gig.countDocuments(filter),
    ]);
    const counts = await countsFor(gigs.map((gig) => gig._id));
    return {
        gigs: gigs.map((gig) => gigAdminView(gig, { bookingsCount: counts.bookings.get(String(gig._id)) || 0, openReports: counts.reports.get(String(gig._id)) || 0 })),
        total,
        page,
        pageSize,
        hasMore: page * pageSize < total,
    };
}

//a takedown: status becomes "removed", the owner can no longer edit it, existing bookings and transactions are untouched
async function removeGig(id) {
    const gig = await Gig.findById(id);
    if (!gig || gig.status === 'deleted') {
        throw new AppError('Gig not found', 404);
    }
    //updateOne, not save(): an old draft that no longer passes the completeness rules must still be removable
    await Gig.updateOne({ _id: gig._id }, { $set: { status: 'removed' } });
    await Report.updateMany({ gig: gig._id, status: 'open' }, { $set: { status: 'actioned' } });

    const fresh = await Gig.findById(gig._id).populate('freelancer', OWNER_FIELDS);
    const counts = await countsFor([gig._id]);
    return gigAdminView(fresh, { bookingsCount: counts.bookings.get(String(gig._id)) || 0, openReports: 0 });
}

//===========================================================
//REPORTS
//===========================================================
async function listOpenReports() {
    const reports = await Report.find({ status: 'open' })
        .sort({ createdAt: -1, _id: -1 })
        .populate({ path: 'gig', populate: { path: 'freelancer', select: OWNER_FIELDS } });

    const gigIds = reports.filter((r) => r.gig).map((r) => r.gig._id);
    const counts = await countsFor(gigIds);

    return reports.map((report) => ({
        id: String(report._id),
        reason: report.reason,
        details: report.details,
        reportedAt: report.createdAt,
        gig: report.gig
            ? gigAdminView(report.gig, { bookingsCount: counts.bookings.get(String(report.gig._id)) || 0, openReports: counts.reports.get(String(report.gig._id)) || 0 })
            : null,
    }));
}

async function dismissReport(id) {
    const report = await Report.findById(id);
    if (!report) {
        throw new AppError('Report not found', 404);
    }
    //only an open report changes, a report that was already dismissed or actioned keeps its outcome
    if (report.status === 'open') {
        report.status = 'dismissed';
        await report.save();
    }
    return { id: String(report._id), status: report.status };
}

module.exports = { listTransactions, transactionSummary, listGigs, removeGig, listOpenReports, dismissReport };
