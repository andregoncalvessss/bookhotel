import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import ReservationCalendar, { type CalendarReservation } from '@/components/admin/ReservationCalendar';
import Pagination from '@/components/Pagination';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Search, Loader2, ChevronDown, Trash2, CheckCircle, Clock, XCircle, MoreHorizontal, Pencil, FileDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { Reservation, Room } from '@shared/schema';

const ITEMS_PER_PAGE = 10;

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
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [clearCancelledDialogOpen, setClearCancelledDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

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

  const bulkStatusMutation = useMutation({
    mutationFn: async ({ ids, status }: { ids: number[]; status: string }) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/reservations/bulk/status', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ ids, status })
      });
      if (!res.ok) throw new Error('Falha ao atualizar reservas');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reservations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: 'Reservas atualizadas', description: `${data.updated} reservas foram atualizadas.` });
      setSelectedIds([]);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar as reservas.', variant: 'destructive' });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/reservations/bulk', {
        method: 'DELETE',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ ids })
      });
      if (!res.ok) throw new Error('Falha ao eliminar reservas');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reservations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: 'Reservas eliminadas', description: `${data.deleted} reservas foram eliminadas.` });
      setSelectedIds([]);
      setBulkDeleteDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível eliminar as reservas.', variant: 'destructive' });
    }
  });

  const clearCancelledMutation = useMutation({
    mutationFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/reservations/cancelled', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao limpar reservas');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reservations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: 'Reservas limpas', description: `${data.deleted} reservas canceladas foram removidas.` });
      setClearCancelledDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível limpar as reservas canceladas.', variant: 'destructive' });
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

  const filteredReservations = reservations.filter(res =>
    res.guestName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.guestEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    res.room?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredReservations.length / ITEMS_PER_PAGE);
  const paginatedReservations = filteredReservations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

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

  const cancelledCount = reservations.filter(r => r.status === 'cancelled').length;

  const handleEdit = (reservation: ReservationWithRoom) => {
    setEditingReservation(reservation);
    setNewStatus(reservation.status);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (editingReservation) {
      updateMutation.mutate({ id: editingReservation.id, status: newStatus });
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredReservations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredReservations.map(r => r.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = (status: string) => {
    if (selectedIds.length > 0) {
      bulkStatusMutation.mutate({ ids: selectedIds, status });
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length > 0) {
      bulkDeleteMutation.mutate(selectedIds);
    } else {
      setBulkDeleteDialogOpen(false);
    }
  };

  const isAllSelected = filteredReservations.length > 0 && selectedIds.length === filteredReservations.length;
  const isSomeSelected = selectedIds.length > 0 && selectedIds.length < filteredReservations.length;

  const handleExportPdf = () => {
    if (isLoading || bulkStatusMutation.isPending || bulkDeleteMutation.isPending || clearCancelledMutation.isPending) return;
    
    const doc = createPdf({
      title: 'Reservas',
      subtitle: `Total: ${filteredReservations.length} reservas`,
      filename: 'reservas'
    });

    addTable(doc, {
      columns: [
        { header: 'Hóspede', key: 'guest' },
        { header: 'Quarto', key: 'room' },
        { header: 'Check-in', key: 'checkIn' },
        { header: 'Check-out', key: 'checkOut' },
        { header: 'Hóspedes', key: 'guests' },
        { header: 'Total', key: 'total' },
        { header: 'Estado', key: 'status' },
      ],
      rows: filteredReservations.map(r => ({
        guest: r.guestName || '',
        room: r.room?.name || `Quarto #${r.roomId}`,
        checkIn: format(parseISO(r.checkIn), 'dd/MM/yyyy', { locale: pt }),
        checkOut: format(parseISO(r.checkOut), 'dd/MM/yyyy', { locale: pt }),
        guests: `${r.adults} ad${r.children > 0 ? `, ${r.children} cr` : ''}`,
        total: `${parseFloat(r.totalPrice).toFixed(0)}€`,
        status: statusLabels[r.status] || r.status,
      }))
    }, 50);

    savePdf(doc, 'reservas-bookhotel');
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
          <div className="flex items-center gap-2">
            {cancelledCount > 0 && (
              <Button 
                variant="outline" 
                onClick={() => setClearCancelledDialogOpen(true)}
                data-testid="button-clear-cancelled"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Limpar Canceladas ({cancelledCount})
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={isLoading || bulkStatusMutation.isPending || bulkDeleteMutation.isPending || clearCancelledMutation.isPending}
              data-testid="button-export-reservations"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
          </div>
        </div>

        <Tabs defaultValue="list">
          <TabsList className="mb-6">
            <TabsTrigger value="list" data-testid="tab-list">Lista</TabsTrigger>
            <TabsTrigger value="calendar" data-testid="tab-calendar">Calendário</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar reservas..."
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-reservations"
                />
              </div>
              
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {selectedIds.length} {selectedIds.length === 1 ? 'reserva selecionada' : 'reservas selecionadas'}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" data-testid="button-bulk-actions">
                        Ações em Lote
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem 
                        onClick={() => handleBulkStatus('confirmed')}
                        data-testid="bulk-action-confirm"
                      >
                        <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                        Confirmar Selecionadas
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleBulkStatus('pending')}
                        data-testid="bulk-action-pending"
                      >
                        <Clock className="h-4 w-4 mr-2 text-amber-600" />
                        Marcar como Pendente
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleBulkStatus('completed')}
                        data-testid="bulk-action-completed"
                      >
                        <CheckCircle className="h-4 w-4 mr-2 text-blue-600" />
                        Marcar como Concluída
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleBulkStatus('cancelled')}
                        data-testid="bulk-action-cancel"
                      >
                        <XCircle className="h-4 w-4 mr-2 text-red-600" />
                        Cancelar Selecionadas
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => selectedIds.length > 0 && setBulkDeleteDialogOpen(true)}
                        className="text-destructive focus:text-destructive"
                        data-testid="bulk-action-delete"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Eliminar Selecionadas
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={isAllSelected ? true : isSomeSelected ? 'indeterminate' : false}
                          onCheckedChange={toggleSelectAll}
                          data-testid="checkbox-select-all"
                        />
                      </TableHead>
                      <TableHead>Hóspede</TableHead>
                      <TableHead>Quarto</TableHead>
                      <TableHead>Datas</TableHead>
                      <TableHead>Hóspedes</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReservations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          Nenhuma reserva encontrada
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedReservations.map((reservation) => (
                        <TableRow key={reservation.id} data-testid={`row-reservation-${reservation.id}`}>
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.includes(reservation.id)}
                              onCheckedChange={() => toggleSelect(reservation.id)}
                              data-testid={`checkbox-reservation-${reservation.id}`}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{reservation.guestName}</TableCell>
                          <TableCell>{reservation.room?.name || `Quarto #${reservation.roomId}`}</TableCell>
                          <TableCell>
                            {format(parseISO(reservation.checkIn), 'dd MMM', { locale: pt })} - {format(parseISO(reservation.checkOut), 'dd MMM', { locale: pt })}
                          </TableCell>
                          <TableCell>
                            {reservation.adults} ad{reservation.children > 0 ? `, ${reservation.children} cr` : ''}
                          </TableCell>
                          <TableCell>{parseFloat(reservation.totalPrice).toFixed(0)}€</TableCell>
                          <TableCell>
                            <Badge className={`${statusColors[reservation.status]} no-default-hover-elevate no-default-active-elevate`}>
                              {statusLabels[reservation.status] || reservation.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="icon" 
                              variant="ghost"
                              onClick={() => handleEdit(reservation)}
                              data-testid={`button-edit-reservation-${reservation.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {!isLoading && totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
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

        <Dialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Eliminar Reservas</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar {selectedIds.length} reserva{selectedIds.length > 1 ? 's' : ''}? 
                Esta ação não pode ser revertida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkDeleteDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                data-testid="button-confirm-bulk-delete"
              >
                {bulkDeleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={clearCancelledDialogOpen} onOpenChange={setClearCancelledDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Limpar Reservas Canceladas</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar todas as {cancelledCount} reservas canceladas? 
                Esta ação não pode ser revertida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setClearCancelledDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={() => clearCancelledMutation.mutate()}
                disabled={clearCancelledMutation.isPending}
                data-testid="button-confirm-clear-cancelled"
              >
                {clearCancelledMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Limpar Todas
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
