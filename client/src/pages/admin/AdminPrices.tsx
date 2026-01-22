import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Save, Loader2, Plus, FileDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { createPdf, addTable, savePdf } from '@/lib/pdfExport';
import type { Season, RoomCategory, Price } from '@shared/schema';

interface EnrichedPrice extends Price {
  category?: RoomCategory;
  season?: Season;
}

export default function AdminPrices() {
  const { toast } = useToast();
  const { getAccessToken } = useAuth();
  const [selectedSeason, setSelectedSeason] = useState<string>('');
  const [editedPrices, setEditedPrices] = useState<Record<string, number>>({});
  const [editedWeekendPrices, setEditedWeekendPrices] = useState<Record<string, number | null>>({});

  const { data: seasons = [], isLoading: seasonsLoading } = useQuery<Season[]>({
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

  const { data: prices = [], isLoading: pricesLoading } = useQuery<EnrichedPrice[]>({
    queryKey: ['/api/admin/prices'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/prices', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar preços');
      return res.json();
    }
  });

  useEffect(() => {
    if (seasons.length > 0 && !selectedSeason) {
      setSelectedSeason(seasons[0].id.toString());
    }
  }, [seasons, selectedSeason]);

  const updateMutation = useMutation({
    mutationFn: async ({ id, pricePerNight, weekendPricePerNight }: { id: number; pricePerNight?: string; weekendPricePerNight?: string | null }) => {
      const token = await getAccessToken();
      const body: Record<string, string | null> = {};
      if (pricePerNight !== undefined) body.pricePerNight = pricePerNight;
      if (weekendPricePerNight !== undefined) body.weekendPricePerNight = weekendPricePerNight;
      const res = await fetch(`/api/admin/prices/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error('Falha ao atualizar preço');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/prices'] });
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: { categoryId: string; seasonId: number; pricePerNight: string; weekendPricePerNight?: string | null }) => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/prices', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Falha ao criar preço');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/prices'] });
    }
  });

  const filteredPrices = prices.filter(p => p.seasonId === parseInt(selectedSeason));
  const selectedSeasonName = seasons.find(s => s.id === parseInt(selectedSeason))?.name;

  const handlePriceChange = (categoryId: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setEditedPrices(prev => ({ ...prev, [categoryId]: numValue }));
  };

  const handleWeekendPriceChange = (categoryId: string, value: string) => {
    const numValue = value === '' ? null : (parseFloat(value) || 0);
    setEditedWeekendPrices(prev => ({ ...prev, [categoryId]: numValue }));
  };

  const getCurrentPrice = (categoryId: string) => {
    if (editedPrices[categoryId] !== undefined) {
      return editedPrices[categoryId];
    }
    const price = filteredPrices.find(p => p.categoryId === categoryId);
    return price ? parseFloat(price.pricePerNight) : 0;
  };

  const getCurrentWeekendPrice = (categoryId: string): number | '' => {
    if (editedWeekendPrices[categoryId] !== undefined) {
      return editedWeekendPrices[categoryId] ?? '';
    }
    const price = filteredPrices.find(p => p.categoryId === categoryId);
    return price?.weekendPricePerNight ? parseFloat(price.weekendPricePerNight) : '';
  };

  const getPriceId = (categoryId: string) => {
    const price = filteredPrices.find(p => p.categoryId === categoryId);
    return price?.id;
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const seasonId = parseInt(selectedSeason);
    const promises: Promise<any>[] = [];
    
    setIsSaving(true);

    // Collect all categories that have any changes
    const categoriesWithChanges = Array.from(new Set([
      ...Object.keys(editedPrices),
      ...Object.keys(editedWeekendPrices)
    ]));

    for (const categoryId of categoriesWithChanges) {
      const existingPriceId = getPriceId(categoryId);
      const newPrice = editedPrices[categoryId];
      const newWeekendPrice = editedWeekendPrices[categoryId];
      
      if (existingPriceId) {
        // Update existing price
        const updateData: { id: number; pricePerNight?: string; weekendPricePerNight?: string | null } = { id: existingPriceId };
        if (newPrice !== undefined) updateData.pricePerNight = newPrice.toString();
        if (newWeekendPrice !== undefined) updateData.weekendPricePerNight = newWeekendPrice === null ? null : newWeekendPrice.toString();
        promises.push(updateMutation.mutateAsync(updateData));
      } else {
        // Create new price
        const createData: { categoryId: string; seasonId: number; pricePerNight: string; weekendPricePerNight?: string | null } = { 
          categoryId, 
          seasonId, 
          pricePerNight: (newPrice ?? 0).toString()
        };
        if (newWeekendPrice !== undefined && newWeekendPrice !== null) {
          createData.weekendPricePerNight = newWeekendPrice.toString();
        }
        promises.push(createMutation.mutateAsync(createData));
      }
    }

    try {
      await Promise.all(promises);
      setEditedPrices({});
      setEditedWeekendPrices({});
      toast({
        title: 'Preços atualizados',
        description: `Os preços da ${selectedSeasonName} foram guardados.`
      });
    } catch {
      toast({
        title: 'Erro',
        description: 'Não foi possível guardar alguns preços.',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = Object.keys(editedPrices).length > 0 || Object.keys(editedWeekendPrices).length > 0;
  const isLoading = seasonsLoading || pricesLoading;

  const handleExportPdf = () => {
    const doc = createPdf({
      title: 'Tabela de Preços',
      subtitle: 'Preços por categoria e época (semana / fim de semana)',
      filename: 'precos'
    });

    const priceMatrix: Record<string, string>[] = categories.map(cat => {
      const row: Record<string, string> = { category: cat.name };
      seasons.forEach(season => {
        const price = prices.find(p => p.categoryId === cat.id && p.seasonId === season.id);
        if (price) {
          const weekdayPrice = parseFloat(price.pricePerNight).toFixed(0);
          const weekendPrice = price.weekendPricePerNight 
            ? parseFloat(price.weekendPricePerNight).toFixed(0) 
            : weekdayPrice;
          row[`season_${season.id}`] = `${weekdayPrice}€ / ${weekendPrice}€`;
        } else {
          row[`season_${season.id}`] = '-';
        }
      });
      return row;
    });

    addTable(doc, {
      columns: [
        { header: 'Categoria', key: 'category' },
        ...seasons.map(s => ({ header: s.name, key: `season_${s.id}` }))
      ],
      rows: priceMatrix
    }, 50);

    savePdf(doc, 'precos-bookhotel');
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Gestão de Preços</h1>
            <p className="text-muted-foreground">Defina o preço por noite para cada categoria de quarto por época</p>
          </div>
          <Button 
            variant="outline" 
            onClick={handleExportPdf}
            disabled={isLoading}
            data-testid="button-export-prices"
          >
            <FileDown className="h-4 w-4 mr-2" />
            Exportar para PDF
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Card className="max-w-2xl">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <CardTitle className="font-serif text-lg">Preços por Época</CardTitle>
                <div className="w-48">
                  <Select 
                    value={selectedSeason} 
                    onValueChange={(v) => { setSelectedSeason(v); setEditedPrices({}); setEditedWeekendPrices({}); }}
                  >
                    <SelectTrigger data-testid="select-season">
                      <SelectValue placeholder="Selecione uma época" />
                    </SelectTrigger>
                    <SelectContent>
                      {seasons.map(season => (
                        <SelectItem key={season.id} value={season.id.toString()}>
                          {season.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Semana</TableHead>
                      <TableHead>Fim de Semana</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map(cat => (
                      <TableRow key={cat.id}>
                        <TableCell className="font-medium">{cat.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <Input
                              type="number"
                              min={0}
                              step={5}
                              value={getCurrentPrice(cat.id)}
                              onChange={(e) => handlePriceChange(cat.id, e.target.value)}
                              data-testid={`input-price-${cat.id}`}
                            />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <Input
                              type="number"
                              min={0}
                              step={5}
                              placeholder="-"
                              value={getCurrentWeekendPrice(cat.id)}
                              onChange={(e) => handleWeekendPriceChange(cat.id, e.target.value)}
                              data-testid={`input-weekend-price-${cat.id}`}
                            />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-6 flex justify-end">
                <Button 
                  onClick={handleSave} 
                  disabled={!hasChanges || isSaving}
                  className="gap-2"
                  data-testid="button-save-prices"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Guardar Preços
                </Button>
              </div>

              <div className="mt-6 p-4 bg-muted/50 rounded-md">
                <p className="text-sm text-muted-foreground">
                  <strong>Nota:</strong> Os preços definidos aqui serão aplicados automaticamente a todas as reservas 
                  efectuadas nas datas correspondentes à época selecionada. O preço de <strong>Semana</strong> é usado 
                  de segunda a sexta-feira. O preço de <strong>Fim de Semana</strong> é usado aos sábados e domingos 
                  (deixe em branco para usar o mesmo preço da semana).
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
