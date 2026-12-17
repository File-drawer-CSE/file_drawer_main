import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUp, ChevronDown, LogOut, Menu, X } from 'lucide-react';
import Icon from './Icon';
import { useAuth } from '../lib/auth';
import markLight from '../../brand/logos/file-drawer-mark-transparent.png';
import markDark from '../../brand/logos/file-drawer-mark-reversed.png';

const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

function useDismiss(open, setOpen, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen, ref]);
}

function AccountMenu({ user, onLogOut }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useDismiss(open, setOpen, ref);
  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="fd-btn fd-btn-quiet account-btn"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
      >
        {/* One icon: the initials circle. The full name is for screen readers. */}
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="fd-sr">Account menu for {user.name}</span>
        <Icon as={ChevronDown} />
      </button>
      {open && (
        <div className="menu" role="menu">
          <p className="menu-who">
            <b>{user.name}</b>
            <span>{user.email}</span>
          </p>
          <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}>My drawer</Link>
          <Link role="menuitem" to="/profile?tab=settings" onClick={() => setOpen(false)}>Account settings</Link>
          {user.isAdmin && <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>Admin review</Link>}
          <button role="menuitem" type="button" onClick={onLogOut}>
            <Icon as={LogOut} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function SiteHeader() {
  const { user, logOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const ref = useRef();
  useDismiss(menuOpen, setMenuOpen, ref);
  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  const onLogOut = async () => {
    await logOut();
    navigate('/');
  };

  const links = [
    { to: '/search', label: 'Browse' },
    { to: '/about', label: 'How it works' },
    ...(user ? [{ to: '/profile', label: 'My drawer' }] : []),
    ...(user?.isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];
  const onDeposit = location.pathname.startsWith('/deposit');

  return (
    <header className="fd-header site-header" ref={ref}>
      <Link className="fd-brand" to="/" aria-label="The File Drawer home">
        <img className="fd-logo-light" src={markLight} alt="" width="38" height="44" />
        <img className="fd-logo-dark" src={markDark} alt="" width="38" height="44" />
        <span className="fd-brand-text">
          <span className="fd-brand-name">The File Drawer</span>
          <span className="fd-brand-tag">Null results repository</span>
        </span>
      </Link>

      <nav className={`fd-nav site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main" id="site-nav">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to !== '/search'}>
            {l.label}
          </NavLink>
        ))}
        {!user && (
          <Link className="nav-login" to="/login" state={{ from: location.pathname + location.search }}>Log in</Link>
        )}
        {user && (
          <button type="button" className="nav-login" onClick={onLogOut}>Log out</button>
        )}
      </nav>

      <div className="fd-row header-actions">
        {user ? (
          <AccountMenu user={user} onLogOut={onLogOut} />
        ) : (
          <Link className="fd-btn fd-btn-quiet header-login" to="/login" state={{ from: location.pathname + location.search }}>
            Log in
          </Link>
        )}
        {/* One deposit button per view: hidden while the deposit form (with its own teal submit) is open. */}
        {!onDeposit && (
          <Link className="fd-btn fd-btn-deposit" to="/deposit">
            <Icon as={ArrowUp} />
            <span className="deposit-long">Deposit a study</span>
            <span className="deposit-short">Deposit</span>
          </Link>
        )}
        <button
          type="button"
          className="fd-btn fd-btn-quiet menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Icon as={menuOpen ? X : Menu} />
          <span className="fd-sr">{menuOpen ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>
    </header>
  );
}
