//-----------------------------------------------------------
//AuthLayout.jsx
//-----------------------------------------------------------

import { Logo } from '../ui/Logo';

// ----------------------------------------------------------------//
// Split screen: artwork on the left, the form on the right.
export function AuthLayout({ showcase, wide = false, children })
{
  return (
    <div className={`auth ${wide ? 'auth--wide' : ''}`}>
      <aside className="auth__art">{showcase}</aside>
      <main className="auth__main" id="main">
        <div className="auth__form">
          <Logo to="/login" size={60} />
          {children}
        </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
