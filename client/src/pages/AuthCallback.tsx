import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

type CallbackStatus = 'processing' | 'success' | 'error';
type CallbackType = 'recovery' | 'email_change' | 'signup' | 'unknown';

export default function AuthCallback() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<CallbackStatus>('processing');
  const [callbackType, setCallbackType] = useState<CallbackType>('unknown');
  const [message, setMessage] = useState('A processar...');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const queryParams = new URLSearchParams(window.location.search);
        
        const type = hashParams.get('type') || queryParams.get('type');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const errorDescription = hashParams.get('error_description') || queryParams.get('error_description');

        console.log('[AuthCallback] Processing:', { type, hasAccessToken: !!accessToken, hasRefreshToken: !!refreshToken });

        if (errorDescription) {
          setStatus('error');
          setMessage(decodeURIComponent(errorDescription));
          return;
        }

        if (type === 'recovery') {
          setCallbackType('recovery');
          
          if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (error) {
              console.error('[AuthCallback] Error setting session:', error);
              setStatus('error');
              setMessage('Erro ao validar sessão. O link pode ter expirado.');
              return;
            }

            setStatus('success');
            setMessage('Sessão validada! A redirecionar para definir nova palavra-passe...');
            
            setTimeout(() => {
              setLocation('/redefinir-password');
            }, 1500);
          } else {
            setStatus('error');
            setMessage('Link inválido. Por favor, solicite um novo link de recuperação.');
          }
        } else if (type === 'email_change') {
          setCallbackType('email_change');
          
          if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (error) {
              console.error('[AuthCallback] Error setting session:', error);
              setStatus('error');
              setMessage('Erro ao confirmar alteração de email.');
              return;
            }

            setStatus('success');
            setMessage('Email alterado com sucesso! A redirecionar...');
            
            setTimeout(() => {
              setLocation('/perfil');
            }, 2000);
          } else {
            setStatus('error');
            setMessage('Link inválido. Por favor, tente novamente.');
          }
        } else if (type === 'signup') {
          setCallbackType('signup');
          
          if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (error) {
              console.error('[AuthCallback] Error setting session:', error);
              setStatus('error');
              setMessage('Erro ao confirmar registo.');
              return;
            }

            setStatus('success');
            setMessage('Email confirmado! A redirecionar...');
            
            setTimeout(() => {
              setLocation('/');
            }, 2000);
          } else {
            setStatus('error');
            setMessage('Link inválido. Por favor, tente novamente.');
          }
        } else {
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error || !session) {
            setStatus('error');
            setMessage('Não foi possível processar o pedido.');
          } else {
            setStatus('success');
            setMessage('Autenticação concluída! A redirecionar...');
            setTimeout(() => {
              setLocation('/');
            }, 1500);
          }
        }
      } catch (error) {
        console.error('[AuthCallback] Error:', error);
        setStatus('error');
        setMessage('Ocorreu um erro inesperado. Por favor, tente novamente.');
      }
    };

    handleCallback();
  }, [setLocation]);

  const getTitle = () => {
    switch (callbackType) {
      case 'recovery':
        return 'Recuperação de Palavra-passe';
      case 'email_change':
        return 'Alteração de Email';
      case 'signup':
        return 'Confirmação de Registo';
      default:
        return 'Autenticação';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 flex items-center justify-center py-20">
        <div className="max-w-md w-full mx-auto px-6">
          <div className="bg-card rounded-md p-8 text-center">
            <h1 className="font-serif text-2xl mb-6">{getTitle()}</h1>
            
            <div className="flex flex-col items-center gap-4">
              {status === 'processing' && (
                <>
                  <Loader2 className="w-12 h-12 text-primary animate-spin" />
                  <p className="text-muted-foreground">{message}</p>
                </>
              )}
              
              {status === 'success' && (
                <>
                  <CheckCircle className="w-12 h-12 text-green-600" />
                  <p className="text-foreground">{message}</p>
                </>
              )}
              
              {status === 'error' && (
                <>
                  <XCircle className="w-12 h-12 text-destructive" />
                  <p className="text-foreground">{message}</p>
                  <a 
                    href="/login" 
                    className="mt-4 text-primary hover:underline"
                    data-testid="link-back-login"
                  >
                    Voltar ao login
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
