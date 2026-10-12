//-----------------------------------------------------------
//CurrencyModal.jsx
//-----------------------------------------------------------

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, CircleAlert, Search, TriangleAlert } from 'lucide-react';
import { BASE_CURRENCY, CURRENCIES, getCurrency } from '../../constants/currencies';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { useDismiss } from '../../hooks/useDismiss';
import { formatRate, formatUpdatedAt, isValidRate } from '../../utils/currency';
import { formatMoney } from '../../utils/format';
import { Modal, ModalClose } from '../ui/Modal';

const SEARCH_MAX = 40;



// ----------------------------------------------------------------//
// True when a currency's code or name contains the search text.
function matches(currency, query)
{
  const q = query.trim().toLowerCase();
  return !q || currency.code.toLowerCase().includes(q) || currency.name.toLowerCase().includes(q);
}



// ----------------------------------------------------------------//
// Select-only combobox with a search box, keyboard support and a scrolling list.
function CurrencyPicker({ labelId, value, onChange })
{
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const triggerId = useId();
  const listId = useId();
  const optionId = (code) => `${listId}-${code}`;

  const options = useMemo(() => CURRENCIES.filter((c) => matches(c, query)), [query]);
  const selected = getCurrency(value) || getCurrency(BASE_CURRENCY);

  const close = useCallback((refocus = false) =>
  {
    setOpen(false);
    setQuery('');

    if (refocus === true)
         triggerRef.current?.focus();
  }, []);

  useDismiss(ref, open, close);

  useEffect(() =>
  {
    if (open)
        listRef.current?.querySelector('[data-active]')?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, options]);

  function openList()
  {
    setActive(Math.max(0, CURRENCIES.findIndex((c) => c.code === value)));
    setOpen(true);
  }

  function choose(code)
  {
    onChange(code);
    close(true);
  }

  function onSearchKeyDown(e)
  {
    if (e.key === 'ArrowDown')
    {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, options.length - 1));
    }
    else if (e.key === 'ArrowUp')
    {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    }
    else if (e.key === 'Enter')
    {
      e.preventDefault();

      if (options[active])
        choose(options[active].code);
    }
    else if (e.key === 'Escape')
    {
      // Close just the list, not the whole dialog.
      e.preventDefault();
      e.stopPropagation();
      close(true);
    }
    else if (e.key === 'Tab')
    {
      close();
    }
  }

  return (
    <div className="currency-picker" ref={ref}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="currency-picker__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${triggerId}`}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) =>
        {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))
          {
            e.preventDefault();
            openList();
          }
        }}
      >
        <span className="currency-code">{selected.code}</span>
        <span className="currency-picker__name truncate">{selected.name}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>

      {open ? (
        <div className="currency-picker__pop">
          <div className="search currency-picker__search">
            <Search size={18} className="search__icon" aria-hidden="true" />
            <input
              type="text"
              className="search__input"
              role="combobox"
              aria-label="Search currency or code"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={options[active] ? optionId(options[active].code) : undefined}
              placeholder="Search currency or code"
              value={query}
              maxLength={SEARCH_MAX}
              autoComplete="off"
              spellCheck={false}
              autoFocus
              onChange={(e) =>
              {
                setQuery(e.target.value.slice(0, SEARCH_MAX));
                setActive(0);
              }}
              onKeyDown={onSearchKeyDown}
            />
          </div>
          {options.length ? (
            <ul ref={listRef} id={listId} role="listbox" aria-label="Currencies" className="currency-list">
              {options.map((c, i) => (
                <li
                  key={c.code}
                  id={optionId(c.code)}
                  role="option"
                  aria-selected={c.code === value}
                  data-active={i === active ? '' : undefined}
                  className={`currency-option${i === active ? ' is-active' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(c.code)}
                >
                  <span className="currency-option__code">{c.code}</span>
                  <span className="currency-option__name">{c.name}</span>
                  {c.code === value ? <Check size={17} strokeWidth={2.4} className="currency-option__check" aria-hidden="true" /> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="caption currency-list__empty" role="status">
              No currency matches “{query.trim()}”.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}



// ----------------------------------------------------------------//
// The note under the picker: today's rate for the chosen currency, or why prices are staying in rand.
function RateSummary({ code, rate, status, updatedAt, source, stale })
{
  if (code === BASE_CURRENCY)
  {
    return <p className="caption">Prices are shown in rand, exactly as they are charged.</p>;
  }

  if (status === 'idle' || status === 'loading')
  {
    return <p className="caption">Loading exchange rates…</p>;
  }

  if (status === 'unavailable' || !isValidRate(rate))
  {
    return (
      <div className="alert alert--warning">
        <TriangleAlert size={17} aria-hidden="true" />
        <p>
          Exchange rates aren&apos;t available right now, so prices stay in rand. You can still save {code} and
          converted prices will show once rates are back.
        </p>
      </div>
    );
  }

  const updated = formatUpdatedAt(updatedAt);

  return (
    <>
      <p className="caption">Exchange rate</p>
      <p className="currency-rate">
        {formatMoney(1)} = {formatRate(rate, code)}
      </p>
      <p className="caption currency-rate__note">
        Rates from {source || 'our rate provider'}
        {updated ? ` · updated ${updated}` : ''}. Converted prices are approximate.
      </p>
      {stale ? (
        <p className="caption currency-rate__note">The rate service isn&apos;t responding, so these rates may be out of date.</p>
      ) : null}
    </>
  );
}



// ----------------------------------------------------------------//
// Dialog for choosing the currency that prices are displayed in.
export function CurrencyModal({ onClose })
{
  const titleId = useId();
  const labelId = useId();
  const toast = useToast();
  const { currency, rates, status, updatedAt, source, stale, saveCurrency } = useCurrency();
  const [selected, setSelected] = useState(currency);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const base = getCurrency(BASE_CURRENCY);
  const choice = getCurrency(selected) || base;
  const rate = rates?.[choice.code];

  async function onSave()
  {
    if (saving)
        return;

    if (choice.code === currency)
    {
      onClose();
      return;
    }

    setSaving(true);
    setError('');

    try
    {
      await saveCurrency(choice.code);
      const showing = choice.code === BASE_CURRENCY || isValidRate(rate);

      toast.show(
        showing
          ? `Prices are now shown in ${choice.code}.`
          : `Saved. Prices will show in ${choice.code} once exchange rates are available.`,
        { tone: 'success' },
      );

      onClose();
    }
    catch (err)
    {
      setError(err.status === 429 ? "You've changed currency a lot in a short time. Wait a few minutes, then try again." : err.message,);

      setSaving(false);
    }
  }

  return (
    <Modal onClose={saving ? undefined : onClose} labelledBy={titleId} size="sm" dismissible={!saving} className="currency-modal">
      <div className="modal__head">
        <h2 id={titleId} className="modal__title">
          Display currency
        </h2>
        <ModalClose onClick={saving ? undefined : onClose} />
      </div>

      <div className="currency-base">
        <span className="currency-base__code" aria-hidden="true">
          {base.code}
        </span>
        <div>
          <p className="card-title">Base currency: {base.name}</p>
          <p className="caption">All gigs are priced and charged in rand.</p>
        </div>
      </div>

      <div className="field currency-modal__field">
        <span id={labelId} className="field-label">
          Show prices in
        </span>
        <CurrencyPicker
          labelId={labelId}
          value={choice.code}
          onChange={(code) =>
          {
            setSelected(code);
            setError('');
          }}
        />
      </div>

      <hr className="divider currency-modal__divider" />
      <div aria-live="polite">
        <RateSummary code={choice.code} rate={rate} status={status} updatedAt={updatedAt} source={source} stale={stale} />
      </div>

      {error ? (
        <div className="alert alert--danger currency-modal__error" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="btn btn--primary" onClick={onSave} disabled={saving}>
          {saving ? <span className="spinner" aria-hidden="true" /> : null}
          Save choice
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
