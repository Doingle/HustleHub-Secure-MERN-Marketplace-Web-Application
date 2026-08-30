//-----------------------------------------------------------
//authRoutes.js
//-----------------------------------------------------------

//imports of config
const express = require('express');
const router = express.Router();

const { register, login, getCurrentUser } = require('../controllers/authController');

//routes for authentication
router.post ('/register', register);
router.post('/login', login);
router.get('/me', getCurrentUser);

module.exports = router;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\