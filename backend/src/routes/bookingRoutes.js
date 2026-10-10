const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { bookingLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createBookingBody, bookingIdParams } = require('../validation/bookingValidation');
const { createBooking, listMyBookings, getBooking } = require('../controllers/bookingController');

//-----------------------------
//every booking route has a signed in user
router.use(requireAuth);

router.post('/', requireRole('client'), bookingLimiter, validate(createBookingBody), createBooking);
router.get('/mine', requireRole('client'), listMyBookings);
router.get('/:id', validate({ params: bookingIdParams }), getBooking);

module.exports = router;

//------------------------------EOF-----------------------------\\
