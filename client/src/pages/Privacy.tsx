import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Lock, Shield } from 'lucide-react';

const emailSchema = z.object({
  newEmail: z.string().email('Email inválido'),
  confirmEmail: z.string().email('Email inválido'),
}).refine(data => data.newEmail === data.confirmEmail, {
  message: 'Os emails não coincidem',
  path: ['confirmEmail'],
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'A password atual é obrigatória'),
  newPassword: z.string().min(6, 'A password deve ter pelo menos 6 caracteres'),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'As passwords não coincidem',
  path: ['confirmPassword'],
});

type EmailFormData = z.infer<typeof emailSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export default function Privacy() {
  const { user, updateEmail, updatePassword } = useAuth();
  const { toast } = useToast();
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  const emailForm = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    defaultValues: {
      newEmail: '',
      confirmEmail: '',
    },
  });

  const passwordForm = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onEmailSubmit = async (data: EmailFormData) => {
    setIsEmailLoading(true);
    try {
      await updateEmail(data.newEmail);
      toast({
        title: 'Email atualizado',
        description: 'Verifique a sua caixa de entrada para confirmar o novo email.',
      });
      emailForm.reset();
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Não foi possível atualizar o email.',
        variant: 'destructive',
      });
    } finally {
      setIsEmailLoading(false);
    }
  };

  const onPasswordSubmit = async (data: PasswordFormData) => {
    setIsPasswordLoading(true);
    try {
      await updatePassword(data.currentPassword, data.newPassword);
      toast({
        title: 'Password atualizada',
        description: 'A sua password foi alterada com sucesso.',
      });
      passwordForm.reset();
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Não foi possível atualizar a password.',
        variant: 'destructive',
      });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="font-serif text-3xl font-light mb-2">Privacidade e Segurança</h1>
            <p className="text-muted-foreground">Gerir as definições de segurança da sua conta</p>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Mail className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="font-serif text-lg">Alterar Email</CardTitle>
                  <CardDescription>Email atual: {user?.email}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Form {...emailForm}>
                <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-4">
                  <FormField
                    control={emailForm.control}
                    name="newEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Novo Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="novo@email.com"
                            data-testid="input-new-email"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={emailForm.control}
                    name="confirmEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirmar Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="Confirme o novo email"
                            data-testid="input-confirm-email"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormDescription className="text-xs">
                    Após a alteração, receberá um email de confirmação no novo endereço.
                  </FormDescription>
                  <Button type="submit" disabled={isEmailLoading} data-testid="button-update-email">
                    {isEmailLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Atualizar Email
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Lock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="font-serif text-lg">Alterar Password</CardTitle>
                  <CardDescription>Escolha uma password forte e única</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Palavra-passe Atual</FormLabel>
                        <FormControl>
                          <Input 
                            type="password"
                            placeholder="A sua password atual"
                            data-testid="input-current-password"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nova Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password"
                            placeholder="Mínimo 6 caracteres"
                            data-testid="input-new-password"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirmar Password</FormLabel>
                        <FormControl>
                          <Input 
                            type="password"
                            placeholder="Confirme a nova password"
                            data-testid="input-confirm-password"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={isPasswordLoading} data-testid="button-update-password">
                    {isPasswordLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Atualizar Password
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card className="border-muted">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <Shield className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="font-serif text-lg text-muted-foreground">Dicas de Segurança</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Use uma password com pelo menos 8 caracteres, incluindo letras, números e símbolos</li>
                <li>Não reutilize passwords de outros serviços</li>
                <li>Mantenha o seu email atualizado para recuperação de conta</li>
                <li>Nunca partilhe as suas credenciais com terceiros</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
