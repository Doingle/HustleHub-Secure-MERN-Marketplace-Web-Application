//-----------------------------------------------------------
//useIdleTimeout.js
//-----------------------------------------------------------

import { useEffect } from 'react';

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'];



// ----------------------------------------------------------------//
// Calls `onIdle` after the given number of minutes without any mouse, keyboard, touch or scroll activity.
export function useIdleTimeout(minutes, onIdle, enabled = true)
{
  useEffect(() =>
  {
    if (!enabled || !minutes)
      return undefined;

    let timer;
    let last = 0;

    const reset = () =>
    {
      const now = Date.now();

      if (now - last < 1000)
        return;

      last = now;
      clearTimeout(timer);
      timer = setTimeout(onIdle, minutes * 60 * 1000);
    };

    reset();
    EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));

    return () =>
    {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [minutes, onIdle, enabled]);
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
