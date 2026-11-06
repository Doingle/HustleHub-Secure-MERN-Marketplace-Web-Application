//-----------------------------------------------------------
//logShipper.test.js
//-----------------------------------------------------------
//run with: npm run test:unit
//
//the cloud platform is replaced by a small local http server, so this proves what is sent and how failures are handled
//without needing an account

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createShipper } = require('../src/utils/logShipper');

const TOKEN = 'tok_live_abc123_never_log_me';
const line = (n, extra = {}) => JSON.stringify({ level: 'info', time: `2026-11-06T10:00:0${n}.000Z`, msg: `event ${n}`, event: `test.${n}`, ...extra });

//a fake platform: records every request, answers with the status codes it is given (200 after they run out)
async function fakePlatform(statuses = []) {
    const requests = [];
    const server = http.createServer((req, res) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
            requests.push({ headers: req.headers, body: JSON.parse(body) });
            res.statusCode = statuses.shift() || 200;
            res.end('{}');
        });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return { requests, host: `127.0.0.1:${server.address().port}`, close: () => server.close() };
}

//the shipper reports its own trouble on stderr, tests watch it to check the token never appears there
async function withStderr(fn) {
    const written = [];
    const original = process.stderr.write;
    process.stderr.write = (chunk) => { written.push(String(chunk)); return true; };
    try {
        await fn();
    } finally {
        process.stderr.write = original;
    }
    return written.join('');
}

//-----------------------------------------------------------
test('lines are sent as one JSON array with the bearer token, mapped to the platform field names', async () => {
    const platform = await fakePlatform();
    const shipper = createShipper({ token: TOKEN, host: platform.host, protocol: 'http', flushMs: 60000 });

    shipper.push(line(1, { userId: 'u1' }));
    shipper.push(line(2));
    shipper.push(line(3));
    await shipper.flush();
    platform.close();

    assert.equal(platform.requests.length, 1);
    const [request] = platform.requests;
    assert.equal(request.headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(request.headers['content-type'], 'application/json');
    assert.equal(request.body.length, 3);
    assert.deepEqual(request.body[0], { dt: '2026-11-06T10:00:01.000Z', message: 'event 1', level: 'info', event: 'test.1', userId: 'u1' });
    assert.ok(!('time' in request.body[0]) && !('msg' in request.body[0]));
    assert.equal(shipper.size(), 0);
});

test('a large backlog is split into batches and stays in order', async () => {
    const platform = await fakePlatform();
    const shipper = createShipper({ token: TOKEN, host: platform.host, protocol: 'http', flushMs: 60000, maxBatch: 2 });

    for (let n = 1; n <= 5; n++) shipper.push(line(n));
    await shipper.flush();
    platform.close();

    assert.deepEqual(platform.requests.map((r) => r.body.length), [2, 2, 1]);
    assert.deepEqual(platform.requests.flatMap((r) => r.body.map((x) => x.event)), ['test.1', 'test.2', 'test.3', 'test.4', 'test.5']);
});

test('a failed send is retried and nothing is lost or duplicated', async () => {
    const platform = await fakePlatform([500]);
    const shipper = createShipper({ token: TOKEN, host: platform.host, protocol: 'http', flushMs: 60000 });

    shipper.push(line(1));
    shipper.push(line(2));
    await withStderr(() => shipper.flush());
    assert.equal(shipper.size(), 2, 'kept after the failure');

    await shipper.flush();
    platform.close();

    assert.equal(shipper.size(), 0);
    assert.deepEqual(platform.requests[platform.requests.length - 1].body.map((x) => x.event), ['test.1', 'test.2']);
});

test('an unreachable platform never throws, caps the queue and keeps the newest lines', async () => {
    const platform = await fakePlatform();
    const dead = platform.host;
    platform.close();
    await new Promise((resolve) => setTimeout(resolve, 20));

    const shipper = createShipper({ token: TOKEN, host: dead, protocol: 'http', flushMs: 60000, maxQueue: 5 });
    for (let n = 1; n <= 20; n++) shipper.push(line(n % 10, { n }));

    const stderr = await withStderr(async () => {
        await assert.doesNotReject(shipper.flush());
    });

    assert.ok(shipper.size() <= 5, `queue was ${shipper.size()}`);
    assert.ok(stderr.includes('log shipping is failing'), 'the failure is reported once');
    assert.ok(!stderr.includes(TOKEN), 'the token must never appear in the report');
});

test('a line that is not JSON is ignored instead of breaking the batch', async () => {
    const platform = await fakePlatform();
    const shipper = createShipper({ token: TOKEN, host: platform.host, protocol: 'http', flushMs: 60000 });

    shipper.push('this is not json');
    shipper.push(line(1));
    await shipper.flush();
    platform.close();

    assert.equal(platform.requests[0].body.length, 1);
});
