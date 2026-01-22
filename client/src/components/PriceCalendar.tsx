import { useState, useEffect } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

interface DailyData {
  date: string;
  dayOfWeek: number;
  price: number | null;
  isWeekend: boolean;
  seasonName: string | null;
  isStayNight: boolean;
  isCheckIn?: boolean;
  isCheckOut?: boolean;
  availability: number;
  isSoldOut: boolean;
}

interface MonthlyCalendar {
  days: DailyData[];
  totalCapacity: number;
  monthName: string;
  year: number;
}

interface PriceCalendarProps {
  roomId: number;
  categoryId: string;
  checkIn: string;
  checkOut: string;
  onChangeDate?: () => void;
}

export default function PriceCalendar({ roomId, categoryId, checkIn, checkOut, onChangeDate }: PriceCalendarProps) {
  const checkInDate = parseISO(checkIn);
  const [currentYear, setCurrentYear] = useState(checkInDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(checkInDate.getMonth() + 1);
  const [calendarData, setCalendarData] = useState<MonthlyCalendar | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchMonthlyCalendar();
  }, [roomId, categoryId, currentYear, currentMonth, checkIn, checkOut]);

  const fetchMonthlyCalendar = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/prices/monthly-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          categoryId,
          year: currentYear,
          month: currentMonth,
          checkIn,
          checkOut,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erro na resposta do servidor:', response.status, errorText);
        throw new Error(`Erro ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      
      // Debug completo
      console.log('[PriceCalendar] Dados recebidos:', {
        totalCapacity: data.totalCapacity,
        monthName: data.monthName,
        year: data.year,
        totalDays: data.days.length
      });
      
      // Verificar todos os dias e sua disponibilidade
      const daysWithReservations = data.days.filter((d: any) => d.availability < data.totalCapacity);
      console.log('[PriceCalendar] Dias com reservas:', daysWithReservations.map((d: any) => 
        `${d.date}: disponibilidade=${d.availability}/${data.totalCapacity}, esgotado=${d.isSoldOut}`
      ));
      
      const soldOutDays = data.days.filter((d: any) => d.isSoldOut);
      console.log('[PriceCalendar] Dias marcados como esgotados:', soldOutDays.length, soldOutDays.map((d: any) => d.date));
      
      setCalendarData(data);
    } catch (error) {
      console.error('Erro ao obter calendário mensal:', error);
      // Keep existing data or show error message
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviousMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  if (isLoading && !calendarData) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  if (!calendarData) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        Não foi possível carregar o calendário.
      </p>
    );
  }

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <span className="font-medium text-sm">Preços e Disponibilidade</span>
        </div>
        {onChangeDate && (
          <button
            type="button"
            onClick={onChangeDate}
            className="text-sm text-primary hover:underline"
            data-testid="button-change-dates"
          >
            Alterar datas
          </button>
        )}
      </div>

      <div className="space-y-3">
        {/* Controles de navegação de mês */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePreviousMonth}
            className="gap-1"
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-4 w-4" />
            Mês anterior
          </Button>
          
          <h5 className="font-semibold text-center flex-1">
            {calendarData.monthName} {calendarData.year}
          </h5>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNextMonth}
            className="gap-1"
            data-testid="button-next-month"
          >
            Próximo mês
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Grid de preços diários estilo calendário */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {/* Cabeçalho dos dias da semana */}
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, i) => (
            <div 
              key={day} 
              className={`py-1.5 font-semibold text-xs ${
                i === 0 || i === 6 ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {day}
            </div>
          ))}
          
          {/* Células vazias antes do primeiro dia */}
          {calendarData.days.length > 0 && 
            Array.from({ length: calendarData.days[0].dayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="py-2" />
            ))
          }
          
          {/* Dias com preços */}
          {calendarData.days.map((day) => {
            const isStay = day.isStayNight;
            const isCheckIn = day.isCheckIn;
            const isCheckOut = day.isCheckOut;
            const isSoldOut = day.isSoldOut;
            
            // DEBUG: log dias com baixa disponibilidade
            if (day.availability <= 1) {
              console.log(`[Render] ${day.date}: availability=${day.availability}, isSoldOut=${isSoldOut}`);
            }
            
            let cellClass = 'py-1.5 px-0.5 rounded transition-all relative ';
            
            if (isSoldOut) {
              // Dia esgotado: vermelho
              cellClass += 'bg-destructive/20 text-destructive border border-destructive/40';
            } else if (isCheckIn) {
              // Check-in: azul normal
              cellClass += 'bg-primary text-primary-foreground';
            } else if (isCheckOut) {
              // Check-out: azul claro
              cellClass += 'bg-primary/30 text-primary';
            } else if (isStay) {
              // Noites da estadia: azul
              cellClass += 'bg-primary text-primary-foreground';
            } else {
              // Outros dias: cinza claro
              cellClass += 'text-muted-foreground bg-muted/30';
            }
            
            return (
              <div 
                key={day.date}
                className={cellClass}
                title={`${format(parseISO(day.date), "EEEE, d 'de' MMMM", { locale: pt })}${
                  day.seasonName ? ` - ${day.seasonName}` : ''
                }${
                  isCheckIn ? ' (Check-in)' : ''
                }${
                  isCheckOut ? ' (Check-out)' : ''
                }${
                  isSoldOut ? ' - ESGOTADO' : ` - ${day.availability} disponível${day.availability !== 1 ? 'is' : ''}`
                }`}
                data-testid={`price-day-${day.date}`}
              >
                <div className={`font-medium ${isStay || isCheckIn || isSoldOut ? 'text-xs' : 'text-[10px]'}`}>
                  {format(parseISO(day.date), 'd')}
                </div>
                {day.price !== null && (
                  <div className={`font-bold text-[9px] ${isSoldOut ? 'line-through opacity-70' : ''}`}>
                    {day.price.toFixed(0)}€
                  </div>
                )}
                {isSoldOut && (
                  <div className="text-[8px] font-bold uppercase">
                    Esgotado
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {/* Legenda */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-primary" />
            <span>Estadia</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-primary/30" />
            <span>Check-out</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-destructive/20 border border-destructive/40" />
            <span>Esgotado</span>
          </div>
        </div>
      </div>
    </div>
  );
}
