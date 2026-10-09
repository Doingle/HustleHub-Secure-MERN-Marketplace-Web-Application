//-----------------------------------------------------------
//Server Configuration
//-----------------------------------------------------------


//-----------------------------------------------------------
//imports and initialization

//-----------------------------------------------------------
//load environment variables
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const https = require('https');

const app = require('./app');
const { connectDB } = require('./config/db');
const PORT = process.env.PORT || 3000;
const USE_HTTPS = process.env.USE_HTTPS === 'true';

//the database must be reachable before the server accepts any request
async function start() {
  await connectDB();
  console.log('Active: connected to MongoDB');

  if (USE_HTTPS) {
    const keyPath = process.env.HTTPS_KEY_PATH || path.join(__dirname, '..', 'key.pem');
    const certPath = process.env.HTTPS_CERT_PATH || path.join(__dirname, '..', 'cert.pem');

    const httpsOptions = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath)
    };

    https.createServer(httpsOptions, app).listen(PORT, () => {
      console.log(`Active: HustleHub is running on port ${PORT} with HTTPS`);
    });
  } else {
    app.listen(PORT, () => {
      console.log(`Active: HustleHub is running on port ${PORT} with HTTP`);
    });
  }
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

//-----------------------------------------------------------EOF-----------------------------------------------------------\\