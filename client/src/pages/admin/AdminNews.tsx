import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, FileDown } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { News } from '@shared/schema';

export default function AdminNews() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [newsToDelete, setNewsToDelete] = useState<News | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    imageUrl: '',
    isPublished: true
  });

  const { data: news = [], isLoading } = useQuery<News[]>({
    queryKey: ['/api/admin/news'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/news', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar notícias');
      return res.json();
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/news', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          ...data,
          publishedAt: data.isPublished ? new Date().toISOString() : null,
          createdAt: new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error('Falha ao criar notícia');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/news'] });
      queryClient.invalidateQueries({ queryKey: ['/api/news'] });
      toast({ title: 'Notícia criada', description: 'A notícia foi publicada com sucesso.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível criar a notícia.', variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/news/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          ...data,
          publishedAt: data.isPublished ? new Date().toISOString() : null
        })
      });
      if (!res.ok) throw new Error('Falha ao atualizar notícia');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/news'] });
      queryClient.invalidateQueries({ queryKey: ['/api/news'] });
      toast({ title: 'Notícia atualizada', description: 'As alterações foram guardadas.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível atualizar a notícia.', variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/news/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao eliminar notícia');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/news'] });
      queryClient.invalidateQueries({ queryKey: ['/api/news'] });
      toast({ title: 'Notícia eliminada', description: 'A notícia foi removida.' });
    },
    onError: () => {
      toast({ title: 'Erro', description: 'Não foi possível eliminar a notícia.', variant: 'destructive' });
    }
  });

  const columns: Column<News>[] = [
    { key: 'title', header: 'Título' },
    { key: 'excerpt', header: 'Excerto' },
    { 
      key: 'createdAt', 
      header: 'Data',
      render: (item) => item.createdAt 
        ? format(parseISO(item.createdAt.toString()), 'dd MMM yyyy', { locale: pt })
        : '-'
    },
    { key: 'isPublished', header: 'Publicada' }
  ];

  const handleAdd = () => {
    setEditingNews(null);
    setFormData({
      title: '',
      excerpt: '',
      content: '',
      imageUrl: '',
      isPublished: true
    });
    setDialogOpen(true);
  };

  const handleEdit = (item: News) => {
    setEditingNews(item);
    setFormData({
      title: item.title,
      excerpt: item.excerpt || '',
      content: item.content,
      imageUrl: item.imageUrl || '',
      isPublished: item.isPublished
    });
    setDialogOpen(true);
  };

  const handleDelete = (item: News) => {
    setNewsToDelete(item);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (newsToDelete) {
      deleteMutation.mutate(newsToDelete.id);
      setDeleteDialogOpen(false);
      setNewsToDelete(null);
    }
  };

  const handleSave = () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast({ title: 'Erro', description: 'Título e conteúdo são obrigatórios.', variant: 'destructive' });
      return;
    }

    if (editingNews) {
      updateMutation.mutate({ id: editingNews.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleExportPdf = () => {
    const publishedCount = news.filter(n => n.isPublished).length;
    const draftCount = news.length - publishedCount;
    
    const doc = createPdf({
      title: 'Notícias',
      subtitle: `Total: ${news.length} notícias (${publishedCount} publicadas, ${draftCount} rascunhos)`,
      filename: 'noticias'
    });

    addTable(doc, {
      columns: [
        { header: 'Título', key: 'title' },
        { header: 'Excerto', key: 'excerpt' },
        { header: 'Data de Criação', key: 'date' },
        { header: 'Estado', key: 'status' },
      ],
      rows: news.map(n => ({
        title: n.title,
        excerpt: n.excerpt || '-',
        date: n.createdAt ? format(typeof n.createdAt === 'string' ? parseISO(n.createdAt) : n.createdAt, 'dd/MM/yyyy HH:mm', { locale: pt }) : '-',
        status: n.isPublished ? 'Publicada' : 'Rascunho',
      }))
    }, 50);

    savePdf(doc, 'noticias-bookhotel');
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Gestão de Notícias</h1>
            <p className="text-muted-foreground">Publique novidades e promoções</p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={isLoading}
              data-testid="button-export-news"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
            <Button onClick={handleAdd} className="gap-2" data-testid="button-add-news">
              <Plus className="h-4 w-4" />
              Nova Notícia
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
            data={news}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingNews ? 'Editar Notícia' : 'Nova Notícia'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  data-testid="input-news-title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="excerpt">Excerto</Label>
                <Input
                  id="excerpt"
                  value={formData.excerpt}
                  onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Breve descrição para listagem"
                  data-testid="input-news-excerpt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Conteúdo</Label>
                <Textarea
                  id="content"
                  rows={6}
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  data-testid="input-news-content"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="imageUrl">URL da Imagem</Label>
                <Input
                  id="imageUrl"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://..."
                  data-testid="input-news-image"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="isPublished">Publicar imediatamente</Label>
                <Switch
                  id="isPublished"
                  checked={formData.isPublished}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublished: checked }))}
                  data-testid="switch-news-published"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={isPending} data-testid="button-save-news">
                {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingNews ? 'Guardar' : 'Publicar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de confirmação para eliminar notícia */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Eliminar Notícia</DialogTitle>
              <DialogDescription>
                Tem a certeza que deseja eliminar "{newsToDelete?.title}"?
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
