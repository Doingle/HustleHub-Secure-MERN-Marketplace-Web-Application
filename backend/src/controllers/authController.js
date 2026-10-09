//-----------------------------------------------------------
//authController.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//HTTP request handlers for authentication, still to impl https with certs!!!!
const authService = require('../services/authService');

async function register(req, res, next) {
    try {
        const { fullName, email, password, accountType } = req.body;
        const user = await authService.registerUser({ fullName, email, password, accountType });
        res.status(201).json({ message: 'User registered', user });
    } catch (err) {
        next(err);
    }
}

async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        const { token, user } = await authService.loginUser(email, password);
        res.status(200).json({ message: 'Login successful', token, user });
    } catch (err) {
        next(err);
    }
}

function getCurrentUser (req, res) {
    res.status(200).json({user: req.user});
}
    
module.exports = { register, login, getCurrentUser };

//-----------------------------------------------------------EOF-----------------------------------------------------------\\
