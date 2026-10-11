import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { ApiError, currencyApi, tokenStore } from '../../api';
import { resetDb } from '../../mocks/db';
import { loginAs, renderApp } from '../../test/renderApp';

const firstPriceTag = (container) => container.querySelector('.gig-card .price-tag');

async function openCurrencyDialog(user, container) {
  await user.click(container.querySelector('.user-pill'));
  await user.click(screen.getByRole('menuitem', { name: /Currency/ }));
  return screen.findByRole('dialog', { name: 'Display currency' });
}

/** Saves a preference through the API (like another device would) before the app renders. */
async function preferCurrency(code) {
  await currencyApi.setPreference(code);
  tokenStore.updateUser({ ...tokenStore.getUser(), preferredCurrency: code });
}

beforeEach(async () => {
  await resetDb();
  await loginAs('client');
});

afterEach(() => {
  vi.restoreAllMocks();
  tokenStore.clear();
});

describe('Display currency', () => {
  it('searches, picks and saves a currency, then shows converted gig prices', async () => {
    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');
    expect(firstPriceTag(container)).toHaveTextContent(/^From R/);

    const dialog = await openCurrencyDialog(user, container);
    expect(within(dialog).getByText('Base currency: South African rand')).toBeInTheDocument();
    expect(within(dialog).getByText('Prices are shown in rand, exactly as they are charged.')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Show prices in/ }));
    await user.type(within(dialog).getByRole('combobox', { name: 'Search currency or code' }), 'dollar');
    const options = within(within(dialog).getByRole('listbox')).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toContain('USDUS dollar');
    expect(options.map((o) => o.textContent)).not.toContain('EUREuro');

    await user.click(within(dialog).getByRole('option', { name: /US dollar/ }));
    expect(within(dialog).queryByRole('listbox')).not.toBeInTheDocument();
    expect(within(dialog).getByText(/^R\s1 = \$0\.0550$/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Converted prices are approximate/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Save choice' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Display currency' })).not.toBeInTheDocument());
    expect(firstPriceTag(container)).toHaveTextContent(/^From ≈ \$/);
    expect(tokenStore.getUser().preferredCurrency).toBe('USD');
  });

  it('works from the keyboard, and Escape closes only the list', async () => {
    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');
    const dialog = await openCurrencyDialog(user, container);

    within(dialog).getByRole('button', { name: /Show prices in/ }).focus();
    await user.keyboard('{ArrowDown}');
    const search = within(dialog).getByRole('combobox', { name: 'Search currency or code' });
    expect(search).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(within(dialog).queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Display currency' })).toBeInTheDocument();

    await user.keyboard('{ArrowDown}');
    await user.type(within(dialog).getByRole('combobox'), 'gbp');
    await user.keyboard('{Enter}');
    expect(within(dialog).getByRole('button', { name: /Show prices in/ })).toHaveTextContent('GBPBritish pound');
  });

  it('keeps the booking charge in rand and shows the conversion beside it', async () => {
    await preferCurrency('EUR');
    const { user } = renderApp('/explore?gig=gig_logo');
    await user.click(await screen.findByRole('button', { name: 'Book this gig' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm your booking' });
    expect(within(dialog).getByText(/^R\s2\s400$/)).toBeInTheDocument();
    expect(within(dialog).getByText(/≈ €113\.28 at today's rate · charged in rand/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Confirm booking · R\s2\s400/ })).toBeInTheDocument();
  });

  it('falls back to rand when exchange rates are unavailable', async () => {
    vi.spyOn(currencyApi, 'rates').mockRejectedValue(new ApiError({ status: 503, message: 'Exchange rates are unavailable' }));
    await preferCurrency('USD');

    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');
    expect(firstPriceTag(container)).toHaveTextContent(/^From R/);

    const dialog = await openCurrencyDialog(user, container);
    expect(within(dialog).getByText(/Exchange rates aren't available right now/)).toBeInTheDocument();
  });

  it('shows an error and keeps the dialog open when saving fails', async () => {
    vi.spyOn(currencyApi, 'setPreference').mockRejectedValue(new ApiError({ status: 429, message: 'Too many currency changes' }));

    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');
    const dialog = await openCurrencyDialog(user, container);

    await user.click(within(dialog).getByRole('button', { name: /Show prices in/ }));
    await user.click(within(dialog).getByRole('option', { name: /Euro/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Save choice' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/changed currency a lot/);
    expect(firstPriceTag(container)).toHaveTextContent(/^From R/);
    expect(tokenStore.getUser().preferredCurrency).toBe('ZAR');
  });
});