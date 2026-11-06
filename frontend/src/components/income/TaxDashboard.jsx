//-----------------------------------------------------------
//TaxDashboard.jsx
//-----------------------------------------------------------

import { bookingsApi } from '../../api';
import { useApi } from '../../hooks/useApi';
import { formatMoney, pluralise } from '../../utils/format';
import { currentTaxMonth, formatPercent, moneySplit } from '../../utils/income';
import { Amount } from '../ui/Amount';
import { LoadingBlock } from '../ui/States';
import { MonthlyBars } from './MonthlyBars';
import { SplitBar } from './SplitBar';

// ----------------------------------------------------------------//
// One headline figure: a label, an amount, and a short note under it.
function TaxStat({ label, value, children })
{
  return (
    <div className="stat tax__stat">
      <p className="stat__label">{label}</p>
      <p className="stat__value">
        <Amount value={value} />
      </p>
      {children ? <p className="stat__note">{children}</p> : null}
    </div>
  );
}



// ----------------------------------------------------------------//
// Shown when the estimate could not be loaded. It stays small so the bookings below are still usable.
function TaxError({ error, onRetry })
{
  const reference = error?.requestId || (error?.isNetworkError ? 'ERR-OFFLINE' : 'ERR-UNKNOWN');

  return (
    <div className="state tax__error" role="alert">
      <h3 className="state__title">We couldn’t load your tax estimate</h3>
      <p className="state__text">
        {error?.isNetworkError ? 'We couldn’t reach the server. Check your connection, then try again.' : 'This is on our side, not yours. Try again in a moment.'}
        {!error?.isNetworkError ? <> Reference: <span className="code-chip">{reference}</span></> : null}
      </p>
      <div className="state__actions">
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// The freelancer's income and tax picture for the South African tax year: what they have earned, what that adds up to over
// the whole year, the tax it is estimated to cost, and how much to put aside each month. It loads by itself, so a problem
// here never hides the bookings table below it.
export function TaxDashboard()
{
  const { data, error, loading, reload } = useApi(() => bookingsApi.incomeTax(), []);

  let body;

  if (loading && !data)
  {
    body = <LoadingBlock label="Loading your tax estimate" />;
  }
  else if (error && !data)
  {
    body = <TaxError error={error} onRetry={reload} />;
  }
  else
  {
    const empty = data.paidBookings === 0;
    const split = moneySplit(data);

    body = (
      <>
        <p className="tax__year">
          {data.taxYearLabel} tax year · day {data.daysElapsed} of {data.daysInYear}
        </p>

        <div className="tax__stats">
          <TaxStat label="Earned so far" value={data.earnedToDate}>
            {empty ? 'No paid bookings yet' : `from ${pluralise(data.paidBookings, 'paid booking')}`}
          </TaxStat>
          <TaxStat label="Projected for the year" value={data.projectedAnnualIncome}>
            if you keep this pace
          </TaxStat>
          <TaxStat label="Estimated tax for the year" value={data.estimatedAnnualTax}>
            {data.belowThreshold
              ? `no tax expected under ${formatMoney(data.taxThreshold)} a year`
              : `${formatPercent(data.effectiveRatePercent)} of your income · next rand taxed at ${data.marginalRatePercent}%`}
          </TaxStat>
          <TaxStat label="Set aside each month" value={data.suggestedMonthlySetAside}>
            <>
              owed so far: <Amount value={data.estimatedTaxToDate} />
            </>
          </TaxStat>
        </div>

        {empty ? (
          <p className="tax__empty">
            Your charts and estimate appear here as soon as a client books one of your gigs. Until then there is nothing to set
            aside.
          </p>
        ) : (
          <div className="tax__panels">
            <section className="tax__panel" aria-labelledby="tax-months-title">
              <h3 id="tax-months-title" className="tax__panel-title">
                Earnings by month
              </h3>
              <MonthlyBars months={data.monthly} currentMonth={currentTaxMonth(data.periodStart, data.daysElapsed)} />
            </section>

            <section className="tax__panel" aria-labelledby="tax-split-title">
              <h3 id="tax-split-title" className="tax__panel-title">
                Where the money goes
              </h3>
              <SplitBar segments={split} total={data.grossBookings} label="Where what clients paid goes" />
            </section>
          </div>
        )}

        <details className="tax__notes">
          <summary>How this is worked out</summary>
          <ul>
            {data.assumptions.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        <p className="tax__disclaimer">{data.disclaimer}</p>
      </>
    );
  }

  return (
    <section className="tax" aria-labelledby="tax-title">
      <div className="section-head income-section-head">
        <h2 id="tax-title" className="section-title">
          Income and tax estimate
        </h2>
      </div>
      {body}
    </section>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
