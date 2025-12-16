import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase, type AuthUser, type UserRole } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { apiRequest } from '@/lib/queryClient';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { fullName?: string; phone?: string }) => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function fetchUserProfile(user: User, token?: string): Promise<AuthUser> {
  // If no token provided, try to get it from session
  let accessToken = token;
  if (!accessToken) {
    console.log('fetchUserProfile: no token provided, getting session');
    const { data: { session } } = await supabase.auth.getSession();
    accessToken = session?.access_token;
  }

  if (!accessToken) {
    console.log('fetchUserProfile: no access token available, returning default user');
    return {
      id: user.id,
      email: user.email || '',
      role: 'user',
    };
  }

  try {
    console.log('fetchUserProfile: fetching profile from API');
    const response = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({}),
    });

    console.log('fetchUserProfile: API response status:', response.status);
    
    if (response.ok) {
      const profile = await response.json();
      console.log('fetchUserProfile: profile received:', profile);
      return {
        id: user.id,
        email: user.email || '',
        role: (profile.role as UserRole) || 'user',
        fullName: profile.fullName,
        phone: profile.phone,
      };
    } else {
      console.log('fetchUserProfile: API returned non-ok status');
    }
  } catch (error) {
    console.error('fetchUserProfile: Error:', error);
  }

  return {
    id: user.id,
    email: user.email || '',
    role: 'user',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    // Helper to update auth state with token
    const updateAuthState = async (supabaseUser: User | null, token: string | null, source: string) => {
      console.log('AuthProvider: updateAuthState from', source, 'isMounted:', isMounted, 'user:', supabaseUser?.id, 'hasToken:', !!token);
      
      if (!isMounted) {
        console.log('AuthProvider: updateAuthState skipped - not mounted');
        return;
      }
      
      if (supabaseUser) {
        try {
          console.log('AuthProvider: fetching profile for', supabaseUser.id);
          const authUser = await fetchUserProfile(supabaseUser, token || undefined);
          console.log('AuthProvider: profile fetched successfully:', JSON.stringify(authUser));
          if (isMounted) {
            console.log('AuthProvider: calling setUser and setIsLoading(false)');
            setUser(authUser);
            setIsLoading(false);
            console.log('AuthProvider: state update complete');
          }
        } catch (error) {
          console.error('AuthProvider: Error fetching profile:', error);
          if (isMounted) {
            const fallbackUser = {
              id: supabaseUser.id,
              email: supabaseUser.email || '',
              role: 'user' as const,
            };
            console.log('AuthProvider: using fallback user:', JSON.stringify(fallbackUser));
            setUser(fallbackUser);
            setIsLoading(false);
          }
        }
      } else {
        console.log('AuthProvider: no user, clearing state');
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
          console.log('AuthProvider: cleared state, isLoading=false');
        }
      }
    };

    // Initial session check
    const initAuth = async () => {
      console.log('AuthProvider: initAuth starting');
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        console.log('AuthProvider: getSession result:', !!session?.user, 'hasToken:', !!session?.access_token, error);
        
        if (isMounted) {
          await updateAuthState(session?.user || null, session?.access_token || null, 'initAuth');
        }
      } catch (error) {
        console.error('AuthProvider: initAuth error:', error);
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
      }
    };

    initAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('AuthProvider: onAuthStateChange:', event, 'hasUser:', !!session?.user, 'hasToken:', !!session?.access_token);
        
        // Skip INITIAL_SESSION as we already handled it in initAuth
        if (event === 'INITIAL_SESSION') {
          return;
        }
        
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          await updateAuthState(session?.user || null, session?.access_token || null, event);
        } else if (event === 'SIGNED_OUT') {
          await updateAuthState(null, null, 'SIGNED_OUT');
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user) {
      const authUser = await fetchUserProfile(data.user);
      setUser(authUser);
    }
  };

  const register = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user) {
      // Create user profile after signup
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        try {
          await fetch('/api/auth/profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ fullName }),
          });
        } catch (error) {
          console.error('Error creating profile:', error);
        }
      }

      const authUser = await fetchUserProfile(data.user);
      setUser(authUser);
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
    setUser(null);
  };

  const updateProfile = async (data: { fullName?: string; phone?: string }) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('Não autenticado');
    }

    const response = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Erro ao atualizar perfil');
    }

    const profile = await response.json();
    if (user) {
      setUser({
        ...user,
        fullName: profile.fullName,
        phone: profile.phone,
      });
    }
  };

  const getAccessToken = async (): Promise<string | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateProfile, getAccessToken }}>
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
