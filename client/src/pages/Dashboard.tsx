import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Pagination from '@/components/Pagination';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CalendarPlus, CalendarDays, Users, X, Eye, DoorOpen } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import ReservationDetailsModal from '@/components/ReservationDetailsModal';
import Lightbox from '@/components/Lightbox';

interface ReservationData {
  id: number;
  roomId: number;
  roomNumberId?: number | null;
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
    images?: string[];
  };
  roomNumber?: {
    id: number;
    number: string;
    floor?: number | null;
  } | null;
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

const defaultImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=90';
const RESERVATIONS_PER_PAGE = 3;

export default function Dashboard() {
  const { user, getAccessToken } = useAuth();
  const { toast } = useToast();
  const [reservations, setReservations] = useState<ReservationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<ReservationData | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [pastPage, setPastPage] = useState(1);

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

  // Paginação para reservas próximas
  const totalUpcomingPages = Math.ceil(upcomingReservations.length / RESERVATIONS_PER_PAGE);
  const paginatedUpcomingReservations = upcomingReservations.slice(
    (upcomingPage - 1) * RESERVATIONS_PER_PAGE,
    upcomingPage * RESERVATIONS_PER_PAGE
  );

  // Paginação para reservas passadas
  const totalPastPages = Math.ceil(pastReservations.length / RESERVATIONS_PER_PAGE);
  const paginatedPastReservations = pastReservations.slice(
    (pastPage - 1) * RESERVATIONS_PER_PAGE,
    pastPage * RESERVATIONS_PER_PAGE
  );

  const handleUpcomingPageChange = (page: number) => {
    setUpcomingPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePastPageChange = (page: number) => {
    setPastPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelClick = (reservation: ReservationData) => {
    setSelectedReservation(reservation);
    setCancelDialogOpen(true);
  };

  const handleViewDetails = (reservation: ReservationData) => {
    setSelectedReservation(reservation);
    setDetailsDialogOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsDialogOpen(false);
    setSelectedReservation(null);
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

  const ReservationItem = ({ reservation, showActions = true }: { reservation: ReservationData; showActions?: boolean }) => {
    const [lightboxOpen, setLightboxOpen] = useState(false);
    
    // Usar mesma lógica do RoomCard para imagens
    const allImages = reservation.room?.images?.length 
      ? reservation.room.images 
      : reservation.room?.imageUrl 
        ? [reservation.room.imageUrl] 
        : [defaultImage];
    
    const primaryImage = allImages[0] || defaultImage;

    const handleImageClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setLightboxOpen(true);
    };

    return (
      <>
        <Card className="overflow-hidden" data-testid={`card-reservation-${reservation.id}`}>
          <CardContent className="p-0">
            <div className="flex flex-col md:flex-row">
              <div 
                className="w-full md:w-64 relative overflow-hidden cursor-pointer"
                onClick={handleImageClick}
              >
                <div className="aspect-[4/3]">
                  <img 
                    src={primaryImage.replace(/w=\d+/, 'w=800').replace(/q=\d+/, 'q=85')}
                    alt={reservation.room?.name || 'Quarto'}
                    className="absolute inset-0 w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </div>
            <div className="flex-1 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="font-serif text-lg font-medium">
                  {reservation.room?.name || `Quarto #${reservation.roomId}`}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <Badge variant={statusVariants[reservation.status]}>
                    {statusLabels[reservation.status]}
                  </Badge>
                  {reservation.roomNumber && (
                    <Badge variant="outline" className="gap-1">
                      <DoorOpen className="h-3 w-3" />
                      Nº {reservation.roomNumber.number}
                    </Badge>
                  )}
                </div>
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
    
    <Lightbox 
      images={allImages}
      isOpen={lightboxOpen}
      onClose={() => setLightboxOpen(false)}
      roomName={reservation.room?.name || 'Quarto'}
    />
    </>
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
                  <>
                    {paginatedUpcomingReservations.map((reservation) => (
                      <ReservationItem key={reservation.id} reservation={reservation} />
                    ))}
                    {totalUpcomingPages > 1 && (
                      <Pagination
                        currentPage={upcomingPage}
                        totalPages={totalUpcomingPages}
                        onPageChange={handleUpcomingPageChange}
                      />
                    )}
                  </>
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
                  <>
                    {paginatedPastReservations.map((reservation) => (
                      <ReservationItem key={reservation.id} reservation={reservation} showActions={false} />
                    ))}
                    {totalPastPages > 1 && (
                      <Pagination
                        currentPage={pastPage}
                        totalPages={totalPastPages}
                        onPageChange={handlePastPageChange}
                      />
                    )}
                  </>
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

      <ReservationDetailsModal 
        reservation={selectedReservation}
        isOpen={detailsDialogOpen}
        onClose={handleCloseDetails}
      />
    </div>
  );
}
