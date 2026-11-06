//-----------------------------------------------------------
//IncomePage.test.jsx
//-----------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { tokenStore } from '../../api';
import { loginAs, renderApp, stubApi } from '../../test/renderApp';

const MONTHS = ['2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'];

// ----------------------------------------------------------------//
// What GET /bookings/income/tax answers on 6 November 2026 (every amount in cents, exactly as the server sends it): R187 410 earned
// from three bookings, R272 528.49 projected for the year, R33 429.41 of tax.
const TAX = {
  taxYear: 2027,
  taxYearLabel: '2026/27',
  ratesFromTaxYear: 2027,
  currency: 'ZAR',
  periodStart: '2026-02-28T22:00:00.000Z',
  periodEnd: '2027-02-28T22:00:00.000Z',
  daysElapsed: 251,
  daysInYear: 365,
  paidBookings: 3,
  grossBookings: 20150000,
  platformCut: 1409000,
  earnedToDate: 18741000,
  projectedAnnualIncome: 27252849,
  estimatedAnnualTax: 3342941,
  estimatedTaxToDate: 2298844,
  suggestedMonthlySetAside: 278578,
  effectiveRatePercent: 12.27,
  marginalRatePercent: 26,
  rebate: 1782000,
  taxThreshold: 9900000,
  belowThreshold: false,
  monthly: MONTHS.map((month) => ({ month, earned: month === '2026-11' ? 18741000 : 0 })),
  assumptions: ['Taxable income is what the freelancer receives, after the HustleHub+ cut.', 'The rest of the year is projected from the days that have passed.', 'Individual rates for a taxpayer under 65.'],
  disclaimer: 'An estimate to help you set money aside, not tax advice. Check the amount with SARS or a tax practitioner.',
};

const NO_INCOME = {
  ...TAX,
  paidBookings: 0,
  grossBookings: 0,
  platformCut: 0,
  earnedToDate: 0,
  projectedAnnualIncome: 0,
  estimatedAnnualTax: 0,
  estimatedTaxToDate: 0,
  suggestedMonthlySetAside: 0,
  effectiveRatePercent: 0,
  marginalRatePercent: 0,
  belowThreshold: true,
  monthly: MONTHS.map((month) => ({ month, earned: 0 })),
};

// What GET /bookings/received answers for a freelancer with no bookings listed.
const RECEIVED = { bookings: [], summary: { currency: 'ZAR', totalGross: 0, totalPlatformCut: 0, totalEarned: 0, monthEarned: 0, paidCount: 0, monthLabel: 'November 2026' } };

let calls;
const stat = (label) => screen.getByText(label).closest('.stat');



// ----------------------------------------------------------------//
// Before each test: sign in as a freelancer. After: put the real fetch back and sign out.
beforeEach(() =>
{
  loginAs('freelancer');
});

