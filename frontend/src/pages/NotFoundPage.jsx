//-----------------------------------------------------------
//NotFoundPage.jsx
//-----------------------------------------------------------

import { Link } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';

// ----------------------------------------------------------------//
// Shown for an address that doesn't match any page (404).
export default function NotFoundPage()
{
  const { user } = useAuth();

  return (
    <div className="state-page">
      <div className="state-card">
        <div className="state">
          <h1 className="state__title">We can’t find that page</h1>
          <p className="state__text">The link may be broken, or the page may have moved.</p>
          <div className="state__actions">
            <Link to={user ? homeFor(user) : '/login'} className="btn btn--secondary">
              {user ? 'Go to your home page' : 'Go to log in'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
