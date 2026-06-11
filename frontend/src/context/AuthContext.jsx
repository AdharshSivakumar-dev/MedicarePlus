import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Hydrate from localStorage ───────────────────────────────────────────────
  useEffect(() => {
    const storedToken = localStorage.getItem('medicare_access_token');
    const storedUser  = localStorage.getItem('medicare_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // ── Login ───────────────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    const res = await api.post('/api/v1/auth/login', { email, password });
    const data = res.data;
    localStorage.setItem('medicare_access_token', data.access_token);
    localStorage.setItem('medicare_refresh_token', data.refresh_token);
    const userObj = { id: data.user_id, role: data.role, email };
    localStorage.setItem('medicare_user', JSON.stringify(userObj));
    setToken(data.access_token);
    setUser(userObj);
    return data.role;
  }, []);

  // ── Register ────────────────────────────────────────────────────────────────
  const register = useCallback(async (email, password, role = 'PATIENT') => {
    await api.post('/api/v1/auth/register', { email, password, role });
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    localStorage.removeItem('medicare_access_token');
    localStorage.removeItem('medicare_refresh_token');
    localStorage.removeItem('medicare_user');
    setToken(null);
    setUser(null);
  }, []);

  const isAuthenticated = !!token && !!user;
  const userRole = user?.role;

  return (
    <AuthContext.Provider value={{ user, token, loading, isAuthenticated, userRole, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
