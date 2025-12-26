import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, Phone, Calendar, User, Home, LogIn, LogOut } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { pt } from 'date-fns/locale';

export interface CalendarReservation {
  id: number;
  roomName: string;
  guestName: string;
  guestPhone?: string;
  checkIn: Date;
  checkOut: Date;
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface ReservationWithType extends CalendarReservation {
  dayType: 'checkin' | 'checkout';
}

interface ReservationCalendarProps {
  reservations: CalendarReservation[];
  onDayClick?: (date: Date, reservations: CalendarReservation[]) => void;
}

export default function ReservationCalendar({ reservations, onDayClick }: ReservationCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedReservations, setSelectedReservations] = useState<ReservationWithType[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startDay = monthStart.getDay();
  const paddingDays = startDay === 0 ? 6 : startDay - 1;

  const getReservationsForDay = (date: Date): ReservationWithType[] => {
    const result: ReservationWithType[] = [];
    
    reservations.forEach(res => {
      if (res.status === 'cancelled') return;
      
      const checkIn = new Date(res.checkIn);
      const checkOut = new Date(res.checkOut);
      
      checkIn.setHours(0, 0, 0, 0);
      checkOut.setHours(0, 0, 0, 0);
      const dayNormalized = new Date(date);
      dayNormalized.setHours(0, 0, 0, 0);
      
      if (dayNormalized.getTime() === checkIn.getTime()) {
        result.push({ ...res, dayType: 'checkin' });
      } else if (dayNormalized.getTime() === checkOut.getTime()) {
        result.push({ ...res, dayType: 'checkout' });
      }
    });
    
    return result;
  };

  const handleDayClick = (date: Date, dayReservations: ReservationWithType[]) => {
    setSelectedDate(date);
    setSelectedReservations(dayReservations);
    setDialogOpen(true);
    onDayClick?.(date, dayReservations);
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500',
    confirmed: 'bg-green-500',
  };

  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
  };

  const dayTypeLabels: Record<string, string> = {
    checkin: 'Check In',
    checkout: 'Checkout',
  };

  return (
    <>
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
                  onClick={() => handleDayClick(day, dayReservations)}
                  data-testid={`calendar-day-${format(day, 'yyyy-MM-dd')}`}
                >
                  <div className={`text-sm mb-1 ${isToday ? 'font-bold text-primary' : ''}`}>
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayReservations.slice(0, 2).map((res, idx) => (
                      <div
                        key={`${res.id}-${res.dayType}-${idx}`}
                        className={`text-xs p-1 rounded truncate text-white ${statusColors[res.status]}`}
                        title={`${res.dayType === 'checkin' ? 'Check In' : 'Checkout'}: ${res.roomName} - ${res.guestName}`}
                      >
                        <span className="flex items-center gap-1">
                          {res.dayType === 'checkin' ? (
                            <LogIn className="h-3 w-3 flex-shrink-0" />
                          ) : (
                            <LogOut className="h-3 w-3 flex-shrink-0" />
                          )}
                          <span className="truncate">{res.roomName}</span>
                        </span>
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

          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span className="text-muted-foreground">Confirmada</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-amber-500" />
              <span className="text-muted-foreground">Pendente</span>
            </div>
            <div className="flex items-center gap-2">
              <LogIn className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">Check In</span>
            </div>
            <div className="flex items-center gap-2">
              <LogOut className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">Checkout</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {selectedDate && format(selectedDate, "d 'de' MMMM 'de' yyyy", { locale: pt })}
            </DialogTitle>
          </DialogHeader>
          
          {selectedReservations.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              Sem check-ins ou checkouts para este dia
            </div>
          ) : (
            <div className="space-y-4 max-h-[400px] overflow-y-auto">
              {selectedReservations.map((res, idx) => (
                <div 
                  key={`${res.id}-${res.dayType}-${idx}`} 
                  className="p-4 rounded-md border bg-muted/30"
                  data-testid={`reservation-detail-${res.id}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                    <Badge 
                      variant="outline" 
                      className={`${res.dayType === 'checkin' ? 'border-blue-500 text-blue-600 dark:text-blue-400' : 'border-orange-500 text-orange-600 dark:text-orange-400'}`}
                    >
                      {res.dayType === 'checkin' ? (
                        <LogIn className="h-3 w-3 mr-1" />
                      ) : (
                        <LogOut className="h-3 w-3 mr-1" />
                      )}
                      {dayTypeLabels[res.dayType]}
                    </Badge>
                    <Badge className={`${statusColors[res.status]} text-white no-default-hover-elevate no-default-active-elevate`}>
                      {statusLabels[res.status]}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Home className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{res.roomName}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{res.guestName}</span>
                    </div>
                    
                    {res.guestPhone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <a 
                          href={`tel:${res.guestPhone}`} 
                          className="text-primary hover:underline"
                        >
                          {res.guestPhone}
                        </a>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>
                        {format(new Date(res.checkIn), 'dd/MM/yyyy')} - {format(new Date(res.checkOut), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
