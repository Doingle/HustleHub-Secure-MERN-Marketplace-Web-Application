//-----------------------------------------------------------
//SplitBar.jsx
//-----------------------------------------------------------

import { Amount } from '../ui/Amount';
import { formatMoney } from '../../utils/format';

// ----------------------------------------------------------------//
// One bar split into parts that add up to `total`, with a legend underneath showing each part's amount and share. Used to
// show where a freelancer's money goes: the HustleHub+ fee, the tax to set aside, and what they keep. Drawn as SVG, and the
// legend repeats the numbers in text, so colour is never the only way to read it.
export function SplitBar({ segments, total, label })
{
  if (!(total > 0))
    return null;

  let x = 0;
  const parts = segments.map((segment) =>
  {
    const width = (segment.value / total) * 100;
    const part = { ...segment, x, width };
    x += width;
    return part;
  });

  const spoken = segments.map((s) => `${s.label} ${formatMoney(s.value)} (${Math.round((s.value / total) * 100)}%)`).join(', ');

  return (
    <div className="split">
      <svg className="split__svg" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label={`${label}: ${spoken}`}>
        {parts.filter((p) => p.width > 0).map((p) => (
          <rect key={p.key} className={`split__seg split__seg--${p.key}`} x={p.x} y="0" width={p.width} height="10" />
        ))}
      </svg>

      <ul className="split__legend">
        {segments.map((s) => (
          <li key={s.key} className="split__item">
            <span className={`split__swatch split__swatch--${s.key}`} aria-hidden="true" />
            <span className="split__label">{s.label}</span>
            <span className="split__value">
              <Amount value={s.value} />
            </span>
            <span className="split__pct">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
