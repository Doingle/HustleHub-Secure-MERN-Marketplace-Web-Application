const { User, ROLES } = require('../models/userModel');
const { AppError } = require('../middleware/errorMiddleware');
const { comparePassword } = require('../utils/password');
const { encrypt, decrypt } = require('../utils/secretBox');
const { generateSecret, matchStep, otpauthUrl } = require('../utils/totp');
const { signPendingToken } = require('../utils/twoFactorToken');
const { sessionFor } = require('../utils/session');
const { logEvent } = require('../utils/logger');

//-----------------------------
//wrong code limit and lock length
const MAX_FAILED_CODES = 5;
const LOCK_MS = 15 * 60 * 1000;
const SECURITY_FIELDS = '+twoFactor +passwordHash';

//-----------------------------
//roles that must use two factor
function requiredRoles() {
    const raw = process.env.TWO_FACTOR_REQUIRED_ROLES ?? 'admin';

    return raw.split(',').map((role) => role.trim()).filter((role) => ROLES.includes(role));
}

//-----------------------------
//true when this role must use two factor
function isRequiredFor(role) {
    return requiredRoles().includes(role);
}

//-----------------------------
//user with the hidden security fields loaded
function loadSecurity(userId) {
    return User.findById(userId).select(SECURITY_FIELDS);
}

//-----------------------------
//refuses code checks while locked
function assertNotLocked(twoFactor) {
    const until = twoFactor.lockedUntil ? twoFactor.lockedUntil.getTime() : 0;
    const minutesLeft = Math.ceil((until - Date.now()) / 60000);

    //still locked so no code is checked
    if (minutesLeft > 0) {
        throw new AppError(`Too many wrong codes, try again in ${minutesLeft} minutes`, 429);
    }
}

//-----------------------------
//counts a failure and locks after too many
async function recordFailure(userId) {
    logEvent('auth.2fa.failed', { userId: String(userId) }, 'warn');
    const updated = await User.findByIdAndUpdate(
        userId,
        { $inc: { 'twoFactor.failedAttempts': 1 } },
        { returnDocument: 'after' }
    ).select('+twoFactor');

    //too many wrong codes so lock code entry
    if (updated && updated.twoFactor.failedAttempts >= MAX_FAILED_CODES) {
        await User.updateOne(
            { _id: userId },
            { $set: { 'twoFactor.failedAttempts': 0, 'twoFactor.lockedUntil': new Date(Date.now() + LOCK_MS) } }
        );
        logEvent('auth.2fa.locked', { userId: String(userId), lockMinutes: LOCK_MS / 60000 }, 'warn');
    }
}

//-----------------------------
//accepts a code once and never again
async function useCode(security, encryptedSecret, code) {
    const twoFactor = security.twoFactor;
    assertNotLocked(twoFactor);

    const step = matchStep(decrypt(encryptedSecret), code, twoFactor.lastUsedStep || 0);

    //wrong or reused code counts as a failure
    if (step === null) {
        await recordFailure(security._id);
        throw new AppError('Invalid authentication code', 401);
    }

    const claimed = await User.updateOne(
        {
            _id: security._id,
            $or: [{ 'twoFactor.lastUsedStep': { $lt: step } }, { 'twoFactor.lastUsedStep': { $exists: false } }],
        },
        { $set: { 'twoFactor.lastUsedStep': step, 'twoFactor.failedAttempts': 0, 'twoFactor.lockedUntil': null } }
    );

    //a parallel request used this code first
    if (claimed.modifiedCount === 0) {
        await recordFailure(security._id);
        throw new AppError('Invalid authentication code', 401);
    }
}

//-----------------------------
//what login does after the password passed
async function loginStep(user) {
    const security = await loadSecurity(user.id);

    //accounts with two factor must send a code next
    if (security && security.twoFactor.enabled) {
        return {
            message: 'Enter the code from your authenticator app',
            twoFactorRequired: true,
            pendingToken: signPendingToken(user.id, 'verify'),
        };
    }

    //some roles must set it up before any session
    if (isRequiredFor(user.role)) {
        return {
            message: 'Set up two factor authentication to continue',
            twoFactorSetupRequired: true,
            pendingToken: signPendingToken(user.id, 'setup'),
        };
    }

    return null;
}

