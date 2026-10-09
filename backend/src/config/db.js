//-----------------------------------------------------------
//db.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//MongoDB connection, the URI comes from the environment so credentials never live in source
const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGODB_URI) {
    if (!uri) {
        throw new Error('MONGODB_URI is not set, copy .env.example to .env and fill it in');
    }
    await mongoose.connect(uri);
    return mongoose.connection;
}

module.exports = { connectDB };
