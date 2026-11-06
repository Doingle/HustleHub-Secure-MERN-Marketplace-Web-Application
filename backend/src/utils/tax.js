//-----------------------------------------------------------
//tax.js
//-----------------------------------------------------------

//the tax maths, and nothing else: no database and no clock of its own (the caller passes the date), so every result can be checked by hand.
//money is always whole cents (an integer), so there are no floating point surprises

//South Africa has no daylight saving, so the offset is fixed
const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

//-----------------------------------------------------------
//the tax year a moment falls in, named by the year it ends. The tax year starts at midnight on 1 March, South African time
function taxYearOf(date) {
    const sast = new Date(date.getTime() + SAST_OFFSET_MS);
    return sast.getUTCMonth() >= 2 ? sast.getUTCFullYear() + 1 : sast.getUTCFullYear();
}

//start (inclusive), end (exclusive) and length in days of a tax year
function periodOf(taxYear) {
    const start = new Date(Date.UTC(taxYear - 1, 2, 1) - SAST_OFFSET_MS);
    const end = new Date(Date.UTC(taxYear, 2, 1) - SAST_OFFSET_MS);
    return { start, end, daysInYear: Math.round((end.getTime() - start.getTime()) / DAY_MS) };
}

//how many days of the tax year have passed, counting today: 0 before it starts, the whole length once it is over
function daysElapsed(period, now) {
    if (now.getTime() < period.start.getTime()) {
        return 0;
    }
    if (now.getTime() >= period.end.getTime()) {
        return period.daysInYear;
    }
    return Math.floor((now.getTime() - period.start.getTime()) / DAY_MS) + 1;
}

//the twelve months of a tax year as "YYYY-MM", March first
function monthsOf(taxYear) {
    return Array.from({ length: 12 }, (_, i) => {
        const month = 3 + i;
        const year = month > 12 ? taxYear : taxYear - 1;
        return `${year}-${String(month > 12 ? month - 12 : month).padStart(2, '0')}`;
    });
}

//-----------------------------------------------------------
//the tax the brackets give for a yearly income, BEFORE the rebate. An income exactly on a bracket's upper limit belongs to that bracket
//(SARS: "not exceeding R245 100" is 18%), and the next bracket's base amount is exactly the tax at that limit, so the result has no jumps
function bracketFor(table, incomeCents) {
    return table.brackets.find((bracket) => incomeCents <= bracket.upTo);
}

function bracketTax(table, incomeCents) {
    const bracket = bracketFor(table, incomeCents);
    return bracket.base + Math.round(((incomeCents - bracket.above) * bracket.ratePercent) / 100);
}

//the estimated tax for a whole year's taxable income in cents. Never below zero
function estimateTax(incomeCents, table) {
    if (!Number.isInteger(incomeCents) || incomeCents < 0) {
        throw new RangeError('Income must be a non-negative whole number of cents');
    }
    return Math.max(0, bracketTax(table, incomeCents) - table.primaryRebate);
}

//the rate on the next rand earned: 0 while the rebate still covers the tax, then the bracket's rate
function marginalRatePercent(table, incomeCents) {
    return incomeCents <= table.taxThreshold ? 0 : bracketFor(table, incomeCents).ratePercent;
}

//-----------------------------------------------------------
//what a freelancer will earn over the whole tax year if the pace so far continues. 0 before the year has started
function projectAnnual(earnedToDateCents, elapsedDays, daysInYear) {
    return elapsedDays <= 0 ? 0 : Math.round((earnedToDateCents * daysInYear) / elapsedDays);
}

//the share of the yearly tax that belongs to the days that have passed
function taxToDate(annualTaxCents, elapsedDays, daysInYear) {
    return daysInYear <= 0 ? 0 : Math.round((annualTaxCents * elapsedDays) / daysInYear);
}

//tax as a percentage of income, 2 decimals, 0 when there is no income
function effectiveRatePercent(taxCents, incomeCents) {
    return incomeCents > 0 ? Math.round((taxCents / incomeCents) * 10000) / 100 : 0;
}

module.exports = {
    taxYearOf,
    periodOf,
    daysElapsed,
    monthsOf,
    bracketTax,
    estimateTax,
    marginalRatePercent,
    projectAnnual,
    taxToDate,
    effectiveRatePercent,
};
