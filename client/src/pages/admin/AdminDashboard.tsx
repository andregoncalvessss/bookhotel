import { useQuery } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import StatsCard from '@/components/admin/StatsCard';
import OccupancyChart from '@/components/admin/OccupancyChart';
import ReservationCalendar, { type CalendarReservation } from '@/components/admin/ReservationCalendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, BedDouble, Users, TrendingUp, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import type { Reservation, Room } from '@shared/schema';

interface Stats {
  totalReservations: number;
  pendingReservations: number;
  confirmedReservations: number;
  cancelledReservations: number;
  totalRooms: number;
  activeRooms: number;
  totalRevenue: number;
  upcomingReservations: number;
}

interface ReservationWithRoom extends Reservation {
  room?: Room;
}

export default function AdminDashboard() {
  const { getAccessToken } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['/api/admin/stats'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar estatísticas');
      return res.json();
    }
  });

  const { data: reservations = [], isLoading: reservationsLoading } = useQuery<ReservationWithRoom[]>({
    queryKey: ['/api/admin/reservations'],
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/reservations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Falha ao carregar reservas');
      return res.json();
    }
  });

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
  };

  const upcomingReservations = reservations
    .filter(r => r.status !== 'cancelled' && parseISO(r.checkIn) >= new Date())
    .sort((a, b) => parseISO(a.checkIn).getTime() - parseISO(b.checkIn).getTime())
    .slice(0, 5);

  const calendarReservations: CalendarReservation[] = reservations
    .filter(r => r.status !== 'cancelled')
    .map(res => ({
      id: res.id,
      roomName: res.room?.name || `Quarto #${res.roomId}`,
      guestName: res.guestName || 'Hóspede',
      checkIn: parseISO(res.checkIn),
      checkOut: parseISO(res.checkOut),
      status: res.status as 'pending' | 'confirmed' | 'cancelled'
    }));

  const occupancyRate = stats && stats.totalRooms > 0 
    ? Math.round((stats.activeRooms / stats.totalRooms) * 100) 
    : 0;

  const mockOccupancyData = [
    { month: 'Jan', occupancy: 65, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.08) : 0 },
    { month: 'Fev', occupancy: 58, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.07) : 0 },
    { month: 'Mar', occupancy: 72, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.09) : 0 },
    { month: 'Abr', occupancy: 78, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.09) : 0 },
    { month: 'Mai', occupancy: 85, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.10) : 0 },
    { month: 'Jun', occupancy: 92, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.11) : 0 },
    { month: 'Jul', occupancy: 98, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.12) : 0 },
    { month: 'Ago', occupancy: 96, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.11) : 0 },
    { month: 'Set', occupancy: 82, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.09) : 0 },
    { month: 'Out', occupancy: 75, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.08) : 0 },
    { month: 'Nov', occupancy: 68, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.07) : 0 },
    { month: 'Dez', occupancy: 88, reservations: stats?.totalReservations ? Math.round(stats.totalReservations * 0.09) : 0 },
  ];

  const isLoading = statsLoading || reservationsLoading;

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-light mb-1">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral do hotel</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatsCard
                title="Total de Reservas"
                value={stats?.totalReservations || 0}
                description={`${stats?.confirmedReservations || 0} confirmadas, ${stats?.pendingReservations || 0} pendentes`}
                icon={Calendar}
              />
              <StatsCard
                title="Quartos Ativos"
                value={stats?.activeRooms || 0}
                description={`De ${stats?.totalRooms || 0} disponíveis`}
                icon={BedDouble}
              />
              <StatsCard
                title="Taxa de Ocupação"
                value={`${occupancyRate}%`}
                description="Quartos ativos"
                icon={Users}
              />
              <StatsCard
                title="Receita Total"
                value={`${(stats?.totalRevenue || 0).toLocaleString('pt-PT')}€`}
                description="Reservas não canceladas"
                icon={TrendingUp}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <OccupancyChart data={mockOccupancyData} />
              
              <Card>
                <CardHeader>
                  <CardTitle className="font-serif text-lg">Próximas Reservas</CardTitle>
                </CardHeader>
                <CardContent>
                  {upcomingReservations.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      Não existem reservas futuras
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {upcomingReservations.map((res) => (
                        <div key={res.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{res.guestName}</p>
                            <p className="text-sm text-muted-foreground">
                              {res.room?.name || `Quarto #${res.roomId}`}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm">
                              {format(parseISO(res.checkIn), 'dd MMM', { locale: pt })}
                            </p>
                            <Badge 
                              className={`${statusColors[res.status] || statusColors.pending} no-default-hover-elevate no-default-active-elevate text-xs`}
                            >
                              {res.status === 'confirmed' ? 'Confirmada' : 'Pendente'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <ReservationCalendar 
              reservations={calendarReservations}
              onDayClick={(date, reservations) => console.log('Day clicked:', date, reservations)}
            />
          </>
        )}
      </main>
    </div>
  );
}
