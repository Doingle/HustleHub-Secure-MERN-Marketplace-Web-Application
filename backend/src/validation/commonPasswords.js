//-----------------------------------------------------------
//commonPasswords.js
//-----------------------------------------------------------

//passwords attackers try first, taken from the lists leaked in real breaches. Checked offline (no network call, nothing leaves the server).
//all lower case: the policy lower-cases what the user typed before looking it up
//shortcut: a short hand-picked list, upgrade to the full 10k "most common passwords" list if the policy needs to be stricter
const COMMON_PASSWORDS = new Set([
    '123456', '1234567', '12345678', '123456789', '1234567890', '12345', '1234', '111111', '11111111', '000000', '121212',
    '123123', '123321', '654321', '987654321', '112233', '131313', '555555', '666666', '777777', '7777777', '696969', '159753',
    'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'pass', 'pass1234',
    'qwerty', 'qwerty123', 'qwertyuiop', 'qwe123', 'qazwsx', 'zxcvbn', 'zxcvbnm', 'asdfgh', 'asdfghjkl', 'azerty', '1q2w3e4r',
    '1q2w3e4r5t', '1qaz2wsx', '1234qwer', 'abc123', 'abc12345', 'abcd1234', 'abcdef', 'aaaaaa', 'letmein', 'letmein123',
    'welcome', 'welcome1', 'welcome123', 'admin', 'admin123', 'administrator', 'login', 'root', 'toor', 'guest', 'default',
    'changeme', 'secret', 'test', 'test1234', 'testing', 'hello123', 'iloveyou', 'iloveyou1', 'princess', 'sunshine',
    'football', 'football1', 'baseball', 'soccer', 'hockey', 'monkey', 'dragon', 'master', 'shadow', 'superman', 'batman',
    'starwars', 'killer', 'hunter', 'buster', 'harley', 'ranger', 'tigger', 'thunder', 'matrix', 'freedom', 'whatever',
    'trustno1', 'mustang', 'computer', 'summer', 'winter', 'spring', 'autumn', 'love', 'lovely', 'cheese', 'pepper',
    'ginger', 'maggie', 'charlie', 'michael', 'michelle', 'jennifer', 'jessica', 'joshua', 'daniel', 'andrew', 'robert',
    'thomas', 'george', 'jordan', 'amanda', 'ashley', 'nicole', 'chelsea', 'biteme', 'access', 'yankees', 'dallas', 'austin',
    'hustlehub', 'hustlehub1', 'hustlehub123', 'hustle', 'freelancer', 'client123',
]);

module.exports = COMMON_PASSWORDS;
