//-----------------------------------------------------------
//authService.js
//-----------------------------------------------------------

const crypto = require('crypto');
const userModel = require('../models/userModel');
const loginAttempts = require('../models/loginAttemptModel');
const { hashPassword, comparePassword } = require('../utils/password');
const { sessionFor } = require('../utils/session');
const twoFactorService = require('./twoFactorService');
const { AppError } = require('../middleware/errorMiddleware');

//-----------------------------------------------------------
//the role comes from the validated accountType, the whitelist is checked again here so a bug in validation can never create an admin
async function registerUser({ fullName, email, password, accountType = 'client' }) {
    if (!userModel.SELF_REGISTER_ROLES.includes(accountType)) {
        throw new AppError('Invalid account type', 400);
    }
    if (await userModel.findByEmail(email)) {
        throw new AppError('Emails already been registered', 409);
    }
    const passwordHash = await hashPassword(password);
    let user;
    try {
        user = await userModel.create({ fullName, email, passwordHash, role: accountType });
    } catch (err) {
        //two simultaneous registrations can both pass the check above, the unique index is what actually stops the second one
        if (err.code === 11000) {
            throw new AppError('Emails already been registered', 409);
        }
        throw err;
    }
    return { id: user.id, email: user.email, fullName: user.fullName, role: user.role };
}

//a hash that no password matches, computed once at startup. An email with no account is checked against it, so it costs the same time as a real account
//(otherwise the response time would show which addresses are registered)
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

function lockedError(lockedUntil) {
    const err = new AppError('Too many failed login attempts, please try again later', 429);
    err.retryAfterSeconds = Math.max(1, Math.ceil((lockedUntil.getTime() - Date.now()) / 1000));
    return err;
}

async function loginUser(email, password) {
    //checked first and answered the same for every address, with or without an account. While locked the password is not even looked at,
    //so a correct password cannot be confirmed to someone who is guessing
    const lockedUntil = await loginAttempts.activeLock(email);
    if (lockedUntil) {
        throw lockedError(lockedUntil);
    }

    const user = await userModel.findByEmail(email);
    const valid = await comparePassword(password, user ? user.passwordHash : await DUMMY_HASH);
    if (!user || !valid) {
        //identical error, code and timing for no email registered and wrong password - avoids giving away which info is correct to bad actors.
        //an address with no account is counted too, so it also locks and looks exactly like a real one
        await loginAttempts.recordFailure(email);
        throw new AppError('Wrong email or password', 401);
    }
    await loginAttempts.clear(email);
    //checked only AFTER the password is verified, so a suspended account's existence is never confirmed to a stranger
    if (user.status === 'suspended') {
        throw new AppError('Your account has been suspended', 403);
    }
    //two factor accounts get a pending token instead of a session
    const pending = await twoFactorService.loginStep(user);

    //password passed but a code is still needed
    if (pending) {
        return pending;
    }

    return sessionFor(user);
}

module.exports = { registerUser, loginUser };
