import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { homeFor, useAuth } from '../../context/AuthContext';
import { Logo } from '../ui/Logo';
import { NAV, CREATE_GIG } from './navigation';
import { NotificationsMenu } from './NotificationsMenu';
import { UserMenu } from './UserMenu';

export function SearchBox({ className = '', id = 'site-search' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const onExplore = location.pathname === '/explore';
  const urlQuery = onExplore ? params.get('q') || '' : '';
  const [value, setValue] = useState(urlQuery);
  const debounce = useRef();

  // Keep the box in sync when the URL changes (e.g. "Clear search").
  useEffect(() => {
    setValue(urlQuery);
  }, [urlQuery]);

  function go(next, replace) {
    const qs = new URLSearchParams(onExplore ? params : undefined);
    if (next.trim()) qs.set('q', next.trim());
    else qs.delete('q');
    qs.delete('gig');
    navigate({ pathname: '/explore', search: qs.toString() ? `?${qs}` : '' }, { replace });
  }

  function onChange(e) {
    const next = e.target.value.slice(0, 80);
    setValue(next);
    if (onExplore) {
      clearTimeout(debounce.current);
      debounce.current = setTimeout(() => go(next, true), 300);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    clearTimeout(debounce.current);
    go(value, false);
  }

  return (
    <form role="search" className={`search ${className}`} onSubmit={onSubmit}>
      <Search size={18} className="search__icon" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        Search gigs, skills or freelancers
      </label>
      <input
        id={id}
        type="search"
        className="search__input"
        placeholder="Search gigs, skills or freelancers"
        value={value}
        onChange={onChange}
        maxLength={80}
        autoComplete="off"
      />
    </form>
  );
}