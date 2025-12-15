import { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import ReservationCalendar, { type CalendarReservation } from '@/components/admin/ReservationCalendar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search } from 'lucide-react';
import { format, addDays, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

interface Reservation {
  id: number;
  guestName: string;
  guestEmail: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  kids: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled';
}

// todo: remove mock functionality
const today = new Date();
const initialReservations: Reservation[] = [
  { id: 1, guestName: 'João Silva', guestEmail: 'joao@email.com', roomName: 'Suite Deluxe', checkIn: format(today, 'yyyy-MM-dd'), checkOut: format(addDays(today, 3), 'yyyy-MM-dd'), adults: 2, kids: 1, totalPrice: 540, status: 'confirmed' },
  { id: 2, guestName: 'Maria Santos', guestEmail: 'maria@email.com', roomName: 'Quarto Conforto', checkIn: format(addDays(today, 1), 'yyyy-MM-dd'), checkOut: format(addDays(today, 4), 'yyyy-MM-dd'), adults: 2, kids: 0, totalPrice: 285, status: 'pending' },
  { id: 3, guestName: 'Pedro Costa', guestEmail: 'pedro@email.com', roomName: 'Suite Presidencial', checkIn: format(addDays(today, 5), 'yyyy-MM-dd'), checkOut: format(addDays(today, 8), 'yyyy-MM-dd'), adults: 4, kids: 2, totalPrice: 1050, status: 'confirmed' },
  { id: 4, guestName: 'Ana Ferreira', guestEmail: 'ana@email.com', roomName: 'Suite Família', checkIn: format(addDays(today, 10), 'yyyy-MM-dd'), checkOut: format(addDays(today, 15), 'yyyy-MM-dd'), adults: 4, kids: 2, totalPrice: 1250, status: 'pending' },
  { id: 5, guestName: 'Carlos Mendes', guestEmail: 'carlos@email.com', roomName: 'Quarto Duplo', checkIn: format(addDays(today, -10), 'yyyy-MM-dd'), checkOut: format(addDays(today, -7), 'yyyy-MM-dd'), adults: 2, kids: 0, totalPrice: 330, status: 'cancelled' },
];

const rooms = ['Suite Deluxe', 'Quarto Conforto', 'Suite Presidencial', 'Suite Família', 'Quarto Duplo'];

export default function AdminReservations() {
  const { toast } = useToast();
  const [reservations, setReservations] = useState<Reservation[]>(initialReservations);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [formData, setFormData] = useState<{
    guestName: string;
    guestEmail: string;
    roomName: string;
    checkIn: string;
    checkOut: string;
    adults: number;
    kids: number;
    status: 'pending' | 'confirmed' | 'cancelled';
  }>({
    guestName: '',
    guestEmail: '',
    roomName: rooms[0],
    checkIn: '',
    checkOut: '',
    adults: 2,
    kids: 0,
    status: 'pending'
  });

  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
    cancelled: 'Cancelada'
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
    cancelled: 'bg-red-500/20 text-red-700 dark:text-red-400'
  };

  const columns: Column<Reservation>[] = [
    { key: 'guestName', header: 'Hóspede' },
    { key: 'roomName', header: 'Quarto' },
    { 
      key: 'dates', 
      header: 'Datas',
      render: (res) => `${format(parseISO(res.checkIn), 'dd MMM', { locale: pt })} - ${format(parseISO(res.checkOut), 'dd MMM', { locale: pt })}`
    },
    { 
      key: 'guests', 
      header: 'Hóspedes',
      render: (res) => `${res.adults} ad${res.kids > 0 ? `, ${res.kids} cr` : ''}`
    },
    { 
      key: 'totalPrice', 
      header: 'Total',
      render: (res) => `${res.totalPrice}€`
    },
    { 
      key: 'status', 
      header: 'Estado',
      render: (res) => (
        <Badge className={`${statusColors[res.status]} no-default-hover-elevate no-default-active-elevate`}>
          {statusLabels[res.status]}
        </Badge>
      )
    }
  ];

  const filteredReservations = reservations.filter(res =>
    res.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.guestEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.roomName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calendarReservations: CalendarReservation[] = reservations.map(res => ({
    id: res.id,
    roomName: res.roomName,
    guestName: res.guestName,
    checkIn: parseISO(res.checkIn),
    checkOut: parseISO(res.checkOut),
    status: res.status
  }));

  const handleAdd = () => {
    setEditingReservation(null);
    setFormData({
      guestName: '',
      guestEmail: '',
      roomName: rooms[0],
      checkIn: '',
      checkOut: '',
      adults: 2,
      kids: 0,
      status: 'pending'
    });
    setDialogOpen(true);
  };

  const handleEdit = (reservation: Reservation) => {
    setEditingReservation(reservation);
    setFormData({
      guestName: reservation.guestName,
      guestEmail: reservation.guestEmail,
      roomName: reservation.roomName,
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      adults: reservation.adults,
      kids: reservation.kids,
      status: reservation.status
    });
    setDialogOpen(true);
  };

  const handleDelete = (reservation: Reservation) => {
    setReservations(prev => prev.map(r => 
      r.id === reservation.id ? { ...r, status: 'cancelled' as const } : r
    ));
    toast({ title: 'Reserva cancelada', description: `Reserva de ${reservation.guestName} foi cancelada.` });
  };

  const handleSave = () => {
    if (!formData.guestName.trim() || !formData.checkIn || !formData.checkOut) {
      toast({ title: 'Erro', description: 'Preencha todos os campos obrigatórios.', variant: 'destructive' });
      return;
    }

    // todo: remove mock functionality - calculate real price from API
    const mockPrice = 180 * 3;

    if (editingReservation) {
      setReservations(prev => prev.map(r => 
        r.id === editingReservation.id ? { ...r, ...formData, totalPrice: mockPrice } : r
      ));
      toast({ title: 'Reserva atualizada' });
    } else {
      const newReservation: Reservation = {
        id: Math.max(...reservations.map(r => r.id)) + 1,
        ...formData,
        totalPrice: mockPrice
      };
      setReservations(prev => [...prev, newReservation]);
      toast({ title: 'Reserva criada' });
    }
    setDialogOpen(false);
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Gestão de Reservas</h1>
            <p className="text-muted-foreground">Visualize e gerencie todas as reservas</p>
          </div>
          <Button onClick={handleAdd} className="gap-2" data-testid="button-add-reservation">
            <Plus className="h-4 w-4" />
            Nova Reserva
          </Button>
        </div>

        <Tabs defaultValue="list">
          <TabsList className="mb-6">
            <TabsTrigger value="list" data-testid="tab-list">Lista</TabsTrigger>
            <TabsTrigger value="calendar" data-testid="tab-calendar">Calendário</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <div className="mb-4">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar reservas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-reservations"
                />
              </div>
            </div>
            <DataTable
              columns={columns}
              data={filteredReservations}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </TabsContent>

          <TabsContent value="calendar">
            <ReservationCalendar 
              reservations={calendarReservations}
              onDayClick={(date, reservations) => console.log('Day clicked:', date, reservations)}
            />
          </TabsContent>
        </Tabs>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingReservation ? 'Editar Reserva' : 'Nova Reserva'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="guestName">Nome do Hóspede</Label>
                  <Input
                    id="guestName"
                    value={formData.guestName}
                    onChange={(e) => setFormData(prev => ({ ...prev, guestName: e.target.value }))}
                    data-testid="input-guest-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="guestEmail">Email</Label>
                  <Input
                    id="guestEmail"
                    type="email"
                    value={formData.guestEmail}
                    onChange={(e) => setFormData(prev => ({ ...prev, guestEmail: e.target.value }))}
                    data-testid="input-guest-email"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Quarto</Label>
                <Select 
                  value={formData.roomName}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, roomName: value }))}
                >
                  <SelectTrigger data-testid="select-room">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map(room => (
                      <SelectItem key={room} value={room}>{room}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="checkIn">Check-in</Label>
                  <Input
                    id="checkIn"
                    type="date"
                    value={formData.checkIn}
                    onChange={(e) => setFormData(prev => ({ ...prev, checkIn: e.target.value }))}
                    data-testid="input-checkin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkOut">Check-out</Label>
                  <Input
                    id="checkOut"
                    type="date"
                    value={formData.checkOut}
                    onChange={(e) => setFormData(prev => ({ ...prev, checkOut: e.target.value }))}
                    data-testid="input-checkout"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adults">Adultos</Label>
                  <Input
                    id="adults"
                    type="number"
                    min={1}
                    value={formData.adults}
                    onChange={(e) => setFormData(prev => ({ ...prev, adults: parseInt(e.target.value) || 1 }))}
                    data-testid="input-adults"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kids">Crianças</Label>
                  <Input
                    id="kids"
                    type="number"
                    min={0}
                    value={formData.kids}
                    onChange={(e) => setFormData(prev => ({ ...prev, kids: parseInt(e.target.value) || 0 }))}
                    data-testid="input-kids"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Select 
                    value={formData.status}
                    onValueChange={(value: 'pending' | 'confirmed' | 'cancelled') => setFormData(prev => ({ ...prev, status: value }))}
                  >
                    <SelectTrigger data-testid="select-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="confirmed">Confirmada</SelectItem>
                      <SelectItem value="cancelled">Cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} data-testid="button-save-reservation">
                {editingReservation ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
