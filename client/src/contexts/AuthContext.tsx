import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export type UserRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName?: string;
  phone?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const processingAuthRef = useRef(false);

  const fetchProfile = useCallback(async (supabaseUser: User): Promise<AuthUser> => {
    const defaultUser: AuthUser = {
      id: supabaseUser.id,
      email: supabaseUser.email || '',
      role: 'user',
    };

    try {
      console.log('[Auth] Fetching profile for user:', supabaseUser.id);
      
      // Fetch profile from our backend API instead of directly from Supabase
      const response = await fetch(`/api/profiles/${supabaseUser.id}`);
      
      if (!response.ok) {
        console.log('[Auth] Profile API error:', response.status);
        return defaultUser;
      }

      const data = await response.json();
      console.log('[Auth] Profile result:', data);

      if (!data) {
        console.log('[Auth] No profile found, defaulting to user role');
        return defaultUser;
      }

      console.log('[Auth] Profile found with role:', data.role);
      return {
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        role: (data.role as UserRole) || 'user',
        fullName: data.fullName || data.full_name || undefined,
        phone: data.phone || undefined,
      };
    } catch (err) {
      console.error('[Auth] Error fetching profile:', err);
      return defaultUser;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!isMounted) return;
        
        if (session?.user) {
          const authUser = await fetchProfile(session.user);
          if (isMounted) {
            setUser(authUser);
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Auth init error:', error);
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setInitialized(true);
        }
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('[Auth] onAuthStateChange:', event, session?.user?.email);
        if (!isMounted) return;
        
        if (event === 'SIGNED_OUT') {
          console.log('[Auth] User signed out');
          setUser(null);
          setIsLoading(false);
          processingAuthRef.current = false;
        } else if (event === 'SIGNED_IN' && session?.user) {
          // Skip if already processing to prevent duplicate calls
          if (processingAuthRef.current) {
            console.log('[Auth] Already processing auth, skipping...');
            return;
          }
          console.log('[Auth] User signed in, fetching profile...');
          processingAuthRef.current = true;
          setIsLoading(true);
          try {
            const authUser = await fetchProfile(session.user);
            console.log('[Auth] Profile fetched, setting user:', authUser);
            if (isMounted) {
              setUser(authUser);
              setIsLoading(false);
            }
          } finally {
            processingAuthRef.current = false;
          }
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const register = async (email: string, password: string, fullName?: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) throw new Error(error.message);
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  };

  const getAccessToken = async (): Promise<string | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, getAccessToken }}>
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
