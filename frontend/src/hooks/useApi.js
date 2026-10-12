//-----------------------------------------------------------
//useApi.js
//-----------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react';

// ----------------------------------------------------------------//
// Runs an API call when the component loads (and again when `deps` change) and tracks its data, error and loading
// state.
export function useApi(fetcher, deps = [])
{
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [nonce, setNonce] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() =>
  {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));

    fetcherRef.current().then(
      (data) => active && setState({ data, error: null, loading: false }),
      (error) => active && setState((s) => ({ data: s.data, error, loading: false })),
    );

    return () =>
    {
      active = false;
    };
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const setData = useCallback((updater) =>
  {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload, setData };
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
