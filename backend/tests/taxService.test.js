//-----------------------------------------------------------
//taxService.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (no database: the aggregation is replaced by a stand-in that returns known totals)

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Transaction } = require('../src/models/transactionModel');
const { getTaxEstimate } = require('../src/services/taxService');

const USER = { id: 'a'.repeat(24) };
//day 73 of the 2027 tax year: exactly a fifth of 365 days, so projections are the earnings times 5
const DAY_73 = new Date('2026-05-12T08:00:00Z');

let pipeline;
function stubTotals(net, { gross = net, cut = 0, count = 1, months = [] } = {}) {
    Transaction.aggregate = async (stages) => {
        pipeline = stages;
        return [{ totals: net === 0 && count === 0 ? [] : [{ gross, cut, net, count }], months }];
    };
}

//-----------------------------------------------------------
test('R20 000 earned by day 73 is a R100 000 year, which owes R180 (18% less the R17 820 rebate)', async () => {
    stubTotals(2000000, { gross: 2150000, cut: 150000, count: 2, months: [{ _id: '2026-04', earned: 1200000 }, { _id: '2026-05', earned: 800000 }] });
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.equal(r.taxYear, 2027);
    assert.equal(r.taxYearLabel, '2026/27');
    assert.equal(r.ratesFromTaxYear, 2027);
    assert.equal(r.daysElapsed, 73);
    assert.equal(r.daysInYear, 365);
    assert.equal(r.paidBookings, 2);
    assert.equal(r.grossBookings, 2150000);
    assert.equal(r.platformCut, 150000);
    assert.equal(r.earnedToDate, 2000000);
    assert.equal(r.projectedAnnualIncome, 10000000);
    assert.equal(r.estimatedAnnualTax, 18000); //R180
    assert.equal(r.estimatedTaxToDate, 3600); //a fifth of R180
    assert.equal(r.suggestedMonthlySetAside, 1500); //R15
    assert.equal(r.effectiveRatePercent, 0.18);
    assert.equal(r.marginalRatePercent, 18);
    assert.equal(r.rebate, 1782000);
    assert.equal(r.taxThreshold, 9900000);
    assert.equal(r.belowThreshold, false);
});

test('R30 000 earned by day 73 is a R150 000 year, which owes R9 180', async () => {
    stubTotals(3000000);
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.equal(r.projectedAnnualIncome, 15000000);
    assert.equal(r.estimatedAnnualTax, 918000); //27 000 - 17 820
    assert.equal(r.estimatedTaxToDate, 183600);
    assert.equal(r.suggestedMonthlySetAside, 76500);
    assert.equal(r.effectiveRatePercent, 6.12);
});

test('a projected year below the R99 000 threshold owes nothing', async () => {
    stubTotals(500000);
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.equal(r.projectedAnnualIncome, 2500000);
    assert.equal(r.estimatedAnnualTax, 0);
    assert.equal(r.suggestedMonthlySetAside, 0);
    assert.equal(r.effectiveRatePercent, 0);
    assert.equal(r.marginalRatePercent, 0);
    assert.equal(r.belowThreshold, true);
});

test('no paid bookings gives zeros, never an error', async () => {
    stubTotals(0, { count: 0 });
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.equal(r.earnedToDate, 0);
    assert.equal(r.paidBookings, 0);
    assert.equal(r.projectedAnnualIncome, 0);
    assert.equal(r.estimatedAnnualTax, 0);
    assert.equal(r.effectiveRatePercent, 0);
    assert.ok(r.monthly.every((m) => m.earned === 0));
});

test('a finished tax year is not projected: the income is what was earned', async () => {
    stubTotals(20000000); //R200 000
    const r = await getTaxEstimate(USER, { taxYear: '2027' }, new Date('2027-06-01T10:00:00Z'));

    assert.equal(r.daysElapsed, 365);
    assert.equal(r.projectedAnnualIncome, 20000000);
    assert.equal(r.estimatedAnnualTax, 1818000); //36 000 - 17 820
    assert.equal(r.estimatedTaxToDate, 1818000);
});

test('before the next tax year has any rates, the closest earlier rates are used and the answer says so', async () => {
    stubTotals(0, { count: 0 });
    const r = await getTaxEstimate(USER, {}, new Date('2027-03-15T10:00:00Z'));

    assert.equal(r.taxYear, 2028);
    assert.equal(r.taxYearLabel, '2027/28');
    assert.equal(r.ratesFromTaxYear, 2027);
    assert.equal(r.daysInYear, 366);
});

//-----------------------------------------------------------
test('the twelve months are always there in order, with zero for months with no income', async () => {
    stubTotals(2000000, { months: [{ _id: '2026-05', earned: 800000 }, { _id: '2026-04', earned: 1200000 }] });
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.equal(r.monthly.length, 12);
    assert.equal(r.monthly[0].month, '2026-03');
    assert.equal(r.monthly[11].month, '2027-02');
    assert.deepEqual(r.monthly.slice(0, 4), [
        { month: '2026-03', earned: 0 },
        { month: '2026-04', earned: 1200000 },
        { month: '2026-05', earned: 800000 },
        { month: '2026-06', earned: 0 },
    ]);
    assert.equal(r.monthly.reduce((sum, m) => sum + m.earned, 0), 2000000);
});

test('only this freelancer\'s PAID bookings inside the tax year are added up, and months use South African time', async () => {
    stubTotals(2000000);
    await getTaxEstimate(USER, {}, DAY_73);

    const match = pipeline[0].$match;
    assert.equal(String(match.freelancer), USER.id);
    assert.equal(match.status, 'paid_simulated'); //refunded bookings are left out here
    assert.equal(match.createdAt.$gte.toISOString(), '2026-02-28T22:00:00.000Z');
    assert.equal(match.createdAt.$lt.toISOString(), '2027-02-28T22:00:00.000Z');
    assert.equal(pipeline[1].$facet.months[0].$group._id.$dateToString.timezone, 'Africa/Johannesburg');
});

test('the answer has exactly the fields the dashboard is promised, and nothing about anyone else', async () => {
    stubTotals(2000000);
    const r = await getTaxEstimate(USER, {}, DAY_73);

    assert.deepEqual(Object.keys(r).sort(), [
        'assumptions', 'belowThreshold', 'currency', 'daysElapsed', 'daysInYear', 'disclaimer', 'earnedToDate', 'effectiveRatePercent',
        'estimatedAnnualTax', 'estimatedTaxToDate', 'grossBookings', 'marginalRatePercent', 'monthly', 'paidBookings', 'periodEnd',
        'periodStart', 'platformCut', 'projectedAnnualIncome', 'rebate', 'ratesFromTaxYear', 'suggestedMonthlySetAside', 'taxThreshold',
        'taxYear', 'taxYearLabel',
    ].sort());
    assert.ok(r.assumptions.length >= 3);
    assert.match(r.disclaimer, /not tax advice/);
});
