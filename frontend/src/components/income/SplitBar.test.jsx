//-----------------------------------------------------------
//SplitBar.test.jsx
//-----------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { SplitBar } from './SplitBar';

const SEGMENTS = [
  { key: 'fee', label: 'HustleHub+ fee', value: 100 },
  { key: 'tax', label: 'Estimated tax to set aside', value: 300 },
  { key: 'keep', label: 'Yours to keep', value: 600 },
];

// ----------------------------------------------------------------//
// Tests the "where the money goes" bar: part sizes, the legend and the spoken summary.
describe('SplitBar', () =>
{
  it('sizes each part by its share of the total', () =>
  {
    const { container } = render(<SplitBar segments={SEGMENTS} total={1000} label="Where it goes" />);

    const rects = [...container.querySelectorAll('.split__seg')];
    expect(rects.map((r) => Number(r.getAttribute('width')))).toEqual([10, 30, 60]);
    expect(rects.map((r) => Number(r.getAttribute('x')))).toEqual([0, 10, 40]);
  });

  it('writes every amount and share in the legend, so colour is not the only signal', () =>
  {
    render(<SplitBar segments={SEGMENTS} total={1000} label="Where it goes" />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('HustleHub+ fee');
    expect(items[0]).toHaveTextContent('R 100');
    expect(items[0]).toHaveTextContent('10%');
    expect(items[2]).toHaveTextContent('Yours to keep');
    expect(items[2]).toHaveTextContent('R 600');
    expect(items[2]).toHaveTextContent('60%');
  });

  it('describes the whole bar to a screen reader', () =>
  {
    render(<SplitBar segments={SEGMENTS} total={1000} label="Where it goes" />);

    const bar = screen.getByRole('img');
    // formatMoney puts a non-breaking space after the R, which \s matches
    expect(bar).toHaveAccessibleName(/Where it goes: HustleHub\+ fee R\s100 \(10%\), Estimated tax to set aside R\s300 \(30%\), Yours to keep R\s600 \(60%\)/);
  });

  it('leaves out a part that is zero but still lists it', () =>
  {
    const parts = [{ key: 'fee', label: 'Fee', value: 0 }, { key: 'keep', label: 'Kept', value: 500 }];
    const { container } = render(<SplitBar segments={parts} total={500} label="Split" />);

    expect(container.querySelectorAll('.split__seg')).toHaveLength(1);
    expect(within(screen.getAllByRole('listitem')[0]).getByText('0%')).toBeInTheDocument();
  });

  it('draws nothing when there is nothing to split', () =>
  {
    const { container } = render(<SplitBar segments={SEGMENTS} total={0} label="Split" />);

    expect(container).toBeEmptyDOMElement();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
