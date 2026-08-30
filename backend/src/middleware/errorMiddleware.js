//-----------------------------------------------------------
//errorMiddleware.js
//-----------------------------------------------------------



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
const errorHandler = (err, req, res, next) => {
    const statusCode = err.isOperational && err.statusCode ? err.statusCode : 500;
    const message = err.isOperational ? err.message : 'Something went wrong. Please try again later.';

    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ->`, err);

    res.status(statusCode).json({ error: message });
};




module.exports = { AppError, asyncHandler, notFoundHandler, errorHandler };

//----------------------------------------------------------- End of File -----------------------------------------------------------
