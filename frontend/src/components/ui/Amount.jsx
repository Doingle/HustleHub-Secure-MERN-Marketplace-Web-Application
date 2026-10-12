//-----------------------------------------------------------
//Amount.jsx
//-----------------------------------------------------------

import { useCurrency } from '../../context/CurrencyContext';
import { formatMoney } from '../../utils/format';

// ----------------------------------------------------------------//
// Money that was charged or paid out, which is always rand: the rand figure comes first, with the
// viewer's display currency under it ("≈ $132.00") once they've picked one. `note` is added after
// the converted figure, e.g. "at today's rate". `cents` always shows the cents ("R 2 280.00").
export function Amount({ value, note, cents = false })
{
  const { approx } = useCurrency();
  const converted = approx(value);

  return (
    <>
      {formatMoney(value, { cents })}
      {converted ? <span className="amount-approx">{note ? `${converted} ${note}` : converted}</span> : null}
    </>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
