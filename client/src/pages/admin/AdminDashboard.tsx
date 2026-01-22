/**
 * ============================================================================
 * PÁGINA ADMIN: DASHBOARD - BookHotel
 * ============================================================================
 * Dashboard principal do backoffice com visão geral do hotel.
 * 
 * Funcionalidades:
 * - Cartões de estatísticas (reservas, quartos, ocupação, receita)
 * - Gráfico de ocupação mensal
 * - Lista das próximas reservas
 * - Calendário visual de reservas
 * - Exportação para PDF
 * 
 * Dados carregados:
 * - /api/admin/stats - Estatísticas gerais
 * - /api/admin/reservations - Lista de todas as reservas
 * ============================================================================
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import AdminSidebar from '@/components/admin/AdminSidebar';
import StatsCard from '@/components/admin/StatsCard';
import OccupancyChart from '@/components/admin/OccupancyChart';
import Pagination from '@/components/Pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, BedDouble, Users, TrendingUp, Loader2, FileDown } from 'lucide-react';

import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { createPdf, addKpis, addTable, savePdf, addSection } from '@/lib/pdfExport';
import type { Reservation, Room } from '@shared/schema';

const RESERVATIONS_PER_PAGE = 4;

/**
 * Interface das estatísticas do dashboard.
 */
interface Stats {
  totalReservations: number;      // Total de reservas (todas)
  pendingReservations: number;    // Reservas pendentes
  confirmedReservations: number;  // Reservas confirmadas
  cancelledReservations: number;  // Reservas canceladas
  totalRooms: number;             // Total de quartos
  activeRooms: number;            // Quartos ativos/disponíveis
  occupiedRoomsToday: number;     // Quartos ocupados hoje
  occupancyRate: number;          // Taxa de ocupação (ocupados/disponíveis x 100)
  totalRevenue: number;           // Receita total (reservas não canceladas)
  upcomingReservations: number;   // Reservas futuras
}

/**
 * Reserva enriquecida com informações do quarto.
 */
interface ReservationWithRoom extends Reservation {
  room?: Room;
}

/**
 * Componente principal do Dashboard de Administração.
 */
