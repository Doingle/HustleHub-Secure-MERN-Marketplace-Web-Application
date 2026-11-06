//-----------------------------------------------------------
//taxTables.js
//-----------------------------------------------------------

//South African income tax for individuals, as DATA so a new tax year is a new entry here and not a code change.
//source: SARS "Rates of tax for individuals", https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/
//the key is the year the tax year ENDS: SARS calls 1 March 2026 to 28 February 2027 the "2027 tax year"
//all amounts are written in rand here and held in whole cents, so no tax is ever worked out with fractions of a cent
const cents = (rand) => rand * 100;

//shortcut: rebates for people aged 65 and over are left out (everyone is taxed as under 65), add them here as secondRebate and thirdRebate if needed
const TAX_TABLES = [
    {
        taxYear: 2027,
        label: '2026/27',
        //taken off the tax worked out from the brackets, so nobody below the threshold pays anything
        primaryRebate: cents(17820),
        //income below this pays no tax at all (the first bracket's tax on it equals the rebate)
        taxThreshold: cents(99000),
        //tax on an income up to "upTo" is: base + rate % of the part of the income above "above"
        brackets: [
            { upTo: cents(245100), above: cents(0), base: cents(0), ratePercent: 18 },
            { upTo: cents(383100), above: cents(245100), base: cents(44118), ratePercent: 26 },
            { upTo: cents(530200), above: cents(383100), base: cents(79998), ratePercent: 31 },
            { upTo: cents(695800), above: cents(530200), base: cents(125599), ratePercent: 36 },
            { upTo: cents(887000), above: cents(695800), base: cents(185215), ratePercent: 39 },
            { upTo: cents(1878600), above: cents(887000), base: cents(259783), ratePercent: 41 },
            { upTo: Infinity, above: cents(1878600), base: cents(666339), ratePercent: 45 },
        ],
    },
];

//the tax years a client may ask for, as the strings that arrive in a query
const SUPPORTED_TAX_YEARS = TAX_TABLES.map((table) => String(table.taxYear));

//the table for a tax year. A year with no table of its own uses the closest earlier one (or the first), and the caller is told which
//year the rates really come from, so the app never claims rates it does not have
function tableFor(taxYear) {
    const exact = TAX_TABLES.find((table) => table.taxYear === taxYear);
    if (exact) {
        return exact;
    }
    const earlier = TAX_TABLES.filter((table) => table.taxYear < taxYear);
    return earlier.length > 0 ? earlier[earlier.length - 1] : TAX_TABLES[0];
}

module.exports = { TAX_TABLES, SUPPORTED_TAX_YEARS, tableFor };
