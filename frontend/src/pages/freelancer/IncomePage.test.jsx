import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { tokenStore } from '../../api';
import { getDb, resetDb } from '../../mocks/db';
import { loginAs, renderApp } from '../../test/renderApp';
import { formatMoney } from '../../utils/format';
import { feeForCents } from '../../utils/platformFee';

// toHaveTextContent collapses the non-breaking spaces in "R 2 400" to plain spaces, so compare like that.
const shown = (rand) => formatMoney(rand).replace(/\u00a0/g, ' ');

beforeEach(async () => {
  await resetDb();
  await loginAs('freelancer');
});

afterEach(() => tokenStore.clear());

describe('IncomePage earnings', () => {
  it('shows totals and each booking after the HustleHub+ fee', async () => {
    const me = tokenStore.getUser();
    const counted = (await getDb()).bookings.filter((b) => b.freelancerId === me.id && b.status !== 'cancelled');
    const netCents = counted.reduce((sum, b) => sum + feeForCents(b.price).earningsCents, 0);
    const grossCents = counted.reduce((sum, b) => sum + b.price, 0);

    const { container } = renderApp('/freelancer/income');
    const total = (await screen.findByText('Total earned')).closest('.stat').querySelector('.stat__value');
    expect(total).toHaveTextContent(shown(netCents / 100));
    expect(total).not.toHaveTextContent(shown(grossCents / 100));

    // The newest booking is a R2 400 Standard package: 6% fee, so R2 256 reaches the freelancer.
    expect(container.querySelector('td[data-label="Earnings"]')).toHaveTextContent(/^R\s2\s256$/);
  });

  it('breaks the fee down on the freelancer’s receipt', async () => {
    const { user } = renderApp('/freelancer/income');
    await user.click(await screen.findByRole('button', { name: /^Open receipt for transaction TXN-K8D3F2$/ }));

    const receipt = await screen.findByRole('dialog', { name: 'Receipt' });
    expect(within(receipt).getByText('Client paid').nextSibling).toHaveTextContent(/^R\s2\s400\.00$/);
    expect(within(receipt).getByText('HustleHub+ fee (6%)').nextSibling).toHaveTextContent(/^− R\s144\.00$/);
    expect(within(receipt).getByText('You receive').nextSibling).toHaveTextContent(/^R\s2\s256\.00$/);
  });
});
