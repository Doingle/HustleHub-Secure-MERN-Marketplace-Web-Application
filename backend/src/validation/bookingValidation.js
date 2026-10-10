const { z } = require('zod');
const { safeText } = require('./commonValidation');
const { objectId } = require('./adminValidation');
const { PACKAGE_IDS } = require('../models/gigModel');
const { BOOKING_STATUSES, BOOKING_LIMITS } = require('../models/bookingModel');
const { toDateString, todayString } = require('../utils/dates');

//-----------------------------
//date and phone formats accepted for bookings
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const SA_PHONE = /^(\+27|0)[1-9]\d{8}$/;
const PHONE_INPUT_MAX = 20;

//-----------------------------
//removes spaces brackets and dashes
function normalisePhone(value) {
    return value.replace(/[\s()-]/g, '');
}

//-----------------------------
//real date from tomorrow up to a year away
function isBookableDate(value) {
    const match = DATE_PATTERN.exec(value);

    //wrong shape is not able to book
    if (!match) {
        return false;
    }

    const [year, month, day] = match.slice(1).map(Number);

    //rolled over dates like 30 February are not real
    if (toDateString(new Date(year, month - 1, day)) !== value) {
        return false;
    }

    const latest = new Date();
    latest.setFullYear(latest.getFullYear() + 1);

    return value > todayString() && value <= toDateString(latest);
}

//-----------------------------
//optional south african phone number
const phoneInput = z
    .string({ error: 'Phone number must be text' })
    .max(PHONE_INPUT_MAX, 'Phone number is too long')
    .transform(normalisePhone)
    .refine((phone) => phone === '' || SA_PHONE.test(phone), 'Enter a South African number like 082 123 4567');

//-----------------------------
//request schemas used by the booking routes
const createBookingBody = z.strictObject({
    gigId: objectId,
    packageId: z.enum(PACKAGE_IDS, { error: 'Package must be basic standard or premium' }),
    startDate: z
        .string({ error: 'Start date is required' })
        .trim()
        .refine(isBookableDate, 'Choose a real start date from tomorrow up to a year ahead as YYYY-MM-DD'),
    phone: phoneInput.optional(),
    brief: safeText('Project brief', BOOKING_LIMITS.briefMin, BOOKING_LIMITS.briefMax),
});

const bookingIdParams = z.object({ id: objectId });

//-----------------------------
//statuses a party may move a booking to
const CHANGEABLE_STATUSES = ['completed', 'cancelled'];

const updateBookingStatusBody = z.strictObject({
    status: z.enum(CHANGEABLE_STATUSES, { error: 'Status must be completed or cancelled' }),
});

const receivedBookingsQuery = z.object({
    status: z.enum(BOOKING_STATUSES, { error: 'Choose a valid booking status' }).optional(),
});

module.exports = { createBookingBody, bookingIdParams, updateBookingStatusBody, receivedBookingsQuery };

//------------------------------EOF-----------------------------\\
