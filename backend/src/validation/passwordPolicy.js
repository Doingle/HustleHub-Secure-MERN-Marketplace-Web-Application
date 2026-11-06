//-----------------------------------------------------------
//passwordPolicy.js
//-----------------------------------------------------------

const COMMON_PASSWORDS = require('./commonPasswords');

//length (8 to 72) is enforced by the schema. This adds the rules length alone cannot give:
//1. not a commonly used password, including the usual variants ("Password1!" is still "password")
//2. does not contain the person's own name or the part of their email before the @
//3. not one or two characters repeated
const MIN_DISTINCT_CHARACTERS = 5;
//shorter pieces ("Al", "Jo") would reject far too many good passwords
const MIN_PERSONAL_PART = 4;

//lower case with the digits and symbols people add to the end removed
const withoutTail = (text) => text.toLowerCase().replace(/[^a-z]+$/, '');

//the first problem as a message the user can act on, or null when the password is acceptable
function passwordProblem(password, { email, fullName } = {}) {
    if (typeof password !== 'string') {
        return null;
    }
    const lower = password.toLowerCase();

    if (COMMON_PASSWORDS.has(lower) || COMMON_PASSWORDS.has(withoutTail(password))) {
        return 'That password is too common, choose something harder to guess';
    }
    if (new Set(password).size < MIN_DISTINCT_CHARACTERS) {
        return 'That password is too repetitive, use more different characters';
    }

    //the whole part before the @ and its pieces ("thandi.mokoena" gives "thandi" and "mokoena"), plus each word of the full name
    const local = typeof email === 'string' ? email.split('@')[0] : '';
    const personal = [
        local,
        ...local.split(/[._+-]+/),
        ...(typeof fullName === 'string' ? fullName.split(/\s+/) : []),
    ];
    for (const part of personal) {
        if (part.length >= MIN_PERSONAL_PART && lower.includes(part.toLowerCase())) {
            return 'Your password must not contain your name or email address';
        }
    }
    return null;
}

module.exports = { passwordProblem };
