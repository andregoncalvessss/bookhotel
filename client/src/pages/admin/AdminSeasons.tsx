import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, FileDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { Season } from '@shared/schema';

export default function AdminSeasons() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [seasonToDelete, setSeasonToDelete] = useState<Season | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
    isActive: true
  });

  const { data: seasons = [], isLoading } = useQuery<Season[]>({
    queryKey: ['/api/admin/seasons'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/seasons', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar épocas');
      return res.json();
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/seasons', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Falha ao criar época');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/seasons'] });
      toast({ title: 'Época criada', description: 'A época foi adicionada com sucesso.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível criar a época.', variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/seasons/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Falha ao atualizar época');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/seasons'] });
      toast({ title: 'Época atualizada', description: 'As alterações foram guardadas.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar a época.', variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/seasons/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao eliminar época');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/seasons'] });
      toast({ title: 'Época eliminada', description: 'A época foi removida.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível eliminar a época.', variant: 'destructive' });
    }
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
    },
    { key: 'isActive', header: 'Ativa' }
  ];

  const handleAdd = () => {
    setEditingSeason(null);
    setFormData({ name: '', startDate: '', endDate: '', isActive: true });
    setDialogOpen(true);
  };

  const handleEdit = (season: Season) => {
    setEditingSeason(season);
    setFormData({
      name: season.name,
      startDate: season.startDate,
      endDate: season.endDate,
      isActive: season.isActive
    });
    setDialogOpen(true);
  };

  const handleDelete = (season: Season) => {
    setSeasonToDelete(season);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (seasonToDelete) {
      deleteMutation.mutate(seasonToDelete.id);
      setDeleteDialogOpen(false);
      setSeasonToDelete(null);
    }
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
      updateMutation.mutate({ id: editingSeason.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleExportPdf = () => {
    if (isLoading || !seasons.length) return;
    
    const doc = createPdf({
      title: 'Épocas',
      subtitle: `Total: ${seasons.length} épocas`,
      filename: 'epocas'
    });

    addTable(doc, {
      columns: [
        { header: 'Nome', key: 'name' },
        { header: 'Data Início', key: 'startDate' },
        { header: 'Data Fim', key: 'endDate' },
        { header: 'Estado', key: 'status' },
      ],
      rows: seasons.map(s => ({
        name: s.name,
        startDate: format(parseISO(s.startDate), 'dd/MM/yyyy', { locale: pt }),
        endDate: format(parseISO(s.endDate), 'dd/MM/yyyy', { locale: pt }),
        status: s.isActive ? 'Ativa' : 'Inativa',
      }))
    }, 50);

    savePdf(doc, 'epocas-bookhotel');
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
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={isLoading}
              data-testid="button-export-seasons"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
            <Button onClick={handleAdd} className="gap-2" data-testid="button-add-season">
              <Plus className="h-4 w-4" />
              Nova Época
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={seasons}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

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
              <div className="flex items-center justify-between">
                <Label htmlFor="isActive">Época ativa</Label>
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                  data-testid="switch-season-active"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={isPending} data-testid="button-save-season">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingSeason ? 'Guardar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmação para eliminar época */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Eliminar Época</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar "{seasonToDelete?.name}"?
                Esta ação não pode ser revertida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Eliminar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
