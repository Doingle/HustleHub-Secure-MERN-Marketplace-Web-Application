//-----------------------------
//true for mongoos schema rule failures
function isModelValidationError(err) {
    return Boolean(err) && err.name === 'ValidationError' && typeof err.errors === 'object';
}

//-----------------------------
//mongoose errors in the same shape as the validate
function toValidationDetails(err, location = 'body') {
    return Object.entries(err.errors).map(([key, detail]) => ({
        location,
        path: key.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
        message: detail.message,
    }));
}

module.exports = { isModelValidationError, toValidationDetails };

//------------------------------EOF-----------------------------\\
