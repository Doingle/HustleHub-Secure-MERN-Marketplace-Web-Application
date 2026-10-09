//-----------------------------------------------------------
//userModel.js
//-----------------------------------------------------------

const mongoose = require('mongoose');

//-----------------------------------------------------------
//roles used by RBAC, 'admin' accounts are never created through the public register endpoint (see scripts/seedAdmin.js)
const ROLES = ['client', 'freelancer', 'admin'];
const SELF_REGISTER_ROLES = ['client', 'freelancer'];

const userSchema = new mongoose.Schema(
    {
        fullName: { type: String, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        //select:false keeps the hash out of every query unless it is asked for explicitly
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: ROLES, default: 'client', required: true },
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

module.exports = { User, ROLES, SELF_REGISTER_ROLES, findByEmail, findById, create };
