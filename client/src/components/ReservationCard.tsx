import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format, differenceInDays } from 'date-fns';
import { pt } from 'date-fns/locale';
import { CalendarDays, Users, Edit, X } from 'lucide-react';

export interface Reservation {
  id: number;
  roomName: string;
  roomCategory: string;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  kids: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  imageUrl?: string;
}

interface ReservationCardProps {
  reservation: Reservation;
  onEdit?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
}

export default function ReservationCard({ 
  reservation, 
  onEdit, 
  onCancel, 
  showActions = true 
}: ReservationCardProps) {
  const nights = differenceInDays(reservation.checkOut, reservation.checkIn);

  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
    cancelled: 'Cancelada'
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
    confirmed: 'bg-green-500/20 text-green-700 dark:text-green-400',
    cancelled: 'bg-red-500/20 text-red-700 dark:text-red-400'
  };

  return (
    <Card className="overflow-hidden" data-testid={`card-reservation-${reservation.id}`}>
      <div className="flex flex-col sm:flex-row">
        {reservation.imageUrl && (
          <div className="sm:w-48 h-32 sm:h-auto shrink-0">
            <img 
              src={reservation.imageUrl} 
              alt={reservation.roomName}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <CardContent className="flex-1 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="font-serif text-lg font-medium" data-testid={`text-reservation-room-${reservation.id}`}>
                {reservation.roomName}
              </h3>
              <p className="text-sm text-muted-foreground">{reservation.roomCategory}</p>
            </div>
            <Badge 
              className={`${statusColors[reservation.status]} no-default-hover-elevate no-default-active-elevate`}
              data-testid={`badge-reservation-status-${reservation.id}`}
            >
              {statusLabels[reservation.status]}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              <span>
                {format(reservation.checkIn, 'dd MMM', { locale: pt })} - {format(reservation.checkOut, 'dd MMM yyyy', { locale: pt })}
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>
                {reservation.adults} adulto{reservation.adults !== 1 ? 's' : ''}
                {reservation.kids > 0 && `, ${reservation.kids} criança${reservation.kids !== 1 ? 's' : ''}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xl font-semibold">{reservation.totalPrice}€</span>
              <span className="text-sm text-muted-foreground ml-1">({nights} noite{nights !== 1 ? 's' : ''})</span>
            </div>
            {showActions && reservation.status !== 'cancelled' && (
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={onEdit}
                  data-testid={`button-edit-reservation-${reservation.id}`}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={onCancel}
                  className="text-destructive hover:text-destructive"
                  data-testid={`button-cancel-reservation-${reservation.id}`}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </div>
    </Card>
  );
}
