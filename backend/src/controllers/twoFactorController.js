const twoFactorService = require('../services/twoFactorService');

//-----------------------------
//returns two factor enabled and required status
async function getStatus(req, res, next) {
    try {
        const twoFactor = await twoFactorService.status(req.user);
        res.status(200).json({ twoFactor });
    } catch (err) {
        //passes errors to the error middleware
        next(err);
    }
}

//-----------------------------
//starts setup and returns secret with otpauth url
async function startSetup(req, res, next) {
    try {
        const result = await twoFactorService.startSetup(req.user);
        res.status(200).json(result);
    } catch (err) {
        //passes errors to the error middleware
        next(err);
    }
}

//-----------------------------
//verifies code and turns on two factor
async function enable(req, res, next) {
    try {
        const result = await twoFactorService.enable(req.user, req.body.code, {
            issueSession: req.pendingStage === 'setup',
        });
        res.status(200).json(result);
    } catch (err) {
        //passes errors to the error middleware
        next(err);
    }
}

//-----------------------------
//verifies code for pending login and returns session
async function verify(req, res, next) {
    try {
        const result = await twoFactorService.verifyLogin(req.user, req.body.code);
        res.status(200).json(result);
    } catch (err) {
        //passes errors to the error middleware
        next(err);
    }
}

//-----------------------------
//turns off two factor after checking password and code
async function disable(req, res, next) {
    try {
        const result = await twoFactorService.disable(req.user, req.body.password, req.body.code);
        res.status(200).json(result);
    } catch (err) {
        //passes errors to the error middleware
        next(err);
    }
}

module.exports = { getStatus, startSetup, enable, verify, disable };

//------------------------------EOF-----------------------------\\