export default function AdminDashboard() {
  // Hook de autenticação para obter o token
  const { getAccessToken } = useAuth();
  const { toast } = useToast();
  const [reservationsPage, setReservationsPage] = useState(1);

  // =========================================================================
  // QUERIES DE DADOS
  // =========================================================================

  /**
   * Query para carregar estatísticas gerais.
   */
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

  /**
   * Query para carregar todas as reservas.
   */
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

  // =========================================================================
  // PROCESSAMENTO DE DADOS
  // =========================================================================

  // Cores dos badges de estado
  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
  };

  /**
   * Filtra e ordena todas as reservas futuras.
   * Exclui reservas canceladas.
   */
  const allUpcomingReservations = reservations
    .filter(r => r.status !== 'cancelled' && parseISO(r.checkIn) >= new Date())
    .sort((a, b) => parseISO(a.checkIn).getTime() - parseISO(b.checkIn).getTime());

  const totalReservationsPages = Math.ceil(allUpcomingReservations.length / RESERVATIONS_PER_PAGE);
  const upcomingReservations = allUpcomingReservations.slice(
    (reservationsPage - 1) * RESERVATIONS_PER_PAGE,
    reservationsPage * RESERVATIONS_PER_PAGE
  );

  /**
   * Taxa de ocupação vinda do backend.
   * Fórmula: (Quartos ocupados hoje / Total de quartos disponíveis) x 100
   */
  const occupancyRate = stats?.occupancyRate ?? 0;

  // Nomes dos meses em português abreviado
  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  /**
   * Calcula dados de ocupação por mês para o gráfico.
   * Para cada mês, calcula:
   * - Número de noites reservadas
   * - Taxa de ocupação (noites reservadas / noites disponíveis)
   */
  const occupancyData = monthNames.map((month, index) => {
    // Filtrar reservas deste mês (excluindo canceladas)
    const monthReservations = reservations.filter(r => {
      if (r.status === 'cancelled') return false;
      const checkIn = parseISO(r.checkIn);
      return checkIn.getMonth() === index;
    });
    
    // Calcular total de noites reservadas
    const totalNights = monthReservations.reduce((acc, r) => {
      const checkIn = parseISO(r.checkIn);
      const checkOut = parseISO(r.checkOut);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      return acc + nights;
    }, 0);
    
    // Calcular taxa de ocupação
    const daysInMonth = new Date(new Date().getFullYear(), index + 1, 0).getDate();
    const maxNights = (stats?.totalRooms || 1) * daysInMonth; // Noites máximas possíveis
    const occupancy = maxNights > 0 ? Math.min(100, Math.round((totalNights / maxNights) * 100)) : 0;
    
    return {
      month,
      occupancy,
      reservations: monthReservations.length
    };
  });

  // Estado de carregamento global
  const isLoading = statsLoading || reservationsLoading;

  // =========================================================================
  // EXPORTAÇÃO PDF
  // =========================================================================

  /**
   * Gera e transfere um PDF completo com todos os dados do painel admin.
   */
  const handleExportCompletePdf = async () => {
    if (!stats || isLoading) return;

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Sessão expirada');

      // Buscar todos os dados necessários
      const [roomsRes, reservationsRes, seasonsRes, pricesRes, newsRes, statsYearRes] = await Promise.all([
        fetch('/api/rooms', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/reservations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/seasons', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/admin/prices', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/news', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`/api/admin/stats/detailed?year=${new Date().getFullYear()}`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      // Verificar se todas as respostas foram bem-sucedidas
      if (!roomsRes.ok || !reservationsRes.ok || !seasonsRes.ok || !pricesRes.ok || !newsRes.ok || !statsYearRes.ok) {
        throw new Error('Erro ao carregar dados');
      }

      const rooms = await roomsRes.json();
      const reservationsData = await reservationsRes.json();
      const seasons = await seasonsRes.json();
      const prices = await pricesRes.json();
      const news = await newsRes.json();
      const statsYear = await statsYearRes.json();

      // Criar documento PDF
      const doc = createPdf({
        title: 'Relatório Completo - BookHotel',
        subtitle: `Gerado em ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: pt })}`,
        filename: 'relatorio-completo'
      });

      let y = 50;

      // 1. DASHBOARD - KPIs
      y = addSection(doc, '1. Dashboard', y);
      y += 5;
      y = addKpis(doc, [
        { label: 'Total de Reservas', value: stats.totalReservations || 0 },
        { label: 'Quartos Ativos', value: stats.activeRooms || 0 },
        { label: 'Ocupados Hoje', value: stats.occupiedRoomsToday || 0 },
        { label: 'Taxa de Ocupação', value: `${stats.occupancyRate || 0}%` },
        { label: 'Receita Total', value: `${(stats.totalRevenue || 0).toLocaleString('pt-PT')}€` },
      ], y);
      y += 10;

      // 2. QUARTOS
      if (rooms.length > 0) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, '2. Quartos', y);
        y += 5;
        y = addTable(doc, {
          columns: [
            { header: 'Nome', key: 'name' },
            { header: 'Capacidade', key: 'capacity' },
            { header: 'Nº Quartos', key: 'count' },
            { header: 'Estado', key: 'status' },
          ],
          rows: rooms.map((r: any) => ({
            name: r.name,
            capacity: `${r.capacity}`,
            count: r.roomCount || 0,
            status: r.isActive ? 'Ativo' : 'Inativo',
          }))
        }, y);
        y += 10;
      }

      // 3. ÉPOCAS
      if (seasons.length > 0) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, '3. Épocas', y);
        y += 5;
        y = addTable(doc, {
          columns: [
            { header: 'Nome', key: 'name' },
            { header: 'Início', key: 'startDate' },
            { header: 'Fim', key: 'endDate' },
          ],
          rows: seasons.map((s: any) => ({
            name: s.name,
            startDate: format(parseISO(s.startDate), 'dd/MM/yyyy', { locale: pt }),
            endDate: format(parseISO(s.endDate), 'dd/MM/yyyy', { locale: pt }),
          }))
        }, y);
        y += 10;
      }

      // 4. PREÇOS
      if (prices.length > 0) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, '4. Preços', y);
        y += 5;
        y = addTable(doc, {
          columns: [
            { header: 'Época', key: 'season' },
            { header: 'Categoria', key: 'category' },
            { header: 'Semana/Fim Semana', key: 'price' },
          ],
          rows: prices.map((p: any) => ({
            season: p.season?.name || '-',
            category: p.category?.name || '-',
            price: `${p.weekdayPrice}€ / ${p.weekendPrice}€`,
          }))
        }, y);
        y += 10;
      }

      // 5. RESERVAS
      if (reservationsData.length > 0) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, '5. Reservas', y);
        y += 5;
        y = addTable(doc, {
          columns: [
            { header: 'Hóspede', key: 'guest' },
            { header: 'Quarto', key: 'room' },
            { header: 'Check-in', key: 'checkIn' },
            { header: 'Check-out', key: 'checkOut' },
            { header: 'Total', key: 'total' },
            { header: 'Estado', key: 'status' },
          ],
          rows: reservationsData.slice(0, 50).map((r: any) => ({
            guest: r.guestName || '-',
            room: r.room?.name || `#${r.roomId}`,
            checkIn: format(parseISO(r.checkIn), 'dd/MM/yy', { locale: pt }),
            checkOut: format(parseISO(r.checkOut), 'dd/MM/yy', { locale: pt }),
            total: `${parseFloat(r.totalPrice).toFixed(0)}€`,
            status: r.status === 'confirmed' ? 'Conf.' : r.status === 'pending' ? 'Pend.' : 'Canc.',
          }))
        }, y);
        y += 10;
      }

      // 6. NOTÍCIAS
      if (news.length > 0) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, '6. Notícias', y);
        y += 5;
        const publishedCount = news.filter((n: any) => n.isPublished).length;
        doc.setFontSize(9);
        doc.text(`Total: ${news.length} (${publishedCount} publicadas)`, 20, y);
        y += 5;
        y = addTable(doc, {
          columns: [
            { header: 'Título', key: 'title' },
            { header: 'Data', key: 'date' },
            { header: 'Estado', key: 'status' },
          ],
          rows: news.slice(0, 20).map((n: any) => ({
            title: n.title.substring(0, 40) + (n.title.length > 40 ? '...' : ''),
            date: n.createdAt ? format(parseISO(n.createdAt), 'dd/MM/yyyy', { locale: pt }) : '-',
            status: n.isPublished ? 'Publicada' : 'Rascunho',
          }))
        }, y);
        y += 10;
      }

      // 7. ESTATÍSTICAS DO ANO
      if (statsYear && statsYear.summary) {
        if (y > 200) { doc.addPage(); y = 20; }
        y = addSection(doc, `7. Estatísticas ${new Date().getFullYear()}`, y);
        y += 5;
        y = addKpis(doc, [
          { label: 'Total Reservas', value: statsYear.summary.totalReservations },
          { label: 'Receita Total', value: `${statsYear.summary.totalRevenue.toLocaleString('pt-PT')}€` },
          { label: 'Ocupação Média', value: `${statsYear.summary.avgOccupancy}%` },
          { label: 'Estadia Média', value: `${statsYear.summary.avgStay} noites` },
        ], y);
        y += 10;

        if (statsYear.monthlyData && statsYear.monthlyData.length > 0) {
          if (y > 200) { doc.addPage(); y = 20; }
          y = addTable(doc, {
            columns: [
              { header: 'Mês', key: 'month' },
              { header: 'Reservas', key: 'reservations' },
              { header: 'Ocupação', key: 'occupancy' },
              { header: 'Receita', key: 'revenue' },
            ],
            rows: statsYear.monthlyData.map((m: any) => ({
              month: m.month,
              reservations: m.reservations.toString(),
              occupancy: `${m.occupancy}%`,
              revenue: `${m.revenue.toLocaleString('pt-PT')}€`,
            }))
          }, y);
        }
      }

      // Guardar PDF
      savePdf(doc, 'relatorio-completo-bookhotel');
      
      toast({
        title: 'PDF gerado com sucesso',
        description: 'O relatório completo foi exportado.',
      });
    } catch (error) {
      console.error('Erro ao gerar PDF completo:', error);
      toast({
        title: 'Erro ao gerar PDF',
        description: error instanceof Error ? error.message : 'Não foi possível gerar o relatório completo.',
        variant: 'destructive',
      });
    }
  };

  /**
   * Gera e transfere um PDF com o resumo do dashboard.
   */
  const handleExportPdf = () => {
    // Não exportar se estiver a carregar ou sem dados
    if (!stats || isLoading) return;
    
    // Criar documento PDF
    const doc = createPdf({
      title: 'Dashboard',
      subtitle: 'Visão geral do hotel',
      filename: 'dashboard'
    });

    let y = 50;
    
    // Adicionar KPIs
    y = addKpis(doc, [
      { label: 'Total de Reservas', value: stats.totalReservations || 0 },
      { label: 'Quartos Ativos', value: stats.activeRooms || 0 },
      { label: 'Ocupados Hoje', value: stats.occupiedRoomsToday || 0 },
      { label: 'Taxa de Ocupação', value: `${stats.occupancyRate || 0}%` },
      { label: 'Receita Total', value: `${(stats.totalRevenue || 0).toLocaleString('pt-PT')}€` },
    ], y);

    y += 4;
    
    // Adicionar tabela de próximas reservas (todas, não paginadas)
    if (allUpcomingReservations.length > 0) {
      y = addTable(doc, {
        columns: [
          { header: 'Hóspede', key: 'guest' },
          { header: 'Quarto', key: 'room' },
          { header: 'Check-in', key: 'checkIn' },
          { header: 'Estado', key: 'status' },
        ],
        rows: allUpcomingReservations.map(r => ({
          guest: r.guestName || '',
          room: r.room?.name || `Quarto #${r.roomId}`,
          checkIn: format(parseISO(r.checkIn), 'dd MMM yyyy', { locale: pt }),
          status: r.status === 'confirmed' ? 'Confirmada' : 'Pendente',
        }))
      }, y, 'Próximas Reservas');
    }

    // Guardar PDF
    savePdf(doc, 'dashboard-bookhotel');
  };

  // =========================================================================
  // RENDERIZAÇÃO
  // =========================================================================

  return (
    <div className="flex min-h-screen">
      {/* Barra lateral de navegação */}
      <AdminSidebar />
      
      {/* Conteúdo principal */}
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        {/* Cabeçalho com título e botão de exportação */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-light mb-1">Dashboard</h1>
            <p className="text-muted-foreground">Visão geral do hotel</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleExportCompletePdf}
              disabled={isLoading}
              data-testid="button-export-complete"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar PDF Completo
            </Button>
            <Button 
              variant="outline" 
              onClick={handleExportPdf}
              disabled={isLoading}
              data-testid="button-export-dashboard"
            >
              <FileDown className="h-4 w-4 mr-2" />
              Exportar para PDF
            </Button>
          </div>
        </div>

        {isLoading ? (
          // Estado de carregamento
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Grelha de cartões de estatísticas */}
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
                description={`${stats?.occupiedRoomsToday || 0} ocupados hoje`}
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

            {/* Gráfico e lista de reservas lado a lado */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Gráfico de ocupação mensal */}
              <OccupancyChart data={occupancyData} />
              
              {/* Lista das próximas reservas */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle className="font-serif text-lg">Próximas Reservas</CardTitle>
                  {allUpcomingReservations.length > 0 && (
                    <span className="text-sm text-muted-foreground">
                      {allUpcomingReservations.length} reserva{allUpcomingReservations.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </CardHeader>
                <CardContent>
                  {allUpcomingReservations.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      Não existem reservas futuras
                    </p>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {upcomingReservations.map((res) => (
                          <div key={res.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50" data-testid={`upcoming-reservation-${res.id}`}>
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
                      {totalReservationsPages > 1 && (
                        <Pagination
                          currentPage={reservationsPage}
                          totalPages={totalReservationsPages}
                          onPageChange={setReservationsPage}
                          showFirstLast={false}
                          maxVisiblePages={3}
                          size="sm"
                          className="pt-2 pb-0"
                        />
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
