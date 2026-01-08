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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, FileDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { Room, RoomCategory } from '@shared/schema';

interface RoomWithCategory extends Room {
  category?: RoomCategory;
}

export default function AdminRooms() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    categoryId: 'basic',
    capacityAdults: 2,
    capacityKids: 0,
    imageUrl: '',
    images: ['', '', '', '', ''] as string[],
    amenities: '',
    isActive: true,
    quantity: 1
  });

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
      key: 'quantity', 
      header: 'Disponibilidade',
      render: (room) => {
        const reserved = occupancy[room.id] || 0;
        const total = room.quantity ?? 1;
        const available = Math.max(0, total - reserved);
        return (
          <span className={available === 0 ? 'text-destructive font-medium' : ''}>
            {reserved}/{total}
          </span>
        );
      }
    },
    { key: 'isActive', header: 'Estado' }
  ];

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
      quantity: 1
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
      quantity: room.quantity ?? 1
    });
    setDialogOpen(true);
  };

  const handleDelete = (room: Room) => {
    if (confirm(`Tem certeza que deseja eliminar "${room.name}"?`)) {
      deleteMutation.mutate(room.id);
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
        { header: 'Quantidade', key: 'quantity' },
        { header: 'Ocupação', key: 'occupancy' },
        { header: 'Estado', key: 'status' },
      ],
      rows: rooms.map(r => ({
        name: r.name,
        category: getCategoryName(r.categoryId),
        capacity: `${r.capacityAdults} ad, ${r.capacityKids} cr`,
        quantity: r.quantity ?? 1,
        occupancy: `${occupancy[r.id] || 0}/${r.quantity ?? 1}`,
        status: r.isActive ? 'Ativo' : 'Inativo',
      }))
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
          <DialogContent className="max-w-lg max-h-[85vh] flex flex-col p-0">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle className="font-serif">
                {editingRoom ? 'Editar Quarto' : 'Novo Quarto'}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-6">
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
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantidade de Quartos</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={0}
                  max={100}
                  value={formData.quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
                  data-testid="input-room-quantity"
                />
                <p className="text-xs text-muted-foreground">
                  Se a quantidade for 0, o quarto não aparecerá no site público.
                </p>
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
            </ScrollArea>
            <DialogFooter className="px-6 pb-6 pt-4">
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
      </main>
    </div>
  );
}
