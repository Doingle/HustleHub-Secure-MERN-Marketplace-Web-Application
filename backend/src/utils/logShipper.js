//-----------------------------------------------------------
//logShipper.js
//-----------------------------------------------------------

//sends log lines to a cloud log platform (Better Stack Logs) over HTTPS, in small batches.
//a logging problem must never break the API, so this never throws, keeps order, and drops the OLDEST lines
//if the platform stays unreachable. Its own failures are reported once on stderr (never with the token in them)

const MAX_BATCH = 100;
const FLUSH_MS = 2000;
const MAX_QUEUE = 2000;
const REQUEST_TIMEOUT_MS = 5000;

//pino writes { time, msg, ... }, the platform reads { dt, message, ... }
function toPlatformRecord(line) {
    let entry;
    try {
        entry = JSON.parse(line);
    } catch {
        return null;
    }
    const { time, msg, ...rest } = entry;
    return { dt: time, message: msg, ...rest };
}

function createShipper({ token, host, protocol = 'https', fetchImpl = fetch, flushMs = FLUSH_MS, maxBatch = MAX_BATCH, maxQueue = MAX_QUEUE }) {
    const url = `${protocol}://${host}`;
    let queue = [];
    let timer = null;
    let sending = null;
    let reported = false;

    function reportOnce(reason) {
        if (!reported) {
            reported = true;
            process.stderr.write(`log shipping is failing (${reason}), lines are kept and retried, the oldest are dropped if it continues\n`);
        }
    }

    //one request at a time, so lines arrive in order. A failed batch stays at the front of the queue for the next attempt
    function flush() {
        if (!sending) {
            sending = sendAll().finally(() => {
                sending = null;
            });
        }
        return sending;
    }

    async function sendAll() {
        while (queue.length > 0) {
            const batch = queue.slice(0, maxBatch);
            try {
                const res = await fetchImpl(url, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(batch),
                    redirect: 'error',
                    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
                });
                if (!res.ok) {
                    throw new Error(`the platform answered ${res.status}`);
                }
                queue = queue.slice(batch.length);
                reported = false;
            } catch (err) {
                reportOnce(err.message);
                schedule();
                return;
            }
        }
    }

    function schedule() {
        if (!timer) {
            timer = setTimeout(() => {
                timer = null;
                flush();
            }, flushMs);
            //a pending log flush must not keep the process alive
            timer.unref();
        }
    }

    function push(line) {
        const record = toPlatformRecord(line);
        if (!record) {
            return;
        }
        queue.push(record);
        if (queue.length > maxQueue) {
            queue = queue.slice(queue.length - maxQueue);
        }
        if (queue.length >= maxBatch) {
            flush();
        } else {
            schedule();
        }
    }

    return { push, flush, size: () => queue.length };
}

module.exports = { createShipper, toPlatformRecord };
