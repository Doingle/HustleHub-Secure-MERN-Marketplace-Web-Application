const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/authMiddleware');
const { twoFactorLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { requirePendingToken, allowSetupToken } = require('../middleware/twoFactorMiddleware');
const { codeBody, disableBody } = require('../validation/twoFactorValidation');
const { getStatus, startSetup, enable, verify, disable } = require('../controllers/twoFactorController');

//-----------------------------
//two factor routes with code checks rate limited
router.get('/', requireAuth, getStatus);
router.post('/setup', allowSetupToken, startSetup);
router.post('/enable', allowSetupToken, twoFactorLimiter, validate(codeBody), enable);
router.post('/verify', requirePendingToken('verify'), twoFactorLimiter, validate(codeBody), verify);
router.post('/disable', requireAuth, twoFactorLimiter, validate(disableBody), disable);

module.exports = router;

//------------------------------EOF-----------------------------\\
