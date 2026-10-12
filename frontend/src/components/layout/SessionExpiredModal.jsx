//-----------------------------------------------------------
//SessionExpiredModal.jsx
//-----------------------------------------------------------

import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../ui/Modal';

// ----------------------------------------------------------------//
// SESSION EXPIRED (401) — shown over whatever page you were on.
export function SessionExpiredModal()
{
  const { sessionExpired, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!sessionExpired)
    return null;

  function logInAgain()
  {
    const next = encodeURIComponent(location.pathname + location.search);
    logout({ keepPlace: true });
    navigate(`/login?next=${next}`, { replace: true });
  }

  return (
    <Modal labelledBy="session-title" describedBy="session-text" dismissible={false} size="sm" className="session-modal">
      <h2 id="session-title" className="modal__title">
        Your session has ended
      </h2>
      <p id="session-text" className="modal__desc">
        You were logged out after a period of inactivity. Log in again to continue where you left off.
      </p>
      <button type="button" className="btn btn--primary btn--block session-modal__btn" onClick={logInAgain} data-autofocus>
        Log in again
      </button>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
