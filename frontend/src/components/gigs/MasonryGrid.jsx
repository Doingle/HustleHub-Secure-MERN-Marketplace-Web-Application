//-----------------------------------------------------------
//MasonryGrid.jsx
//-----------------------------------------------------------

import { useLayoutEffect, useRef, useState } from 'react';

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Rough height of a feed card (in column widths), used to balance columns.
export const estimateGigCardHeight = (gig, compact = false) => 1 / (gig.coverRatio || 0.8) + (compact ? 0.28 : 0.42);



// ----------------------------------------------------------------//
// Splits the items into columns of roughly equal height, keeping them in order.
function partition(items, columns, estimate)
{
  const heights = items.map(estimate);
  const total = heights.reduce((a, b) => a + b, 0);
  const result = [];
  let current = [];
  let acc = 0;
  let consumed = 0;

  items.forEach((item, i) =>
  {
    const remainingCols = columns - result.length;
    const target = (total - consumed) / remainingCols;
    const h = heights[i];
    const itemsLeft = items.length - i;
    const mustBreak = current.length > 0 && itemsLeft < remainingCols;
    const shouldBreak = current.length > 0 && remainingCols > 1 && acc + h / 2 > target;

    if (mustBreak || shouldBreak)
    {
      result.push(current);
      consumed += acc;
      current = [];
      acc = 0;
    }

    current.push(item);
    acc += h;
  });

  if (current.length)
    result.push(current);

  while (result.length < columns)
    result.push([]);

  return result;
}



// ----------------------------------------------------------------//
// Staggered grid: works out how many columns fit the width and balances the items across them.
export function MasonryGrid({ items, renderItem, estimateHeight, minColumnWidth = 210, maxColumns = 4, minColumns = 2, className = '' })
{
  const ref = useRef(null);
  const [columns, setColumns] = useState(maxColumns);

  useLayoutEffect(() =>
  {
    const el = ref.current;

    if (!el || typeof ResizeObserver === 'undefined')
      return undefined;

    const gap = parseFloat(getComputedStyle(el).columnGap) || 20;

    const measure = () =>
    {
      const width = el.clientWidth;
      setColumns(clamp(Math.floor((width + gap) / (minColumnWidth + gap)), minColumns, maxColumns));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minColumnWidth, maxColumns, minColumns]);

  const cols = partition(items, columns, estimateHeight || (() => 1));

  return (
    <div ref={ref} className={`masonry ${className}`} style={{ '--masonry-cols': columns }}>
      {cols.map((col, i) => (
        <div key={i} className="masonry__col">
          {col.map(renderItem)}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
