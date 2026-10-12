//-----------------------------------------------------------
//twoFactor.js
//-----------------------------------------------------------

import qrcode from 'qrcode-generator';

const CODE_LENGTH = 6;



// ----------------------------------------------------------------//
// Keeps digits only, at most six, so pasted codes with spaces still work.
export function cleanCode(value)
{
  return String(value ?? '').replace(/\D/g, '').slice(0, CODE_LENGTH);
}



// ----------------------------------------------------------------//
// Splits the setup key into groups of four so it is easier to type.
export function groupSecret(secret)
{
  return (String(secret ?? '').match(/.{1,4}/g) || []).join(' ');
}



// ----------------------------------------------------------------//
// Friendly text for a failed code check. Lockouts and rate limits keep the server's wording.
export function codeErrorMessage(err)
{
  if (err?.status === 401 && err.message === 'Invalid authentication code')
  {
    return "That code didn't work. Check your app and enter the newest code.";
  }

  return err?.message || 'Something went wrong. Try again.';
}



// ----------------------------------------------------------------//
// Draws the otpauth:// link as a QR image in the browser, so the secret is never sent anywhere.
export function qrDataUrl(text)
{
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(5, 2);
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
