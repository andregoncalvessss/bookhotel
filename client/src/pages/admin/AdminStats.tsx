import AdminSidebar from '@/components/admin/AdminSidebar';
import OccupancyChart from '@/components/admin/OccupancyChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { FileDown } from 'lucide-react';
import { createPdf, addKpis, addTable, savePdf } from '@/lib/pdfExport';

interface MonthlyData {
  month: string;
  revenue: number;
  reservations: number;
  occupancy: number;
}

interface CategoryData {
  name: string;
  value: number;
  count: number;
  color: string;
}

interface DetailedStats {
  monthlyData: MonthlyData[];
  categoryData: CategoryData[];
  summary: {
    totalReservations: number;
    totalRevenue: number;
    avgOccupancy: number;
    avgStay: number;
  };
  year: number;
}

export default function AdminStats() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear.toString());

  const { data: stats, isLoading } = useQuery<DetailedStats>({
    queryKey: ['/api/admin/stats/detailed', year],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: HeadersInit = {};
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }
      const res = await fetch(`/api/admin/stats/detailed?year=${year}`, {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Erro ao carregar estatísticas');
      return res.json();
    },
  });

  const formatCurrency = (value: number) => {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}k€`;
    }
    return `${value}€`;
  };

  const availableYears = ['2025', '2026', '2027'];

  const handleExportPdf = () => {
    if (!stats) return;
    
    const doc = createPdf({
      title: `Estatísticas ${year}`,
      subtitle: 'Análise de ocupação e reservas',
      filename: `estatisticas-${year}`
    });

    let y = 50;
    
    y = addKpis(doc, [
      { label: 'Total Reservas', value: stats.summary.totalReservations },
      { label: 'Receita Total', value: `${stats.summary.totalRevenue.toLocaleString('pt-PT')}€` },
      { label: 'Ocupação Média', value: `${stats.summary.avgOccupancy}%` },
      { label: 'Estadia Média', value: `${stats.summary.avgStay} noites` },
    ], y);

    y += 4;
    
    y = addTable(doc, {
      columns: [
        { header: 'Mês', key: 'month' },
        { header: 'Reservas', key: 'reservations' },
        { header: 'Ocupação', key: 'occupancy' },
        { header: 'Receita', key: 'revenue' },
      ],
      rows: stats.monthlyData.map(m => ({
        month: m.month,
        reservations: m.reservations.toString(),
        occupancy: `${m.occupancy}%`,
        revenue: `${m.revenue.toLocaleString('pt-PT')}€`,
      }))
    }, y, 'Dados Mensais');

    y += 10;
    
    y = addTable(doc, {
      columns: [
        { header: 'Categoria', key: 'name' },
        { header: 'Reservas', key: 'count' },
        { header: 'Percentagem', key: 'value' },
      ],
      rows: stats.categoryData.map(c => ({
        name: c.name,
        count: c.count,
        value: `${c.value}%`,
      }))
    }, y, 'Reservas por Categoria');

    savePdf(doc, `estatisticas-${year}-bookhotel`);
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Estatísticas</h1>
            <p className="text-muted-foreground">Análise de ocupação e reservas</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-32" data-testid="select-year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map((y) => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={isLoading}
              data-testid="button-export-stats"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Skeleton className="h-[380px]" />
              <Skeleton className="h-[380px]" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Skeleton className="h-[340px]" />
              <Skeleton className="h-[200px] lg:col-span-2" />
            </div>
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <OccupancyChart data={stats.monthlyData} />

              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">Receita Mensal</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fontSize: 12 }}
                          className="text-muted-foreground"
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          className="text-muted-foreground"
                          tickFormatter={(value) => formatCurrency(value)}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))',
                            borderColor: 'hsl(var(--border))',
                            borderRadius: '6px'
                          }}
                          formatter={(value: number) => [`${value.toLocaleString('pt-PT')}€`, 'Receita']}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="revenue" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2}
                          dot={{ fill: 'hsl(var(--primary))' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">Reservas por Categoria</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    {stats.categoryData.some(c => c.count > 0) ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stats.categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {stats.categoryData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'hsl(var(--card))',
                              borderColor: 'hsl(var(--border))',
                              borderRadius: '6px'
                            }}
                            formatter={(value: number, name: string, props: any) => [
                              `${props.payload.count} reservas (${value}%)`, 
                              props.payload.name
                            ]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground">
                        Sem dados para este período
                      </div>
                    )}
                  </div>
                  <div className="flex justify-center gap-4 mt-4 flex-wrap">
                    {stats.categoryData.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm text-muted-foreground">{cat.name} ({cat.count})</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="font-serif text-lg">Resumo Anual - {year}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Reservas</p>
                      <p className="text-3xl font-semibold" data-testid="text-total-reservations">
                        {stats.summary.totalReservations.toLocaleString('pt-PT')}
                      </p>
                      <p className="text-sm text-muted-foreground">em {year}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Receita Total</p>
                      <p className="text-3xl font-semibold" data-testid="text-total-revenue">
                        {stats.summary.totalRevenue >= 1000 
                          ? `${(stats.summary.totalRevenue / 1000).toFixed(1)}k€`
                          : `${stats.summary.totalRevenue.toLocaleString('pt-PT')}€`
                        }
                      </p>
                      <p className="text-sm text-muted-foreground">em {year}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Ocupação Média</p>
                      <p className="text-3xl font-semibold" data-testid="text-avg-occupancy">
                        {stats.summary.avgOccupancy}%
                      </p>
                      <p className="text-sm text-muted-foreground">anual</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Estadia Média</p>
                      <p className="text-3xl font-semibold" data-testid="text-avg-stay">
                        {stats.summary.avgStay}
                      </p>
                      <p className="text-sm text-muted-foreground">noites</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            Erro ao carregar estatísticas
          </div>
        )}
      </main>
    </div>
  );
}
