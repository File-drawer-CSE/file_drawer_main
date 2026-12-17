// Who is logged in. Accounts live on the server (src/file_drawer/accounts.py);
// logging in sets an HttpOnly session cookie that the browser sends with every
// API request, so this file only keeps a copy of the account for display.

import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import * as api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined while we ask the server, then the account or null.
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api.getMe().then(setUser).catch(() => setUser(null));
  }, []);

  const value = {
    user,
    signUp: async (form) => setUser(await api.signUp(form)),
    logIn: async (email, password) => setUser(await api.logIn(email, password)),
    logOut: async () => {
      await api.logOut();
      setUser(null);
    },
    updateProfile: async (changes) => setUser(await api.updateMe(changes)),
    // A reset link logs the user in once the new password is saved.
    resetPassword: async (token, password) => setUser(await api.resetPassword(token, password)),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Wrap a page that needs a signed-in researcher. */
export function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === undefined) return <div className="wrap page-pad" aria-busy="true"><p>Loading…</p></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

/** Wrap a page that only admins may use. */
export function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (user && !user.isAdmin) {
    return <div className="wrap page-pad"><h1 className="heading-2">Admins only</h1><p>This page is for site editors.</p></div>;
  }
  return <RequireAuth>{children}</RequireAuth>;
}
