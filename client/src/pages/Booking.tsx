import { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingWidget from '@/components/BookingWidget';
import RoomCard, { type Room } from '@/components/RoomCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { differenceInDays, format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Check, CalendarDays, Users, ArrowLeft } from 'lucide-react';
import type { DateRange } from 'react-day-picker';

// todo: remove mock functionality
const mockRooms: Room[] = [
  {
    id: 1,
    category: 'basic',
    name: 'Quarto Conforto',
    description: 'Quarto acolhedor com todas as comodidades essenciais.',
    capacity: { adults: 2, kids: 0 },
    pricePerNight: 95,
    imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 2,
    category: 'premium',
    name: 'Suite Deluxe',
    description: 'Suite espaçosa com vista para o mar e amenidades de luxo.',
    capacity: { adults: 2, kids: 1 },
    pricePerNight: 180,
    imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 3,
    category: 'ultra',
    name: 'Suite Presidencial',
    description: 'A experiência definitiva em luxo.',
    capacity: { adults: 4, kids: 2 },
    pricePerNight: 350,
    imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    isActive: true
  }
];

type BookingStep = 'search' | 'select' | 'confirm';

export default function Booking() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const params = new URLSearchParams(search);
  const initialCheckIn = params.get('checkIn');
  const initialCheckOut = params.get('checkOut');
  const initialAdults = parseInt(params.get('adults') || '2');
  const initialKids = parseInt(params.get('kids') || '0');
  
  const [step, setStep] = useState<BookingStep>(
    initialCheckIn && initialCheckOut ? 'select' : 'search'
  );
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialCheckIn && initialCheckOut
      ? { from: parseISO(initialCheckIn), to: parseISO(initialCheckOut) }
      : undefined
  );
  const [adults, setAdults] = useState(initialAdults);
  const [kids, setKids] = useState(initialKids);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);

  useEffect(() => {
    if (dateRange?.from && dateRange?.to && step === 'select') {
      setIsLoading(true);
      // todo: remove mock functionality - fetch real availability
      setTimeout(() => {
        const filtered = mockRooms.filter(room => 
          room.capacity.adults >= adults && 
          room.capacity.kids >= kids
        );
        setAvailableRooms(filtered);
        setIsLoading(false);
      }, 800);
    }
  }, [dateRange, adults, kids, step]);

  const handleSearch = (data: { dates: DateRange; adults: number; kids: number }) => {
    setDateRange(data.dates);
    setAdults(data.adults);
    setKids(data.kids);
    setStep('select');
  };

  const handleSelectRoom = (room: Room) => {
    setSelectedRoom(room);
    setStep('confirm');
  };

  const handleConfirm = () => {
    if (!user) {
      toast({
        title: 'Autenticação necessária',
        description: 'Por favor, inicie sessão para confirmar a reserva.',
        variant: 'destructive'
      });
      setLocation('/login');
      return;
    }

    // todo: remove mock functionality - create real reservation
    toast({
      title: 'Reserva confirmada!',
      description: 'A sua reserva foi criada com sucesso.',
    });
    setLocation('/dashboard');
  };

  const nights = dateRange?.from && dateRange?.to 
    ? differenceInDays(dateRange.to, dateRange.from) 
    : 0;
  const totalPrice = selectedRoom ? selectedRoom.pricePerNight * nights : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="font-serif text-4xl font-light mb-4">Fazer Reserva</h1>
            <p className="text-muted-foreground">
              {step === 'search' && 'Selecione as datas e número de hóspedes'}
              {step === 'select' && 'Escolha o quarto ideal para a sua estadia'}
              {step === 'confirm' && 'Confirme os detalhes da sua reserva'}
            </p>
          </div>

          <div className="flex justify-center mb-8">
            <div className="flex items-center gap-2 text-sm">
              <Badge variant={step === 'search' ? 'default' : 'secondary'}>1. Datas</Badge>
              <div className="w-8 h-px bg-border" />
              <Badge variant={step === 'select' ? 'default' : 'secondary'}>2. Quarto</Badge>
              <div className="w-8 h-px bg-border" />
              <Badge variant={step === 'confirm' ? 'default' : 'secondary'}>3. Confirmar</Badge>
            </div>
          </div>

          {step === 'search' && (
            <div className="max-w-3xl mx-auto">
              <BookingWidget variant="page" onSearch={handleSearch} />
            </div>
          )}

          {step === 'select' && (
            <div>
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

              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableRooms.map((room) => (
                    <Card 
                      key={room.id} 
                      className="overflow-hidden cursor-pointer hover-elevate"
                      onClick={() => handleSelectRoom(room)}
                      data-testid={`card-select-room-${room.id}`}
                    >
                      <div className="relative aspect-[4/3]">
                        <img 
                          src={room.imageUrl} 
                          alt={room.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <CardContent className="p-5">
                        <h3 className="font-serif text-xl font-medium mb-2">{room.name}</h3>
                        <p className="text-sm text-muted-foreground mb-4">{room.description}</p>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-2xl font-semibold">{room.pricePerNight * nights}€</span>
                            <span className="text-sm text-muted-foreground"> total</span>
                          </div>
                          <Button data-testid={`button-select-${room.id}`}>Selecionar</Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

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

          {step === 'confirm' && selectedRoom && dateRange?.from && dateRange?.to && (
            <div className="max-w-2xl mx-auto">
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
                  <CardTitle className="font-serif text-xl">Resumo da Reserva</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex gap-4">
                    <img 
                      src={selectedRoom.imageUrl} 
                      alt={selectedRoom.name}
                      className="w-32 h-24 object-cover rounded-md"
                    />
                    <div>
                      <h3 className="font-medium">{selectedRoom.name}</h3>
                      <p className="text-sm text-muted-foreground">{selectedRoom.description}</p>
                    </div>
                  </div>

                  <div className="border-t pt-4 space-y-3">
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

                  <div className="border-t pt-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">{selectedRoom.pricePerNight}€ x {nights} noite{nights !== 1 ? 's' : ''}</span>
                      <span>{totalPrice}€</span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold">
                      <span>Total</span>
                      <span>{totalPrice}€</span>
                    </div>
                  </div>

                  <Button 
                    className="w-full gap-2" 
                    size="lg"
                    onClick={handleConfirm}
                    data-testid="button-confirm-booking"
                  >
                    <Check className="h-4 w-4" />
                    Confirmar Reserva
                  </Button>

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
    </div>
  );
}
