// Simulated accounts for the prototype. Accounts live in this browser's
// localStorage, and passwords are stored only as SHA-256 hashes. Replace with
// real server-side auth (and ORCID OAuth) before any public deployment.

import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { localToday } from './format';

const USERS_KEY = 'fd.users';
const SESSION_KEY = 'fd.session';

const AuthContext = createContext(null);

const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const publicProfile = ({ passwordHash, ...profile }) => profile;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const email = localStorage.getItem(SESSION_KEY);
    const u = email && readJSON(USERS_KEY, {})[email];
    return u ? publicProfile(u) : null;
  });

  useEffect(() => {
    if (user) localStorage.setItem(SESSION_KEY, user.email);
    else localStorage.removeItem(SESSION_KEY);
  }, [user]);

  async function signUp({ name, email, password, affiliation, orcid }) {
    const users = readJSON(USERS_KEY, {});
    const key = email.trim().toLowerCase();
    if (users[key]) throw new Error('An account with this email already exists. Log in instead.');
    users[key] = {
      name: name.trim(),
      email: key,
      affiliation: affiliation.trim(),
      orcid: orcid.trim(),
      joined: localToday(),
      passwordHash: await hash(password),
    };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setUser(publicProfile(users[key]));
  }

  async function logIn(email, password) {
    const u = readJSON(USERS_KEY, {})[email.trim().toLowerCase()];
    if (!u || u.passwordHash !== (await hash(password))) {
      throw new Error('That email and password do not match an account.');
    }
    setUser(publicProfile(u));
  }

  /** Simulated ORCID sign-in: creates or reuses a demo account. */
  function logInWithOrcid() {
    const users = readJSON(USERS_KEY, {});
    const key = 'demo.researcher@example.org';
    users[key] ??= {
      name: 'Demo Researcher',
      email: key,
      affiliation: 'Example University',
      orcid: '0000-0000-0000-0000',
      joined: localToday(),
      passwordHash: null,
    };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setUser(publicProfile(users[key]));
  }

  function updateProfile(changes) {
    const users = readJSON(USERS_KEY, {});
    const u = { ...users[user.email], ...changes, email: user.email };
    users[user.email] = u;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setUser(publicProfile(u));
  }

  const logOut = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, signUp, logIn, logInWithOrcid, logOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

/** Wrap a page that needs a signed-in researcher. */
export function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}
