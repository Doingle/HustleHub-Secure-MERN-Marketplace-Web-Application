const mongoose = require('mongoose');
const { Transaction, CURRENCY } = require('../models/transactionModel');
const { startOfMonth, monthLabel } = require('../utils/dates');

//-----------------------------
//only paid records count as income
const COUNTED_STATUS = 'paid_simulated';

//-----------------------------
//summary shape with every total in cents
function summaryView(totals) {
    return {
        currency: CURRENCY,
        totalGross: totals.totalGross,
        totalPlatformCut: totals.totalPlatformCut,
        totalEarned: totals.totalEarned,
        monthEarned: totals.monthEarned,
        paidCount: totals.paidCount,
        monthLabel: monthLabel(),
    };
}

//-----------------------------
//earnings totals for one freelancer
async function incomeSummary(freelancerId) {
    const monthStart = startOfMonth();

    const [totals] = await Transaction.aggregate([
        { $match: { freelancer: new mongoose.Types.ObjectId(String(freelancerId)), status: COUNTED_STATUS } },
        {
            $group: {
                _id: null,
                totalGross: { $sum: '$amount' },
                totalPlatformCut: { $sum: '$platformCutAmount' },
                totalEarned: { $sum: '$freelancerEarnings' },
                monthEarned: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, '$freelancerEarnings', 0] } },
                paidCount: { $sum: 1 },
            },
        },
    ]);

    //no paid bookings yet so every total is zero
    if (!totals) {
        return summaryView({ totalGross: 0, totalPlatformCut: 0, totalEarned: 0, monthEarned: 0, paidCount: 0 });
    }

    return summaryView(totals);
}

module.exports = { incomeSummary };

//------------------------------EOF-----------------------------\\
