//-----------------------------------------------------------
//Tabs.jsx
//-----------------------------------------------------------

import { useRef } from 'react';

// ----------------------------------------------------------------//
// Tabs switch between views of the same data (underlined, with a count tag).
// options: [{ value, label, count }]
export function Tabs({ label, options, value, onChange, idPrefix = 'tab' })
{
  const refs = useRef([]);

  function onKeyDown(e, index)
  {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;

    if (!delta)
      return;

    e.preventDefault();
    const next = (index + delta + options.length) % options.length;
    refs.current[next]?.focus();
    onChange(options[next].value);
  }

  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map((opt, i) =>
      {
        const selected = opt.value === value;

        return (
          <button
            key={opt.value}
            ref={(el) =>
            {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-${opt.value}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="tab"
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {opt.label}
            {opt.count !== undefined ? <span className="count-tag">{opt.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}



// ----------------------------------------------------------------//
// Chips filter a list in place ("All · 6", "Upcoming · 3").
export function ChipFilter({ label, options, value, onChange, size })
{
  return (
    <div className="chip-row" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`chip ${size === 'sm' ? 'chip--sm' : ''}`}
          aria-pressed={opt.value === value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
          {opt.count !== undefined ? ` · ${opt.count}` : ''}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
