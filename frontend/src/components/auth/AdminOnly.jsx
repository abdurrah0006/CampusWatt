import { useAuth } from '../../context/AuthContext.jsx';

export function AdminOnly({ children, fallback = null }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : fallback;
}
