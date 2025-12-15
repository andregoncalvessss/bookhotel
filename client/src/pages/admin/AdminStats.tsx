import AdminSidebar from '@/components/admin/AdminSidebar';
import OccupancyChart from '@/components/admin/OccupancyChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { useState } from 'react';

// todo: remove mock functionality
const occupancyData = [
  { month: 'Jan', occupancy: 65, reservations: 42 },
  { month: 'Fev', occupancy: 58, reservations: 38 },
  { month: 'Mar', occupancy: 72, reservations: 51 },
  { month: 'Abr', occupancy: 78, reservations: 56 },
  { month: 'Mai', occupancy: 85, reservations: 62 },
  { month: 'Jun', occupancy: 92, reservations: 74 },
  { month: 'Jul', occupancy: 98, reservations: 82 },
  { month: 'Ago', occupancy: 96, reservations: 79 },
  { month: 'Set', occupancy: 82, reservations: 58 },
  { month: 'Out', occupancy: 75, reservations: 52 },
  { month: 'Nov', occupancy: 68, reservations: 45 },
  { month: 'Dez', occupancy: 88, reservations: 68 },
];

const revenueData = [
  { month: 'Jan', revenue: 32000 },
  { month: 'Fev', revenue: 28000 },
  { month: 'Mar', revenue: 45000 },
  { month: 'Abr', revenue: 52000 },
  { month: 'Mai', revenue: 58000 },
  { month: 'Jun', revenue: 72000 },
  { month: 'Jul', revenue: 85000 },
  { month: 'Ago', revenue: 82000 },
  { month: 'Set', revenue: 55000 },
  { month: 'Out', revenue: 48000 },
  { month: 'Nov', revenue: 42000 },
  { month: 'Dez', revenue: 68000 },
];

const categoryData = [
  { name: 'Básico', value: 35, color: 'hsl(var(--chart-1))' },
  { name: 'Premium', value: 45, color: 'hsl(var(--chart-2))' },
  { name: 'Ultra', value: 20, color: 'hsl(var(--chart-3))' },
];

export default function AdminStats() {
  const [year, setYear] = useState('2025');

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Estatísticas</h1>
            <p className="text-muted-foreground">Análise de ocupação e reservas</p>
          </div>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-32" data-testid="select-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2023">2023</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <OccupancyChart data={occupancyData} />

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">Receita Mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      tickFormatter={(value) => `${value/1000}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '6px'
                      }}
                      formatter={(value: number) => [`${value.toLocaleString()}€`, 'Receita']}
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
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '6px'
                      }}
                      formatter={(value: number) => [`${value}%`, 'Percentagem']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 mt-4">
                {categoryData.map((cat) => (
                  <div key={cat.name} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm text-muted-foreground">{cat.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="font-serif text-lg">Resumo Anual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground">Total Reservas</p>
                  <p className="text-3xl font-semibold">1,247</p>
                  <p className="text-sm text-green-600 dark:text-green-400">+12% vs ano anterior</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Receita Total</p>
                  <p className="text-3xl font-semibold">667k€</p>
                  <p className="text-sm text-green-600 dark:text-green-400">+8% vs ano anterior</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Ocupação Média</p>
                  <p className="text-3xl font-semibold">78%</p>
                  <p className="text-sm text-green-600 dark:text-green-400">+5% vs ano anterior</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Estadia Média</p>
                  <p className="text-3xl font-semibold">3.2</p>
                  <p className="text-sm text-muted-foreground">noites</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
