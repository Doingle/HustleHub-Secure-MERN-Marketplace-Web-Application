//-----------------------------------------------------------
//loginAttemptModel.js
//-----------------------------------------------------------

const mongoose = require('mongoose');

//-----------------------------------------------------------
//account lockout: after MAX_ATTEMPTS wrong passwords for one email address, logins for it are refused for LOCK_MS.
//both are read from the environment so tests and deployments can change them
function intFromEnv(name, fallback) {
    // eslint-disable-next-line security/detect-object-injection -- name is a constant passed in by this file
    const value = parseInt(process.env[name], 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
}

const MAX_ATTEMPTS = intFromEnv('LOCKOUT_MAX_ATTEMPTS', 5);
const LOCK_MS = intFromEnv('LOCKOUT_MINUTES', 15) * 60 * 1000;

//-----------------------------------------------------------
//the counter is kept per EMAIL ADDRESS and not on the user, so an address with no account is counted and locked exactly like a real one.
//an attacker therefore cannot learn which addresses are registered by watching which ones get locked
const loginAttemptSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    //MongoDB deletes the document when this time passes, so old failures are forgotten and nothing piles up
    expireAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const LoginAttempt = mongoose.models.LoginAttempt || mongoose.model('LoginAttempt', loginAttemptSchema);

//-----------------------------------------------------------
//when the lock ends, or null if this address is not locked. String() stops an object such as { "$ne": null } being used as a query operator
async function activeLock(email, now = new Date()) {
    const doc = await LoginAttempt.findOne({ email: String(email), lockedUntil: { $gt: now } }).lean();
    return doc ? doc.lockedUntil : null;
}

//counts one wrong password. Returns the time the lock ends if THIS failure locked the address, otherwise null
async function recordFailure(email, now = new Date()) {
    const key = String(email);

    //a counter from an earlier window is forgotten (MongoDB's own cleanup can lag by up to a minute)
    await LoginAttempt.deleteOne({ email: key, expireAt: { $lte: now } });

    const doc = await LoginAttempt.findOneAndUpdate(
        { email: key },
        { $inc: { failedAttempts: 1 }, $set: { expireAt: new Date(now.getTime() + LOCK_MS) } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    if (doc.failedAttempts >= MAX_ATTEMPTS && !doc.lockedUntil) {
        const lockedUntil = new Date(now.getTime() + LOCK_MS);
        await LoginAttempt.updateOne({ email: key }, { $set: { lockedUntil, expireAt: lockedUntil } });
        return lockedUntil;
    }
    return null;
}

//forgets the failures: after a correct password, or when an admin unlocks the account
function clear(email) {
    return LoginAttempt.deleteOne({ email: String(email) });
}

//which of these addresses are locked right now, as a Set (used by the admin user list)
async function lockedEmails(emails, now = new Date()) {
    const docs = await LoginAttempt.find({ email: { $in: emails.map(String) }, lockedUntil: { $gt: now } }).lean();
    return new Set(docs.map((doc) => doc.email));
}

module.exports = { MAX_ATTEMPTS, LOCK_MS, activeLock, recordFailure, clear, lockedEmails };
