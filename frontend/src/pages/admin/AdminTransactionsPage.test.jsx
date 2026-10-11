import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { tokenStore } from '../../api';
import { getDb, resetDb } from '../../mocks/db';
import { loginAs, renderApp } from '../../test/renderApp';
import { formatMoney } from '../../utils/format';
import { feeForCents } from '../../utils/platformFee';

// toHaveTextContent collapses the non-breaking spaces in "R 2 400" to plain spaces, so compare like that.
const shown = (rand) => formatMoney(rand).replace(/\u00a0/g, ' ');

beforeEach(async () => {
  await resetDb();
  await loginAs('admin');
});

afterEach(() => tokenStore.clear());

describe('AdminTransactionsPage', () => {
  it('shows the HustleHub+ cut in total and on every transaction', async () => {
    const paid = (await getDb()).transactions.filter((t) => t.status === 'paid_simulated');
    const cutCents = paid.reduce((sum, t) => sum + feeForCents(t.amount).feeCents, 0);

    const { container } = renderApp('/admin/transactions');
    const cutStat = (await screen.findByText('HustleHub+ cut', { selector: '.stat__label' })).closest('.stat');
    expect(cutStat.querySelector('.stat__value')).toHaveTextContent(shown(cutCents / 100));

    await waitFor(() => expect(container.querySelectorAll('td[data-label="HustleHub+ cut"]').length).toBe(paid.length));
    // Every row shows the rand cut and the rate it was taken at.
    for (const cell of container.querySelectorAll('td[data-label="HustleHub+ cut"]')) {
      expect(cell).toHaveTextContent(/^R\s[\d\s]+\.\d{2}[567]%$/);
    }
  });
});
