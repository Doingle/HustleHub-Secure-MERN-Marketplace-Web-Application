//-----------------------------
//first name and last initial
function displayName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);

    //single names show as they are
    if (parts.length < 2) {
        return parts[0] || 'HustleHub user';
    }

    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

//-----------------------------
//public card with no email or full name
function publicUser(user) {

    //account not loaded or gone
    if (!user || typeof user.fullName !== 'string') {
        return null;
    }

    return { id: String(user._id), displayName: displayName(user.fullName), role: user.role };
}

module.exports = { displayName, publicUser };

//------------------------------EOF-----------------------------\\
