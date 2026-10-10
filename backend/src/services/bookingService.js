const mongoose = require('mongoose');
const { Booking } = require('../models/bookingModel');
const { Transaction } = require('../models/transactionModel');
const { Gig } = require('../models/gigModel');
const { AppError } = require('../middleware/errorMiddleware');
const { calculateCut, sizeTierFor } = require('../utils/platformCut');
const { publicUser } = require('../utils/publicUser');
const { isPublic } = require('./gigService');

//-----------------------------
//user fields safe to load and list size cap
const PARTY_FIELDS = 'fullName role status';
const LIST_LIMIT = 100;

//-----------------------------
//id string from a loaded or plain reference
function idOf(ref) {
    return String(ref && ref._id ? ref._id : ref);
}

//-----------------------------
//receipt shape with the cut breakdown
function transactionView(txn) {
    return {
        id: String(txn._id),
        reference: txn.reference,
        amount: txn.amount,
        currency: txn.currency,
        sizeTier: txn.sizeTier,
        platformCutPercent: txn.platformCutPercent,
        platformCutAmount: txn.platformCutAmount,
        freelancerEarnings: txn.freelancerEarnings,
        status: txn.status,
        createdAt: txn.createdAt,
    };
}

//-----------------------------
//booking shape for both parties
function bookingView(booking) {
    const txn = booking.transaction;

    return {
        id: String(booking._id),
        reference: booking.reference,
        gig: { id: idOf(booking.gig), title: booking.gigTitle, category: booking.category, coverUrl: booking.coverUrl },
        package: {
            id: booking.package.id,
            name: booking.package.name,
            deliveryDays: booking.package.deliveryDays,
            revisions: booking.package.revisions,
        },
        price: booking.price,
        currency: 'ZAR',
        startDate: booking.startDate,
        phone: booking.phone,
        brief: booking.brief,
        status: booking.status,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        client: publicUser(booking.client),
        freelancer: publicUser(booking.freelancer),
        transaction: txn && txn.reference ? transactionView(txn) : null,
    };
}

//-----------------------------
//loads one booking with people and receipt
function findBookingWithDetails(id) {
    return Booking.findById(id)
        .populate('client', PARTY_FIELDS)
        .populate('freelancer', PARTY_FIELDS)
        .populate('transaction');
}

//-----------------------------
//true for the two parties or an admin
function canView(booking, user) {
    const parties = [idOf(booking.client), idOf(booking.freelancer)];

    return user.role === 'admin' || parties.includes(String(user.id));
}

//-----------------------------
//creates a booking and its simulated payment
async function createBooking(user, data) {
    const gig = await Gig.findById(data.gigId).populate('freelancer', PARTY_FIELDS);

    //hidden missing or suspended gigs cannot be booked
    if (!gig || !isPublic(gig)) {
        throw new AppError('This gig is no longer available', 404);
    }

    const pkg = gig.packages.find((item) => item.id === data.packageId);

    //the gig must offer the chosen package
    if (!pkg) {
        throw new AppError('This gig does not offer that package', 400);
    }

    //price and cut always come from the server
    const sizeTier = sizeTierFor(pkg.price);
    const cut = calculateCut(pkg.price, sizeTier);
    const bookingId = new mongoose.Types.ObjectId();
    const transactionId = new mongoose.Types.ObjectId();
    const cover = gig.images[0];

    const booking = new Booking({
        _id: bookingId,
        gig: gig._id,
        client: user.id,
        freelancer: gig.freelancer._id,
        gigTitle: gig.title,
        category: gig.category,
        coverUrl: cover ? cover.src : null,
        package: { id: pkg.id, name: pkg.name, deliveryDays: pkg.deliveryDays, revisions: pkg.revisions },
        price: pkg.price,
        startDate: data.startDate,
        phone: data.phone || '',
        brief: data.brief,
        status: 'confirmed',
        transaction: transactionId,
    });

    const transaction = new Transaction({
        _id: transactionId,
        booking: bookingId,
        client: user.id,
        freelancer: gig.freelancer._id,
        gig: gig._id,
        amount: pkg.price,
        sizeTier,
        platformCutPercent: cut.percent,
        platformCutAmount: cut.amount,
        freelancerEarnings: pkg.price - cut.amount,
    });

    //check both records before writing either
    await booking.validate();
    await transaction.validate();
    await booking.save();

    try {
        await transaction.save();
    } catch (err) {
        //undo the booking so none is left unpaid
        await Booking.deleteOne({ _id: bookingId });
        throw err;
    }

    return bookingView(await findBookingWithDetails(bookingId));
}

//-----------------------------
//bookings the client made newest first
async function listClientBookings(user) {
    const bookings = await Booking.find({ client: user.id })
        .sort({ createdAt: -1, _id: -1 })
        .limit(LIST_LIMIT)
        .populate('client', PARTY_FIELDS)
        .populate('freelancer', PARTY_FIELDS)
        .populate('transaction');

    return bookings.map(bookingView);
}

//-----------------------------
//one booking for a party or an admin
async function getBooking(id, user) {
    const booking = await findBookingWithDetails(id);

    //strangers get the same answer as a missing booking
    if (!booking || !canView(booking, user)) {
        throw new AppError('Booking not found', 404);
    }

    return bookingView(booking);
}

module.exports = { createBooking, listClientBookings, getBooking };

//------------------------------EOF-----------------------------\\
