//-----------------------------------------------------------
//ToastContext.jsx
//-----------------------------------------------------------

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = { info: Info, success: CircleCheck, error: CircleAlert };



// ----------------------------------------------------------------//
// Shows short pop-up messages (toasts) and gives the app show() and dismiss().
export function ToastProvider({ children })
{
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) =>
  {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message, { tone = 'info', duration = 5000 } = {}) =>
    {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, tone }]);

      if (duration)
        setTimeout(() => dismiss(id), duration);

      return id;
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) =>
        {
          const Icon = ICONS[t.tone] || Info;

          return (
            <div key={t.id} className="toast">
              <Icon size={18} aria-hidden="true" />
              <p className="toast__text">{t.message}</p>
              <button type="button" className="toast__close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}



// ----------------------------------------------------------------//
// Gives a component the toast actions. Must be used inside <ToastProvider>.
export function useToast()
{
  const ctx = useContext(ToastContext);

  if (!ctx)
    throw new Error('useToast must be used inside <ToastProvider>');

  return ctx;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
