//-----------------------------------------------------------
//trustProxy.test.js
//-----------------------------------------------------------
//run with: npm run test:unit
//
//behind the nginx container every request arrives from the proxy's address. The API must trust exactly the configured number of hops,
//otherwise all users share one address and the rate limits would count the whole site as a single client

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';
process.env.TRUST_PROXY = '1';

const test = require('node:test');
const assert = require('node:assert/strict');

test('TRUST_PROXY=1 makes the app trust one proxy hop, not every address', () => {
    const app = require('../src/app');

    assert.equal(app.get('trust proxy'), 1);
});
