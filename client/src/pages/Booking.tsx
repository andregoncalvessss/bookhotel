/**
 * ============================================================================
 * PÁGINA: RESERVA (BOOKING) - BookHotel
 * ============================================================================
 * Página de reserva em 4 passos para criar uma nova reserva.
 * 
 * Fluxo de reserva:
 * 1. SEARCH (Pesquisa): Selecionar datas e número de hóspedes
 * 2. SELECT (Seleção): Escolher um quarto disponível
 * 3. PERSONAL (Dados Pessoais): Preencher dados do hóspede
 * 4. CONFIRM (Confirmação): Revisar resumo e confirmar reserva
 * 
 * Requer autenticação para confirmar a reserva.
 * ============================================================================
 */

import { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingWidget from '@/components/BookingWidget';
import Pagination from '@/components/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { countryCodes, defaultCountryCode } from '@/lib/countryCodes';
import { countriesSorted, validatePostalCode, getPostalCodePlaceholder, getCountryByCode } from '@/lib/countries';
import { differenceInDays, format, parseISO, getDay } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Check, CalendarDays, Users, ArrowLeft, Images } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import Lightbox from '@/components/Lightbox';

const ROOMS_PER_PAGE = 6;

/**
 * Interface de um quarto disponível retornado pela pesquisa.
 */
interface AvailableRoom {
  id: number;
  categoryId: string;
  name: string;
  description: string | null;
  capacityAdults: number;
  capacityKids: number;
  imageUrl: string | null;
  images: string[] | null;    // Array de imagens do quarto
  amenities: string[] | null;
  isActive: boolean;
  category: string;           // Nome da categoria
  totalPrice: number | null;  // Preço total para o período
  nights: number;             // Número de noites
}

interface DailyPrice {
  date: string;
  dayOfWeek: number;
  price: number;
  isWeekend: boolean;
  seasonName: string;
}

interface PriceBreakdown {
  days: DailyPrice[];
  total: number;
}

/**
 * Obtém a imagem principal de um quarto.
 * Prioriza o array de imagens, depois imageUrl, depois imagem padrão.
 */
function getRoomImage(room: AvailableRoom, defaultImage: string): string {
  if (room.images && room.images.length > 0) {
    return room.images[0];
  }
  return room.imageUrl || defaultImage;
}

/**
 * Obtém todas as imagens de um quarto.
 * Retorna array de imagens ou array com imagem padrão.
 */
function getAllRoomImages(room: AvailableRoom, defaultImage: string): string[] {
  if (room.images && room.images.length > 0) {
    return room.images;
  }
  return room.imageUrl ? [room.imageUrl] : [defaultImage];
}

/**
 * Estados possíveis do fluxo de reserva.
 */
type BookingStep = 'search' | 'select' | 'personal' | 'confirm';

/**
 * Componente principal da página de Reserva.
 */
