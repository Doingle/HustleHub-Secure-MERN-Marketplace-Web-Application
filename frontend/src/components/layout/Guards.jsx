//-----------------------------------------------------------
//Guards.jsx
//-----------------------------------------------------------

import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { config } from '../../config';
import { homeFor, landingFor, useAuth } from '../../context/AuthContext';
import { useIdleTimeout } from '../../hooks/useIdleTimeout';
import { ForbiddenState } from '../ui/States';

const ROLE_NOUN = { client: 'clients', freelancer: 'freelancers', admin: 'admins' };



// ----------------------------------------------------------------//
// Sends logged-out visitors to /login and brings them back afterwards.
// Also runs the idle timeout, so it covers every logged-in page (including the gig editor).
export function RequireAuth({ children })
{
  const { user, expireSession, sessionExpired, signedOut } = useAuth();
  const location = useLocation();
  useIdleTimeout(config.idleTimeoutMinutes, expireSession, Boolean(user) && !sessionExpired);

  if (!user)
  {
    // After a deliberate log out, don't carry this page over to whoever logs in next.
    if (signedOut)
      return <Navigate to="/login" replace />;

    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return children ?? <Outlet />;
}



// ----------------------------------------------------------------//
// Hides pages from the wrong role. This is only for a sensible UI — the API must
// enforce the same rules, because anyone can call it directly.
export function RequireRole({ roles, children })
{
  const { user } = useAuth();

  if (!roles.includes(user.role))
  {
    const who = roles.map((r) => ROLE_NOUN[r]).join(' and ');

    return (
      <ForbiddenState
        text={`This page is for ${who} only. If you think this is a mistake, contact an admin.`}
        backTo={homeFor(user)}
        backLabel="Go to your home page"
      />
    );
  }

  return children ?? <Outlet />;
}



// ----------------------------------------------------------------//
// /login and /register redirect away if you're already logged in (back to ?next= if it's safe).
export function GuestOnly({ children })
{
  const { user, sessionExpired } = useAuth();
  const [params] = useSearchParams();

  if (user && !sessionExpired)
  {
    return <Navigate to={landingFor(user, params.get('next'))} replace />;
  }

  return children ?? <Outlet />;
}



// ----------------------------------------------------------------//
// Sends "/" to the home page for the logged-in user's role.
export function HomeRedirect()
{
  const { user } = useAuth();
  return <Navigate to={homeFor(user)} replace />;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
