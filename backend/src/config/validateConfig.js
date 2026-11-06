//-----------------------------------------------------------
//validateConfig.js
//-----------------------------------------------------------

//settings that, when wrong, make the app look fine while quietly being insecure. Checked when the server starts.
//the signing secret is the one that matters most: with a guessable one, anybody can forge a login token for any account, admin included

const MIN_SECRET_LENGTH = 32;
//the placeholder in .env.example and the usual lazy choices. Anyone who has read the repository knows the first one
const PLACEHOLDER = /^(replace_with|change[_-]?me|your[_-]|secret$|password$|jwt[_-]?secret$|test$)/i;
const MIN_DISTINCT_CHARACTERS = 8;

//what is wrong with the settings, as plain sentences. An empty list means they are fine
function configProblems(env = process.env) {
    const problems = [];
    const secret = env.JWT_SECRET || '';

    if (!secret) {
        problems.push('JWT_SECRET is not set, login tokens cannot be signed safely');
    } else if (PLACEHOLDER.test(secret)) {
        problems.push('JWT_SECRET is still a placeholder, anyone who has read the repository could forge a login token');
    } else if (secret.length < MIN_SECRET_LENGTH) {
        problems.push(`JWT_SECRET is shorter than ${MIN_SECRET_LENGTH} characters, generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`);
    } else if (new Set(secret).size < MIN_DISTINCT_CHARACTERS) {
        problems.push('JWT_SECRET uses too few different characters to be random');
    }

    return problems;
}

module.exports = { configProblems, MIN_SECRET_LENGTH };