afterEach(() =>
{
  vi.unstubAllGlobals();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the income and tax estimate on the freelancer's Income page.
describe('IncomePage income and tax estimate', () =>
{
  it('shows the year, the headline amounts in rand (the server sends cents) and the tax', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': TAX });
    renderApp('/freelancer/income');

    expect(await screen.findByRole('heading', { name: 'Income and tax estimate' })).toBeInTheDocument();
    expect(await screen.findByText('2026/27 tax year · day 251 of 365')).toBeInTheDocument();

    expect(stat('Earned so far')).toHaveTextContent('R 187 410');
    expect(stat('Earned so far')).toHaveTextContent('from 3 paid bookings');
    expect(stat('Projected for the year')).toHaveTextContent('R 272 528.49');
    expect(stat('Estimated tax for the year')).toHaveTextContent('R 33 429.41');
    expect(stat('Estimated tax for the year')).toHaveTextContent('12.27% of your income · next rand taxed at 26%');
    expect(stat('Set aside each month')).toHaveTextContent('R 2 785.78');
    expect(stat('Set aside each month')).toHaveTextContent('owed so far: R 22 988.44');
  });

  it('asks the server with the signed-in token', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': TAX });
    renderApp('/freelancer/income');
    await screen.findByText('2026/27 tax year · day 251 of 365');

    const call = calls.find((c) => c.path === '/bookings/income/tax');
    expect(call.method).toBe('GET');
    expect(call.authorization).toMatch(/^Bearer /);
  });

  it('draws the twelve months with the current month marked, and a table of the same numbers', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': TAX });
    const { container } = renderApp('/freelancer/income');

    const chart = await screen.findByRole('img', { name: 'Earnings by month' });
    expect(chart).toHaveAccessibleDescription(/R\s187\s410 earned over the tax year.*highest month is Nov/);
    expect(container.querySelectorAll('.bars__month')).toHaveLength(12);
    expect(container.querySelector('.bars__bar--current')).not.toBeNull();

    const table = screen.getByRole('table', { name: 'Earnings by month' });
    expect(within(table).getByRole('row', { name: /2026-11/ })).toHaveTextContent('R 187 410');
  });

  it('shows where the money goes: the fee, the tax to set aside and what is kept', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': TAX });
    renderApp('/freelancer/income');

    const bar = await screen.findByRole('img', { name: /Where what clients paid goes/ });
    expect(bar).toBeInTheDocument();

    const legend = screen.getByRole('heading', { name: 'Where the money goes' }).closest('section');
    const items = within(legend).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('HustleHub+ fee');
    expect(items[0]).toHaveTextContent('R 14 090');
    expect(items[0]).toHaveTextContent('7%');
    expect(items[1]).toHaveTextContent('R 22 988.44');
    expect(items[1]).toHaveTextContent('11%');
    expect(items[2]).toHaveTextContent('R 164 421.56');
    expect(items[2]).toHaveTextContent('82%');
  });

  it('always shows that it is an estimate, and explains the assumptions', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': TAX });
    renderApp('/freelancer/income');

    expect(await screen.findByText(/not tax advice/)).toBeVisible();
    expect(screen.getByText('How this is worked out')).toBeInTheDocument();
    expect(screen.getByText('Individual rates for a taxpayer under 65.')).toBeInTheDocument();
  });

  it('says no tax is expected when the projected year is under the threshold', async () =>
  {
    const small = { ...TAX, earnedToDate: 500000, projectedAnnualIncome: 2500000, estimatedAnnualTax: 0, estimatedTaxToDate: 0, suggestedMonthlySetAside: 0, effectiveRatePercent: 0, marginalRatePercent: 0, belowThreshold: true };
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': small });
    renderApp('/freelancer/income');

    await screen.findByText('2026/27 tax year · day 251 of 365');
    expect(stat('Estimated tax for the year')).toHaveTextContent('R 0');
    expect(stat('Estimated tax for the year')).toHaveTextContent('no tax expected under R 99 000 a year');
    expect(stat('Estimated tax for the year')).not.toHaveTextContent('next rand taxed');
  });

  it('shows friendly zeros and no charts before the first paid booking', async () =>
  {
    calls = stubApi({ 'GET /bookings/received': RECEIVED, 'GET /bookings/income/tax': NO_INCOME });
    renderApp('/freelancer/income');

    expect(await screen.findByText(/appear here as soon as a client books one of your gigs/)).toBeInTheDocument();
    expect(stat('Earned so far')).toHaveTextContent('R 0');
    expect(stat('Earned so far')).toHaveTextContent('No paid bookings yet');
    expect(screen.queryByRole('img', { name: 'Earnings by month' })).not.toBeInTheDocument();
  });

  it('keeps the bookings table working when the estimate cannot be loaded, and lets the user retry', async () =>
  {
    let tries = 0;
    calls = stubApi({
      'GET /bookings/received': RECEIVED,
      'GET /bookings/income/tax': () => (++tries === 1 ? [500, { error: 'Something went wrong. Please try again later.', requestId: 'ab12cd34' }] : TAX),
    });
    const { user } = renderApp('/freelancer/income');

    // The estimate failed, with a reference the user can quote, but the page around it is fine.
    expect(await screen.findByText('We couldn’t load your tax estimate')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Bookings received' })).toBeInTheDocument();
    expect(screen.queryByText(/Earned so far/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('2026/27 tax year · day 251 of 365')).toBeInTheDocument();
    expect(stat('Estimated tax for the year')).toHaveTextContent('R 33 429.41');
    expect(tries).toBe(2);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
