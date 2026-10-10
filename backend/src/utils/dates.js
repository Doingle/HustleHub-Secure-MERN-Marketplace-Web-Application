//-----------------------------
//two digit padding for dates
function pad(number) {
    return String(number).padStart(2, '0');
}

//-----------------------------
//local calendar date
function toDateString(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

//-----------------------------
//today on the server clock
function todayString() {
    return toDateString(new Date());
}

//-----------------------------
//midnight on the first of this month
function startOfMonth(now = new Date()) {
    return new Date(now.getFullYear(), now.getMonth(), 1);
}

//-----------------------------
//month name and year like October 2026
function monthLabel(now = new Date()) {
    return new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric' }).format(now);
}

module.exports = { toDateString, todayString, startOfMonth, monthLabel };

//------------------------------EOF-----------------------------\\
