import { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';

interface Room {
  id: number;
  name: string;
  category: string;
  adultsCapacity: number;
  kidsCapacity: number;
  isActive: boolean;
}

// todo: remove mock functionality
const initialRooms: Room[] = [
  { id: 1, name: 'Quarto Conforto 101', category: 'basic', adultsCapacity: 2, kidsCapacity: 0, isActive: true },
  { id: 2, name: 'Quarto Conforto 102', category: 'basic', adultsCapacity: 2, kidsCapacity: 1, isActive: true },
  { id: 3, name: 'Suite Deluxe 201', category: 'premium', adultsCapacity: 2, kidsCapacity: 1, isActive: true },
  { id: 4, name: 'Suite Família 301', category: 'premium', adultsCapacity: 4, kidsCapacity: 2, isActive: true },
  { id: 5, name: 'Suite Presidencial 401', category: 'ultra', adultsCapacity: 4, kidsCapacity: 2, isActive: true },
  { id: 6, name: 'Penthouse 501', category: 'ultra', adultsCapacity: 6, kidsCapacity: 2, isActive: false },
];

const categoryLabels: Record<string, string> = {
  basic: 'Básico',
  premium: 'Premium',
  ultra: 'Ultra'
};

export default function AdminRooms() {
  const { toast } = useToast();
  const [rooms, setRooms] = useState<Room[]>(initialRooms);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'basic',
    adultsCapacity: 2,
    kidsCapacity: 0,
    isActive: true
  });

  const columns: Column<Room>[] = [
    { key: 'name', header: 'Nome' },
    { 
      key: 'category', 
      header: 'Categoria',
      render: (room) => categoryLabels[room.category] || room.category
    },
    { 
      key: 'capacity', 
      header: 'Capacidade',
      render: (room) => `${room.adultsCapacity} adultos, ${room.kidsCapacity} crianças`
    },
    { key: 'isActive', header: 'Estado' }
  ];

  const handleAdd = () => {
    setEditingRoom(null);
    setFormData({ name: '', category: 'basic', adultsCapacity: 2, kidsCapacity: 0, isActive: true });
    setDialogOpen(true);
  };

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name,
      category: room.category,
      adultsCapacity: room.adultsCapacity,
      kidsCapacity: room.kidsCapacity,
      isActive: room.isActive
    });
    setDialogOpen(true);
  };

  const handleDelete = (room: Room) => {
    // todo: remove mock functionality - call real API
    setRooms(prev => prev.filter(r => r.id !== room.id));
    toast({ title: 'Quarto eliminado', description: `${room.name} foi removido.` });
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({ title: 'Erro', description: 'O nome é obrigatório.', variant: 'destructive' });
      return;
    }

    if (editingRoom) {
      // todo: remove mock functionality - call real API
      setRooms(prev => prev.map(r => 
        r.id === editingRoom.id ? { ...r, ...formData } : r
      ));
      toast({ title: 'Quarto atualizado', description: `${formData.name} foi atualizado.` });
    } else {
      // todo: remove mock functionality - call real API
      const newRoom: Room = {
        id: Math.max(...rooms.map(r => r.id)) + 1,
        ...formData
      };
      setRooms(prev => [...prev, newRoom]);
      toast({ title: 'Quarto criado', description: `${formData.name} foi adicionado.` });
    }
    setDialogOpen(false);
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
          <Button onClick={handleAdd} className="gap-2" data-testid="button-add-room">
            <Plus className="h-4 w-4" />
            Novo Quarto
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={rooms}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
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
                <Label htmlFor="category">Categoria</Label>
                <Select 
                  value={formData.category}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger data-testid="select-room-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Básico</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="ultra">Ultra</SelectItem>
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
                    value={formData.adultsCapacity}
                    onChange={(e) => setFormData(prev => ({ ...prev, adultsCapacity: parseInt(e.target.value) || 1 }))}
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
                    value={formData.kidsCapacity}
                    onChange={(e) => setFormData(prev => ({ ...prev, kidsCapacity: parseInt(e.target.value) || 0 }))}
                    data-testid="input-room-kids"
                  />
                </div>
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
              <Button onClick={handleSave} data-testid="button-save-room">
                {editingRoom ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
