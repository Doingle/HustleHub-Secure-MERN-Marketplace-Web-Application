//-----------------------------------------------------------
//authRoutes.js
//-----------------------------------------------------------

//imports of config
const express = require('express');
const router = express.Router();

//imports of controllers
const { register, login, getCurrentUser } = require('../controllers/authController');

//validation middleware
const { validate } = require('../middleware/validationMiddleware');
const { registerSchema, loginSchema } = require('../validation/authValidation');

//rate limiting
const { registerLimiter, loginLimiter } = require('../middleware/rateLimitMiddleware');

//routes for authentication
router.post ('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);

//protected route to get current user info, requires authentication
const {requireAuth} = require('../middleware/authMiddleware');
router.get('/me', requireAuth, getCurrentUser);

module.exports = router;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\