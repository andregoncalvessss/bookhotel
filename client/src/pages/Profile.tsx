import { useState, useEffect } from 'react';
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
import { Loader2, User, Phone, MapPin, Mail, Edit2, Check, X, Building, Globe } from 'lucide-react';
import { countryCodes, defaultCountryCode } from '@/lib/countryCodes';
import { countriesSorted, validatePostalCode, getPostalCodePlaceholder, getCountryByCode } from '@/lib/countries';

const profileSchema = z.object({
  fullName: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [postalCodeError, setPostalCodeError] = useState('');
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
      city: user?.city || '',
      postalCode: user?.postalCode || '',
      country: user?.country || 'PT',
    },
  });

  const watchedCountry = form.watch('country');
  const watchedPostalCode = form.watch('postalCode');

  useEffect(() => {
    if (watchedPostalCode && watchedCountry) {
      if (!validatePostalCode(watchedPostalCode, watchedCountry)) {
        const country = getCountryByCode(watchedCountry);
        setPostalCodeError(country?.postalCodePlaceholder 
          ? `Formato inválido. Exemplo: ${country.postalCodeExample || country.postalCodePlaceholder}`
          : 'Formato de código postal inválido');
      } else {
        setPostalCodeError('');
      }
    } else {
      setPostalCodeError('');
    }
  }, [watchedPostalCode, watchedCountry]);

  const onSubmit = async (data: ProfileFormData) => {
    if (postalCodeError) {
      toast({
        title: 'Código postal inválido',
        description: postalCodeError,
        variant: 'destructive',
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const fullPhone = data.phone ? `${phonePrefix} ${data.phone}` : undefined;
      await updateProfile({
        fullName: data.fullName,
        phone: fullPhone,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
        country: data.country,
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
      city: user?.city || '',
      postalCode: user?.postalCode || '',
      country: user?.country || 'PT',
    });
    setPostalCodeError('');
    setIsEditing(false);
  };

  const getFullAddress = () => {
    const parts = [
      user?.address,
      user?.city,
      user?.postalCode,
      user?.country ? getCountryByCode(user.country)?.name : null
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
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
                            <Select 
                              value={phonePrefix} 
                              onValueChange={(val) => setPhonePrefix(val.split('|')[0])}
                            >
                              <SelectTrigger className="w-[100px]" data-testid="select-profile-phone-prefix">
                                <SelectValue>
                                  {(() => {
                                    const selected = countryCodes.find(cc => cc.code === phonePrefix);
                                    return selected ? `${selected.flag} ${selected.code}` : phonePrefix;
                                  })()}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent className="max-h-[300px] overflow-y-auto">
                                {countryCodes.map((cc, index) => (
                                  <SelectItem key={`${cc.code}-${index}`} value={`${cc.code}|${cc.country}`}>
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

                    {/* Secção de Morada */}
                    <div className="space-y-4 pt-2">
                      <Label className="text-base font-medium flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Morada
                      </Label>
                      
                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Morada / Rua</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Rua, número, andar"
                                data-testid="input-profile-address"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cidade</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Cidade"
                                  data-testid="input-profile-city"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Código Postal</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder={getPostalCodePlaceholder(watchedCountry || 'PT')}
                                  className={postalCodeError ? 'border-destructive' : ''}
                                  data-testid="input-profile-postal-code"
                                  {...field} 
                                />
                              </FormControl>
                              {postalCodeError && (
                                <p className="text-xs text-destructive">{postalCodeError}</p>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>País</FormLabel>
                            <Select value={field.value || 'PT'} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger data-testid="select-profile-country">
                                  <SelectValue>
                                    {(() => {
                                      const country = getCountryByCode(field.value || 'PT');
                                      return country ? country.name : 'Selecionar país';
                                    })()}
                                  </SelectValue>
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-[300px] overflow-y-auto">
                                {countriesSorted.map((country) => (
                                  <SelectItem key={country.code} value={country.code}>
                                    {country.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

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
                      <div className="font-medium" data-testid="text-profile-address">
                        {getFullAddress() ? (
                          <div className="space-y-0.5">
                            {user?.address && <p>{user.address}</p>}
                            {(user?.postalCode || user?.city) && (
                              <p>{[user?.postalCode, user?.city].filter(Boolean).join(' ')}</p>
                            )}
                            {user?.country && (
                              <p className="text-muted-foreground">{getCountryByCode(user.country)?.name}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">Não definida</span>
                        )}
                      </div>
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
