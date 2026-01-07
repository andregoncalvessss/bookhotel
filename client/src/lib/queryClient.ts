/**
 * ============================================================================
 * CLIENTE DE QUERIES - BookHotel
 * ============================================================================
 * Este módulo configura o TanStack Query (React Query) e fornece
 * funções utilitárias para fazer pedidos à API.
 * 
 * Funcionalidades:
 * - apiRequest: Função genérica para fazer pedidos à API com autenticação
 * - getQueryFn: Função de query padrão para o QueryClient
 * - createAuthenticatedQueryFn: Cria funções de query com autenticação
 * - queryClient: Instância global do QueryClient
 * 
 * Integração com Supabase Auth:
 * - Automaticamente adiciona o token de autenticação aos pedidos
 * - Suporta gestão de erros 401 (não autenticado)
 * ============================================================================
 */

import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { supabase } from "./supabase";

/**
 * Verifica se a resposta da API foi bem-sucedida.
 * Lança um erro com a mensagem do servidor se não foi.
 * 
 * @param res - Resposta do fetch
 * @throws Error se a resposta não for OK (status >= 400)
 */
async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    // Tentar obter a mensagem de erro do servidor
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

/**
 * Obtém os headers de autenticação (token JWT do Supabase).
 * Se o utilizador estiver autenticado, retorna o header Authorization.
 * Caso contrário, retorna um objecto vazio.
 * 
 * @returns Headers com o token de autenticação ou objecto vazio
 */
async function getAuthHeaders(): Promise<HeadersInit> {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (session?.access_token) {
    return {
      "Authorization": `Bearer ${session.access_token}`,
    };
  }
  
  return {};
}

/**
 * Faz um pedido à API com autenticação automática.
 * 
 * Esta função é usada para todas as mutações (POST, PATCH, DELETE).
 * Automaticamente:
 * - Adiciona o token de autenticação
 * - Serializa o body como JSON
 * - Verifica erros na resposta
 * 
 * @param method - Método HTTP (GET, POST, PATCH, DELETE)
 * @param url - URL do endpoint
 * @param data - Dados a enviar no body (opcional)
 * @returns Promise com a Response
 * 
 * @example
 * // Criar uma reserva
 * const res = await apiRequest('POST', '/api/reservations', reservationData);
 * const reservation = await res.json();
 * 
 * @example
 * // Atualizar estado de uma reserva
 * await apiRequest('PATCH', `/api/admin/reservations/${id}`, { status: 'confirmed' });
 */
export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  // Obter headers de autenticação
  const authHeaders = await getAuthHeaders();
  
  // Fazer o pedido
  const res = await fetch(url, {
    method,
    headers: {
      ...authHeaders,
      // Adicionar Content-Type se houver dados
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include", // Incluir cookies
  });

  // Verificar erros
  await throwIfResNotOk(res);
  return res;
}

/**
 * Tipo que define o comportamento quando recebemos um 401 (não autenticado).
 * - "returnNull": Retorna null em vez de lançar erro (útil para dados opcionais)
 * - "throw": Lança um erro (comportamento padrão)
 */
type UnauthorizedBehavior = "returnNull" | "throw";

/**
 * Cria uma função de query autenticada para o TanStack Query.
 * 
 * Diferente de getQueryFn, esta função SEMPRE envia o token de autenticação,
 * mesmo para rotas que não o exigem.
 * 
 * @param options - Configuração do comportamento em caso de 401
 * @returns Função de query para usar com useQuery
 */
export function createAuthenticatedQueryFn<T>(options: {
  on401: UnauthorizedBehavior;
}): QueryFunction<T> {
  return async ({ queryKey }) => {
    // Obter headers de autenticação
    const authHeaders = await getAuthHeaders();
    
    // Fazer o pedido (queryKey é usado como URL)
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
      headers: authHeaders,
    });

    // Tratamento especial para 401
    if (options.on401 === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };
}

/**
 * Cria uma função de query padrão para o TanStack Query.
 * 
 * Esta é a função usada por padrão pelo queryClient.
 * Usa a queryKey como URL do pedido.
 * 
 * @param options - Configuração do comportamento em caso de 401
 * @returns Função de query para usar com useQuery
 * 
 * @example
 * // O useQuery vai fazer GET para /api/rooms
 * const { data } = useQuery({ queryKey: ['/api/rooms'] });
 */
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Fazer pedido GET usando a queryKey como URL
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    // Tratamento especial para 401
    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

/**
 * Instância global do QueryClient.
 * 
 * Configuração:
 * - Usa getQueryFn como função de query padrão
 * - Desativa refetch automático (refetchOnWindowFocus: false)
 * - Dados nunca ficam "stale" automaticamente (staleTime: Infinity)
 * - Desativa retentativas automáticas em caso de erro
 * 
 * Esta configuração é ideal para aplicações onde:
 * - Os dados são atualizados explicitamente via invalidateQueries
 * - Queremos controlo total sobre quando os dados são re-fetched
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }), // Função de query padrão
      refetchInterval: false,                   // Sem polling automático
      refetchOnWindowFocus: false,              // Não refetch ao focar janela
      staleTime: Infinity,                      // Dados nunca ficam "stale" automaticamente
      retry: false,                             // Não retentar em caso de erro
    },
    mutations: {
      retry: false,                             // Não retentar mutações falhadas
    },
  },
});
