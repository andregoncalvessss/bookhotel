import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, FileDown, DoorOpen, Trash2, X, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { Room, RoomCategory, RoomNumber } from '@shared/schema';

interface RoomWithCategory extends Room {
  category?: RoomCategory;
}

export default function AdminRooms() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deleteRoomDialogOpen, setDeleteRoomDialogOpen] = useState(false);
  const [deleteRoomNumberDialogOpen, setDeleteRoomNumberDialogOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);
  const [roomNumberToDelete, setRoomNumberToDelete] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    categoryId: 'basic',
    capacityAdults: 2,
    capacityKids: 0,
    imageUrl: '',
    images: ['', '', '', '', ''] as string[],
    amenities: '',
    isActive: true
  });
  
  // Room Numbers state
  const [roomNumbersDialogOpen, setRoomNumbersDialogOpen] = useState(false);
  const [selectedRoomForNumbers, setSelectedRoomForNumbers] = useState<Room | null>(null);
  const [newRoomNumber, setNewRoomNumber] = useState({ start: '', end: '', floor: '' });
  const [editableQuantity, setEditableQuantity] = useState(1);

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ['/api/admin/rooms'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/rooms', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar quartos');
      return res.json();
    }
  });

  const { data: categories = [] } = useQuery<RoomCategory[]>({
    queryKey: ['/api/admin/categories'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/categories', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar categorias');
      return res.json();
    }
  });

  const { data: occupancy = {} } = useQuery<Record<number, number>>({
    queryKey: ['/api/admin/rooms/occupancy'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/rooms/occupancy', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar ocupação');
      return res.json();
    }
  });

  // Query for all room numbers
  const { data: allRoomNumbers = [] } = useQuery<RoomNumber[]>({
    queryKey: ['/api/admin/room-numbers'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/room-numbers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar números de quarto');
      return res.json();
    }
  });

  // Query for reservations to calculate availability
  const { data: allReservations = [] } = useQuery<any[]>({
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

  // Query for room numbers of selected room
  const { data: selectedRoomNumbers = [], isLoading: roomNumbersLoading } = useQuery<RoomNumber[]>({
    queryKey: ['/api/admin/rooms', selectedRoomForNumbers?.id, 'room-numbers'],
    queryFn: async () => {
      if (!selectedRoomForNumbers) return [];
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/rooms/${selectedRoomForNumbers.id}/room-numbers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar números de quarto');
      return res.json();
    },
    enabled: !!selectedRoomForNumbers
  });

  // Create room number mutation
  const createRoomNumberMutation = useMutation({
    mutationFn: async (data: { roomId: number; number: string; floor?: number }) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/room-numbers', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Falha ao criar número de quarto');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms', selectedRoomForNumbers?.id, 'room-numbers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/room-numbers'] });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível criar o número de quarto.', variant: 'destructive' });
    }
  });

  // Delete room number mutation
  const deleteRoomNumberMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/room-numbers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao eliminar número de quarto');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms', selectedRoomForNumbers?.id, 'room-numbers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/room-numbers'] });
      toast({ title: 'Número eliminado', description: 'O número de quarto foi removido.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível eliminar o número de quarto.', variant: 'destructive' });
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/rooms', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          ...data,
          amenities: data.amenities.split(',').map(a => a.trim()).filter(Boolean),
          images: data.images.filter(Boolean)
        })
      });
      if (!res.ok) throw new Error('Falha ao criar quarto');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms'] });
      toast({ title: 'Quarto criado', description: 'O quarto foi adicionado com sucesso.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível criar o quarto.', variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/rooms/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          ...data,
          amenities: data.amenities.split(',').map(a => a.trim()).filter(Boolean),
          images: data.images.filter(Boolean)
        })
      });
      if (!res.ok) throw new Error('Falha ao atualizar quarto');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms'] });
      toast({ title: 'Quarto atualizado', description: 'As alterações foram guardadas.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar o quarto.', variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/rooms/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao eliminar quarto');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms'] });
      toast({ title: 'Quarto eliminado', description: 'O quarto foi removido.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível eliminar o quarto.', variant: 'destructive' });
    }
  });

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return 'N/A';
    const cat = categories.find(c => c.id === categoryId);
    return cat?.name || categoryId;
  };

  // Count room numbers per room type
  const getRoomNumberCount = (roomId: number) => {
    return allRoomNumbers.filter(rn => rn.roomId === roomId).length;
  };

  const getRoomAvailabilityToday = (roomId: number) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const totalNumbers = allRoomNumbers.filter(rn => rn.roomId === roomId && rn.isActive).length;
    
    // Contar reservas ativas hoje para este tipo de quarto
    const occupiedToday = allReservations.filter(r => 
      r.roomId === roomId &&
      (r.status === 'pending' || r.status === 'confirmed') &&
      r.checkIn <= today &&
      r.checkOut > today
    ).length;
    
    const available = totalNumbers - occupiedToday;
    return { available, total: totalNumbers };
  };

  const columns: Column<Room>[] = [
    { key: 'name', header: 'Nome' },
    { 
      key: 'categoryId', 
      header: 'Categoria',
      render: (room) => getCategoryName(room.categoryId)
    },
    { 
      key: 'capacity', 
      header: 'Capacidade',
      render: (room) => `${room.capacityAdults} adultos, ${room.capacityKids} crianças`
    },
    { 
      key: 'roomNumbers', 
      header: 'Nºs Quarto',
      render: (room) => {
        const count = getRoomNumberCount(room.id);
        return (
          <Button 
            variant="ghost" 
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleManageRoomNumbers(room);
            }}
            data-testid={`button-manage-room-numbers-${room.id}`}
          >
            <DoorOpen className="h-4 w-4 mr-1" />
            {count > 0 ? (
              <Badge variant="secondary">{count}</Badge>
            ) : (
              <span className="text-muted-foreground">Configurar</span>
            )}
          </Button>
        );
      }
    },
    { 
      key: 'availability', 
      header: (
        <div className="flex items-center justify-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
          Disponibilidade
        </div>
      ),
      render: (room) => {
        const { available, total } = getRoomAvailabilityToday(room.id);
        
        return (
          <span className={available === 0 ? 'text-destructive font-medium' : ''}>
            {available}/{total}
          </span>
        );
      }
    },
    { key: 'isActive', header: 'Estado' }
  ];

  // Update room quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: number; quantity: number }) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/rooms/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ quantity })
      });
      if (!res.ok) throw new Error('Falha ao atualizar quantidade');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms'] });
      toast({ title: 'Quantidade atualizada', description: 'A quantidade de quartos foi alterada.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar a quantidade.', variant: 'destructive' });
    }
  });

  // Delete all room numbers for a room
  const deleteAllRoomNumbersMutation = useMutation({
    mutationFn: async (roomId: number) => {
      const token = await getAccessToken();
      const roomNums = allRoomNumbers.filter(rn => rn.roomId === roomId);
      for (const rn of roomNums) {
        await fetch(`/api/admin/room-numbers/${rn.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/rooms', selectedRoomForNumbers?.id, 'room-numbers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/room-numbers'] });
    }
  });

  const handleManageRoomNumbers = (room: Room) => {
    setSelectedRoomForNumbers(room);
    setEditableQuantity(room.quantity ?? 1);
    setNewRoomNumber({ start: '', end: '', floor: '' });
    setRoomNumbersDialogOpen(true);
  };

  const handleSaveQuantity = () => {
    if (!selectedRoomForNumbers) return;
    updateQuantityMutation.mutate({ id: selectedRoomForNumbers.id, quantity: editableQuantity });
  };

  const handleAutoGenerateRoomNumbers = async () => {
    if (!selectedRoomForNumbers || !newRoomNumber.start.trim()) {
      toast({ title: 'Erro', description: 'Introduza o número inicial para gerar o intervalo.', variant: 'destructive' });
      return;
    }

    const start = parseInt(newRoomNumber.start);
    const floor = newRoomNumber.floor ? parseInt(newRoomNumber.floor) : undefined;

    if (isNaN(start)) {
      toast({ title: 'Erro', description: 'O número inicial deve ser um valor numérico.', variant: 'destructive' });
      return;
    }

    // Delete existing room numbers first
    await deleteAllRoomNumbersMutation.mutateAsync(selectedRoomForNumbers.id);

    // Generate room numbers based on quantity
    const end = start + editableQuantity - 1;
    for (let num = start; num <= end; num++) {
      await createRoomNumberMutation.mutateAsync({
        roomId: selectedRoomForNumbers.id,
        number: num.toString(),
        floor
      }).catch(() => {});
    }

    setNewRoomNumber({ start: '', end: '', floor: '' });
    toast({ 
      title: 'Números gerados', 
      description: `${editableQuantity} números de quarto gerados (${start} a ${end}).` 
    });
  };

  const handleAddRoomNumber = async () => {
    if (!selectedRoomForNumbers || !newRoomNumber.start.trim()) {
      toast({ title: 'Erro', description: 'O número inicial é obrigatório.', variant: 'destructive' });
      return;
    }

    const start = parseInt(newRoomNumber.start);
    const end = newRoomNumber.end.trim() ? parseInt(newRoomNumber.end) : start;
    const floor = newRoomNumber.floor ? parseInt(newRoomNumber.floor) : undefined;

    if (isNaN(start) || isNaN(end)) {
      toast({ title: 'Erro', description: 'Os números devem ser valores numéricos.', variant: 'destructive' });
      return;
    }

    if (end < start) {
      toast({ title: 'Erro', description: 'O número final deve ser maior ou igual ao inicial.', variant: 'destructive' });
      return;
    }

    if (end - start > 50) {
      toast({ title: 'Erro', description: 'Máximo de 50 quartos por intervalo.', variant: 'destructive' });
      return;
    }

    // Create all room numbers in the range
    for (let num = start; num <= end; num++) {
      await createRoomNumberMutation.mutateAsync({
        roomId: selectedRoomForNumbers.id,
        number: num.toString(),
        floor
      }).catch(() => {
        // Ignore errors for individual numbers (may already exist)
      });
    }

    setNewRoomNumber({ start: '', end: '', floor: '' });
    toast({ 
      title: 'Números adicionados', 
      description: start === end 
        ? `Quarto ${start} adicionado.` 
        : `Quartos ${start} a ${end} adicionados.` 
    });
  };

  const handleDeleteRoomNumber = (id: number) => {
    setRoomNumberToDelete(id);
    setDeleteRoomNumberDialogOpen(true);
  };

  const confirmDeleteRoomNumber = () => {
    if (roomNumberToDelete) {
      deleteRoomNumberMutation.mutate(roomNumberToDelete);
      setDeleteRoomNumberDialogOpen(false);
      setRoomNumberToDelete(null);
    }
  };

  const handleAdd = () => {
    setEditingRoom(null);
    setFormData({ 
      name: '', 
      description: '',
      categoryId: 'basic', 
      capacityAdults: 2, 
      capacityKids: 0, 
      imageUrl: '',
      images: ['', '', '', '', ''],
      amenities: '',
      isActive: true,
      });
    setDialogOpen(true);
  };

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    const existingImages = room.images || [];
    const paddedImages = [...existingImages, '', '', '', '', ''].slice(0, 5);
    setFormData({
      name: room.name,
      description: room.description || '',
      categoryId: room.categoryId || 'basic',
      capacityAdults: room.capacityAdults,
      capacityKids: room.capacityKids,
      imageUrl: room.imageUrl || '',
      images: paddedImages,
      amenities: room.amenities?.join(', ') || '',
      isActive: room.isActive,
      });
    setDialogOpen(true);
  };

  const handleDelete = (room: Room) => {
    setRoomToDelete(room);
    setDeleteRoomDialogOpen(true);
  };

  const confirmDeleteRoom = () => {
    if (roomToDelete) {
      deleteMutation.mutate(roomToDelete.id);
      setDeleteRoomDialogOpen(false);
      setRoomToDelete(null);
    }
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({ title: 'Erro', description: 'O nome é obrigatório.', variant: 'destructive' });
      return;
    }

    if (editingRoom) {
      updateMutation.mutate({ id: editingRoom.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleExportPdf = () => {
    if (roomsLoading || !rooms.length) return;
    
    const doc = createPdf({
      title: 'Quartos',
      subtitle: `Total: ${rooms.length} quartos`,
      filename: 'quartos'
    });

    addTable(doc, {
      columns: [
        { header: 'Nome', key: 'name' },
        { header: 'Categoria', key: 'category' },
        { header: 'Capacidade', key: 'capacity' },
        { header: 'Nº Quartos', key: 'roomCount' },
        { header: 'Disponibilidade', key: 'availability' },
        { header: 'Estado', key: 'status' },
      ],
      rows: rooms.map(r => {
        const roomCount = allRoomNumbers.filter(rn => rn.roomId === r.id && rn.isActive).length;
        const { available, total } = getRoomAvailabilityToday(r.id);
        return {
          name: r.name,
          category: getCategoryName(r.categoryId),
          capacity: `${r.capacityAdults} ad, ${r.capacityKids} cr`,
          roomCount: roomCount || '—',
          availability: total > 0 ? `${available}/${total}` : '—',
          status: r.isActive ? 'Ativo' : 'Inativo',
        };
      })
    }, 50);

    savePdf(doc, 'quartos-bookhotel');
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Gestão de Quartos</h1>
            <p className="text-muted-foreground">Adicione, edite ou remova quartos</p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={roomsLoading}
              data-testid="button-export-rooms"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
            <Button onClick={handleAdd} className="gap-2" data-testid="button-add-room">
              <Plus className="h-4 w-4" />
              Novo Quarto
            </Button>
          </div>
        </div>

        {roomsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={rooms}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto scrollbar-thin">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingRoom ? 'Editar Quarto' : 'Novo Quarto'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Suite Deluxe 201"
                  data-testid="input-room-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrição do quarto..."
                  rows={3}
                  data-testid="input-room-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select 
                  value={formData.categoryId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
                >
                  <SelectTrigger data-testid="select-room-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adults">Adultos</Label>
                  <Input
                    id="adults"
                    type="number"
                    min={1}
                    max={10}
                    value={formData.capacityAdults}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacityAdults: parseInt(e.target.value) || 1 }))}
                    data-testid="input-room-adults"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kids">Crianças</Label>
                  <Input
                    id="kids"
                    type="number"
                    min={0}
                    max={6}
                    value={formData.capacityKids}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacityKids: parseInt(e.target.value) || 0 }))}
                    data-testid="input-room-kids"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Imagens do Quarto (até 5)</Label>
                <div className="space-y-2">
                  {formData.images.map((img, index) => (
                    <Input
                      key={index}
                      value={img}
                      onChange={(e) => {
                        const newImages = [...formData.images];
                        newImages[index] = e.target.value;
                        setFormData(prev => ({ ...prev, images: newImages }));
                      }}
                      placeholder={`URL da imagem ${index + 1}${index === 0 ? ' (principal)' : ''}`}
                      data-testid={`input-room-image-${index}`}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  A primeira imagem será a principal. Deixe em branco para ignorar.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amenities">Comodidades (separadas por vírgula)</Label>
                <Input
                  id="amenities"
                  value={formData.amenities}
                  onChange={(e) => setFormData(prev => ({ ...prev, amenities: e.target.value }))}
                  placeholder="Wi-Fi, TV, Ar Condicionado"
                  data-testid="input-room-amenities"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="active">Quarto ativo</Label>
                <Switch
                  id="active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                  data-testid="switch-room-active"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={isPending} data-testid="button-save-room">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingRoom ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Room Numbers Dialog */}
        <Dialog open={roomNumbersDialogOpen} onOpenChange={setRoomNumbersDialogOpen}>
          <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle className="font-serif flex items-center gap-2">
                <DoorOpen className="h-5 w-5" />
                Configurar Números de Quarto
              </DialogTitle>
              {selectedRoomForNumbers && (
                <p className="text-sm text-muted-foreground">
                  {selectedRoomForNumbers.name}
                </p>
              )}
            </DialogHeader>
            <div className="space-y-5 py-4 overflow-y-auto flex-1 pr-2">
              {/* Status Card */}
              <div className={`p-4 rounded-lg border-2 ${
                selectedRoomNumbers.length === editableQuantity 
                  ? 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950' 
                  : 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950'
              }`}>
                <div className="flex items-center gap-3">
                  {selectedRoomNumbers.length === editableQuantity ? (
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  ) : (
                    <AlertTriangle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {selectedRoomNumbers.length === editableQuantity 
                          ? 'Configuração Completa' 
                          : 'Configuração Incompleta'}
                      </span>
                      <Badge variant={selectedRoomNumbers.length === editableQuantity ? 'default' : 'destructive'} className="text-sm">
                        {selectedRoomNumbers.length} / {editableQuantity}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedRoomNumbers.length === editableQuantity 
                        ? 'Todos os números de quarto estão configurados.' 
                        : `Faltam ${editableQuantity - selectedRoomNumbers.length} números de quarto.`}
                    </p>
                  </div>
                </div>
                
                {/* Quantity Editor */}
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-current/10">
                  <Label htmlFor="editQuantity" className="text-sm">Quantidade Total:</Label>
                  <Input
                    id="editQuantity"
                    type="number"
                    min={0}
                    max={100}
                    value={editableQuantity}
                    onChange={(e) => setEditableQuantity(parseInt(e.target.value) || 0)}
                    className="w-20 text-center"
                    data-testid="input-edit-quantity"
                  />
                  <Button 
                    size="sm"
                    variant="secondary"
                    onClick={handleSaveQuantity}
                    disabled={updateQuantityMutation.isPending || editableQuantity === (selectedRoomForNumbers?.quantity ?? 1)}
                    data-testid="button-save-quantity"
                  >
                    {updateQuantityMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Atualizar'
                    )}
                  </Button>
                </div>
              </div>

              {/* Auto-generate Section */}
              <div className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <Label className="text-base font-medium">Gerar Automaticamente</Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Introduza o número inicial para gerar {editableQuantity} números consecutivos.
                </p>
                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="roomNumberStart" className="text-xs">Número Inicial</Label>
                    <Input
                      id="roomNumberStart"
                      type="number"
                      value={newRoomNumber.start}
                      onChange={(e) => setNewRoomNumber(prev => ({ ...prev, start: e.target.value }))}
                      placeholder="101"
                      data-testid="input-room-number-start"
                    />
                  </div>
                  <div className="w-20 space-y-1">
                    <Label htmlFor="floor" className="text-xs">Piso</Label>
                    <Input
                      id="floor"
                      type="number"
                      value={newRoomNumber.floor}
                      onChange={(e) => setNewRoomNumber(prev => ({ ...prev, floor: e.target.value }))}
                      placeholder="1"
                      data-testid="input-room-floor"
                    />
                  </div>
                  <Button 
                    onClick={handleAutoGenerateRoomNumbers}
                    disabled={createRoomNumberMutation.isPending || deleteAllRoomNumbersMutation.isPending || !newRoomNumber.start.trim() || editableQuantity === 0}
                    className="gap-2"
                    data-testid="button-auto-generate"
                  >
                    {(createRoomNumberMutation.isPending || deleteAllRoomNumbersMutation.isPending) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Gerar {editableQuantity}
                  </Button>
                </div>
                {newRoomNumber.start && editableQuantity > 0 && (
                  <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
                    Irá criar: <span className="font-mono font-medium">{newRoomNumber.start}</span> a <span className="font-mono font-medium">{parseInt(newRoomNumber.start) + editableQuantity - 1}</span>
                    {newRoomNumber.floor && <span> (Piso {newRoomNumber.floor})</span>}
                  </div>
                )}
              </div>

              {/* Manual Add Section */}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground flex items-center gap-2">
                  <Plus className="h-3 w-3" />
                  Adicionar manualmente
                </Label>
                <div className="flex gap-2 items-end">
                  <div className="w-24 space-y-1">
                    <Label htmlFor="manualStart" className="text-xs">De</Label>
                    <Input
                      id="manualStart"
                      type="number"
                      value={newRoomNumber.start}
                      onChange={(e) => setNewRoomNumber(prev => ({ ...prev, start: e.target.value }))}
                      placeholder="101"
                      data-testid="input-manual-start"
                    />
                  </div>
                  <div className="w-24 space-y-1">
                    <Label htmlFor="manualEnd" className="text-xs">Até</Label>
                    <Input
                      id="manualEnd"
                      type="number"
                      value={newRoomNumber.end}
                      onChange={(e) => setNewRoomNumber(prev => ({ ...prev, end: e.target.value }))}
                      placeholder="110"
                      data-testid="input-manual-end"
                    />
                  </div>
                  <Button 
                    variant="outline"
                    onClick={handleAddRoomNumber}
                    disabled={createRoomNumberMutation.isPending || !newRoomNumber.start.trim()}
                    data-testid="button-add-room-number"
                  >
                    {createRoomNumberMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* List of room numbers */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <DoorOpen className="h-4 w-4" />
                    Números Configurados
                  </Label>
                  {selectedRoomNumbers.length > 0 && (
                    <Badge variant="secondary">{selectedRoomNumbers.length}</Badge>
                  )}
                </div>
                {roomNumbersLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : selectedRoomNumbers.length === 0 ? (
                  <div className="text-center py-6 bg-muted/30 rounded-lg border-2 border-dashed">
                    <DoorOpen className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Nenhum número de quarto configurado.
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Use a geração automática acima.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 bg-muted/20 rounded-lg">
                    {selectedRoomNumbers.map((rn) => (
                      <Badge 
                        key={rn.id} 
                        variant="secondary"
                        className="gap-1 pl-3 pr-1 py-1"
                      >
                        <DoorOpen className="h-3 w-3" />
                        <span className="font-mono">{rn.number}</span>
                        {rn.floor && (
                          <span className="text-muted-foreground text-xs">
                            P{rn.floor}
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="ml-1"
                          onClick={() => handleDeleteRoomNumber(rn.id)}
                          disabled={deleteRoomNumberMutation.isPending}
                          data-testid={`button-delete-room-number-${rn.id}`}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="flex-shrink-0">
              <Button variant="outline" onClick={() => setRoomNumbersDialogOpen(false)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmação para eliminar quarto */}
        <Dialog open={deleteRoomDialogOpen} onOpenChange={setDeleteRoomDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Eliminar Quarto</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar "{roomToDelete?.name}"?
                Esta ação não pode ser revertida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteRoomDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={confirmDeleteRoom}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmação para eliminar número de quarto */}
        <Dialog open={deleteRoomNumberDialogOpen} onOpenChange={setDeleteRoomNumberDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Eliminar Número de Quarto</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar este número de quarto?
                Esta ação não pode ser revertida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteRoomNumberDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={confirmDeleteRoomNumber}
                disabled={deleteRoomNumberMutation.isPending}
              >
                {deleteRoomNumberMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
