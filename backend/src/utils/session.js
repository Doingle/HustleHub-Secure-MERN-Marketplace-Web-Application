const { signToken } = require('./jwt');
const { toPublic } = require('../models/userModel');

//-----------------------------
//session token and the user card login returns
function sessionFor(user) {
    return {
        token: signToken(user),
        user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            preferredCurrency: toPublic(user).preferredCurrency,
        },
    };
}

module.exports = { sessionFor };

//------------------------------EOF-----------------------------\\
