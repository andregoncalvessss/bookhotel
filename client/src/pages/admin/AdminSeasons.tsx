import { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

interface Season {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
}

// todo: remove mock functionality
const initialSeasons: Season[] = [
  { id: 1, name: 'Época Baixa', startDate: '2025-01-07', endDate: '2025-03-31' },
  { id: 2, name: 'Primavera', startDate: '2025-04-01', endDate: '2025-05-31' },
  { id: 3, name: 'Época Alta', startDate: '2025-06-01', endDate: '2025-09-15' },
  { id: 4, name: 'Outono', startDate: '2025-09-16', endDate: '2025-11-30' },
  { id: 5, name: 'Natal e Ano Novo', startDate: '2025-12-01', endDate: '2026-01-06' },
];

export default function AdminSeasons() {
  const { toast } = useToast();
  const [seasons, setSeasons] = useState<Season[]>(initialSeasons);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: ''
  });

  const columns: Column<Season>[] = [
    { key: 'name', header: 'Nome da Época' },
    { 
      key: 'startDate', 
      header: 'Data Início',
      render: (season) => format(parseISO(season.startDate), 'dd MMM yyyy', { locale: pt })
    },
    { 
      key: 'endDate', 
      header: 'Data Fim',
      render: (season) => format(parseISO(season.endDate), 'dd MMM yyyy', { locale: pt })
    }
  ];

  const handleAdd = () => {
    setEditingSeason(null);
    setFormData({ name: '', startDate: '', endDate: '' });
    setDialogOpen(true);
  };

  const handleEdit = (season: Season) => {
    setEditingSeason(season);
    setFormData({
      name: season.name,
      startDate: season.startDate,
      endDate: season.endDate
    });
    setDialogOpen(true);
  };

  const handleDelete = (season: Season) => {
    setSeasons(prev => prev.filter(s => s.id !== season.id));
    toast({ title: 'Época eliminada', description: `${season.name} foi removida.` });
  };

  const handleSave = () => {
    if (!formData.name.trim() || !formData.startDate || !formData.endDate) {
      toast({ title: 'Erro', description: 'Todos os campos são obrigatórios.', variant: 'destructive' });
      return;
    }

    if (formData.startDate >= formData.endDate) {
      toast({ title: 'Erro', description: 'A data de início deve ser anterior à data de fim.', variant: 'destructive' });
      return;
    }

    if (editingSeason) {
      setSeasons(prev => prev.map(s => 
        s.id === editingSeason.id ? { ...s, ...formData } : s
      ));
      toast({ title: 'Época atualizada', description: `${formData.name} foi atualizada.` });
    } else {
      const newSeason: Season = {
        id: Math.max(...seasons.map(s => s.id)) + 1,
        ...formData
      };
      setSeasons(prev => [...prev, newSeason]);
      toast({ title: 'Época criada', description: `${formData.name} foi adicionada.` });
    }
    setDialogOpen(false);
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Gestão de Épocas</h1>
            <p className="text-muted-foreground">Configure as épocas do ano para definição de preços</p>
          </div>
          <Button onClick={handleAdd} className="gap-2" data-testid="button-add-season">
            <Plus className="h-4 w-4" />
            Nova Época
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={seasons}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingSeason ? 'Editar Época' : 'Nova Época'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome da Época</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Época Alta"
                  data-testid="input-season-name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Data Início</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                    data-testid="input-season-start"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">Data Fim</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                    data-testid="input-season-end"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} data-testid="button-save-season">
                {editingSeason ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
