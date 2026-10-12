//-----------------------------------------------------------
//AppLayout.jsx
//-----------------------------------------------------------

import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';

// ----------------------------------------------------------------//
// The idle timeout runs in RequireAuth (Guards.jsx) so it also covers the gig editor.
export function AppLayout()
{
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AppHeader />
      <main id="main" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
