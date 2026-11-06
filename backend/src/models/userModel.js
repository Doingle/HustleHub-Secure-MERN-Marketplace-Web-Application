//-----------------------------------------------------------
//userModel.js
//-----------------------------------------------------------

const mongoose = require('mongoose');
const { BASE_CURRENCY, CURRENCY_CODES } = require('../config/currencies');

//-----------------------------------------------------------
//roles used by RBAC, 'admin' accounts are never created through the public register endpoint (see scripts/seedAdmin.js)
const ROLES = ['client', 'freelancer', 'admin'];
const SELF_REGISTER_ROLES = ['client', 'freelancer'];

//a suspended account is locked out immediately: it cannot log in and its existing tokens are rejected (see requireAuth)
const STATUSES = ['active', 'suspended'];

//-----------------------------
//two factor state with the secret encrypted
const twoFactorSchema = new mongoose.Schema(
    {
        enabled: { type: Boolean, default: false },
        secret: { type: String, default: null },
        pendingSecret: { type: String, default: null },
        lastUsedStep: { type: Number, default: 0 },
        failedAttempts: { type: Number, default: 0 },
        lockedUntil: { type: Date, default: null },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        fullName: { type: String, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        //select:false keeps the hash out of every query unless it is asked for explicitly
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: ROLES, default: 'client', required: true },
        status: { type: String, enum: STATUSES, default: 'active', required: true },
        //display only: prices are always stored and charged in rand, this just picks the currency they are shown in
        preferredCurrency: { type: String, enum: CURRENCY_CODES, default: BASE_CURRENCY },
        //never selected unless asked for so it stays out of req.user and every response
        twoFactor: { type: twoFactorSchema, default: () => ({}), select: false },
    },
    { timestamps: true }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

//-----------------------------------------------------------
//String() stops an object such as { "$ne": null } from ever being used as a query operator
function findByEmail(email) {
    return User.findOne({ email: String(email) }).select('+passwordHash');
}

function findById(id) {
    return User.findById(id);
}

function create({ fullName, email, passwordHash, role }) {
    return User.create({ fullName, email, passwordHash, role });
}

//-----------------------------------------------------------
//admin helpers. the search term is escaped so it is always matched as plain text, never as a regular expression
function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function list({ q, role, status, page = 1, pageSize = 50 } = {}) {
    const filter = {};
    if (role) filter.role = role;
    //accounts created before the status field existed have none stored, so "active" means "not suspended"
    if (status === 'active') filter.status = { $ne: 'suspended' };
    else if (status) filter.status = status;
    if (q) {
        // eslint-disable-next-line security/detect-non-literal-regexp -- the search text is escaped by escapeRegex first
        const pattern = new RegExp(escapeRegex(q), 'i');
        filter.$or = [{ email: pattern }, { fullName: pattern }];
    }
    const [users, total] = await Promise.all([
        User.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize),
        User.countDocuments(filter),
    ]);
    return { users, total };
}

function updateStatus(id, status) {
    return User.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
}

//String() for the same reason as findByEmail, runValidators re-checks the code against the enum
function updatePreferredCurrency(id, currency) {
    return User.findByIdAndUpdate(id, { preferredCurrency: String(currency) }, { returnDocument: 'after', runValidators: true });
}

//the only shape of a user that is ever sent to a client: no passwordHash, nothing internal
function toPublic(user) {
    return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        status: user.status,
        //accounts created before this field existed have none stored
        preferredCurrency: user.preferredCurrency || BASE_CURRENCY,
        createdAt: user.createdAt,
    };
}

module.exports = { User, ROLES, STATUSES, SELF_REGISTER_ROLES, findByEmail, findById, create, list, updateStatus, updatePreferredCurrency, toPublic };
