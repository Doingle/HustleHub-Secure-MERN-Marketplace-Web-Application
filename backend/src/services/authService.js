//-----------------------------------------------------------
//authService.js
//-----------------------------------------------------------

//using basic user model temporarily for testing jwt implementation, please replace with final secure implementation
const userModel = require('../models/userModel');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');

async function registerUser(email, password) {
    if (userModel.findByEmail(email)) {
        const err = new Error('Emails already been registered');
        err.status = 409;
        throw err;
    }
    const passwordHash = await hashPassword(password);
    const user = userModel.create({ email, passwordHash });
    return {id: user.id, email:user.email };
}

async function loginUser(email, password) {
    const user = userModel.findByEmail(email);
    if (!user) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        const err = new Error('Wrong email or password');
        err.status = 401;
        throw err;
    }
    const vailid = await comparePassword(password, user.passwordHash);
    if (!vailid) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        const err = new Error('Wrong email or password');
        err.status = 401;
        throw err;
    }
    const token = signToken(user);
    return { token, user: { id: user.id, email: user.email } };
}

module.exports = { registerUser, loginUser };