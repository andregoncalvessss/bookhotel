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
      guestPhone: res.guestPhone || undefined,
      checkIn: parseISO(res.checkIn),
      checkOut: parseISO(res.checkOut),
      status: res.status as 'pending' | 'confirmed' | 'cancelled'
    }));

  const occupancyRate = stats && stats.totalRooms > 0 
    ? Math.round((stats.activeRooms / stats.totalRooms) * 100) 
    : 0;

  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  const occupancyData = monthNames.map((month, index) => {
    const monthReservations = reservations.filter(r => {
      if (r.status === 'cancelled') return false;
      const checkIn = parseISO(r.checkIn);
      return checkIn.getMonth() === index;
    });
    
    const totalNights = monthReservations.reduce((acc, r) => {
      const checkIn = parseISO(r.checkIn);
      const checkOut = parseISO(r.checkOut);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      return acc + nights;
    }, 0);
    
    const daysInMonth = new Date(new Date().getFullYear(), index + 1, 0).getDate();
    const maxNights = (stats?.totalRooms || 1) * daysInMonth;
    const occupancy = maxNights > 0 ? Math.min(100, Math.round((totalNights / maxNights) * 100)) : 0;
    
    return {
      month,
      occupancy,
      reservations: monthReservations.length
    };
  });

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
              <OccupancyChart data={occupancyData} />
              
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
