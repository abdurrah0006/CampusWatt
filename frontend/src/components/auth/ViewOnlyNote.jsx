import { Link, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Icon } from '../ui/Icon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ViewOnlyNote() {
  const { isAdmin, loading } = useAuth();
  const { pathname } = useLocation();
  if (isAdmin || loading) return null;

  return (
    <div role="note" className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-elevated px-4 py-3 text-sm text-ink-secondary">
      <Icon icon={Lock} size="sm" />
      <span>View only. Log in as admin to edit.</span>
      <Link to="/login" state={{ from: pathname }} className="font-semibold text-brand-secondary hover:underline">
        Admin login
      </Link>
    </div>
  );
}
