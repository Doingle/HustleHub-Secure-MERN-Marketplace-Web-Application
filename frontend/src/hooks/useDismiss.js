//-----------------------------------------------------------
//useDismiss.js
//-----------------------------------------------------------

import { useEffect } from 'react';

// ----------------------------------------------------------------//
// Closes a popover when the user clicks outside it or presses Escape.
export function useDismiss(ref, open, onClose)
{
  useEffect(() =>
  {
    if (!open)
      return undefined;

    const onPointer = (e) =>
    {
      if (ref.current && !ref.current.contains(e.target))
        onClose();
    };

    const onKey = (e) =>
    {
      if (e.key === 'Escape')
        onClose();
    };

    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);

    return () =>
    {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, open, onClose]);
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
