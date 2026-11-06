//-----------------------------------------------------------
//rateLimitMiddleware.js
//-----------------------------------------------------------

const rateLimit = require('express-rate-limit');
const { logEvent } = require('../utils/logger');

//-----------------------------------------------------------
//limits come from the environment (with safe defaults) so tests can tighten or loosen them without touching code
function intFromEnv(name, fallback) {
    // eslint-disable-next-line security/detect-object-injection -- name is a constant passed in by this file
    const value = parseInt(process.env[name], 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

//-----------------------------------------------------------
//every limiter answers a blocked request the same way: 429, a JSON body saying how long to wait, plus the standard
//RateLimit-* and Retry-After headers, so a client (or the React frontend) can show a clear message
function createLimiter({ windowMs, limit, message, skipSuccessfulRequests = false }) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skipSuccessfulRequests,
        handler: (req, res) => {
            const resetTime = req.rateLimit && req.rateLimit.resetTime ? req.rateLimit.resetTime.getTime() : Date.now() + windowMs;
            const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - Date.now()) / 1000));
            logEvent('security.rate_limited', { limit: message, path: String(req.originalUrl).split('?')[0], retryAfterSeconds }, 'warn');
            res.status(429).json({ error: message, retryAfterSeconds });
        },
    });
}

//registrations per IP, stops mass account creation
const registerLimiter = createLimiter({
    windowMs: intFromEnv('RATE_LIMIT_REGISTER_WINDOW_MS', FIFTEEN_MINUTES),
    limit: intFromEnv('RATE_LIMIT_REGISTER_MAX', 10),
    message: 'Too many registration attempts, please try again later',
});

//only FAILED logins count: brute-forcing is throttled, but a user who logs in correctly is never locked out
const loginLimiter = createLimiter({
    windowMs: intFromEnv('RATE_LIMIT_LOGIN_WINDOW_MS', FIFTEEN_MINUTES),
    limit: intFromEnv('RATE_LIMIT_LOGIN_MAX', 10),
    message: 'Too many login attempts, please try again later',
    skipSuccessfulRequests: true,
});

//stricter, a 6 digit code can otherwise be guessed. Apply to the 2FA verify route
const twoFactorLimiter = createLimiter({
    windowMs: intFromEnv('RATE_LIMIT_2FA_WINDOW_MS', FIFTEEN_MINUTES),
    limit: intFromEnv('RATE_LIMIT_2FA_MAX', 5),
    message: 'Too many verification attempts, please try again later',
});

//booking creation, stops a script flooding bookings/transaction records. Apply to POST /bookings
const bookingLimiter = createLimiter({
    windowMs: intFromEnv('RATE_LIMIT_BOOKING_WINDOW_MS', FIFTEEN_MINUTES),
    limit: intFromEnv('RATE_LIMIT_BOOKING_MAX', 20),
    message: 'Too many booking requests, please try again later',
});

//reporting a gig, stops one account flooding the admin queue. Apply to POST /gigs/:id/reports
const reportLimiter = createLimiter({
    windowMs: intFromEnv('RATE_LIMIT_REPORT_WINDOW_MS', FIFTEEN_MINUTES),
    limit: intFromEnv('RATE_LIMIT_REPORT_MAX', 10),
    message: 'Too many reports, please try again later',
});

module.exports = { createLimiter, registerLimiter, loginLimiter, twoFactorLimiter, bookingLimiter, reportLimiter };
