const bookingService = require('../services/bookingService');
const { isModelValidationError, toValidationDetails } = require('../utils/modelErrors');

//-----------------------------
//model rule failures are 400
function handleError(err, res, next) {

    //schema rules failed so answer like validate
    if (isModelValidationError(err)) {

        //returns 400 with validation details
        return res.status(400).json({ error: 'Invalid input', details: toValidationDetails(err) });
    }

    next(err);
}

//-----------------------------
//creates a new booking
async function createBooking(req, res, next) {
    try {
        const booking = await bookingService.createBooking(req.user, req.body);

        //return 201 with created booking
        res.status(201).json({ booking });
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//lists all bookings for the authenticated client
async function listMyBookings(req, res, next) {
    try {
        const bookings = await bookingService.listClientBookings(req.user);

        //return 200 with user bookings
        res.status(200).json({ bookings });
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//gets single booking details
async function getBooking(req, res, next) {
    try {
        const booking = await bookingService.getBooking(req.params.id, req.user);

        //return 200 with booking object
        res.status(200).json({ booking });
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//lists received bookings for the freelancer with income summary
async function listReceivedBookings(req, res, next) {
    try {
        const data = await bookingService.listReceivedBookings(req.user, req.query);

        //return 200 with bookings and summary
        res.status(200).json(data);
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//completes or cancels a booking
async function changeBookingStatus(req, res, next) {
    try {
        const booking = await bookingService.changeBookingStatus(req.params.id, req.user, req.body.status);

        //return 200 with updated booking
        res.status(200).json({ booking });
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

module.exports = { createBooking, listMyBookings, getBooking, listReceivedBookings, changeBookingStatus };

//------------------------------EOF-----------------------------\\
