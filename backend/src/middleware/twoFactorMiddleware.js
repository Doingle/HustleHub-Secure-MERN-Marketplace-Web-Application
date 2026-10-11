const userModel = require('../models/userModel');
const { verifyPendingToken } = require('../utils/twoFactorToken');
const { requireAuth } = require('./authMiddleware');
const { AppError } = require('./errorMiddleware');

//-----------------------------
//bearer token text or null
function bearerToken(req) {
    const header = req.headers.authorization || '';

    return header.startsWith('Bearer ') ? header.slice(7) : null;
}

//-----------------------------
//accepts only a pending token of one stage
function requirePendingToken(stage) {
    return async (req, res, next) => {
        try {
            const token = bearerToken(req);

            //no token means the password step was skipped
            if (!token) {
                return next(new AppError('Sign in with your password first', 401));
            }

            const payload = verifyPendingToken(token);

            //bad expired or wrong stage tokens
            if (!payload || payload.stage !== stage) {
                return next(new AppError('Your sign in has expired please log in again', 401));
            }

            const user = await userModel.findById(payload.id);

            //account removed since the password step
            if (!user) {
                return next(new AppError('Your sign in has expired please log in again', 401));
            }

            //suspended accounts stop here too
            if (user.status === 'suspended') {
                return next(new AppError('Your account has been suspended', 403));
            }

            req.user = userModel.toPublic(user);
            req.pendingStage = stage;
            next();
        } catch (err) {
            next(err);
        }
    };
}

//-----------------------------
//a session or a setup pending token
function allowSetupToken(req, res, next) {
    const token = bearerToken(req);
    const payload = token ? verifyPendingToken(token) : null;

    //normal sessions go through requireAuth
    if (!payload) {
        return requireAuth(req, res, next);
    }

    return requirePendingToken('setup')(req, res, next);
}

module.exports = { requirePendingToken, allowSetupToken };

//------------------------------EOF-----------------------------\\
