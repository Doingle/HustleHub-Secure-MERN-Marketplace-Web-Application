//-----------------------------------------------------------
//logTest.js
//-----------------------------------------------------------
//npm run log:test
//checks the Better Stack settings in backend/.env by sending ONE test event through the same code the API uses,
//and says whether the platform accepted it. The token itself is never printed.
require('dotenv').config({ quiet: true });
const { createShipper } = require('../src/utils/logShipper');

const token = (process.env.BETTERSTACK_SOURCE_TOKEN || '').trim();
const host = (process.env.BETTERSTACK_INGESTING_HOST || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');

if (!token || !host) {
    console.error('Set BETTERSTACK_SOURCE_TOKEN and BETTERSTACK_INGESTING_HOST in backend/.env first (both are shown on your source page in Better Stack).');
    process.exit(1);
}

let answered = null;
const shipper = createShipper({
    token,
    host,
    fetchImpl: async (url, options) => {
        const res = await fetch(url, options);
        answered = res.status;
        return res;
    },
});

shipper.push(JSON.stringify({ level: 'info', time: new Date().toISOString(), msg: 'log shipping test', event: 'logging.test', service: 'hustlehub-api' }));

shipper.flush().then(() => {
    if (answered !== null && answered < 300) {
        console.log(`OK: ${host} accepted the test event (HTTP ${answered}). Look for "log shipping test" in Better Stack Live tail.`);
        process.exit(0);
    }
    console.error(`FAILED: ${answered === null ? `could not reach ${host}` : `${host} answered HTTP ${answered}`}. Check the token and the ingesting host.`);
    process.exit(1);
});
