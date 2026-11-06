const { z } = require('zod');
const sanitizeHtml = require('sanitize-html');

//-----------------------------
//strip settings that allow no html at all
const STRIP_ALL = { allowedTags: [], allowedAttributes: {} };
const MAX_PASSES = 3;
// eslint-disable-next-line no-control-regex -- control characters are matched on purpose, to strip them from user text
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

//-----------------------------
//undoes the escaping sanitize-html adds to text
function decodeBasicEntities(text) {
    return text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
}

//-----------------------------
//removes all html and control characters from text
function stripHtml(value) {
    let current = value;
    let stable = false;

    //repeat so encoded tags are stripped too
    for (let pass = 0; pass < MAX_PASSES; pass++) {
        const next = decodeBasicEntities(sanitizeHtml(current, STRIP_ALL));

        //stop once nothing changes
        if (next === current) {
            stable = true;
            break;
        }

        current = next;
    }

    //still changing so drop angle brackets entirely
    if (!stable) {
        current = current.replace(/[<>]/g, '');
    }

    return current.replace(CONTROL_CHARS, '').trim();
}

//-----------------------------
//zod string that is stripped then length checked
function safeText(fieldLabel, min, max) {
    const rangeMessage = `${fieldLabel} must be between ${min} and ${max} characters`;

    return z
        .string({
            error: (issue) => (issue.input === undefined ? `${fieldLabel} is required` : `${fieldLabel} must be text`)
        })
        .transform(stripHtml)
        .pipe(z.string().min(min, rangeMessage).max(max, rangeMessage));
}

module.exports = { safeText, stripHtml };

//------------------------------EOF-----------------------------\\
