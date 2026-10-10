import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../../api';
import { useDismiss } from '../../hooks/useDismiss';
import { formatRelative } from '../../utils/format';
import { Avatar } from '../ui/Avatar';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const load = useCallback(() => {
    setLoading(true);
    return notificationsApi
      .list()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      await load();
      if (data.unread) notificationsApi.markAllRead().catch(() => {});
    } else {
      setData((d) => ({ unread: 0, notifications: d.notifications.map((n) => ({ ...n, unread: false })) }));
    }
  }

  return (
    <div className="menu-anchor" ref={ref}>
      <button
        type="button"
        className="icon-btn icon-btn--ghost bell"
        aria-label={data.unread ? `Notifications, ${data.unread} new` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={toggle}
      >
        <Bell size={21} aria-hidden="true" />
        {data.unread ? <span className="bell__dot" aria-hidden="true" /> : null}
      </button>

      {open ? (
        <div className="popover notif-menu">
          <p className="notif-menu__title">Notifications</p>
          {loading && !data.notifications.length ? (
            <p className="caption notif-menu__empty">Loading…</p>
          ) : data.notifications.length === 0 ? (
            <p className="caption notif-menu__empty">You’re all caught up.</p>
          ) : (
            <ul className="notif-list">
              {data.notifications.map((n) => (
                <li key={n.id}>
                  <Link to={n.href} className="notif" onClick={close}>
                    <Avatar name={n.actor.displayName} tone={n.actor.tone} size={36} />
                    <span className="notif__body">
                      <span className="notif__label">
                        {n.label} · {formatRelative(n.createdAt)}
                        {n.unread ? <span className="notif__new">New</span> : null}
                      </span>
                      <span className="notif__text">{n.text}</span>
                      <span className="notif__meta">{n.meta}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}