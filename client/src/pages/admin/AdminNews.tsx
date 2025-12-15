import { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DataTable, { type Column } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

interface News {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  imageUrl: string;
}

// todo: remove mock functionality
const initialNews: News[] = [
  { id: 1, title: 'Nova Spa de Luxo Abre Portas', excerpt: 'Descubra o nosso novo espaço de bem-estar...', content: 'Conteúdo completo...', date: '2025-12-10', imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80' },
  { id: 2, title: 'Novo Menu de Inverno', excerpt: 'Chef premiado apresenta criações sazonais...', content: 'Conteúdo completo...', date: '2025-12-05', imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80' },
  { id: 3, title: 'Pacote Especial de Ano Novo', excerpt: 'Celebre a passagem de ano connosco...', content: 'Conteúdo completo...', date: '2025-12-01', imageUrl: 'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?auto=format&fit=crop&w=800&q=80' },
];

export default function AdminNews() {
  const { toast } = useToast();
  const [news, setNews] = useState<News[]>(initialNews);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    imageUrl: ''
  });

  const columns: Column<News>[] = [
    { key: 'title', header: 'Título' },
    { key: 'excerpt', header: 'Excerto' },
    { 
      key: 'date', 
      header: 'Data',
      render: (item) => format(parseISO(item.date), 'dd MMM yyyy', { locale: pt })
    }
  ];

  const handleAdd = () => {
    setEditingNews(null);
    setFormData({
      title: '',
      excerpt: '',
      content: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      imageUrl: ''
    });
    setDialogOpen(true);
  };

  const handleEdit = (item: News) => {
    setEditingNews(item);
    setFormData({
      title: item.title,
      excerpt: item.excerpt,
      content: item.content,
      date: item.date,
      imageUrl: item.imageUrl
    });
    setDialogOpen(true);
  };

  const handleDelete = (item: News) => {
    setNews(prev => prev.filter(n => n.id !== item.id));
    toast({ title: 'Notícia eliminada', description: `"${item.title}" foi removida.` });
  };

  const handleSave = () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast({ title: 'Erro', description: 'Título e conteúdo são obrigatórios.', variant: 'destructive' });
      return;
    }

    if (editingNews) {
      setNews(prev => prev.map(n => 
        n.id === editingNews.id ? { ...n, ...formData } : n
      ));
      toast({ title: 'Notícia atualizada' });
    } else {
      const newNews: News = {
        id: Math.max(...news.map(n => n.id)) + 1,
        ...formData
      };
      setNews(prev => [newNews, ...prev]);
      toast({ title: 'Notícia criada' });
    }
    setDialogOpen(false);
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
          <Button onClick={handleAdd} className="gap-2" data-testid="button-add-news">
            <Plus className="h-4 w-4" />
            Nova Notícia
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={news}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Data</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    data-testid="input-news-date"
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
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} data-testid="button-save-news">
                {editingNews ? 'Guardar' : 'Publicar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
