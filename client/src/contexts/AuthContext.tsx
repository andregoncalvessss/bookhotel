/**
 * ============================================================================
 * CONTEXTO DE AUTENTICAÇÃO - BookHotel
 * ============================================================================
 * Este módulo fornece o contexto de autenticação React para toda a aplicação.
 * Integra com o Supabase Auth para gerir sessões de utilizador.
 * 
 * Funcionalidades:
 * - login: Autenticação com email/password
 * - register: Registo de novos utilizadores
 * - logout: Terminar sessão
 * - getAccessToken: Obter token JWT para chamadas à API
 * 
 * O contexto mantém:
 * - user: Dados do utilizador autenticado (ou null)
 * - isLoading: Estado de carregamento durante operações de auth
 * 
 * Uso:
 * const { user, login, logout } = useAuth();
 * ============================================================================
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

/**
 * Tipos de papel (role) disponíveis na aplicação.
 * - 'user': Utilizador normal (pode fazer reservas)
 * - 'admin': Administrador (acesso ao backoffice)
 */
export type UserRole = 'user' | 'admin';

/**
 * Interface que representa um utilizador autenticado.
 */
export interface AuthUser {
  id: string;           // UUID do Supabase Auth
  email: string;        // Email do utilizador
  role: UserRole;       // Papel: 'user' ou 'admin'
  fullName?: string;    // Nome completo (opcional)
  phone?: string;       // Telemóvel (opcional)
  address?: string;     // Rua/Morada (opcional)
  city?: string;        // Cidade (opcional)
  postalCode?: string;  // Código postal (opcional)
  country?: string;     // País - código ISO (opcional)
}

/**
 * Interface do contexto de autenticação.
 * Define todas as propriedades e métodos disponíveis.
 */
interface AuthContextType {
  user: AuthUser | null;                                          // Utilizador atual ou null
  isLoading: boolean;                                             // Se está a processar auth
  login: (email: string, password: string) => Promise<void>;      // Função de login
  register: (email: string, password: string, fullName?: string) => Promise<void>; // Função de registo
  logout: () => Promise<void>;                                    // Função de logout
  getAccessToken: () => Promise<string | null>;                   // Obter token JWT
  updateProfile: (data: { fullName?: string; phone?: string; address?: string; city?: string; postalCode?: string; country?: string }) => Promise<void>; // Atualizar perfil
  updateEmail: (newEmail: string) => Promise<void>;               // Atualizar email
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>; // Atualizar password
  refreshUser: () => Promise<void>;                               // Recarregar dados do utilizador
  requestPasswordReset: (email: string) => Promise<void>;         // Enviar email de reset de password
}

