import AdminSidebar from '@/components/admin/AdminSidebar';
import StatsCard from '@/components/admin/StatsCard';
import OccupancyChart from '@/components/admin/OccupancyChart';
import ReservationCalendar, { type CalendarReservation } from '@/components/admin/ReservationCalendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, BedDouble, Users, TrendingUp } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { pt } from 'date-fns/locale';

// todo: remove mock functionality
const today = new Date();
const mockStats = {
  totalReservations: 156,
  activeRooms: 24,
  occupancyRate: 78,
  revenue: 45600
};

const mockOccupancyData = [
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

const mockRecentReservations: CalendarReservation[] = [
  { id: 1, roomName: 'Suite Deluxe', guestName: 'João Silva', checkIn: today, checkOut: addDays(today, 3), status: 'confirmed' },
  { id: 2, roomName: 'Quarto Conforto', guestName: 'Maria Santos', checkIn: addDays(today, 1), checkOut: addDays(today, 4), status: 'pending' },
  { id: 3, roomName: 'Suite Presidencial', guestName: 'Pedro Costa', checkIn: addDays(today, 2), checkOut: addDays(today, 5), status: 'confirmed' },
  { id: 4, roomName: 'Suite Família', guestName: 'Ana Ferreira', checkIn: addDays(today, 5), checkOut: addDays(today, 8), status: 'confirmed' },
  { id: 5, roomName: 'Quarto Duplo', guestName: 'Carlos Mendes', checkIn: addDays(today, 7), checkOut: addDays(today, 10), status: 'pending' },
];

export default function AdminDashboard() {
  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-light mb-1">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral do hotel</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Reservas Este Mês"
            value={mockStats.totalReservations}
            description="42 confirmadas, 8 pendentes"
            icon={Calendar}
            trend={{ value: 12, isPositive: true }}
          />
          <StatsCard
            title="Quartos Ativos"
            value={mockStats.activeRooms}
            description="De 28 disponíveis"
            icon={BedDouble}
          />
          <StatsCard
            title="Taxa de Ocupação"
            value={`${mockStats.occupancyRate}%`}
            description="Média mensal"
            icon={Users}
            trend={{ value: 5, isPositive: true }}
          />
          <StatsCard
            title="Receita"
            value={`${mockStats.revenue.toLocaleString()}€`}
            description="Este mês"
            icon={TrendingUp}
            trend={{ value: 8, isPositive: true }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <OccupancyChart data={mockOccupancyData} />
          
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-lg">Próximas Reservas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockRecentReservations.slice(0, 5).map((res) => (
                  <div key={res.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{res.guestName}</p>
                      <p className="text-sm text-muted-foreground">{res.roomName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">
                        {format(res.checkIn, 'dd MMM', { locale: pt })}
                      </p>
                      <Badge 
                        className={`${statusColors[res.status]} no-default-hover-elevate no-default-active-elevate text-xs`}
                      >
                        {res.status === 'confirmed' ? 'Confirmada' : 'Pendente'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <ReservationCalendar 
          reservations={mockRecentReservations}
          onDayClick={(date, reservations) => console.log('Day clicked:', date, reservations)}
        />
      </main>
    </div>
  );
}
