import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User, Phone, MapPin, Mail, Edit2, Check, X } from 'lucide-react';
import { countryCodes, defaultCountryCode } from '@/lib/countryCodes';

const profileSchema = z.object({
  fullName: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  phone: z.string().optional(),
  address: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [phonePrefix, setPhonePrefix] = useState(() => {
    if (user?.phone) {
      const match = user.phone.match(/^(\+\d+)/);
      return match ? match[1] : defaultCountryCode;
    }
    return defaultCountryCode;
  });

  const getPhoneNumber = () => {
    if (user?.phone) {
      return user.phone.replace(/^\+\d+\s*/, '');
    }
    return '';
  };

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: getPhoneNumber(),
      address: user?.address || '',
    },
  });

  const onSubmit = async (data: ProfileFormData) => {
    setIsLoading(true);
    try {
      const fullPhone = data.phone ? `${phonePrefix} ${data.phone}` : undefined;
      await updateProfile({
        fullName: data.fullName,
        phone: fullPhone,
        address: data.address,
      });
      toast({
        title: 'Perfil atualizado',
        description: 'Os seus dados foram guardados com sucesso.',
      });
      setIsEditing(false);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar o perfil.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    form.reset({
      fullName: user?.fullName || '',
      phone: getPhoneNumber(),
      address: user?.address || '',
    });
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <h1 className="font-serif text-3xl font-light mb-8 text-center">Meu Perfil</h1>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="font-serif text-xl">Dados Pessoais</CardTitle>
                <CardDescription>Gerir as suas informações pessoais</CardDescription>
              </div>
              {!isEditing && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsEditing(true)}
                  data-testid="button-edit-profile"
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nome Completo</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="O seu nome completo"
                              data-testid="input-profile-name"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-2">
                      <Label>Email</Label>
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{user?.email}</span>
                        <span className="text-xs text-muted-foreground ml-auto">(alterar em Privacidade)</span>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telemóvel</FormLabel>
                          <div className="flex gap-2">
                            <Select value={phonePrefix} onValueChange={setPhonePrefix}>
                              <SelectTrigger className="w-[100px]" data-testid="select-profile-phone-prefix">
                                <SelectValue>
                                  {(() => {
                                    const selected = countryCodes.find(cc => cc.code === phonePrefix);
                                    return selected ? `${selected.flag} ${selected.code}` : phonePrefix;
                                  })()}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent className="max-h-[300px] overflow-y-auto">
                                {countryCodes.map((cc) => (
                                  <SelectItem key={`${cc.code}-${cc.country}`} value={cc.code}>
                                    <span className="flex items-center gap-2">
                                      <span>{cc.flag}</span>
                                      <span>{cc.country}</span>
                                      <span className="text-muted-foreground">{cc.code}</span>
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormControl>
                              <Input 
                                placeholder="912 345 678"
                                className="flex-1"
                                data-testid="input-profile-phone"
                                {...field} 
                              />
                            </FormControl>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Morada</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="A sua morada completa"
                              data-testid="input-profile-address"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-2 justify-end pt-4">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={handleCancel}
                        disabled={isLoading}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={isLoading} data-testid="button-save-profile">
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4 mr-2" />
                        )}
                        Guardar
                      </Button>
                    </div>
                  </form>
                </Form>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Nome Completo</p>
                      <p className="font-medium" data-testid="text-profile-name">
                        {user?.fullName || <span className="text-muted-foreground italic">Não definido</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium" data-testid="text-profile-email">{user?.email}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Telemóvel</p>
                      <p className="font-medium" data-testid="text-profile-phone">
                        {user?.phone || <span className="text-muted-foreground italic">Não definido</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Morada</p>
                      <p className="font-medium" data-testid="text-profile-address">
                        {user?.address || <span className="text-muted-foreground italic">Não definida</span>}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
