//-----------------------------------------------------------
//MonthlyBars.jsx
//-----------------------------------------------------------

import { useId } from 'react';
import { formatMoney } from '../../utils/format';
import { compactRand, monthShort } from '../../utils/income';

// The chart is drawn in a fixed 720 × 250 box that scales to the space it has.
const WIDTH = 720;
const HEIGHT = 250;
const TOP = 28;
const BOTTOM = 32;
const SIDE = 8;
const BAR = 40;
const SLOT = (WIDTH - SIDE * 2) / 12;
const PLOT = HEIGHT - TOP - BOTTOM;

// ----------------------------------------------------------------//
// A bar chart of what was earned each month of the tax year, drawn as plain SVG (no chart library, nothing inline, so it
// works under the strict Content Security Policy). `months` is [{ month: '2026-03', earned }] in rand. The bar for the
// month we are in is darker. Screen readers get a title, a description and a table with the same numbers.
export function MonthlyBars({ months, currentMonth = null, label = 'Earnings by month' })
{
  const id = useId();
  const max = Math.max(0, ...months.map((m) => m.earned));
  const total = months.reduce((sum, m) => sum + m.earned, 0);
  const best = months.reduce((top, m) => (m.earned > top.earned ? m : top), { earned: 0 });

  const description = total > 0
    ? `${formatMoney(total)} earned over the tax year. The highest month is ${monthShort(best.month)} at ${formatMoney(best.earned)}.`
    : 'Nothing earned yet this tax year.';

  return (
    <figure className="bars">
      <div className="bars__scroll">
        <svg className="bars__svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-desc`}>
          <title id={`${id}-title`}>{label}</title>
          <desc id={`${id}-desc`}>{description}</desc>

          <line className="bars__axis" x1={SIDE} x2={WIDTH - SIDE} y1={HEIGHT - BOTTOM} y2={HEIGHT - BOTTOM} />

          {months.map((m, i) =>
          {
            const x = SIDE + i * SLOT + (SLOT - BAR) / 2;
            const height = max > 0 && m.earned > 0 ? Math.max(3, Math.round((m.earned / max) * PLOT)) : 0;
            const y = HEIGHT - BOTTOM - height;
            const current = m.month === currentMonth;

            return (
              <g key={m.month}>
                {height > 0 ? <rect className={current ? 'bars__bar bars__bar--current' : 'bars__bar'} x={x} y={y} width={BAR} height={height} rx="4" /> : null}
                {m.earned > 0 ? (
                  <text className="bars__value" x={x + BAR / 2} y={y - 7} textAnchor="middle">
                    {compactRand(m.earned)}
                  </text>
                ) : null}
                <text className={current ? 'bars__month bars__month--current' : 'bars__month'} x={x + BAR / 2} y={HEIGHT - 10} textAnchor="middle">
                  {monthShort(m.month)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Earned</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{m.month}</th>
              <td>{formatMoney(m.earned)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
