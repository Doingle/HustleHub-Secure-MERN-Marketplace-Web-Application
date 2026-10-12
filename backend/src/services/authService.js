//-----------------------------------------------------------
//authService.js
//-----------------------------------------------------------

const userModel = require('../models/userModel');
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

async function loginUser(email, password) {
    const user = await userModel.findByEmail(email);
    if (!user) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        throw new AppError('Wrong email or password', 401);
    }
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        throw new AppError('Wrong email or password', 401);
    }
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
