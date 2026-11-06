//-----------------------------------------------------------
//errorMiddleware.js
//-----------------------------------------------------------



const crypto = require('crypto');
const { logger, logEvent } = require('../utils/logger');

//-----------------------------------------------------------
class AppError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}


//-----------------------------------------------------------
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};



//-----------------------------------------------------------
const notFoundHandler = (req, res, next) => {
    next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};



//-----------------------------------------------------------
// eslint-disable-next-line no-unused-vars -- Express only treats a function as an error handler when it takes four arguments
const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    const message = statusCode < 500 ? err.message : 'Something went wrong. Please try again later.';

    //client mistakes (4xx) are one quiet line each, only genuine server faults (5xx) get the full stack trace
    if (statusCode < 500) {
        //the query string is cut off: it can hold search terms or emails
        logEvent('http.client_error', { status: statusCode, method: req.method, path: String(req.originalUrl).split('?')[0], reason: String(err.message).split('?')[0] }, 'warn');
        //an error that says how long to wait (an account lockout) tells the client in a header and in the body, like the rate limiters do
        if (err.retryAfterSeconds) {
            res.setHeader('Retry-After', String(err.retryAfterSeconds));
            return res.status(statusCode).json({ error: message, retryAfterSeconds: err.retryAfterSeconds });
        }
        return res.status(statusCode).json({ error: message });
    }

    //a short id is shown to the user and written to the server log next to the real error,
    //so support can find the exact failure without the response ever containing internal details
    const requestId = req.id || crypto.randomBytes(4).toString('hex');
    logger.error({ event: 'http.server_error', err, requestId, status: statusCode, method: req.method, path: String(req.originalUrl).split('?')[0] }, 'unhandled error');

    res.setHeader('X-Request-Id', requestId);
    res.status(statusCode).json({ error: message, requestId });
};


module.exports = { AppError, asyncHandler, notFoundHandler, errorHandler };

//----------------------------------------------------------- End of File -----------------------------------------------------------
