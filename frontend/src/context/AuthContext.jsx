import { createContext, useContext, useEffect, useState } from 'react';
import { getMeRequest, loginRequest, logoutRequest } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('ksc_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ksc_token')));

  useEffect(() => {
    const token = localStorage.getItem('ksc_token');
    if (!token) {
      setLoading(false);
      return;
    }

    getMeRequest()
      .then((verifiedUser) => {
        setUser(verifiedUser);
        localStorage.setItem('ksc_user', JSON.stringify(verifiedUser));
      })
      .catch(() => {
        localStorage.removeItem('ksc_token');
        localStorage.removeItem('ksc_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const { token, user: loggedInUser } = await loginRequest(credentials);
    localStorage.setItem('ksc_token', token);
    localStorage.setItem('ksc_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } catch {
      // Stateless JWT logout proceeds even if network call fails
    } finally {
      localStorage.removeItem('ksc_token');
      localStorage.removeItem('ksc_user');
      setUser(null);
    }
  };

  const isAdmin = user?.role === 'Super Admin' || user?.role === 'Admin';
  const isScorer = isAdmin || user?.role === 'Scorer';

  return (
    <AuthContext.Provider
      value={{ user, loading, isAuthenticated: Boolean(user), isAdmin, isScorer, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
