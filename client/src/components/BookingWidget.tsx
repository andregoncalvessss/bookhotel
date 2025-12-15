import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Card, CardContent } from '@/components/ui/card';
import { CalendarDays, Users, Search, Minus, Plus } from 'lucide-react';
import { format, isBefore, startOfDay, addDays } from 'date-fns';
import { pt } from 'date-fns/locale';
import { useLocation } from 'wouter';
import type { DateRange } from 'react-day-picker';

interface BookingWidgetProps {
  variant?: 'hero' | 'page';
  onSearch?: (data: { dates: DateRange; adults: number; kids: number }) => void;
}

export default function BookingWidget({ variant = 'hero', onSearch }: BookingWidgetProps) {
  const [, setLocation] = useLocation();
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [guestPopoverOpen, setGuestPopoverOpen] = useState(false);

  const today = startOfDay(new Date());

  // todo: remove mock functionality - these would come from API based on room availability
  const soldOutDates = [
    addDays(today, 5),
    addDays(today, 6),
    addDays(today, 12),
  ];

  const isDateSoldOut = (date: Date) => {
    return soldOutDates.some(d => 
      d.getDate() === date.getDate() && 
      d.getMonth() === date.getMonth() && 
      d.getFullYear() === date.getFullYear()
    );
  };

  const handleSearch = () => {
    if (dateRange?.from && dateRange?.to) {
      if (onSearch) {
        onSearch({ dates: dateRange, adults, kids });
      } else {
        const params = new URLSearchParams({
          checkIn: dateRange.from.toISOString(),
          checkOut: dateRange.to.toISOString(),
          adults: adults.toString(),
          kids: kids.toString()
        });
        setLocation(`/reservar?${params.toString()}`);
      }
    }
  };

  const containerClass = variant === 'hero' 
    ? 'bg-white/10 backdrop-blur-md border border-white/20'
    : 'bg-card border';

  const textClass = variant === 'hero' ? 'text-white' : 'text-foreground';

  return (
    <Card className={`${containerClass} rounded-lg`}>
      <CardContent className="p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="space-y-2">
            <label className={`text-sm font-medium ${textClass}`}>Datas</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-full justify-start gap-2 ${variant === 'hero' ? 'bg-white/20 border-white/30 text-white hover:bg-white/30' : ''}`}
                  data-testid="button-select-dates"
                >
                  <CalendarDays className="h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <span className="text-sm">
                        {format(dateRange.from, 'dd MMM', { locale: pt })} - {format(dateRange.to, 'dd MMM', { locale: pt })}
                      </span>
                    ) : (
                      format(dateRange.from, 'dd MMM yyyy', { locale: pt })
                    )
                  ) : (
                    <span className="text-sm opacity-70">Selecionar datas</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                  disabled={(date) => isBefore(date, today) || isDateSoldOut(date)}
                  modifiers={{
                    soldOut: soldOutDates
                  }}
                  modifiersStyles={{
                    soldOut: { 
                      backgroundColor: 'hsl(var(--destructive))', 
                      color: 'hsl(var(--destructive-foreground))',
                      opacity: 0.6 
                    }
                  }}
                  locale={pt}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <label className={`text-sm font-medium ${textClass}`}>Hóspedes</label>
            <Popover open={guestPopoverOpen} onOpenChange={setGuestPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-full justify-start gap-2 ${variant === 'hero' ? 'bg-white/20 border-white/30 text-white hover:bg-white/30' : ''}`}
                  data-testid="button-select-guests"
                >
                  <Users className="h-4 w-4" />
                  <span className="text-sm">
                    {adults} adulto{adults !== 1 ? 's' : ''}{kids > 0 ? `, ${kids} criança${kids !== 1 ? 's' : ''}` : ''}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64" align="start">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Adultos</span>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setAdults(Math.max(1, adults - 1))}
                        disabled={adults <= 1}
                        data-testid="button-adults-minus"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center" data-testid="text-adults-count">{adults}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setAdults(Math.min(6, adults + 1))}
                        disabled={adults >= 6}
                        data-testid="button-adults-plus"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Crianças</span>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setKids(Math.max(0, kids - 1))}
                        disabled={kids <= 0}
                        data-testid="button-kids-minus"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center" data-testid="text-kids-count">{kids}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setKids(Math.min(4, kids + 1))}
                        disabled={kids >= 4}
                        data-testid="button-kids-plus"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <Button 
            onClick={handleSearch}
            disabled={!dateRange?.from || !dateRange?.to}
            className="gap-2"
            data-testid="button-search-rooms"
          >
            <Search className="h-4 w-4" />
            Pesquisar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
