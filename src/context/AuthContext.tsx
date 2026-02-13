import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../services/authService';
import { login as apiLogin, signup as apiSignup } from '../services/authService';
import { getAuthToken, setAuthToken, clearAuthToken } from '../services/apiService';

const USER_KEY = 'pricewise_user';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const t = getAuthToken();
    const savedUser = localStorage.getItem(USER_KEY);
    if (t && savedUser) {
      try {
        const u = JSON.parse(savedUser) as User;
        const payload = JSON.parse(atob(t.split('.')[1]));
        if (payload.userId && payload.exp * 1000 > Date.now()) {
          setTokenState(t);
          setUser(u);
        } else {
          clearAuthToken();
          localStorage.removeItem(USER_KEY);
          setTokenState(null);
          setUser(null);
        }
      } catch {
        clearAuthToken();
        localStorage.removeItem(USER_KEY);
        setTokenState(null);
        setUser(null);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { token: t, user: u } = await apiLogin(email, password);
    setAuthToken(t);
    setTokenState(t);
    setUser(u);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
  };

  const signup = async (email: string, password: string, name?: string) => {
    const { token: t, user: u } = await apiSignup(email, password, name);
    setAuthToken(t);
    setTokenState(t);
    setUser(u);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
  };

  const logout = () => {
    clearAuthToken();
    localStorage.removeItem(USER_KEY);
    setTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, signup, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