export default function Booking() {
  // Hooks de navegação e query string
  const search = useSearch();
  const [, setLocation] = useLocation();
  
  // Hooks de autenticação e notificações
  const { user, getAccessToken, updateProfile } = useAuth();
  const { toast } = useToast();
  
  // Processar parâmetros da URL (se vieram de outra página)
  const params = new URLSearchParams(search);
  const initialCheckIn = params.get('checkIn');
  const initialCheckOut = params.get('checkOut');
  const initialAdults = parseInt(params.get('adults') || '2');
  const initialKids = parseInt(params.get('kids') || '0');
  
  // =========================================================================
  // ESTADO DO COMPONENTE
  // =========================================================================
  
  // Passo atual do fluxo (se tem datas na URL, pula para seleção)
  const [step, setStep] = useState<BookingStep>(
    initialCheckIn && initialCheckOut ? 'select' : 'search'
  );
  
  // Datas selecionadas
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialCheckIn && initialCheckOut
      ? { from: parseISO(initialCheckIn), to: parseISO(initialCheckOut) }
      : undefined
  );
  
  // Número de hóspedes
  const [adults, setAdults] = useState(initialAdults);
  const [kids, setKids] = useState(initialKids);
  
  // Quarto selecionado e lista de disponíveis
  const [selectedRoom, setSelectedRoom] = useState<AvailableRoom | null>(null);
  const [availableRooms, setAvailableRooms] = useState<AvailableRoom[]>([]);
  
  // Estados de carregamento
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dados do hóspede (pré-preenchidos se autenticado)
  const [guestName, setGuestName] = useState(user?.fullName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [phonePrefix, setPhonePrefix] = useState(defaultCountryCode);
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  
  // Campos de morada
  const [guestAddress, setGuestAddress] = useState(user?.address || '');
  const [guestCity, setGuestCity] = useState(user?.city || '');
  const [guestPostalCode, setGuestPostalCode] = useState(user?.postalCode || '');
  const [guestCountry, setGuestCountry] = useState(user?.country || 'PT');
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);
  const [savePhoneToProfile, setSavePhoneToProfile] = useState(false);
  const [postalCodeError, setPostalCodeError] = useState('');

  const extractPhonePrefix = (phone: string | undefined): string => {
    if (!phone) return defaultCountryCode;
    const match = phone.match(/^(\+\d+)/);
    return match ? match[1] : defaultCountryCode;
  };

  const extractPhoneNumber = (phone: string | undefined): string => {
    if (!phone) return '';
    return phone.replace(/^\+\d+\s*/, '').trim();
  };
  
  // Estado do lightbox para galeria de imagens
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxRoomName, setLightboxRoomName] = useState('');
  
  // Paginação de quartos
  const [roomsPage, setRoomsPage] = useState(1);
  
  // Breakdown de preços diários
  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(null);
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);

  // =========================================================================
  // EFEITOS
  // =========================================================================
  
  /**
   * Atualiza os dados do hóspede quando o utilizador é carregado.
   * Preenche automaticamente com os dados do perfil.
   */
  useEffect(() => {
    if (user) {
      setGuestName(user.fullName || '');
      setGuestEmail(user.email || '');
      setPhonePrefix(extractPhonePrefix(user.phone));
      setGuestPhone(extractPhoneNumber(user.phone));
      setGuestAddress(user.address || '');
      setGuestCity(user.city || '');
      setGuestPostalCode(user.postalCode || '');
      setGuestCountry(user.country || 'PT');
    }
  }, [user]);

  /**
   * Valida o código postal quando o país ou código postal muda.
   */
  useEffect(() => {
    if (guestPostalCode && guestCountry) {
      if (!validatePostalCode(guestPostalCode, guestCountry)) {
        const country = getCountryByCode(guestCountry);
        setPostalCodeError(country?.postalCodePlaceholder 
          ? `Formato inválido. Exemplo: ${country.postalCodeExample || country.postalCodePlaceholder}`
          : 'Formato de código postal inválido');
      } else {
        setPostalCodeError('');
      }
    } else {
      setPostalCodeError('');
    }
  }, [guestPostalCode, guestCountry]);

  /**
   * Pesquisa quartos disponíveis quando as datas/hóspedes mudam.
   */
  useEffect(() => {
    if (dateRange?.from && dateRange?.to && step === 'select') {
      searchAvailableRooms();
    }
  }, [dateRange, adults, kids, step]);

  /**
   * Carrega o breakdown de preços diários quando entra no passo de confirmação.
   */
  useEffect(() => {
    if (step === 'confirm' && selectedRoom && dateRange?.from && dateRange?.to) {
      fetchPriceBreakdown();
    }
  }, [step, selectedRoom, dateRange]);

  const fetchPriceBreakdown = async () => {
    if (!selectedRoom || !dateRange?.from || !dateRange?.to) return;
    
    setIsLoadingPrices(true);
    try {
      const response = await fetch('/api/prices/daily-breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: selectedRoom.categoryId,
          checkIn: format(dateRange.from, 'yyyy-MM-dd'),
          checkOut: format(dateRange.to, 'yyyy-MM-dd'),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setPriceBreakdown(data);
      }
    } catch (error) {
      console.error('Erro ao obter preços diários:', error);
    } finally {
      setIsLoadingPrices(false);
    }
  };

  // =========================================================================
  // FUNÇÕES
  // =========================================================================
  
  /**
   * Pesquisa quartos disponíveis na API.
   * Chamada quando o utilizador avança para o passo de seleção.
   */
  const searchAvailableRooms = async () => {
    if (!dateRange?.from || !dateRange?.to) return;
    
    setIsLoading(true);
    setRoomsPage(1);
    try {
      const response = await fetch('/api/rooms/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkIn: format(dateRange.from, 'yyyy-MM-dd'),
          checkOut: format(dateRange.to, 'yyyy-MM-dd'),
          adults,
          children: kids,
        }),
      });

      if (!response.ok) {
        throw new Error('Erro ao pesquisar quartos');
      }

      const rooms = await response.json();
      setAvailableRooms(rooms);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível pesquisar quartos disponíveis.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const totalRoomPages = Math.ceil(availableRooms.length / ROOMS_PER_PAGE);
  const paginatedAvailableRooms = availableRooms.slice(
    (roomsPage - 1) * ROOMS_PER_PAGE,
    roomsPage * ROOMS_PER_PAGE
  );

  const handleRoomPageChange = (page: number) => {
    setRoomsPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * Processa a pesquisa do BookingWidget e avança para seleção.
   */
  const handleSearch = (data: { dates: DateRange; adults: number; kids: number }) => {
    setDateRange(data.dates);
    setAdults(data.adults);
    setKids(data.kids);
    setStep('select');
  };

  /**
   * Seleciona um quarto e avança para dados pessoais.
   */
  const handleSelectRoom = (room: AvailableRoom) => {
    setSelectedRoom(room);
    setStep('personal');
  };

  /**
   * Valida os dados pessoais e avança para confirmação.
   */
  const handlePersonalDataNext = () => {
    // Validar campos obrigatórios
    if (!guestName.trim()) {
      toast({
        title: 'Campo obrigatório',
        description: 'Por favor, preencha o seu nome completo.',
        variant: 'destructive'
      });
      return;
    }

    if (!guestEmail.trim()) {
      toast({
        title: 'Campo obrigatório',
        description: 'Por favor, preencha o seu email.',
        variant: 'destructive'
      });
      return;
    }

    // Validar formato do email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail)) {
      toast({
        title: 'Email inválido',
        description: 'Por favor, introduza um email válido.',
        variant: 'destructive'
      });
      return;
    }

    // Validar código postal se preenchido
    if (guestPostalCode && postalCodeError) {
      toast({
        title: 'Código postal inválido',
        description: postalCodeError,
        variant: 'destructive'
      });
      return;
    }

    // Avançar para confirmação
    setStep('confirm');
  };

  /**
   * Confirma a reserva enviando os dados para a API.
   * Requer autenticação.
   */
  const handleConfirm = async () => {
    // Verificar autenticação
    if (!user) {
      toast({
        title: 'Autenticação necessária',
        description: 'Por favor, inicie sessão para confirmar a reserva.',
        variant: 'destructive'
      });
      setLocation('/login');
      return;
    }

    if (!selectedRoom || !dateRange?.from || !dateRange?.to) return;

    // Validar campos obrigatórios
    if (!guestName || !guestEmail) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Por favor, preencha o nome e email.',
        variant: 'destructive'
      });
      return;
    }

    // Validar código postal se preenchido
    if (guestPostalCode && postalCodeError) {
      toast({
        title: 'Código postal inválido',
        description: postalCodeError,
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Obter token de autenticação
      const token = await getAccessToken();
      if (!token) {
        throw new Error('Sessão expirada');
      }

      // Enviar reserva para a API
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          roomId: selectedRoom.id,
          checkIn: format(dateRange.from, 'yyyy-MM-dd'),
          checkOut: format(dateRange.to, 'yyyy-MM-dd'),
          adults,
          children: kids,
          guestName,
          guestEmail,
          guestPhone: guestPhone ? `${phonePrefix} ${guestPhone}` : undefined,
          specialRequests: notes || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erro ao criar reserva');
      }

      // Se alguma checkbox estiver selecionada, guardar dados no perfil
      if ((saveAddressToProfile || savePhoneToProfile) && user) {
        try {
          const profileUpdates: Record<string, string | undefined> = {};
          
          if (saveAddressToProfile) {
            profileUpdates.address = guestAddress || undefined;
            profileUpdates.city = guestCity || undefined;
            profileUpdates.postalCode = guestPostalCode || undefined;
            profileUpdates.country = guestCountry || undefined;
          }
          
          if (savePhoneToProfile && guestPhone) {
            profileUpdates.phone = `${phonePrefix} ${guestPhone}`;
          }
          
          await updateProfile(profileUpdates);
          toast({
            title: 'Perfil atualizado',
            description: 'Os seus dados foram guardados no perfil.',
          });
        } catch (profileError) {
          console.error('Erro ao guardar dados no perfil:', profileError);
          toast({
            title: 'Aviso',
            description: 'Reserva confirmada, mas não foi possível guardar os dados no perfil.',
            variant: 'destructive',
          });
        }
      }

      // Sucesso - redirecionar para o dashboard
      toast({
        title: 'Reserva confirmada!',
        description: 'A sua reserva foi criada com sucesso.',
      });
      setLocation('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Não foi possível criar a reserva.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cálculos derivados
  const nights = dateRange?.from && dateRange?.to 
    ? differenceInDays(dateRange.to, dateRange.from) 
    : 0;
  const totalPrice = selectedRoom?.totalPrice ?? 0;

  // Imagem padrão para quartos sem imagem
  const defaultImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';

  // =========================================================================
  // RENDERIZAÇÃO
  // =========================================================================

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Título da página */}
          <div className="text-center mb-8">
            <h1 className="font-serif text-4xl font-light mb-4">Fazer Reserva</h1>
            <p className="text-muted-foreground">
              {step === 'search' && 'Selecione as datas e número de hóspedes'}
              {step === 'select' && 'Escolha o quarto ideal para a sua estadia'}
              {step === 'personal' && 'Preencha os seus dados pessoais'}
              {step === 'confirm' && 'Reveja e confirme a sua reserva'}
            </p>
          </div>

          {/* Indicador de progresso (4 passos) */}
          <div className="flex justify-center mb-8">
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <Badge variant={step === 'search' ? 'default' : 'secondary'} data-testid="badge-step-search">1. Datas</Badge>
              <div className="w-6 h-px bg-border" />
              <Badge variant={step === 'select' ? 'default' : 'secondary'} data-testid="badge-step-select">2. Quarto</Badge>
              <div className="w-6 h-px bg-border" />
              <Badge variant={step === 'personal' ? 'default' : 'secondary'} data-testid="badge-step-personal">3. Dados Pessoais</Badge>
              <div className="w-6 h-px bg-border" />
              <Badge variant={step === 'confirm' ? 'default' : 'secondary'} data-testid="badge-step-confirm">4. Confirmar</Badge>
            </div>
          </div>

          {/* ============================================================= */}
          {/* PASSO 1: PESQUISA DE DATAS */}
          {/* ============================================================= */}
          {step === 'search' && (
            <div className="max-w-3xl mx-auto">
              <BookingWidget variant="page" onSearch={handleSearch} />
            </div>
          )}

          {/* ============================================================= */}
          {/* PASSO 2: SELEÇÃO DE QUARTO */}
          {/* ============================================================= */}
          {step === 'select' && (
            <div>
              {/* Cabeçalho com botão voltar e resumo da pesquisa */}
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <Button 
                  variant="ghost" 
                  onClick={() => setStep('search')}
                  className="gap-2"
                  data-testid="button-back-search"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Alterar datas
                </Button>
                
                {/* Resumo da pesquisa */}
                {dateRange?.from && dateRange?.to && (
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      <span>
                        {format(dateRange.from, 'dd MMM', { locale: pt })} - {format(dateRange.to, 'dd MMM yyyy', { locale: pt })}
                        <span className="ml-1">({nights} noite{nights !== 1 ? 's' : ''})</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>{adults} adulto{adults !== 1 ? 's' : ''}{kids > 0 ? `, ${kids} criança${kids !== 1 ? 's' : ''}` : ''}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Lista de quartos disponíveis */}
              {isLoading ? (
                // Skeletons enquanto carrega
                (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <Skeleton className="aspect-[4/3]" />
                      <CardContent className="p-5">
                        <Skeleton className="h-6 w-2/3 mb-2" />
                        <Skeleton className="h-4 w-full mb-4" />
                        <Skeleton className="h-10 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>)
              ) : (
                // Grelha de quartos disponíveis
                (<>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paginatedAvailableRooms.map((room) => (
                    <Card 
                      key={room.id} 
                      className="overflow-hidden cursor-pointer hover-elevate"
                      onClick={() => handleSelectRoom(room)}
                      data-testid={`card-select-room-${room.id}`}
                    >
                      {/* Imagem do quarto - clicável para abrir galeria */}
                      <div 
                        className="relative aspect-[4/3] cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          const images = getAllRoomImages(room, defaultImage);
                          setLightboxImages(images);
                          setLightboxRoomName(room.name);
                          setLightboxOpen(true);
                        }}
                      >
                        <img 
                          src={getRoomImage(room, defaultImage)} 
                          alt={room.name}
                          className="w-full h-full object-cover"
                        />
                        <Badge className="absolute top-2 right-2 ml-[30px] mr-[30px]" variant="secondary">
                          {room.category}
                        </Badge>
                        {/* Indicador de número de imagens */}
                        {getAllRoomImages(room, defaultImage).length > 1 && (
                          <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/50 text-white text-xs px-2 py-1 rounded-md pt-[4px] pb-[4px] pl-[8px] pr-[8px] ml-[0px] mr-[0px] mt-[20px] mb-[20px]">
                            <Images className="h-3 w-3" />
                            <span>{getAllRoomImages(room, defaultImage).length}</span>
                          </div>
                        )}
                      </div>
                      {/* Informações do quarto */}
                      <CardContent className="p-5">
                        <h3 className="font-serif text-xl font-medium mb-2">{room.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{room.description}</p>
                        <p className="text-xs text-muted-foreground mb-4">
                          Até {room.capacityAdults} adulto{room.capacityAdults !== 1 ? 's' : ''}
                          {room.capacityKids > 0 ? ` e ${room.capacityKids} criança${room.capacityKids !== 1 ? 's' : ''}` : ''}
                        </p>
                        {/* Preço e botão */}
                        <div className="flex items-center justify-between">
                          <div>
                            {room.totalPrice !== null ? (
                              <>
                                <span className="text-2xl font-semibold">{room.totalPrice.toFixed(2)}€</span>
                                <span className="text-sm text-muted-foreground"> total</span>
                              </>
                            ) : (
                              <span className="text-sm text-muted-foreground">Preço indisponível</span>
                            )}
                          </div>
                          <Button data-testid={`button-select-${room.id}`}>Selecionar</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  </div>
                  
                  {totalRoomPages > 1 && (
                    <Pagination
                      currentPage={roomsPage}
                      totalPages={totalRoomPages}
                      onPageChange={handleRoomPageChange}
                    />
                  )}
                </>)
              )}

              {/* Mensagem quando não há quartos disponíveis */}
              {!isLoading && availableRooms.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">
                    Nenhum quarto disponível para as datas e número de hóspedes selecionados.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setStep('search')}
                    className="mt-4"
                  >
                    Alterar pesquisa
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* PASSO 3: DADOS PESSOAIS */}
          {/* ============================================================= */}
          {step === 'personal' && selectedRoom && dateRange?.from && dateRange?.to && (
            <div className="max-w-2xl mx-auto">
              {/* Botão voltar */}
              <Button 
                variant="ghost" 
                onClick={() => setStep('select')}
                className="gap-2 mb-6"
                data-testid="button-back-select"
              >
                <ArrowLeft className="h-4 w-4" />
                Escolher outro quarto
              </Button>

              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-xl">Dados Pessoais</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Mini resumo do quarto selecionado */}
                  <div className="flex gap-4 p-3 bg-muted rounded-md">
                    <img 
                      src={getRoomImage(selectedRoom, defaultImage)} 
                      alt={selectedRoom.name}
                      className="w-20 h-16 object-cover rounded-md"
                    />
                    <div>
                      <h4 className="font-medium text-sm">{selectedRoom.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        {format(dateRange.from, "d MMM", { locale: pt })} - {format(dateRange.to, "d MMM yyyy", { locale: pt })} ({nights} noite{nights !== 1 ? 's' : ''})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {adults} adulto{adults !== 1 ? 's' : ''}{kids > 0 ? `, ${kids} criança${kids !== 1 ? 's' : ''}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Formulário de dados do hóspede */}
                  <div className="border-t pt-4 space-y-4">
                    <h4 className="font-medium">Dados do Hóspede</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestName">Nome Completo *</Label>
                        <Input
                          id="guestName"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Seu nome completo"
                          data-testid="input-guest-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestEmail">Email *</Label>
                        <Input
                          id="guestEmail"
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="seu@email.com"
                          data-testid="input-guest-email"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="guestPhone">Telemóvel</Label>
                        <div className="flex gap-2">
                          <Select 
                            value={phonePrefix} 
                            onValueChange={(val) => setPhonePrefix(val.split('|')[0])}
                          >
                            <SelectTrigger className="w-[100px]" data-testid="select-phone-prefix">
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
                          <Input
                            id="guestPhone"
                            value={guestPhone}
                            onChange={(e) => setGuestPhone(e.target.value)}
                            placeholder="912 345 678"
                            className="flex-1"
                            data-testid="input-guest-phone"
                          />
                        </div>
                        {user && guestPhone && (
                          <div className="flex items-center space-x-2 mt-2">
                            <Checkbox
                              id="savePhone"
                              checked={savePhoneToProfile}
                              onCheckedChange={(checked) => setSavePhoneToProfile(checked === true)}
                              data-testid="checkbox-save-phone"
                            />
                            <Label 
                              htmlFor="savePhone" 
                              className="text-sm font-normal cursor-pointer"
                            >
                              Guardar este número de telemóvel no meu perfil
                            </Label>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="notes">Notas / Pedidos especiais</Label>
                        <Textarea
                          id="notes"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Algum pedido especial?"
                          className="resize-none"
                          data-testid="input-notes"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Campos de Morada */}
                  <div className="border-t pt-4 space-y-4">
                    <h4 className="font-medium">Morada</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="guestAddress">Morada / Rua</Label>
                        <Input
                          id="guestAddress"
                          value={guestAddress}
                          onChange={(e) => setGuestAddress(e.target.value)}
                          placeholder="Rua, número, andar"
                          data-testid="input-guest-address"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestCity">Cidade</Label>
                        <Input
                          id="guestCity"
                          value={guestCity}
                          onChange={(e) => setGuestCity(e.target.value)}
                          placeholder="Cidade"
                          data-testid="input-guest-city"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestPostalCode">Código Postal</Label>
                        <Input
                          id="guestPostalCode"
                          value={guestPostalCode}
                          onChange={(e) => setGuestPostalCode(e.target.value)}
                          placeholder={getPostalCodePlaceholder(guestCountry)}
                          className={postalCodeError ? 'border-destructive' : ''}
                          data-testid="input-guest-postal-code"
                        />
                        {postalCodeError && (
                          <p className="text-xs text-destructive">{postalCodeError}</p>
                        )}
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="guestCountry">País</Label>
                        <Select value={guestCountry} onValueChange={setGuestCountry}>
                          <SelectTrigger data-testid="select-guest-country">
                            <SelectValue>
                              {(() => {
                                const country = getCountryByCode(guestCountry);
                                return country ? country.name : 'Selecionar país';
                              })()}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="max-h-[300px] overflow-y-auto">
                            {countriesSorted.map((country) => (
                              <SelectItem key={country.code} value={country.code}>
                                {country.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Checkbox para guardar morada no perfil */}
                      {user && (
                        <div className="flex items-center space-x-2 md:col-span-2">
                          <Checkbox
                            id="saveAddress"
                            checked={saveAddressToProfile}
                            onCheckedChange={(checked) => setSaveAddressToProfile(checked === true)}
                            data-testid="checkbox-save-address"
                          />
                          <Label 
                            htmlFor="saveAddress" 
                            className="text-sm font-normal cursor-pointer"
                          >
                            Guardar esta morada no meu perfil para futuras reservas
                          </Label>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Botão Próximo */}
                  <Button 
                    className="w-full gap-2" 
                    size="lg"
                    onClick={handlePersonalDataNext}
                    data-testid="button-next-confirm"
                  >
                    Próximo: Rever e Confirmar
                    <ArrowLeft className="h-4 w-4 rotate-180" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ============================================================= */}
          {/* PASSO 4: CONFIRMAR */}
          {/* ============================================================= */}
          {step === 'confirm' && selectedRoom && dateRange?.from && dateRange?.to && (
            <div className="max-w-2xl mx-auto">
              {/* Botão voltar */}
              <Button 
                variant="ghost" 
                onClick={() => setStep('personal')}
                className="gap-2 mb-6"
                data-testid="button-back-personal"
              >
                <ArrowLeft className="h-4 w-4" />
                Alterar dados pessoais
              </Button>

              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-xl">Confirmar Reserva</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Resumo do quarto selecionado - imagem clicável */}
                  <div className="flex gap-4">
                    <div 
                      className="relative cursor-pointer"
                      onClick={() => {
                        const images = getAllRoomImages(selectedRoom, defaultImage);
                        setLightboxImages(images);
                        setLightboxRoomName(selectedRoom.name);
                        setLightboxOpen(true);
                      }}
                    >
                      <img 
                        src={getRoomImage(selectedRoom, defaultImage)} 
                        alt={selectedRoom.name}
                        className="w-32 h-24 object-cover rounded-md"
                      />
                      {/* Indicador de número de imagens */}
                      {getAllRoomImages(selectedRoom, defaultImage).length > 1 && (
                        <div className="absolute bottom-1 left-1 flex items-center gap-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded">
                          <Images className="h-2.5 w-2.5" />
                          <span>{getAllRoomImages(selectedRoom, defaultImage).length}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-medium">{selectedRoom.name}</h3>
                      <p className="text-sm text-muted-foreground">{selectedRoom.description}</p>
                      <Badge variant="secondary" className="mt-1">{selectedRoom.category}</Badge>
                    </div>
                  </div>

                  {/* Detalhes da reserva */}
                  <div className="border-t pt-4 space-y-3">
                    <h4 className="font-medium">Detalhes da Estadia</h4>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Check-in</span>
                      <span>{format(dateRange.from, "EEEE, d 'de' MMMM yyyy", { locale: pt })}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Check-out</span>
                      <span>{format(dateRange.to, "EEEE, d 'de' MMMM yyyy", { locale: pt })}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Hóspedes</span>
                      <span>{adults} adulto{adults !== 1 ? 's' : ''}{kids > 0 ? `, ${kids} criança${kids !== 1 ? 's' : ''}` : ''}</span>
                    </div>
                  </div>

                  {/* Resumo dos dados pessoais */}
                  <div className="border-t pt-4 space-y-3">
                    <h4 className="font-medium">Dados do Hóspede</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Nome</span>
                        <span>{guestName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Email</span>
                        <span>{guestEmail}</span>
                      </div>
                      {guestPhone && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Telemóvel</span>
                          <span>{phonePrefix} {guestPhone}</span>
                        </div>
                      )}
                      {guestAddress && (
                        <div className="flex justify-between md:col-span-2">
                          <span className="text-muted-foreground">Morada</span>
                          <span className="text-right">
                            {guestAddress}
                            {guestCity && `, ${guestCity}`}
                            {guestPostalCode && ` ${guestPostalCode}`}
                            {guestCountry && (() => {
                              const country = getCountryByCode(guestCountry);
                              return country ? `, ${country.name}` : '';
                            })()}
                          </span>
                        </div>
                      )}
                      {notes && (
                        <div className="flex justify-between md:col-span-2">
                          <span className="text-muted-foreground">Notas</span>
                          <span className="text-right">{notes}</span>
                        </div>
                      )}
                    </div>
                    <Button 
                      variant="ghost" 
                      className="p-0 h-auto text-sm text-primary underline-offset-4 hover:underline"
                      onClick={() => setStep('personal')}
                      data-testid="button-edit-personal"
                    >
                      Editar dados pessoais
                    </Button>
                  </div>

                  {/* Calendário de Preços Diários */}
                  <div className="border-t pt-4 space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Preços por Noite
                    </h4>
                    
                    {isLoadingPrices ? (
                      <div className="space-y-2">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ) : priceBreakdown ? (
                      <div className="space-y-3">
                        {/* Grid de preços diários estilo calendário */}
                        <div className="grid grid-cols-7 gap-1 text-center text-xs">
                          {/* Cabeçalho dos dias da semana */}
                          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, i) => (
                            <div 
                              key={day} 
                              className={`py-1 font-medium ${i === 0 || i === 6 ? 'text-primary' : 'text-muted-foreground'}`}
                            >
                              {day}
                            </div>
                          ))}
                          
                          {/* Células vazias antes do primeiro dia */}
                          {priceBreakdown.days.length > 0 && 
                            Array.from({ length: priceBreakdown.days[0].dayOfWeek }).map((_, i) => (
                              <div key={`empty-${i}`} className="py-2" />
                            ))
                          }
                          
                          {/* Dias com preços */}
                          {priceBreakdown.days.map((day) => (
                            <div 
                              key={day.date}
                              className={`py-2 px-1 rounded-md ${
                                day.isWeekend 
                                  ? 'bg-primary/10 text-primary' 
                                  : 'bg-muted'
                              }`}
                              title={`${format(parseISO(day.date), "EEEE, d 'de' MMMM", { locale: pt })} - ${day.seasonName}`}
                              data-testid={`price-day-${day.date}`}
                            >
                              <div className="font-medium">
                                {format(parseISO(day.date), 'd')}
                              </div>
                              <div className="text-[10px] font-semibold">
                                {day.price.toFixed(0)}€
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        {/* Legenda */}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-muted" />
                            <span>Dias de semana</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-primary/10" />
                            <span>Fim de semana</span>
                          </div>
                        </div>
                        
                        {/* Lista detalhada de preços */}
                        <details className="text-sm">
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            Ver detalhes por dia
                          </summary>
                          <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                            {priceBreakdown.days.map((day) => (
                              <div 
                                key={day.date} 
                                className="flex justify-between py-1 px-2 rounded hover:bg-muted"
                              >
                                <span className={day.isWeekend ? 'text-primary' : ''}>
                                  {format(parseISO(day.date), "EEE, d MMM", { locale: pt })}
                                  {day.isWeekend && <Badge variant="secondary" className="ml-2 text-[10px]">Fim de semana</Badge>}
                                </span>
                                <span className="font-medium">{day.price.toFixed(2)}€</span>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Não foi possível carregar os preços diários.
                      </p>
                    )}
                  </div>

                  {/* Resumo de preços */}
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">{nights} noite{nights !== 1 ? 's' : ''}</span>
                      <span>{totalPrice.toFixed(2)}€</span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold">
                      <span>Total</span>
                      <span>{totalPrice.toFixed(2)}€</span>
                    </div>
                  </div>

                  {/* Botão de confirmação */}
                  <Button 
                    className="w-full gap-2" 
                    size="lg"
                    onClick={handleConfirm}
                    disabled={isSubmitting}
                    data-testid="button-confirm-booking"
                  >
                    <Check className="h-4 w-4" />
                    {isSubmitting ? 'A processar...' : 'Confirmar Reserva'}
                  </Button>

                  {/* Nota legal */}
                  <p className="text-xs text-center text-muted-foreground">
                    Ao confirmar, aceita os nossos termos e condições. 
                    Cancelamento gratuito até 48h antes do check-in.
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
      <Footer />
      {/* Lightbox para galeria de imagens */}
      <Lightbox
        images={lightboxImages}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        roomName={lightboxRoomName}
      />
    </div>
  );
}
