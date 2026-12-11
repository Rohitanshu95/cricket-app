import { createContext, useContext } from 'react';

const AuthContext = createContext(null);

const OPEN_USER = {
  sub: 'ksc-open',
  displayName: 'KSC Admin',
  role: 'Super Admin',
};

export const AuthProvider = ({ children }) => {
  return (
    <AuthContext.Provider
      value={{
        user: OPEN_USER,
        loading: false,
        isAuthenticated: true,
        isAdmin: true,
        isScorer: true,
        login: async () => OPEN_USER,
        logout: async () => {},
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
