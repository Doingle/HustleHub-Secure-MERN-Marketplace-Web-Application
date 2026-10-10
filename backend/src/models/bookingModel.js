const mongoose = require('mongoose');
const { JSON_OPTIONS, isWholeNumber, generateReference } = require('./modelHelpers');
const { GIG_CATEGORIES, PACKAGE_IDS, GIG_LIMITS } = require('./gigModel');

//-----------------------------
//booking domain constants
const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const BOOKING_LIMITS = { briefMin: 10, briefMax: 500, phoneMax: 15 };

//-----------------------------
//subdocument schema for package snapshot at booking time
const bookedPackageSchema = new mongoose.Schema(
    {
        id: { type: String, required: true, enum: PACKAGE_IDS, immutable: true },
        name: { type: String, required: true, immutable: true },
        deliveryDays: { type: Number, required: true, validate: isWholeNumber, immutable: true },
        revisions: { type: Number, validate: isWholeNumber, default: null, immutable: true },
    },
    { _id: false, id: false }
);

//-----------------------------
//main booking schema storing service orders
const bookingSchema = new mongoose.Schema(
    {
        reference: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            match: /^BKG-[A-HJ-NP-Z2-9]{6}$/,
            default: () => generateReference('BKG'),
        },
        gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true, immutable: true },
        client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        gigTitle: { type: String, required: true, immutable: true },
        category: { type: String, required: true, enum: GIG_CATEGORIES, immutable: true },
        coverUrl: { type: String, immutable: true, default: null },
        package: { type: bookedPackageSchema, required: true, immutable: true },
        //gross price in whole cents
        price: { type: Number, required: true, immutable: true, min: GIG_LIMITS.priceMinCents, max: GIG_LIMITS.priceMaxCents, validate: isWholeNumber },
        startDate: { type: String, required: true, immutable: true, match: /^\d{4}-\d{2}-\d{2}$/ },
        phone: { type: String, trim: true, maxlength: BOOKING_LIMITS.phoneMax, default: '' },
        brief: { type: String, required: true, trim: true, minlength: BOOKING_LIMITS.briefMin, maxlength: BOOKING_LIMITS.briefMax },
        status: { type: String, enum: BOOKING_STATUSES, default: 'confirmed' },
        transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', immutable: true, default: null },
    },
    { timestamps: true, toJSON: JSON_OPTIONS }
);

//-----------------------------
//indexes for client freelancer and gig lookups
bookingSchema.index({ client: 1, createdAt: -1 });
bookingSchema.index({ freelancer: 1, createdAt: -1 });
bookingSchema.index({ gig: 1 });

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

module.exports = { Booking, BOOKING_STATUSES, BOOKING_LIMITS };

//------------------------------EOF-----------------------------\\
