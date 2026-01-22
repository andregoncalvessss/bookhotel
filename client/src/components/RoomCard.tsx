import { useState } from 'react';
import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Images, ArrowRight } from 'lucide-react';
import Lightbox from './Lightbox';

const defaultRoomImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';

export interface Room {
  id: number;
  categoryId?: string;
  category?: string;
  name: string;
  description: string | null;
  capacityAdults?: number;
  capacityKids?: number;
  capacity?: { adults: number; kids: number };
  pricePerNight?: number | null;
  totalPrice?: number | null;
  imageUrl?: string | null;
  images?: string[] | null;
  amenities?: string[] | null;
  isActive?: boolean;
}

interface RoomCardProps {
  room: Room;
  showBookButton?: boolean;
  showTotalPrice?: boolean;
  onSelect?: () => void;
  onViewDetails?: () => void;
  showPrice?: boolean;
}

export default function RoomCard({ room, showBookButton = true, showTotalPrice = false, onSelect, onViewDetails, showPrice = true }: RoomCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const adults = room.capacityAdults ?? room.capacity?.adults ?? 2;
  const kids = room.capacityKids ?? room.capacity?.kids ?? 0;

  const allImages = room.images?.length 
    ? room.images 
    : room.imageUrl 
      ? [room.imageUrl] 
      : [defaultRoomImage];

  const primaryImage = allImages[0] || defaultRoomImage;
  const secondaryImage = allImages[1] || primaryImage;
  const hasMultipleImages = allImages.length > 1;

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setLightboxOpen(true);
  };

  const categoryLabels: Record<string, string> = {
    basic: 'Básico',
    premium: 'Premium',
    ultra: 'Ultra'
  };

  const categoryKey = room.categoryId || room.category || 'basic';
  const categoryLabel = room.category || categoryLabels[categoryKey] || categoryKey;

  return (
    <>
      <Card 
        className="overflow-hidden hover-elevate" 
        data-testid={`card-room-${room.id}`}
        onClick={onSelect}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div 
          className="relative aspect-[4/3] overflow-hidden cursor-pointer" 
          onClick={handleImageClick}
        >
          <img 
            src={primaryImage} 
            alt={room.name}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              isHovered && hasMultipleImages ? 'opacity-0' : 'opacity-100'
            }`}
          />
          {hasMultipleImages && (
            <img 
              src={secondaryImage} 
              alt={`${room.name} - vista alternativa`}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                isHovered ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
          <Badge className="absolute top-3 right-3 ml-[30px] mr-[30px]" variant="secondary">
            {categoryLabel}
          </Badge>
          {allImages.length > 1 && (
            <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/50 text-white text-xs px-2 py-1 rounded-md">
              <Images className="h-3 w-3" />
              <span>{allImages.length}</span>
            </div>
          )}
        </div>
        <CardContent className="p-5">
          <h3 className="font-serif text-xl font-medium mb-2" data-testid={`text-room-name-${room.id}`}>
            {room.name}
          </h3>
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {room.description}
          </p>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Users className="h-4 w-4" />
            <span>
              Até {adults} adulto{adults !== 1 ? 's' : ''}
              {kids > 0 ? ` e ${kids} criança${kids !== 1 ? 's' : ''}` : ''}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {showPrice && (
              <div>
                {showTotalPrice ? (
                  room.totalPrice !== null && room.totalPrice !== undefined ? (
                    <>
                      <span className="text-2xl font-semibold">{room.totalPrice.toFixed(2)}€</span>
                      <span className="text-sm text-muted-foreground"> total</span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Preço indisponível</span>
                  )
                ) : (
                  room.pricePerNight !== null && room.pricePerNight !== undefined ? (
                    <>
                      <span className="text-lg font-semibold">{room.pricePerNight.toFixed(0)}€</span>
                      <span className="text-sm text-muted-foreground">/noite</span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Preço variável</span>
                  )
                )}
              </div>
            )}
            {onSelect ? (
              <Button data-testid={`button-select-${room.id}`}>Selecionar</Button>
            ) : onViewDetails ? (
              <Button 
                size="sm" 
                variant="outline"
                onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
                data-testid={`button-view-details-${room.id}`}
              >
                Ver Detalhes
              </Button>
            ) : showBookButton ? (
              <Link href="/reservar" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" className="gap-1" data-testid={`button-book-room-${room.id}`}>
                  Reservar
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Lightbox
        images={allImages}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        roomName={room.name}
      />
    </>
  );
}
