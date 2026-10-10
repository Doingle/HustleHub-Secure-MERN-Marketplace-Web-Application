const mongoose = require('mongoose');
const { JSON_OPTIONS, isWholeNumber, generateReference } = require('./modelHelpers');
const { SIZE_TIERS, calculateCut } = require('../utils/platformCut');

//-----------------------------
//transaction domain constants
const TRANSACTION_STATUSES = ['paid_simulated', 'refunded_simulated'];
const CURRENCY = 'ZAR';

//-----------------------------
//schema for financial transactions
const transactionSchema = new mongoose.Schema(
    {
        reference: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            match: /^TXN-[A-HJ-NP-Z2-9]{6}$/,
            default: () => generateReference('TXN'),
        },
        booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true, immutable: true },
        client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true, immutable: true },
        amount: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
        sizeTier: { type: String, required: true, immutable: true, enum: SIZE_TIERS },
        platformCutPercent: { type: Number, required: true, immutable: true, min: 0, max: 100, validate: isWholeNumber },
        platformCutAmount: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
        freelancerEarnings: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
        currency: { type: String, enum: [CURRENCY], default: CURRENCY, immutable: true },
        status: { type: String, enum: TRANSACTION_STATUSES, default: 'paid_simulated' },
    },
    { timestamps: true, toJSON: JSON_OPTIONS }
);

//-----------------------------
//indexes for financial history queries
transactionSchema.index({ freelancer: 1, createdAt: -1 });
transactionSchema.index({ client: 1, createdAt: -1 });
transactionSchema.index({ createdAt: -1 });
transactionSchema.index({ gig: 1 });

//-----------------------------
//cut and earnings must match the amount and rule
transactionSchema.pre('validate', function () {
    //cut and earnings must cover the full amount
    if (this.platformCutAmount + this.freelancerEarnings !== this.amount) {
        this.invalidate('freelancerEarnings', 'Platform cut and freelancer earnings must add up to the amount');
    }

    //old records keep the rule they were made under
    if (!this.isNew) {
        //skip rule check for existing records
        return;
    }

    //skip the rule check when inputs are invalid
    if (!Number.isInteger(this.amount) || this.amount < 0 || !SIZE_TIERS.includes(this.sizeTier)) {
        //skip rule check when input values are invalid
        return;
    }

    const expected = calculateCut(this.amount, this.sizeTier);

    //new records must follow the current cut rule
    if (this.platformCutPercent !== expected.percent || this.platformCutAmount !== expected.amount) {
        this.invalidate('platformCutAmount', 'Platform cut does not match the size tier rule');
    }
});

const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);

module.exports = { Transaction, TRANSACTION_STATUSES, CURRENCY };

//------------------------------EOF-----------------------------\\
