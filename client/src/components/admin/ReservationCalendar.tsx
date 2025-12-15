import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { pt } from 'date-fns/locale';

export interface CalendarReservation {
  id: number;
  roomName: string;
  guestName: string;
  checkIn: Date;
  checkOut: Date;
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface ReservationCalendarProps {
  reservations: CalendarReservation[];
  onDayClick?: (date: Date, reservations: CalendarReservation[]) => void;
}

export default function ReservationCalendar({ reservations, onDayClick }: ReservationCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startDay = monthStart.getDay();
  const paddingDays = startDay === 0 ? 6 : startDay - 1;

  const getReservationsForDay = (date: Date) => {
    return reservations.filter(res => {
      const checkIn = new Date(res.checkIn);
      const checkOut = new Date(res.checkOut);
      return date >= checkIn && date < checkOut && res.status !== 'cancelled';
    });
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500',
    confirmed: 'bg-green-500',
  };

  return (
    <Card data-testid="calendar-reservations">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="font-serif text-lg">
          {format(currentMonth, 'MMMM yyyy', { locale: pt })}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            data-testid="button-next-month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-px bg-border rounded-md overflow-hidden">
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((day) => (
            <div key={day} className="bg-muted p-2 text-center text-sm font-medium text-muted-foreground">
              {day}
            </div>
          ))}
          
          {Array.from({ length: paddingDays }).map((_, i) => (
            <div key={`padding-${i}`} className="bg-background p-2 min-h-[80px]" />
          ))}
          
          {days.map((day) => {
            const dayReservations = getReservationsForDay(day);
            const isToday = isSameDay(day, new Date());
            
            return (
              <div
                key={day.toISOString()}
                className={`bg-background p-2 min-h-[80px] cursor-pointer hover-elevate ${
                  isToday ? 'ring-2 ring-primary ring-inset' : ''
                }`}
                onClick={() => onDayClick?.(day, dayReservations)}
                data-testid={`calendar-day-${format(day, 'yyyy-MM-dd')}`}
              >
                <div className={`text-sm mb-1 ${isToday ? 'font-bold text-primary' : ''}`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-1">
                  {dayReservations.slice(0, 2).map((res) => (
                    <div
                      key={res.id}
                      className={`text-xs p-1 rounded truncate text-white ${statusColors[res.status]}`}
                      title={`${res.roomName} - ${res.guestName}`}
                    >
                      {res.roomName}
                    </div>
                  ))}
                  {dayReservations.length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{dayReservations.length - 2}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-muted-foreground">Confirmada</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-amber-500" />
            <span className="text-muted-foreground">Pendente</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
