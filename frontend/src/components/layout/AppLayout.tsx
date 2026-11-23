import { useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck2,
  CalendarRange,
  ChartNoAxesCombined,
  ChevronDown,
  FileChartColumn,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const receptionLinks = [
  { to: '/reception', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { to: '/reception/clients', label: 'Clients', icon: UsersRound },
  { to: '/reception/chambres', label: 'Chambres', icon: BedDouble },
  { to: '/reception/reservations', label: 'Réservations', icon: CalendarCheck2 },
  { to: '/reception/disponibilites', label: 'Disponibilités', icon: CalendarRange },
];
const directionLinks = [
  { to: '/direction', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { to: '/direction/statistiques', label: 'Statistiques', icon: ChartNoAxesCombined },
  { to: '/direction/rapports', label: 'Rapports d’occupation', icon: FileChartColumn },
];
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-mark">
        P<span />
      </span>
      <div>
        <strong>
          Palais d’Ambre
        </strong>
        <small>HÔTEL & ÉLÉGANCE</small>
      </div>
    </div>
  );
}
export default function AppLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  async function handleLogout() {
    if (leaving) return;
    setLeaving(true);
    try {
      await logout();
    } finally {
      setLeaving(false);
    }
  }
  const location = useLocation();
  const outlet = useOutlet();
  const links = user?.role === 'DIRECTION' ? directionLinks : receptionLinks;
  const current =
    links.find((item) => item.to === location.pathname)?.label || 'Votre établissement';
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Fermer la navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to={links[0].to} aria-label="Palais d’Ambre — accueil">
            <Brand light />
          </Link>
          <button
            className="mobile-close icon-button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
          >
            <X />
          </button>
        </div>
        <div className="workspace-label">
          <span className="workspace-dot" />
          {user?.role === 'DIRECTION' ? 'ESPACE DIRECTION' : 'ESPACE RÉCEPTION'}
        </div>
        <p className="nav-label">VOTRE QUOTIDIEN</p>
        <nav aria-label="Navigation principale">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              end={to === links[0].to}
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
            >
              <Icon size={19} strokeWidth={1.6} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="small-stars">✦</span>
            <p>
              Le sens du détail.
              <br />
              <strong>L’excellence au quotidien.</strong>
            </p>
            <span className="thin-line" />
          </div>
          <button
            className="logout-button"
            disabled={leaving}
            onClick={handleLogout}
          >
            <LogOut size={18} />
            {leaving ? 'Déconnexion…' : 'Se déconnecter'}
            <ArrowUpRight size={15} />
          </button>
          <p className="sidebar-footer">Palais d’Ambre MANAGEMENT · 2026</p>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-button"
              aria-label="Ouvrir le menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span>Palais d’Ambre</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{current}</strong>
          </div>
          <div
            className={`topbar-right ${user?.role === 'RECEPTIONNISTE' ? 'reception-header-actions' : ''}`}
          >
            <span className="secure-session">
              <ShieldCheck size={15} />
              Espace sécurisé
            </span>
            <div className="profile">
              <span className="avatar">{user?.email.slice(0, 2).toUpperCase()}</span>
              <div>
                <strong>{user?.role === 'DIRECTION' ? 'Direction' : 'Réception'}</strong>
                <small>{user?.email}</small>
              </div>
              <ChevronDown size={13} />
            </div>
            {user?.role === 'RECEPTIONNISTE' && (
              <button
                type="button"
                className="topbar-logout"
                disabled={leaving}
                onClick={handleLogout}
              >
                <LogOut size={17} aria-hidden="true" />
                {leaving ? 'Déconnexion…' : 'Déconnexion'}
              </button>
            )}
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.18 }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
          <footer className="main-footer">
            <span>Palais d’Ambre · L’art de recevoir, simplement.</span>
            <span>Gestion hôtelière</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
