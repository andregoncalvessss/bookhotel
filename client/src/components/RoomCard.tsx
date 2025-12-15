import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Baby, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';

export interface Room {
  id: number;
  category: string;
  name: string;
  description: string;
  capacity: { adults: number; kids: number };
  pricePerNight: number;
  imageUrl: string;
  isActive: boolean;
}

interface RoomCardProps {
  room: Room;
  showBookButton?: boolean;
}

export default function RoomCard({ room, showBookButton = true }: RoomCardProps) {
  const categoryLabels: Record<string, string> = {
    basic: 'Básico',
    premium: 'Premium',
    ultra: 'Ultra'
  };

  const categoryColors: Record<string, string> = {
    basic: 'bg-secondary text-secondary-foreground',
    premium: 'bg-primary text-primary-foreground',
    ultra: 'bg-amber-600 dark:bg-amber-500 text-white'
  };

  return (
    <Card className="overflow-hidden group" data-testid={`card-room-${room.id}`}>
      <div className="relative aspect-[4/3] overflow-hidden">
        <img 
          src={room.imageUrl} 
          alt={room.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <Badge 
          className={`absolute top-3 left-3 ${categoryColors[room.category]} no-default-hover-elevate no-default-active-elevate`}
        >
          {categoryLabels[room.category] || room.category}
        </Badge>
      </div>
      <CardContent className="p-5">
        <h3 className="font-serif text-xl font-medium mb-2" data-testid={`text-room-name-${room.id}`}>
          {room.name}
        </h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {room.description}
        </p>
        
        <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <span>{room.capacity.adults} adultos</span>
          </div>
          {room.capacity.kids > 0 && (
            <div className="flex items-center gap-1.5">
              <Baby className="h-4 w-4" />
              <span>{room.capacity.kids} crianças</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-2xl font-semibold">{room.pricePerNight}€</span>
            <span className="text-sm text-muted-foreground"> / noite</span>
          </div>
          {showBookButton && (
            <Link href={`/reservar?room=${room.id}`}>
              <Button size="sm" className="gap-1" data-testid={`button-book-room-${room.id}`}>
                Reservar
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
