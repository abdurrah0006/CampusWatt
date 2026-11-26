import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../api/endpoints.js';
import { setSessionExpiredHandler } from '../api/client.js';
import { clearToken, readToken, readTokenExpiryMs, saveToken } from '../api/tokenStorage.js';
import { useToast } from '../hooks/useToast.js';

const AuthContext = createContext(null);
const MAX_TIMER_MS = 2147483647;

// Provider
export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(readToken()));
  const pathRef = useRef(location.pathname);

  pathRef.current = location.pathname;

  // Actions
  const logout = useCallback(() => {
    clearToken();
    setIsAdmin(false);
  }, []);

  const login = useCallback(async (username, password) => {
    const { token } = await authApi.login(username, password);
    saveToken(token);
    setIsAdmin(true);
  }, []);

  const expireSession = useCallback(() => {
    if (!readToken()) return;
    clearToken();
    setIsAdmin(false);
    toast.error('Session expired, please log in again');
    navigate('/login', { replace: true, state: { from: pathRef.current } });
  }, [navigate, toast]);

  // Saved token check
  useEffect(() => {
    if (!readToken()) return undefined;
    let active = true;
    authApi
      .me()
      .then(() => active && setIsAdmin(true))
      .catch(() => {
        if (!active) return;
        clearToken();
        setIsAdmin(false);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Expiry handling
  useEffect(() => {
    setSessionExpiredHandler(expireSession);
    return () => setSessionExpiredHandler(null);
  }, [expireSession]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const expiryMs = readTokenExpiryMs(readToken());
    if (!expiryMs) return undefined;
    const delay = Math.min(Math.max(expiryMs - Date.now(), 0), MAX_TIMER_MS);
    const timer = setTimeout(expireSession, delay);
    return () => clearTimeout(timer);
  }, [isAdmin, expireSession]);

  const value = useMemo(() => ({ isAdmin, loading, login, logout }), [isAdmin, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
