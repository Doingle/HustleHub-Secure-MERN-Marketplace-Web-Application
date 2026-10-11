import { request } from './client';

export const currencyApi = {
  rates() 
  {
    return request('/currency/rates');
  },

  setPreference(currency) 
  {
    return request('/currency/preference', { method: 'PUT', body: { currency } });
  },
};
