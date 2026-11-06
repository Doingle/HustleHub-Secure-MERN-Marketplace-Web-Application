//-----------------------------------------------------------
//taxService.js
//-----------------------------------------------------------

const mongoose = require('mongoose');
const { Transaction, CURRENCY } = require('../models/transactionModel');
const { tableFor } = require('../config/taxTables');
const {
    taxYearOf,
    periodOf,
    daysElapsed,
    monthsOf,
    estimateTax,
    marginalRatePercent,
    projectAnnual,
    taxToDate,
    effectiveRatePercent,
} = require('../utils/tax');

//only paid bookings are income: a cancelled booking is refunded and drops out
const COUNTED_STATUS = 'paid_simulated';
//months are cut at midnight South African time, not at whatever time zone the server runs in
const TIME_ZONE = 'Africa/Johannesburg';

//stated in every answer, so nobody mistakes this for a tax return
const ASSUMPTIONS = [
    'Taxable income is what the freelancer receives, after the HustleHub+ cut. Refunded bookings are not counted.',
    'The rest of the year is projected from the days that have passed so far, so early in the tax year a few bookings can move the estimate a lot.',
    'Individual rates for a taxpayer under 65. Other income, deductions, medical credits and provisional tax payments are not included.',
];
const DISCLAIMER = 'An estimate to help you set money aside, not tax advice. Check the amount with SARS or a tax practitioner.';

//-----------------------------------------------------------
//one freelancer's paid income inside the tax year: totals, and the net earnings of each month
async function incomeInPeriod(freelancerId, period) {
    const [result] = await Transaction.aggregate([
        {
            $match: {
                freelancer: new mongoose.Types.ObjectId(String(freelancerId)),
                status: COUNTED_STATUS,
                createdAt: { $gte: period.start, $lt: period.end },
            },
        },
        {
            $facet: {
                totals: [
                    {
                        $group: {
                            _id: null,
                            gross: { $sum: '$amount' },
                            cut: { $sum: '$platformCutAmount' },
                            net: { $sum: '$freelancerEarnings' },
                            count: { $sum: 1 },
                        },
                    },
                ],
                months: [
                    {
                        $group: {
                            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: TIME_ZONE } },
                            earned: { $sum: '$freelancerEarnings' },
                        },
                    },
                ],
            },
        },
    ]);

    const totals = (result && result.totals[0]) || { gross: 0, cut: 0, net: 0, count: 0 };
    const earnedByMonth = new Map(((result && result.months) || []).map((row) => [row._id, row.earned]));
    return { totals, earnedByMonth };
}

//-----------------------------------------------------------
//the whole answer for the freelancer's income and tax dashboard. "now" is a parameter so the maths can be tested on a fixed date
async function getTaxEstimate(user, { taxYear } = {}, now = new Date()) {
    const year = taxYear ? Number(taxYear) : taxYearOf(now);
    const table = tableFor(year);
    const period = periodOf(year);
    const elapsed = daysElapsed(period, now);

    const { totals, earnedByMonth } = await incomeInPeriod(user.id, period);

    const projectedAnnualIncome = projectAnnual(totals.net, elapsed, period.daysInYear);
    const estimatedAnnualTax = estimateTax(projectedAnnualIncome, table);

    return {
        taxYear: year,
        taxYearLabel: `${year - 1}/${String(year).slice(2)}`,
        //the year the rates really come from, differs from taxYear only when that year's rates have not been added yet
        ratesFromTaxYear: table.taxYear,
        currency: CURRENCY,
        periodStart: period.start.toISOString(),
        periodEnd: period.end.toISOString(),
        daysElapsed: elapsed,
        daysInYear: period.daysInYear,
        paidBookings: totals.count,
        grossBookings: totals.gross,
        platformCut: totals.cut,
        earnedToDate: totals.net,
        projectedAnnualIncome,
        estimatedAnnualTax,
        estimatedTaxToDate: taxToDate(estimatedAnnualTax, elapsed, period.daysInYear),
        suggestedMonthlySetAside: Math.round(estimatedAnnualTax / 12),
        effectiveRatePercent: effectiveRatePercent(estimatedAnnualTax, projectedAnnualIncome),
        marginalRatePercent: marginalRatePercent(table, projectedAnnualIncome),
        rebate: table.primaryRebate,
        taxThreshold: table.taxThreshold,
        belowThreshold: projectedAnnualIncome <= table.taxThreshold,
        monthly: monthsOf(year).map((month) => ({ month, earned: earnedByMonth.get(month) || 0 })),
        assumptions: ASSUMPTIONS,
        disclaimer: DISCLAIMER,
    };
}

module.exports = { getTaxEstimate };
