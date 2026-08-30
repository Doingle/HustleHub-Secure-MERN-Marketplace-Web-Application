//-----------------------------------------------------------
//userModel.js
//-----------------------------------------------------------

//temporary basic user model to test my jwt implementation, please replace with final secure implementation
let users = []; 
let nextId = 1;

function findByEmail(email) {
    return users.find(user => user.email === email);
}

function create({email, passwordHash }) {
    const user = { id: nextId++, email, passwordHash, role: 'user' };
    users.push(user);
    return user;
}

module.exports = { findByEmail, create };