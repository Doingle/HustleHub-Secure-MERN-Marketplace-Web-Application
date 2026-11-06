const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { bookingLimiter, createLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createBookingBody, bookingIdParams, updateBookingStatusBody, receivedBookingsQuery } = require('../validation/bookingValidation');
const { taxQuery } = require('../validation/taxValidation');
const { createBooking, listMyBookings, getBooking, listReceivedBookings, changeBookingStatus } = require('../controllers/bookingController');
const { getTaxEstimate } = require('../controllers/taxController');

//-----------------------------
//status change limit from env with a safe default
const BOOKING_UPDATE_MAX = parseInt(process.env.RATE_LIMIT_BOOKING_UPDATE_MAX, 10) || 30;
const FIFTEEN_MINUTES = 15 * 60 * 1000;

const bookingUpdateLimiter = createLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: BOOKING_UPDATE_MAX,
    message: 'Too many booking changes, please try again later',
});

//-----------------------------
//every booking route has a signed in user
router.use(requireAuth);

router.post('/', requireRole('client'), bookingLimiter, validate(createBookingBody), createBooking);
router.get('/mine', requireRole('client'), listMyBookings);
router.get('/received', requireRole('freelancer'), validate({ query: receivedBookingsQuery }), listReceivedBookings);
//the freelancer's income and estimated tax for a tax year
router.get('/income/tax', requireRole('freelancer'), validate({ query: taxQuery }), getTaxEstimate);
router.get('/:id', validate({ params: bookingIdParams }), getBooking);
router.patch('/:id/status', requireRole('client', 'freelancer'), bookingUpdateLimiter, validate({ params: bookingIdParams, body: updateBookingStatusBody }), changeBookingStatus);

module.exports = router;

//------------------------------EOF-----------------------------\\
