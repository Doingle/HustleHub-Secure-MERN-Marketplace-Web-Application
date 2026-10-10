const mongoose = require('mongoose');
const { JSON_OPTIONS, isWholeNumber, generateReference } = require('./modelHelpers');

//-----------------------------
//transaction domain constants
const TRANSACTION_STATUSES = ['paid_simulated', 'refunded_simulated'];
const CURRENCY = 'ZAR';
const PLATFORM_FEE_RATE = 0.1;

//-----------------------------
//splits a price into fee and freelancer share
function calculateSplit(amount) {
    const platformFee = Math.round(amount * PLATFORM_FEE_RATE);

    return { amount, platformFee, freelancerNet: amount - platformFee };
}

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
        amount: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
        platformFee: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
        freelancerNet: { type: Number, required: true, immutable: true, min: 0, validate: isWholeNumber },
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

//-----------------------------
//the split must always add up to the amount
transactionSchema.pre('validate', function () {
    //fee and net must cover the full amount
    if (this.platformFee + this.freelancerNet !== this.amount) {
        this.invalidate('amount', 'Platform fee and freelancer share must add up to the amount');
    }
});

const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);

module.exports = { Transaction, TRANSACTION_STATUSES, CURRENCY, PLATFORM_FEE_RATE, calculateSplit };

//------------------------------EOF-----------------------------\\
