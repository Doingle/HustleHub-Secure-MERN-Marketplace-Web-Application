//-----------------------------------------------------------
//CurrencyContext.jsx
//-----------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { currencyApi } from '../api';
import { BASE_CURRENCY, CURRENCIES, isSupportedCurrency } from '../constants/currencies';
import { convertFromRand, formatInCurrency, isValidRate } from '../utils/currency';
import { formatFromPrice, formatMoney } from '../utils/format';
import { useAuth } from './AuthContext';

const CurrencyContext = createContext(null);

const NO_RATES = { status: 'idle', rates: null, updatedAt: null, source: null, stale: false };



// ----------------------------------------------------------------//
// Keeps only supported currencies with usable rates from the API's reply, so nothing unexpected reaches the UI.
function cleanRates(data)
{
  const raw = data && typeof data.rates === 'object' ? data.rates : null;
  const rates = { [BASE_CURRENCY]: 1 };

  if (raw)
  {
    for (const { code } of CURRENCIES)
    {
      if (code !== BASE_CURRENCY && Object.hasOwn(raw, code) && isValidRate(raw[code]))
        rates[code] = raw[code];
    }
  }

  return {
    status: 'ready',
    rates,
    updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : null,
    source: typeof data?.source === 'string' ? data.source.slice(0, 60) : null,
    stale: data?.stale === true,
  };
}



// ----------------------------------------------------------------//
// Loads the exchange rates for the logged-in user and gives the app price formatting in their chosen currency.
export function CurrencyProvider({ children })
{
  const { user, updateUser } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState(NO_RATES);
  const [nonce, setNonce] = useState(0);

  useEffect(() =>
  {
    if (!userId)
    {
      setState(NO_RATES);
      return undefined;
    }

    let active = true;
    setState((s) => ({ ...s, status: 'loading' }));

    currencyApi.rates().then(
      (data) => active && setState(cleanRates(data)),

      () => active && setState({ ...NO_RATES, status: 'unavailable' }),
    );

    return () =>
    {
      active = false;
    };
  }, [userId, nonce]);

  const reloadRates = useCallback(() => setNonce((n) => n + 1), []);

  const saveCurrency = useCallback(
    async (code) =>
    {

      if (!isSupportedCurrency(code))
        throw new Error('Choose a currency from the list.');

      const { preferredCurrency } = await currencyApi.setPreference(code);
      const saved = isSupportedCurrency(preferredCurrency) ? preferredCurrency : code;

      updateUser({ ...user, preferredCurrency: saved });
      return saved;
    },
    [user, updateUser],
  );

  const preferred = isSupportedCurrency(user?.preferredCurrency) ? user.preferredCurrency : BASE_CURRENCY;

  const value = useMemo(() =>
  {
    // Rand while rates load, or when the chosen currency has no usable rate.
    const display = preferred !== BASE_CURRENCY && isValidRate(state.rates?.[preferred]) ? preferred : BASE_CURRENCY;

    const approx = (zar) =>
    {
      if (display === BASE_CURRENCY)
        return null;

      const converted = convertFromRand(zar, display, state.rates);
      return converted === null ? null : `≈ ${formatInCurrency(converted, display)}`;
    };

    const formatPrice = (zar) => approx(zar) ?? formatMoney(zar);

    return {
      ...state,
      currency: preferred,
      displayCurrency: display,

      formatPrice,
      formatFrom: (zar) => (Number.isFinite(zar) && zar > 0 ? `From ${formatPrice(zar)}` : formatFromPrice(zar)),

      approx,
      saveCurrency,
      reloadRates,
    };
  }, [state, preferred, saveCurrency, reloadRates]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}



/**=========================================================================**/
// What useCurrency() returns outside a provider: rand only, no conversion.
const RAND_ONLY =
{
  ...NO_RATES,
  currency: BASE_CURRENCY,
  displayCurrency: BASE_CURRENCY,
  formatPrice: formatMoney,
  formatFrom: formatFromPrice,
  approx: () => null,

  saveCurrency: async () =>
  {
    throw new Error('Currency settings are not available here.');
  },

  reloadRates: () => {},
};



// ----------------------------------------------------------------//
// Outside a CurrencyProvider everything is simply shown in rand.
export function useCurrency()
{
  return useContext(CurrencyContext) || RAND_ONLY;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
