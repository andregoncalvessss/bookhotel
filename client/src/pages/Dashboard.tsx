import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Link } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CalendarPlus, CalendarDays, Users, X, Eye, Phone, Mail, User, CreditCard, Clock, Bed, FileText } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { pt } from 'date-fns/locale';

interface ReservationData {
  id: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  adults: number;
  kids: number;
  totalPrice: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  notes: string | null;
  createdAt: string;
  room?: {
    id: number;
    name: string;
    categoryId: string;
    imageUrl: string | null;
  };
}

const statusLabels = {
  pending: 'Pendente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada'
};

const statusVariants: Record<string, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  confirmed: 'default',
  cancelled: 'destructive'
};

const categoryLabels: Record<string, string> = {
  basic: 'Básico',
  premium: 'Premium',
  ultra: 'Ultra'
};

const defaultImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=400&q=80';

export default function Dashboard() {
  const { user, getAccessToken } = useAuth();
  const { toast } = useToast();
  const [reservations, setReservations] = useState<ReservationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<ReservationData | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      const response = await fetch('/api/reservations/my', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Erro ao carregar reservas');
      }

      const data = await response.json();
      setReservations(data);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar as reservas.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const upcomingReservations = reservations.filter(r => 
    r.checkIn >= today && r.status !== 'cancelled'
  );
  const pastReservations = reservations.filter(r => 
    r.checkOut < today || r.status === 'cancelled'
  );

  const handleCancelClick = (reservation: ReservationData) => {
    setSelectedReservation(reservation);
    setCancelDialogOpen(true);
  };

  const handleViewDetails = (reservation: ReservationData) => {
    setSelectedReservation(reservation);
    setDetailsDialogOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedReservation) return;

    setIsCancelling(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Sessão expirada');

      const response = await fetch(`/api/reservations/${selectedReservation.id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Erro ao cancelar reserva');
      }

      setReservations(prev => 
        prev.map(r => 
          r.id === selectedReservation.id 
            ? { ...r, status: 'cancelled' as const } 
            : r
        )
      );

      toast({
        title: 'Reserva cancelada',
        description: 'A sua reserva foi cancelada com sucesso.',
      });
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível cancelar a reserva.',
        variant: 'destructive',
      });
    } finally {
      setIsCancelling(false);
      setCancelDialogOpen(false);
      setSelectedReservation(null);
    }
  };

  const ReservationItem = ({ reservation, showActions = true }: { reservation: ReservationData; showActions?: boolean }) => (
    <Card className="overflow-hidden" data-testid={`card-reservation-${reservation.id}`}>
      <CardContent className="p-0">
        <div className="flex flex-col md:flex-row">
          <div className="w-full md:w-48 h-32 md:h-auto">
            <img 
              src={reservation.room?.imageUrl || defaultImage}
              alt={reservation.room?.name || 'Quarto'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="font-serif text-lg font-medium">
                  {reservation.room?.name || `Quarto #${reservation.roomId}`}
                </h3>
                <Badge variant={statusVariants[reservation.status]}>
                  {statusLabels[reservation.status]}
                </Badge>
              </div>
              <span className="text-xl font-semibold">
                {parseFloat(reservation.totalPrice).toFixed(2)}€
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-muted-foreground mt-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                <span>
                  {format(parseISO(reservation.checkIn), 'dd MMM', { locale: pt })} - {format(parseISO(reservation.checkOut), 'dd MMM yyyy', { locale: pt })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span>
                  {reservation.adults} adulto{reservation.adults !== 1 ? 's' : ''}
                  {reservation.kids > 0 ? `, ${reservation.kids} criança${reservation.kids !== 1 ? 's' : ''}` : ''}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleViewDetails(reservation)}
                data-testid={`button-view-${reservation.id}`}
              >
                <Eye className="h-4 w-4 mr-1" />
                Ver Reserva
              </Button>
              {showActions && reservation.status !== 'cancelled' && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleCancelClick(reservation)}
                  className="text-destructive hover:text-destructive"
                  data-testid={`button-cancel-${reservation.id}`}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const ReservationDetailsModal = () => {
    if (!selectedReservation) return null;

    const nights = differenceInDays(
      parseISO(selectedReservation.checkOut), 
      parseISO(selectedReservation.checkIn)
    );
    const pricePerNight = parseFloat(selectedReservation.totalPrice) / nights;

    return (
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0">
          <div className="relative h-48 overflow-hidden">
            <img 
              src={selectedReservation.room?.imageUrl || defaultImage}
              alt={selectedReservation.room?.name || 'Quarto'}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6">
              <Badge variant={statusVariants[selectedReservation.status]} className="mb-2">
                {statusLabels[selectedReservation.status]}
              </Badge>
              <h2 className="font-serif text-2xl font-medium text-white">
                {selectedReservation.room?.name || `Quarto #${selectedReservation.roomId}`}
              </h2>
              {selectedReservation.room?.categoryId && (
                <p className="text-white/80 text-sm">
                  Categoria: {categoryLabels[selectedReservation.room.categoryId] || selectedReservation.room.categoryId}
                </p>
              )}
            </div>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-12rem)]">
            <DialogHeader className="sr-only">
              <DialogTitle>Detalhes da Reserva</DialogTitle>
              <DialogDescription>
                Informações completas sobre a reserva #{selectedReservation.id}
              </DialogDescription>
            </DialogHeader>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Datas da Estadia
                  </h3>
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Check-in</span>
                      <span className="font-medium">
                        {format(parseISO(selectedReservation.checkIn), "EEEE, d 'de' MMMM 'de' yyyy", { locale: pt })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Check-out</span>
                      <span className="font-medium">
                        {format(parseISO(selectedReservation.checkOut), "EEEE, d 'de' MMMM 'de' yyyy", { locale: pt })}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duração</span>
                      <span className="font-medium">{nights} noite{nights !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Hóspedes
                  </h3>
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Adultos</span>
                      <span className="font-medium">{selectedReservation.adults}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Crianças</span>
                      <span className="font-medium">{selectedReservation.kids}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Dados do Hóspede
                  </h3>
                  <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedReservation.guestName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{selectedReservation.guestEmail}</span>
                    </div>
                    {selectedReservation.guestPhone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedReservation.guestPhone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Resumo do Pagamento
                  </h3>
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Preço por noite</span>
                      <span>{pricePerNight.toFixed(2)}€</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Noites</span>
                      <span>x {nights}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Total</span>
                      <span>{parseFloat(selectedReservation.totalPrice).toFixed(2)}€</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {selectedReservation.notes && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Observações
                </h3>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm">{selectedReservation.notes}</p>
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>
                    Reserva criada em {format(parseISO(selectedReservation.createdAt), "d 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: pt })}
                  </span>
                </div>
                <span>Reserva #{selectedReservation.id}</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="font-serif text-3xl font-light mb-1">Minhas Reservas</h1>
              <p className="text-muted-foreground">
                Bem-vindo, {user?.fullName || user?.email?.split('@')[0] || 'Hóspede'}
              </p>
            </div>
            <Link href="/reservar">
              <Button className="gap-2" data-testid="button-new-reservation">
                <CalendarPlus className="h-4 w-4" />
                Nova Reserva
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <Skeleton className="w-48 h-32" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-6 w-1/3" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/4" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Tabs defaultValue="upcoming">
              <TabsList className="mb-6">
                <TabsTrigger value="upcoming" data-testid="tab-upcoming">
                  Próximas ({upcomingReservations.length})
                </TabsTrigger>
                <TabsTrigger value="past" data-testid="tab-past">
                  Histórico ({pastReservations.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming" className="space-y-4">
                {upcomingReservations.length === 0 ? (
                  <div className="text-center py-12 bg-card rounded-lg">
                    <p className="text-muted-foreground mb-4">
                      Não tem reservas futuras.
                    </p>
                    <Link href="/reservar">
                      <Button>Fazer uma reserva</Button>
                    </Link>
                  </div>
                ) : (
                  upcomingReservations.map((reservation) => (
                    <ReservationItem key={reservation.id} reservation={reservation} />
                  ))
                )}
              </TabsContent>

              <TabsContent value="past" className="space-y-4">
                {pastReservations.length === 0 ? (
                  <div className="text-center py-12 bg-card rounded-lg">
                    <p className="text-muted-foreground">
                      Não tem reservas anteriores.
                    </p>
                  </div>
                ) : (
                  pastReservations.map((reservation) => (
                    <ReservationItem key={reservation.id} reservation={reservation} showActions={false} />
                  ))
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </main>
      <Footer />

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar Reserva</DialogTitle>
            <DialogDescription>
              Tem a certeza que deseja cancelar esta reserva? Esta ação não pode ser revertida.
            </DialogDescription>
          </DialogHeader>
          {selectedReservation && (
            <div className="py-4">
              <p className="font-medium">{selectedReservation.room?.name || 'Quarto'}</p>
              <p className="text-sm text-muted-foreground">
                {parseFloat(selectedReservation.totalPrice).toFixed(2)}€
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)} disabled={isCancelling}>
              Voltar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmCancel} 
              disabled={isCancelling}
              data-testid="button-confirm-cancel"
            >
              {isCancelling ? 'A cancelar...' : 'Cancelar Reserva'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReservationDetailsModal />
    </div>
  );
}
