import { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Save } from 'lucide-react';

interface Price {
  seasonId: number;
  category: string;
  pricePerNight: number;
}

// todo: remove mock functionality
const seasons = [
  { id: 1, name: 'Época Baixa' },
  { id: 2, name: 'Primavera' },
  { id: 3, name: 'Época Alta' },
  { id: 4, name: 'Outono' },
  { id: 5, name: 'Natal e Ano Novo' },
];

const categories = [
  { id: 'basic', name: 'Básico' },
  { id: 'premium', name: 'Premium' },
  { id: 'ultra', name: 'Ultra' },
];

const initialPrices: Price[] = [
  { seasonId: 1, category: 'basic', pricePerNight: 75 },
  { seasonId: 1, category: 'premium', pricePerNight: 140 },
  { seasonId: 1, category: 'ultra', pricePerNight: 280 },
  { seasonId: 2, category: 'basic', pricePerNight: 85 },
  { seasonId: 2, category: 'premium', pricePerNight: 160 },
  { seasonId: 2, category: 'ultra', pricePerNight: 320 },
  { seasonId: 3, category: 'basic', pricePerNight: 120 },
  { seasonId: 3, category: 'premium', pricePerNight: 220 },
  { seasonId: 3, category: 'ultra', pricePerNight: 450 },
  { seasonId: 4, category: 'basic', pricePerNight: 80 },
  { seasonId: 4, category: 'premium', pricePerNight: 150 },
  { seasonId: 4, category: 'ultra', pricePerNight: 300 },
  { seasonId: 5, category: 'basic', pricePerNight: 150 },
  { seasonId: 5, category: 'premium', pricePerNight: 280 },
  { seasonId: 5, category: 'ultra', pricePerNight: 550 },
];

export default function AdminPrices() {
  const { toast } = useToast();
  const [selectedSeason, setSelectedSeason] = useState<string>('1');
  const [prices, setPrices] = useState<Price[]>(initialPrices);
  const [editedPrices, setEditedPrices] = useState<Record<string, number>>({});

  const filteredPrices = prices.filter(p => p.seasonId === parseInt(selectedSeason));
  const selectedSeasonName = seasons.find(s => s.id === parseInt(selectedSeason))?.name;

  const handlePriceChange = (category: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setEditedPrices(prev => ({ ...prev, [category]: numValue }));
  };

  const getCurrentPrice = (category: string) => {
    if (editedPrices[category] !== undefined) {
      return editedPrices[category];
    }
    const price = filteredPrices.find(p => p.category === category);
    return price?.pricePerNight || 0;
  };

  const handleSave = () => {
    // todo: remove mock functionality - call real API
    const updatedPrices = prices.map(p => {
      if (p.seasonId === parseInt(selectedSeason) && editedPrices[p.category] !== undefined) {
        return { ...p, pricePerNight: editedPrices[p.category] };
      }
      return p;
    });
    setPrices(updatedPrices);
    setEditedPrices({});
    toast({
      title: 'Preços atualizados',
      description: `Os preços da ${selectedSeasonName} foram guardados.`
    });
  };

  const hasChanges = Object.keys(editedPrices).length > 0;

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-light mb-1">Gestão de Preços</h1>
          <p className="text-muted-foreground">Defina o preço por noite para cada categoria de quarto por época</p>
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle className="font-serif text-lg">Preços por Época</CardTitle>
              <div className="w-48">
                <Select value={selectedSeason} onValueChange={(v) => { setSelectedSeason(v); setEditedPrices({}); }}>
                  <SelectTrigger data-testid="select-season">
                    <SelectValue />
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
                    <TableHead>Preço por Noite</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map(cat => (
                    <TableRow key={cat.id}>
                      <TableCell className="font-medium">{cat.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 max-w-[150px]">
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-6 flex justify-end">
              <Button 
                onClick={handleSave} 
                disabled={!hasChanges}
                className="gap-2"
                data-testid="button-save-prices"
              >
                <Save className="h-4 w-4" />
                Guardar Preços
              </Button>
            </div>

            <div className="mt-6 p-4 bg-muted/50 rounded-md">
              <p className="text-sm text-muted-foreground">
                <strong>Nota:</strong> Os preços definidos aqui serão aplicados automaticamente a todas as reservas 
                efectuadas nas datas correspondentes à época selecionada. O preço total da reserva é calculado 
                multiplicando o preço por noite pelo número de noites.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
