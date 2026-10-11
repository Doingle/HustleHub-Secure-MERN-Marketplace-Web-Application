//-----------------------------------------------------------
//currencies.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//every gig is priced and charged in rand. other currencies are for DISPLAY only, the server never accepts a converted amount
const BASE_CURRENCY = 'ZAR';

//allowlist of display currencies. this list is the only place a currency code can come from
const CURRENCIES = [
    { code: 'ZAR', name: 'South African rand' },
    { code: 'USD', name: 'US dollar' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'British pound' },
    { code: 'AUD', name: 'Australian dollar' },
    { code: 'BRL', name: 'Brazilian real' },
    { code: 'CAD', name: 'Canadian dollar' },
    { code: 'CHF', name: 'Swiss franc' },
    { code: 'CNY', name: 'Chinese yuan' },
    { code: 'CZK', name: 'Czech koruna' },
    { code: 'DKK', name: 'Danish krone' },
    { code: 'HKD', name: 'Hong Kong dollar' },
    { code: 'HUF', name: 'Hungarian forint' },
    { code: 'IDR', name: 'Indonesian rupiah' },
    { code: 'ILS', name: 'Israeli shekel' },
    { code: 'INR', name: 'Indian rupee' },
    { code: 'JPY', name: 'Japanese yen' },
    { code: 'KRW', name: 'South Korean won' },
    { code: 'MXN', name: 'Mexican peso' },
    { code: 'MYR', name: 'Malaysian ringgit' },
    { code: 'NOK', name: 'Norwegian krone' },
    { code: 'NZD', name: 'New Zealand dollar' },
    { code: 'PHP', name: 'Philippine peso' },
    { code: 'PLN', name: 'Polish zloty' },
    { code: 'SEK', name: 'Swedish krona' },
    { code: 'SGD', name: 'Singapore dollar' },
    { code: 'THB', name: 'Thai baht' },
    { code: 'TRY', name: 'Turkish lira' },
];

const CURRENCY_CODES = CURRENCIES.map((c) => c.code);

module.exports = { BASE_CURRENCY, CURRENCIES, CURRENCY_CODES };

//------------------------------EOF-----------------------------\\
