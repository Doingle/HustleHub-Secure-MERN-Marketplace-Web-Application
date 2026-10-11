import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Globe, LogOut, RotateCcw, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { useDismiss } from '../../hooks/useDismiss';
import { config } from '../../config';
import { Avatar } from '../ui/Avatar';
import { CurrencyModal } from './CurrencyModal';
import { TwoFactorModal } from './TwoFactorModal';

const ROLE_LABEL = { client: 'Client', freelancer: 'Freelancer', admin: 'Admin' };

export function UserMenu() {
  const { user, logout } = useAuth();
  const { currency, status: ratesStatus, reloadRates } = useCurrency();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const ref = useRef(null);
  const pillRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  async function resetDemo() 
  {
    const { resetDb } = await import('../../mocks/db');

    await resetDb();
    close();
    
    toast.show('Demo data reset. Log in again to start fresh.', { tone: 'success' });
    logout();
    navigate('/login');
  }

  function openCurrency() 
  {
    close();
    // Rates failed earlier (provider down, offline): try again now the user is looking.
    if (ratesStatus === 'unavailable') 
      reloadRates();

    setCurrencyOpen(true);
  }

  return (
    <div className="menu-anchor" ref={ref}>
      <button
        ref={pillRef}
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
          <button type="button" role="menuitem" className="menu-item" onClick={openCurrency}>
            <Globe size={18} aria-hidden="true" />
            Currency
            <span className="menu-item__meta">{currency}</span>
          </button>
          {config.useMocks ? null : (
            <button
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                close();
                setTwoFactorOpen(true);
              }}
            >
              <ShieldCheck size={18} aria-hidden="true" />
              Two factor
            </button>
          )}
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

      {currencyOpen ? (
        <CurrencyModal
          onClose={() => {
            setCurrencyOpen(false);
            pillRef.current?.focus();
          }}
        />
      ) : null}

      {twoFactorOpen ? (
        <TwoFactorModal
          onClose={() => {
            setTwoFactorOpen(false);
            pillRef.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}