// Criar o contexto React
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Provider do contexto de autenticação.
 * Envolve a aplicação e fornece o estado de auth a todos os componentes.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Estado do utilizador autenticado
  const [user, setUser] = useState<AuthUser | null>(null);
  // Estado de carregamento (true durante operações de auth)
  const [isLoading, setIsLoading] = useState(true);
  // Flag para saber se a inicialização foi concluída
  const [initialized, setInitialized] = useState(false);
  // Ref para evitar processamento duplicado de eventos de auth
  const processingAuthRef = useRef(false);

  /**
   * Obtém o perfil completo do utilizador a partir da API.
   * O perfil inclui o papel (role) que determina se é admin ou user.
   * 
   * @param supabaseUser - Utilizador do Supabase Auth
   * @returns AuthUser com os dados completos do perfil
   */
  const fetchProfile = useCallback(async (supabaseUser: User, accessToken?: string): Promise<AuthUser> => {
    // Perfil padrão caso a API falhe
    const defaultUser: AuthUser = {
      id: supabaseUser.id,
      email: supabaseUser.email || '',
      role: 'user',
    };

    try {
      console.log('[Auth] Fetching profile for user:', supabaseUser.id);
      
      // Obter o token mais recente da sessão atual
      let token = accessToken;
      if (!token) {
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token;
      }
      
      if (!token) {
        console.log('[Auth] No access token available');
        return defaultUser;
      }
      
      // Buscar perfil da nossa API backend usando POST /api/auth/profile
      // Esta rota cria o perfil se não existir e retorna os dados completos
      const response = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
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
        address: data.address || undefined,
        city: data.city || undefined,
        postalCode: data.postalCode || data.postal_code || undefined,
        country: data.country || undefined,
      };
    } catch (err) {
      console.error('[Auth] Error fetching profile:', err);
      return defaultUser;
    }
  }, []);

  /**
   * Efeito de inicialização da autenticação.
   * 
   * Faz duas coisas:
   * 1. Verifica se existe uma sessão ativa ao carregar a página
   * 2. Subscreve a mudanças de estado de autenticação (login/logout)
   */
  useEffect(() => {
    let isMounted = true; // Flag para evitar updates em componentes desmontados

    const initAuth = async () => {
      try {
        // Verificar se existe uma sessão ativa
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!isMounted) return;
        
        if (session?.user) {
          // Se há sessão, buscar o perfil completo (passar token diretamente)
          const authUser = await fetchProfile(session.user, session.access_token);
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

    // Subscrever a mudanças de estado de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('[Auth] onAuthStateChange:', event, session?.user?.email);
        if (!isMounted) return;
        
        if (event === 'SIGNED_OUT') {
          // Utilizador fez logout
          console.log('[Auth] User signed out');
          setUser(null);
          setIsLoading(false);
          processingAuthRef.current = false;
        } else if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
          // Utilizador fez login ou sessão inicial
          // Evitar processamento duplicado
          if (processingAuthRef.current) {
            console.log('[Auth] Already processing auth, skipping...');
            return;
          }
          console.log('[Auth] User signed in, fetching profile...');
          processingAuthRef.current = true;
          setIsLoading(true);
          try {
            const authUser = await fetchProfile(session.user, session.access_token);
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

    // Cleanup: cancelar subscrição quando o componente desmontar
    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  /**
   * Faz login com email e password.
   * 
   * @param email - Email do utilizador
   * @param password - Password do utilizador
   * @throws Error se o login falhar
   */
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      // O onAuthStateChange vai lidar com o resto
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  /**
   * Regista um novo utilizador.
   * 
   * @param email - Email do novo utilizador
   * @param password - Password escolhida
   * @param fullName - Nome completo (opcional)
   * @throws Error se o registo falhar
   */
  const register = async (email: string, password: string, fullName?: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }, // Guardar nome nos metadados
        },
      });
      if (error) throw new Error(error.message);
      // O onAuthStateChange vai lidar com o resto
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  /**
   * Faz logout do utilizador atual.
   * 
   * @throws Error se o logout falhar
   */
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    // O onAuthStateChange vai limpar o state
  };

  /**
   * Obtém o token de acesso JWT da sessão atual.
   * Este token é usado para autenticar chamadas à API do backend.
   * 
   * @returns Token JWT ou null se não autenticado
   */
  const getAccessToken = async (): Promise<string | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  /**
   * Atualiza os dados do perfil do utilizador.
   * 
   * @param data - Dados a atualizar (fullName, phone, address, city, postalCode, country)
   */
  const updateProfile = async (data: { fullName?: string; phone?: string; address?: string; city?: string; postalCode?: string; country?: string }) => {
    if (!user) throw new Error('Utilizador não autenticado');
    
    const token = await getAccessToken();
    const response = await fetch(`/api/profiles/${user.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Erro ao atualizar perfil');
    }
    
    // Atualizar o estado local
    setUser(prev => prev ? { ...prev, ...data } : null);
  };

  /**
   * Atualiza o email do utilizador.
   * Envia um email de confirmação para o novo endereço.
   * O email só é alterado após confirmação.
   * 
   * @param newEmail - Novo email
   */
  const updateEmail = async (newEmail: string) => {
    const redirectUrl = `${window.location.origin}/auth/callback`;
    
    const { error } = await supabase.auth.updateUser(
      { email: newEmail },
      { emailRedirectTo: redirectUrl }
    );
    if (error) throw new Error(error.message);
    
    // Nota: O email só será atualizado após confirmação via link
    // O estado local será atualizado quando o utilizador confirmar
  };

  /**
   * Envia email de recuperação de palavra-passe.
   * 
   * @param email - Email do utilizador
   */
  const requestPasswordReset = async (email: string) => {
    const redirectUrl = `${window.location.origin}/auth/callback`;
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
    if (error) throw new Error(error.message);
  };

  /**
   * Atualiza a password do utilizador.
   * Primeiro verifica a password atual fazendo re-autenticação.
   * 
   * @param currentPassword - Password atual para verificação
   * @param newPassword - Nova password
   */
  const updatePassword = async (currentPassword: string, newPassword: string) => {
    if (!user?.email) throw new Error('Utilizador não autenticado');
    
    // Verificar a password atual fazendo login novamente
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    
    if (signInError) {
      throw new Error('Palavra-passe atual incorreta');
    }
    
    // Password atual verificada, agora atualizar para a nova
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  };

  /**
   * Recarrega os dados do utilizador a partir da API.
   */
  const refreshUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const authUser = await fetchProfile(session.user);
      setUser(authUser);
    }
  };

  // Fornecer o contexto a todos os componentes filhos
  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      login, 
      register, 
      logout, 
      getAccessToken,
      updateProfile,
      updateEmail,
      updatePassword,
      refreshUser,
      requestPasswordReset,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook para aceder ao contexto de autenticação.
 * 
 * @returns Objecto com user, isLoading, login, register, logout, getAccessToken
 * @throws Error se usado fora de um AuthProvider
 * 
 * @example
 * const { user, login, logout } = useAuth();
 * if (user) {
 *   console.log('Utilizador:', user.email, 'Papel:', user.role);
 * }
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
