import { Link, useLocation } from 'react-router-dom';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Spinner } from '../ui/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../hooks/useToast.js';

const CONTROL_CLASS = 'inline-flex h-10 shrink-0 items-center whitespace-nowrap gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-ink-primary transition hover:bg-elevated';

export function AuthControls() {
  const { isAdmin, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const toast = useToast();

  const handleLogout = () => {
    logout();
    toast.info('Logged out', 'You are now in view-only mode.');
  };

  // Checking
  if (loading) {
    return (
      <span className="inline-flex h-10 w-10 items-center justify-center text-ink-muted">
        <Spinner label="Checking admin login" />
      </span>
    );
  }

  // Admin
  if (isAdmin) {
    return (
      <div className="flex items-center gap-2">
        <Badge tone="brand" icon={ShieldCheck}>Admin</Badge>
        <button type="button" onClick={handleLogout} className={CONTROL_CLASS} aria-label="Log out of admin" title="Logout">
          <Icon icon={LogOut} size="sm" />
          <span className="hidden md:inline">Logout</span>
        </button>
      </div>
    );
  }

  // Viewer
  if (pathname === '/login') return null;
  return (
    <Link to="/login" state={{ from: pathname }} className={CONTROL_CLASS} aria-label="Admin login" title="Admin login">
      <Icon icon={LogIn} size="sm" />
      <span className="hidden md:inline">Admin login</span>
    </Link>
  );
}
