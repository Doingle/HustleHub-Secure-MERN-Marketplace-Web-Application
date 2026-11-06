//-----------------------------------------------------------
//Server Configuration
//-----------------------------------------------------------


//-----------------------------------------------------------
//imports and initialization

//-----------------------------------------------------------
//load environment variables
require('dotenv').config({ quiet: true });
const path = require('path');
const fs = require('fs');
const https = require('https');

const app = require('./app');
const { connectDB } = require('./config/db');
const { configProblems } = require('./config/validateConfig');
const { logEvent, flushLogs, shippingEnabled } = require('./utils/logger');
const PORT = process.env.PORT || 3000;
const USE_HTTPS = process.env.USE_HTTPS === 'true';

//on SIGTERM (docker stop) or Ctrl+C: stop accepting requests, send the last log lines to the cloud platform, then exit.
//without this a container waits ten seconds and is killed, and the final lines are lost
function stopOnSignal(server) {
  const stop = (signal) => {
    logEvent('server.stopping', { signal });
    server.close();
    //a send that hangs must not block the exit
    setTimeout(() => process.exit(0), 6000).unref();
    flushLogs().finally(() => process.exit(0));
  };
  process.once('SIGTERM', () => stop('SIGTERM'));
  process.once('SIGINT', () => stop('SIGINT'));
}

//the database must be reachable before the server accepts any request
async function start() {
  //a missing, short or placeholder JWT_SECRET makes every login token forgeable: that stops a production server, and is a loud warning anywhere else
  const problems = configProblems();
  const production = process.env.NODE_ENV === 'production';
  problems.forEach((problem) => logEvent('config.weak', { problem }, production ? 'error' : 'warn'));
  if (production && problems.length > 0) {
    throw new Error('Refusing to start with unsafe settings, see the config.weak lines above');
  }

  await connectDB();
  logEvent('server.database.connected');

  if (USE_HTTPS) {
    const keyPath = process.env.HTTPS_KEY_PATH || path.join(__dirname, '..', 'key.pem');
    const certPath = process.env.HTTPS_CERT_PATH || path.join(__dirname, '..', 'cert.pem');

    const httpsOptions = {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- certificate paths come from server config (HTTPS_KEY_PATH), never from a request
      key: fs.readFileSync(keyPath),
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- certificate paths come from server config (HTTPS_CERT_PATH), never from a request
      cert: fs.readFileSync(certPath)
    };

    const server = https.createServer(httpsOptions, app).listen(PORT, () => {
      logEvent('server.started', { port: Number(PORT), https: true, logShipping: shippingEnabled });
    });
    stopOnSignal(server);
  } else {
    const server = app.listen(PORT, () => {
      logEvent('server.started', { port: Number(PORT), https: false, logShipping: shippingEnabled });
    });
    stopOnSignal(server);
  }
}

start().catch((err) => {
  logEvent('server.start_failed', { reason: err.message }, 'error');
  flushLogs().finally(() => process.exit(1));
});

//-----------------------------------------------------------EOF-----------------------------------------------------------\\