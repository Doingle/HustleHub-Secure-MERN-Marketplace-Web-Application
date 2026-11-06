//-----------------------------------------------------------
//MonthlyBars.test.jsx
//-----------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MonthlyBars } from './MonthlyBars';

const KEYS = ['2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'];
const year = (earned = {}) => KEYS.map((month) => ({ month, earned: earned[month] ?? 0 }));

// The tallest bar fills the plot height of 190 (250 high, less 28 above and 32 below).
const PLOT = 190;
const heights = (container) => [...container.querySelectorAll('.bars__bar')].map((bar) => Number(bar.getAttribute('height')));

// ----------------------------------------------------------------//
// Tests the monthly earnings chart: bar sizes, labels, the current month, and what a screen reader gets.
describe('MonthlyBars', () =>
{
  it('sizes each bar against the highest month', () =>
  {
    const { container } = render(<MonthlyBars months={year({ '2026-04': 1000, '2026-05': 500, '2026-06': 250 })} />);

    // 190, half of it, and a quarter of it rounded to a whole pixel
    expect(heights(container)).toEqual([PLOT, PLOT / 2, Math.round(PLOT / 4)]);
  });

  it('draws no bar for a month with nothing earned, but still labels all twelve months', () =>
  {
    const { container } = render(<MonthlyBars months={year({ '2026-04': 1000 })} />);

    expect(container.querySelectorAll('.bars__bar')).toHaveLength(1);
    expect(container.querySelectorAll('.bars__month')).toHaveLength(12);
    expect(container.querySelectorAll('.bars__month')[0].textContent).toBe('Mar');
    expect(container.querySelectorAll('.bars__month')[11].textContent).toBe('Feb');
  });

  it('keeps a tiny month visible instead of rounding it away', () =>
  {
    const { container } = render(<MonthlyBars months={year({ '2026-04': 100000, '2026-05': 1 })} />);

    expect(heights(container)[1]).toBe(3);
  });

  it('writes the amount above each bar in short form', () =>
  {
    const { container } = render(<MonthlyBars months={year({ '2026-04': 187410, '2026-05': 540 })} />);

    expect([...container.querySelectorAll('.bars__value')].map((t) => t.textContent)).toEqual(['R 187.4k', 'R 540']);
  });

  it('darkens the month we are in', () =>
  {
    const { container } = render(<MonthlyBars months={year({ '2026-11': 5000 })} currentMonth="2026-11" />);

    expect(container.querySelector('.bars__bar--current')).not.toBeNull();
    expect(container.querySelector('.bars__month--current').textContent).toBe('Nov');
  });

  it('copes with no income at all', () =>
  {
    const { container } = render(<MonthlyBars months={year()} />);

    expect(container.querySelectorAll('.bars__bar')).toHaveLength(0);
    expect(screen.getByRole('img', { name: 'Earnings by month' })).toHaveAccessibleDescription('Nothing earned yet this tax year.');
  });

  it('gives screen readers a title, a description and a table with the same numbers', () =>
  {
    render(<MonthlyBars months={year({ '2026-04': 1200, '2026-05': 800 })} />);

    expect(screen.getByRole('img', { name: 'Earnings by month' })).toHaveAccessibleDescription(/R\s2\s000 earned over the tax year.*highest month is Apr at R\s1\s200/);

    const table = screen.getByRole('table', { name: 'Earnings by month' });
    expect(within(table).getAllByRole('row')).toHaveLength(13); // header and twelve months
    expect(within(table).getByRole('row', { name: /2026-04/ })).toHaveTextContent('R 1 200');
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
