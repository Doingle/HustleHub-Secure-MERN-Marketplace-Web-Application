const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/authMiddleware');
const { createLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { preferenceBody } = require('../validation/currencyValidation');
const { getRates, updatePreference } = require('../controllers/currencyController');

//-----------------------------
//limits from env with safe defaults. the rates themselves are cached, these stop a script hammering the endpoints
const RATES_MAX = parseInt(process.env.RATE_LIMIT_CURRENCY_MAX, 10) || 60;
const PREFERENCE_MAX = parseInt(process.env.RATE_LIMIT_CURRENCY_PREF_MAX, 10) || 20;
const FIFTEEN_MINUTES = 15 * 60 * 1000;

const ratesLimiter = createLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: RATES_MAX,
    message: 'Too many exchange rate requests, please try again later',
});

const preferenceLimiter = createLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: PREFERENCE_MAX,
    message: 'Too many currency changes, please try again later',
});

//-----------------------------
//signed in users only, so anonymous traffic cannot use up the rate provider quota
router.use(requireAuth);

router.get('/rates', ratesLimiter, getRates);
router.put('/preference', preferenceLimiter, validate(preferenceBody), updatePreference);

module.exports = router;

//------------------------------EOF-----------------------------\\
