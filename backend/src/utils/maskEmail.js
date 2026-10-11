//-----------------------------------------------------------
//maskEmail.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//admins can tell accounts apart without the full address being sent to the browser (data minimisation)
//jane.doe@example.com -> jan••••@example.com
function maskEmail(email) {
    const [local = '', domain = ''] = String(email || '').split('@');
    const keep = Math.min(3, Math.max(1, local.length - 1));
    return `${local.slice(0, keep)}••••@${domain}`;
}

module.exports = { maskEmail };
