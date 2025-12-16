import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastProcessedUserId = useRef<string | null>(null);
  const isProcessing = useRef(false);

  const fetchProfile = async (supabaseUser: User): Promise<AuthUser> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', supabaseUser.id)
        .single();

      if (error || !data) {
        return {
          id: supabaseUser.id,
          email: supabaseUser.email || '',
          role: 'user',
        };
      }

      return {
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        role: (data.role as UserRole) || 'user',
        fullName: data.full_name || undefined,
        phone: data.phone || undefined,
      };
    } catch (err) {
      console.error('Error fetching profile:', err);
      return {
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        role: 'user',
      };
    }
  };

  const handleSession = async (session: Session | null, force = false) => {
    if (isProcessing.current && !force) return;
    
    if (session?.user) {
      if (lastProcessedUserId.current === session.user.id && !force) {
        setIsLoading(false);
        return;
      }
      
      isProcessing.current = true;
      const authUser = await fetchProfile(session.user);
      lastProcessedUserId.current = session.user.id;
      setUser(authUser);
      isProcessing.current = false;
    } else {
      lastProcessedUserId.current = null;
      setUser(null);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        handleSession(session, true);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
          await handleSession(session, event === 'SIGNED_IN' || event === 'SIGNED_OUT');
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  };

  const register = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (error) throw new Error(error.message);
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    lastProcessedUserId.current = null;
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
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
