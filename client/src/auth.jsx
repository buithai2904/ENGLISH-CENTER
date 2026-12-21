import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api, getToken } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const d = await api('/auth/login', { method: 'POST', body: { username, password } });
    localStorage.setItem('token', d.token);
    setUser(d.user);
    return d.user;
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* phiên đã hết hạn */ }
    localStorage.removeItem('token');
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

// Chặn trang theo đăng nhập / vai trò
export function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="container">Đang tải...</p>;
  if (!user) return <Navigate to="/dang-nhap" replace />;
  if (role && user.role !== role)
    return <p className="container notice error">Bạn không có quyền vào trang này.</p>;
  return children;
}
