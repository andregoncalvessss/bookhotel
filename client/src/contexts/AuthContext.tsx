import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthUser, UserRole } from '@/lib/supabase';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (email: string, password?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // todo: remove mock functionality - check real session
    const savedUser = localStorage.getItem('hotelUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, _password: string) => {
    // todo: remove mock functionality - use real Supabase auth
    const mockUser: AuthUser = {
      id: '1',
      email,
      role: email.includes('admin') ? 'admin' : 'user'
    };
    setUser(mockUser);
    localStorage.setItem('hotelUser', JSON.stringify(mockUser));
  };

  const register = async (email: string, _password: string) => {
    // todo: remove mock functionality - use real Supabase auth
    const mockUser: AuthUser = {
      id: '2',
      email,
      role: 'user' as UserRole
    };
    setUser(mockUser);
    localStorage.setItem('hotelUser', JSON.stringify(mockUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hotelUser');
  };

  const updateProfile = async (email: string, _password?: string) => {
    // todo: remove mock functionality - use real Supabase update
    if (user) {
      const updatedUser = { ...user, email };
      setUser(updatedUser);
      localStorage.setItem('hotelUser', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