//-----------------------------
//current two factor state and requirements
async function status(user) {
    const security = await loadSecurity(user.id);

    return {
        enabled: Boolean(security.twoFactor.enabled),
        required: isRequiredFor(security.role),
    };
}

//-----------------------------
//generates and saves a pending secret for enrolment
async function startSetup(user) {
    const security = await loadSecurity(user.id);

    //setup cannot run when already active
    if (security.twoFactor.enabled) {
        throw new AppError('Two factor authentication is already on', 409);
    }

    const secret = generateSecret();
    security.set('twoFactor.pendingSecret', encrypt(secret));
    await security.save();

    return {
        message: 'Add this account to your authenticator app then confirm with a code',
        secret,
        otpauthUrl: otpauthUrl(security.email, secret),
    };
}

//-----------------------------
//activates two factor after verifying a code from setup
async function enable(user, code, { issueSession } = {}) {
    const security = await loadSecurity(user.id);

    //setup cannot run when already active
    if (security.twoFactor.enabled) {
        throw new AppError('Two factor authentication is already on', 409);
    }

    //setup must generate a secret before verification
    if (!security.twoFactor.pendingSecret) {
        throw new AppError('Start setup before entering a code', 400);
    }

    await useCode(security, security.twoFactor.pendingSecret, code);

    await User.updateOne(
        { _id: security._id },
        {
            $set: {
                'twoFactor.enabled': true,
                'twoFactor.secret': security.twoFactor.pendingSecret,
                'twoFactor.pendingSecret': null,
            },
        }
    );

    logEvent('auth.2fa.enabled', { userId: String(security._id) });

    const response = {
        message: 'Two factor authentication is on',
        twoFactorEnabled: true,
    };

    //pending token logins get a session upon initial enrolment
    if (issueSession) {
        return {
            ...response,
            ...sessionFor(security),
        };
    }

    return response;
}

//-----------------------------
//checks the code during login and returns a session
async function verifyLogin(user, code) {
    const security = await loadSecurity(user.id);

    //cannot verify login if two factor is inactive
    if (!security.twoFactor.enabled) {
        throw new AppError('Two factor authentication is not on for this account', 400);
    }

    await useCode(security, security.twoFactor.secret, code);

    logEvent('auth.login.success', { userId: String(security._id), role: security.role, secondFactor: true });

    return {
        message: 'Login successful',
        ...sessionFor(security),
    };
}

//-----------------------------
//disables two factor using password and current code
async function disable(user, password, code) {
    const security = await loadSecurity(user.id);

    //cannot disable when not currently enabled
    if (!security.twoFactor.enabled) {
        throw new AppError('Two factor authentication is already off', 409);
    }

    //required roles cannot disable two factor
    if (isRequiredFor(security.role)) {
        throw new AppError('Two factor authentication is required for this account', 403);
    }

    assertNotLocked(security.twoFactor);

    const matches = await comparePassword(password, security.passwordHash);

    //wrong password counts as a failed attempt
    if (!matches) {
        await recordFailure(security._id);
        throw new AppError('Wrong password or code', 401);
    }

    await useCode(security, security.twoFactor.secret, code);

    await User.updateOne(
        { _id: security._id },
        {
            $set: {
                'twoFactor.enabled': false,
                'twoFactor.secret': null,
                'twoFactor.pendingSecret': null,
            },
        }
    );

    logEvent('auth.2fa.disabled', { userId: String(security._id) }, 'warn');

    return {
        message: 'Two factor authentication is off',
        twoFactorEnabled: false,
    };
}

module.exports = { isRequiredFor, loginStep, status, startSetup, enable, verifyLogin, disable };

//------------------------------EOF-----------------------------\\
