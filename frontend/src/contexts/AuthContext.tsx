import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiAccessToken } from '../services/api';
import { User, UserSettings } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  settings: UserSettings | null;
  accessToken: string;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (email: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    requestedRole?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [accessToken, setAccessToken] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applySession = useCallback(
    (nextUser: User, token: string, nextSettings?: UserSettings) => {
      setApiAccessToken(token);
      setAccessToken(token);
      setUser(nextUser);
      if (nextSettings) {
        setSettings(nextSettings);
        if (nextSettings.theme === 'dark' || nextSettings.theme === 'light') {
          setTheme(nextSettings.theme, false);
        }
      }
    },
    [setTheme],
  );

  useEffect(() => {
    let active = true;
    api
      .post('/auth/refresh')
      .then((res) => {
        if (!active) return;
        if (res.data?.user && res.data?.accessToken) {
          applySession(res.data.user, res.data.accessToken, res.data.settings);
        }
      })
      .catch(() => {
        // Not signed in yet
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    applySession(res.data.user, res.data.accessToken, res.data.settings);
    return res.data.user as User;
  };

  const demoLogin = async (email: string): Promise<User> => {
    const res = await api.post('/auth/demo-login', { email });
    applySession(res.data.user, res.data.accessToken, res.data.settings);
    return res.data.user as User;
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    requestedRole?: string;
  }): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    applySession(res.data.user, res.data.accessToken, res.data.settings);
    return res.data.user as User;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout network error
    }
    setApiAccessToken('');
    setAccessToken('');
    setUser(null);
    setSettings(null);
  };

  const refreshUser = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    setSettings(res.data.settings);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        accessToken,
        loading,
        login,
        demoLogin,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
