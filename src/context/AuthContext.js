import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPatch } from '../services/api';

const AuthContext = createContext(null);

const STORAGE_KEY = 'attendance_auth';

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize authentication from localStorage on app load
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const user = JSON.parse(stored);
        setCurrentUser(user);
      } catch (err) {
        localStorage.removeItem(STORAGE_KEY);
        setCurrentUser(null);
      }
    }
    setIsInitializing(false);
  }, []);

  const persistUser = useCallback((user) => {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const loadProfile = useCallback(async (user) => {
    if (!user) {
      setProfile(null);
      return;
    }
    if (user.role === 'student') {
      const data = await apiGet(`/students?accountId=${user.id}`);
      setProfile(data[0] || null);
      return;
    }
    if (user.role === 'staff') {
      const data = await apiGet(`/staff?accountId=${user.id}`);
      setProfile(data[0] || null);
      return;
    }
    setProfile(null);
  }, []);

  const login = async ({ email, password, role }) => {
    setLoading(true);
    try {
      const accounts = await apiGet(
        `/accounts?email=${encodeURIComponent(email)}&role=${role}`
      );
      const account = accounts[0];
      if (!account || account.password !== password) {
        throw new Error('Invalid credentials');
      }
      setCurrentUser(account);
      persistUser(account);
      await loadProfile(account);
      return { ok: true };
    } finally {
      setLoading(false);
    }
  };

  const updateAccount = async (changes) => {
    if (!currentUser) return null;
    const updated = await apiPatch(`/accounts/${currentUser.id}`, changes);
    setCurrentUser(updated);
    persistUser(updated);
    await loadProfile(updated);
    return updated;
  };

  const logout = () => {
    setCurrentUser(null);
    setProfile(null);
    persistUser(null);
  };

  useEffect(() => {
    if (currentUser) {
      loadProfile(currentUser);
    }
  }, [currentUser, loadProfile]);

  const value = useMemo(
    () => ({
      currentUser,
      profile,
      loading,
      isInitializing,
      login,
      logout,
      refreshProfile: loadProfile,
      updateAccount
    }),
    [currentUser, profile, loading, isInitializing, loadProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
