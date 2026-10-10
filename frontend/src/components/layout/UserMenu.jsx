import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, RotateCcw, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDismiss } from '../../hooks/useDismiss';
import { config } from '../../config';
import { Avatar } from '../ui/Avatar';

const ROLE_LABEL = { client: 'Client', freelancer: 'Freelancer', admin: 'Admin' };

export function UserMenu() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  async function resetDemo() {
    const { resetDb } = await import('../../mocks/db');
    await resetDb();
    close();
    toast.show('Demo data reset. Log in again to start fresh.', { tone: 'success' });
    logout();
    navigate('/login');
  }

  return (
    <div className="menu-anchor" ref={ref}>
      <button
        type="button"
        className="user-pill"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar name={user.displayName} tone={user.tone} size={36} />
        <span className="user-pill__name">{user.displayName}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open ? (
        <div className="popover user-menu" role="menu">
          <div className="user-menu__head">
            <Avatar name={user.displayName} tone={user.tone} size={40} />
            <div className="user-menu__who">
              <p className="card-title truncate">{user.fullName || user.displayName}</p>
              <p className="caption truncate">{user.email}</p>
              <p className="caption">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
          <div className="menu-sep" />
          {user.role === 'freelancer' ? (
            <Link role="menuitem" to={`/freelancers/${user.id}`} className="menu-item" onClick={close}>
              <UserRound size={18} aria-hidden="true" />
              View public profile
            </Link>
          ) : null}
          {config.useMocks ? (
            <button type="button" role="menuitem" className="menu-item" onClick={resetDemo}>
              <RotateCcw size={18} aria-hidden="true" />
              Reset demo data
            </button>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => {
              close();
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}