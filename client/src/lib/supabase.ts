/**
 * ============================================================================
 * CLIENTE SUPABASE - BookHotel
 * ============================================================================
 * Este módulo configura e exporta o cliente Supabase para autenticação.
 * 
 * O Supabase é usado para:
 * - Autenticação de utilizadores (login, registo, logout)
 * - Gestão de sessões (tokens JWT)
 * - O cliente é usado tanto no frontend como para validar tokens no backend
 * 
 * Variáveis de ambiente necessárias:
 * - VITE_SUPABASE_URL: URL do projeto Supabase
 * - VITE_SUPABASE_ANON_KEY: Chave anónima do Supabase (pública)
 * ============================================================================
 */

import { createClient } from '@supabase/supabase-js';

// Obter as credenciais das variáveis de ambiente
// Nota: Variáveis com prefixo VITE_ são expostas ao frontend pelo Vite
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Cliente Supabase para uso em toda a aplicação.
 * 
 * Usado para:
 * - supabase.auth.signUp() - Registar novos utilizadores
 * - supabase.auth.signInWithPassword() - Login com email/password
 * - supabase.auth.signOut() - Logout
 * - supabase.auth.getSession() - Obter sessão atual (token JWT)
 * - supabase.auth.onAuthStateChange() - Escutar mudanças de autenticação
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Tipo para os papéis de utilizador na aplicação.
 * - 'user': Utilizador normal (pode fazer reservas)
 * - 'admin': Administrador (acesso ao backoffice)
 */
export type UserRole = 'user' | 'admin';

/**
 * Interface que representa um utilizador autenticado na aplicação.
 * Combina dados do Supabase Auth com dados do perfil na nossa base de dados.
 */
export interface AuthUser {
  id: string;               // UUID do Supabase Auth
  email: string;            // Email do utilizador
  role: UserRole;           // Papel: 'user' ou 'admin'
  fullName?: string | null; // Nome completo (opcional)
  phone?: string | null;    // Telefone (opcional)
}
