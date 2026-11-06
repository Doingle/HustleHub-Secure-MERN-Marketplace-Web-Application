//-----------------------------------------------------------
//tax.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (pure maths, no database)
//
//every expected value below was worked out by hand from the SARS table for the 2027 tax year (1 March 2026 to 28 February 2027):
//tax = bracket tax - primary rebate of R17 820, never below zero

const test = require('node:test');
const assert = require('node:assert/strict');

const { TAX_TABLES, tableFor, SUPPORTED_TAX_YEARS } = require('../src/config/taxTables');
const {
    taxYearOf, periodOf, daysElapsed, monthsOf, bracketTax, estimateTax, marginalRatePercent, projectAnnual, taxToDate, effectiveRatePercent,
} = require('../src/utils/tax');

const table = TAX_TABLES[0];
const rand = (r) => r * 100;

//-----------------------------------------------------------
test('the hand-calculated tax for a whole year of income (amounts in rand)', () => {
    const vectors = [
        [0, 0],
        [50000, 0],
        [99000, 0], //18% is exactly the R17 820 rebate
        [245100, 26298], //44 118 - 17 820
        [300000, 40572], //44 118 + 26% of 54 900 (14 274) = 58 392, less 17 820
        [383100, 62178], //79 998 - 17 820
        [500000, 98417], //79 998 + 31% of 116 900 (36 239) = 116 237, less 17 820
        [530200, 107779], //125 599 - 17 820
        [695800, 167395], //185 215 - 17 820
        [887000, 241963], //259 783 - 17 820
        [1000000, 288293], //259 783 + 41% of 113 000 (46 330) = 306 113, less 17 820
        [1878600, 648519], //666 339 - 17 820
        [2000000, 703149], //666 339 + 45% of 121 400 (54 630) = 720 969, less 17 820
    ];
    for (const [income, expected] of vectors) {
        assert.equal(estimateTax(rand(income), table), rand(expected), `R${income} should owe R${expected}`);
    }
});

test('tax is worked out to the cent on both sides of a bracket limit', () => {
    //exactly on the limit belongs to the lower bracket (SARS: "not exceeding")
    assert.equal(estimateTax(38310000, table), 6217800); //R62 178.00
    //one rand above it, 31% of R1 is 31 cents more
    assert.equal(estimateTax(38310100, table), 6217831); //R62 178.31
    //one cent above is below a whole cent of extra tax
    assert.equal(estimateTax(38310001, table), 6217800);
});

test('the table agrees with itself: each bracket starts with exactly the tax at the previous bracket limit', () => {
    table.brackets.slice(0, -1).forEach((bracket, i) => {
        const taxAtLimit = bracket.base + ((bracket.upTo - bracket.above) * bracket.ratePercent) / 100;
        assert.equal(taxAtLimit, table.brackets[i + 1].base, `bracket ${i + 1} base`);
        assert.equal(table.brackets[i + 1].above, bracket.upTo, `bracket ${i + 1} starts where bracket ${i} ends`);
    });
    //the rebate cancels the first bracket's tax exactly at the threshold
    assert.equal(bracketTax(table, table.taxThreshold), table.primaryRebate);
});

test('tax never goes up as income goes down', () => {
    let previous = -1;
    for (let income = 0; income <= rand(2500000); income += rand(1234.5) | 0) {
        const tax = estimateTax(income, table);
        assert.ok(tax >= previous, `tax fell at ${income}`);
        previous = tax;
    }
});

test('income that is not a whole non-negative number of cents is refused', () => {
    for (const bad of [-1, 1.5, NaN, Infinity, '100', null, undefined]) {
        assert.throws(() => estimateTax(bad, table), RangeError, String(bad));
    }
});

test('the marginal rate is 0 until the rebate is used up, then the bracket rate', () => {
    assert.equal(marginalRatePercent(table, rand(99000)), 0);
    assert.equal(marginalRatePercent(table, rand(99000) + 100), 18);
    assert.equal(marginalRatePercent(table, rand(300000)), 26);
    assert.equal(marginalRatePercent(table, rand(2000000)), 45);
});

//-----------------------------------------------------------
test('the tax year starts at midnight on 1 March, South African time', () => {
    assert.equal(taxYearOf(new Date('2026-11-06T10:00:00Z')), 2027);
    assert.equal(taxYearOf(new Date('2026-02-28T21:59:59Z')), 2026); //23:59:59 on 28 February in Johannesburg
    assert.equal(taxYearOf(new Date('2026-02-28T22:00:00Z')), 2027); //00:00 on 1 March in Johannesburg
    assert.equal(taxYearOf(new Date('2027-02-28T21:59:59Z')), 2027);
    assert.equal(taxYearOf(new Date('2027-02-28T22:00:00Z')), 2028);
});

test('the period of a tax year, and a leap year is one day longer', () => {
    const year = periodOf(2027);
    assert.equal(year.start.toISOString(), '2026-02-28T22:00:00.000Z');
    assert.equal(year.end.toISOString(), '2027-02-28T22:00:00.000Z');
    assert.equal(year.daysInYear, 365);
    assert.equal(periodOf(2028).daysInYear, 366); //29 February 2028
});

test('days elapsed counts today, and stops at the length of the year', () => {
    const p = periodOf(2027);
    const at = (ms) => new Date(p.start.getTime() + ms);
    const DAY = 24 * 60 * 60 * 1000;

    assert.equal(daysElapsed(p, at(-1)), 0);
    assert.equal(daysElapsed(p, at(0)), 1);
    assert.equal(daysElapsed(p, at(DAY - 1)), 1);
    assert.equal(daysElapsed(p, at(DAY)), 2);
    assert.equal(daysElapsed(p, at(365 * DAY - 1)), 365);
    assert.equal(daysElapsed(p, at(365 * DAY)), 365);
    assert.equal(daysElapsed(p, at(900 * DAY)), 365);
});

test('the twelve months run March to February', () => {
    assert.deepEqual(monthsOf(2027), ['2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
});

test('projection, tax to date and effective rate', () => {
    assert.equal(projectAnnual(2000000, 73, 365), 10000000); //73 days is exactly a fifth of the year
    assert.equal(projectAnnual(2000000, 365, 365), 2000000); //a finished year needs no projection
    assert.equal(projectAnnual(2000000, 0, 365), 0); //before the year starts
    assert.equal(taxToDate(18000, 73, 365), 3600);
    assert.equal(effectiveRatePercent(18000, 10000000), 0.18);
    assert.equal(effectiveRatePercent(918000, 15000000), 6.12);
    assert.equal(effectiveRatePercent(0, 0), 0);
});

//-----------------------------------------------------------
test('a tax year with no table of its own uses the closest earlier one, and says so', () => {
    assert.equal(tableFor(2027).taxYear, 2027);
    assert.equal(tableFor(2028).taxYear, 2027);
    assert.equal(tableFor(2020).taxYear, 2027);
    assert.deepEqual(SUPPORTED_TAX_YEARS, ['2027']);
});
