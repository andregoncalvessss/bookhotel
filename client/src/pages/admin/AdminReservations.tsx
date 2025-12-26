import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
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
import { Search, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import type { Reservation, Room } from '@shared/schema';

interface ReservationWithRoom extends Reservation {
  room?: Room;
}

export default function AdminReservations() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<ReservationWithRoom | null>(null);
  const [newStatus, setNewStatus] = useState<string>('pending');

  const { data: reservations = [], isLoading } = useQuery<ReservationWithRoom[]>({
    queryKey: ['/api/admin/reservations'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/reservations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar reservas');
      return res.json();
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/reservations/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Falha ao atualizar reserva');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reservations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: 'Reserva atualizada', description: 'O estado foi alterado com sucesso.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar a reserva.', variant: 'destructive' });
    }
  });

  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
    cancelled: 'Cancelada',
    completed: 'Concluída'
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
    cancelled: 'bg-red-500/20 text-red-700 dark:text-red-400',
    completed: 'bg-blue-500/20 text-blue-700 dark:text-blue-400'
  };

  const columns: Column<ReservationWithRoom>[] = [
    { key: 'guestName', header: 'Hóspede' },
    { 
      key: 'room', 
      header: 'Quarto',
      render: (res) => res.room?.name || `Quarto #${res.roomId}`
    },
    { 
      key: 'dates', 
      header: 'Datas',
      render: (res) => `${format(parseISO(res.checkIn), 'dd MMM', { locale: pt })} - ${format(parseISO(res.checkOut), 'dd MMM', { locale: pt })}`
    },
    { 
      key: 'guests', 
      header: 'Hóspedes',
      render: (res) => `${res.adults} ad${res.children > 0 ? `, ${res.children} cr` : ''}`
    },
    { 
      key: 'totalPrice', 
      header: 'Total',
      render: (res) => `${parseFloat(res.totalPrice).toFixed(0)}€`
    },
    { 
      key: 'status', 
      header: 'Estado',
      render: (res) => (
        <Badge className={`${statusColors[res.status]} no-default-hover-elevate no-default-active-elevate`}>
          {statusLabels[res.status] || res.status}
        </Badge>
      )
    }
  ];

  const filteredReservations = reservations.filter(res =>
    res.guestName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.guestEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.room?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calendarReservations: CalendarReservation[] = reservations
    .filter(res => res.status !== 'cancelled')
    .map(res => ({
      id: res.id,
      roomName: res.room?.name || `Quarto #${res.roomId}`,
      guestName: res.guestName || 'Hóspede',
      guestPhone: res.guestPhone || undefined,
      checkIn: parseISO(res.checkIn),
      checkOut: parseISO(res.checkOut),
      status: res.status as 'pending' | 'confirmed' | 'cancelled'
    }));

  const handleEdit = (reservation: ReservationWithRoom) => {
    setEditingReservation(reservation);
    setNewStatus(reservation.status);
    setDialogOpen(true);
  };

  const handleDelete = (reservation: ReservationWithRoom) => {
    if (confirm(`Tem certeza que deseja cancelar a reserva de "${reservation.guestName}"?`)) {
      updateMutation.mutate({ id: reservation.id, status: 'cancelled' });
    }
  };

  const handleSave = () => {
    if (editingReservation) {
      updateMutation.mutate({ id: editingReservation.id, status: newStatus });
    }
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
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={filteredReservations}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </TabsContent>

          <TabsContent value="calendar">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <ReservationCalendar 
                reservations={calendarReservations}
                onDayClick={(date, reservations) => console.log('Day clicked:', date, reservations)}
              />
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Alterar Estado da Reserva</DialogTitle>
            </DialogHeader>
            {editingReservation && (
              <div className="space-y-4 py-4">
                <div className="p-4 bg-muted/50 rounded-md space-y-2">
                  <p><strong>Hóspede:</strong> {editingReservation.guestName}</p>
                  <p><strong>Email:</strong> {editingReservation.guestEmail}</p>
                  <p><strong>Quarto:</strong> {editingReservation.room?.name || `Quarto #${editingReservation.roomId}`}</p>
                  <p><strong>Datas:</strong> {format(parseISO(editingReservation.checkIn), 'dd MMM yyyy', { locale: pt })} - {format(parseISO(editingReservation.checkOut), 'dd MMM yyyy', { locale: pt })}</p>
                  <p><strong>Total:</strong> {parseFloat(editingReservation.totalPrice).toFixed(2)}€</p>
                </div>
                <div className="space-y-2">
                  <Label>Novo Estado</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger data-testid="select-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="confirmed">Confirmada</SelectItem>
                      <SelectItem value="completed">Concluída</SelectItem>
                      <SelectItem value="cancelled">Cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={handleSave} 
                disabled={updateMutation.isPending}
                data-testid="button-save-reservation"
              >
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Guardar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
