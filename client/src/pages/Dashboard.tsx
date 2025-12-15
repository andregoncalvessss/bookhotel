import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ReservationCard, { type Reservation } from '@/components/ReservationCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Link } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CalendarPlus } from 'lucide-react';
import { addDays } from 'date-fns';

// todo: remove mock functionality
const today = new Date();
const mockReservations: Reservation[] = [
  {
    id: 1,
    roomName: 'Suite Deluxe',
    roomCategory: 'Premium',
    checkIn: addDays(today, 5),
    checkOut: addDays(today, 8),
    adults: 2,
    kids: 1,
    totalPrice: 540,
    status: 'confirmed',
    imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 2,
    roomName: 'Suite Presidencial',
    roomCategory: 'Ultra',
    checkIn: addDays(today, 20),
    checkOut: addDays(today, 23),
    adults: 4,
    kids: 0,
    totalPrice: 1050,
    status: 'pending',
    imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 3,
    roomName: 'Quarto Conforto',
    roomCategory: 'Básico',
    checkIn: addDays(today, -30),
    checkOut: addDays(today, -28),
    adults: 2,
    kids: 0,
    totalPrice: 190,
    status: 'confirmed',
    imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 4,
    roomName: 'Suite Família',
    roomCategory: 'Premium',
    checkIn: addDays(today, -60),
    checkOut: addDays(today, -55),
    adults: 4,
    kids: 2,
    totalPrice: 1250,
    status: 'cancelled',
    imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=400&q=80'
  }
];

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reservations, setReservations] = useState(mockReservations);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);

  const upcomingReservations = reservations.filter(r => 
    r.checkIn > today && r.status !== 'cancelled'
  );
  const pastReservations = reservations.filter(r => 
    r.checkOut <= today || r.status === 'cancelled'
  );

  const handleCancelClick = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setCancelDialogOpen(true);
  };

  const handleConfirmCancel = () => {
    if (selectedReservation) {
      // todo: remove mock functionality - call real API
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
    }
    setCancelDialogOpen(false);
    setSelectedReservation(null);
  };

  const handleEdit = (reservation: Reservation) => {
    // todo: remove mock functionality - implement edit flow
    toast({
      title: 'Editar reserva',
      description: 'Funcionalidade em desenvolvimento.',
    });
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
                Bem-vindo, {user?.email.split('@')[0]}
              </p>
            </div>
            <Link href="/reservar">
              <Button className="gap-2" data-testid="button-new-reservation">
                <CalendarPlus className="h-4 w-4" />
                Nova Reserva
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="upcoming">
            <TabsList className="mb-6">
              <TabsTrigger value="upcoming" data-testid="tab-upcoming">
                Próximas ({upcomingReservations.length})
              </TabsTrigger>
              <TabsTrigger value="past" data-testid="tab-past">
                Histório ({pastReservations.length})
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
                  <ReservationCard
                    key={reservation.id}
                    reservation={reservation}
                    onEdit={() => handleEdit(reservation)}
                    onCancel={() => handleCancelClick(reservation)}
                  />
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
                  <ReservationCard
                    key={reservation.id}
                    reservation={reservation}
                    showActions={false}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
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
              <p className="font-medium">{selectedReservation.roomName}</p>
              <p className="text-sm text-muted-foreground">
                {selectedReservation.totalPrice}€
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={handleConfirmCancel} data-testid="button-confirm-cancel">
              Cancelar Reserva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
