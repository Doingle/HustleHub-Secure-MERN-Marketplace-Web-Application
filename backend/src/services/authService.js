//-----------------------------------------------------------
//authService.js
//-----------------------------------------------------------

//using basic user model temporarily for testing jwt implementation, please replace with final secure implementation
const userModel = require('../models/userModel');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { AppError } = require('../middleware/errorMiddleware');

async function registerUser(email, password) {
    if (userModel.findByEmail(email)) {
        throw new AppError('Emails already been registered', 409);
    }
    const passwordHash = await hashPassword(password);
    const user = userModel.create({ email, passwordHash });
    return {id: user.id, email:user.email };
}

async function loginUser(email, password) {
    const user = userModel.findByEmail(email);
    if (!user) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        throw new AppError('Wrong email or password', 401);
    }
    const vailid = await comparePassword(password, user.passwordHash);
    if (!vailid) {
        //throw identical error and code for no email registered and wrong password - avoids giving away which info is correct to bad actors
        throw new AppError('Wrong email or password', 401);
    }
    const token = signToken(user);
    return { token, user: { id: user.id, email: user.email } };
}

module.exports = { registerUser, loginUser };