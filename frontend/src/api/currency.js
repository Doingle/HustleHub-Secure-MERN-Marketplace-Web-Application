//-----------------------------------------------------------
//currency.js
//-----------------------------------------------------------

import { request } from './client';

/**=========================================================================**/
// Calls for the exchange rates and for saving the user's display currency.
export const currencyApi =
{
  rates()
  {
    return request('/currency/rates');
  },

  setPreference(currency)
  {
    return request('/currency/preference', { method: 'PUT', body: { currency } });
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
