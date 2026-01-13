import { useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Users, Wifi, Tv, Wind, Coffee, Bath, Mountain, UtensilsCrossed, Car, Dumbbell, Sparkles, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Room } from './RoomCard';

const defaultRoomImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';

const amenityIcons: Record<string, ReactNode> = {
  'Wi-Fi': <Wifi className="h-4 w-4" />,
  'Wi-Fi Premium': <Wifi className="h-4 w-4" />,
  'TV': <Tv className="h-4 w-4" />,
  'TV 55"': <Tv className="h-4 w-4" />,
  'TV 65"': <Tv className="h-4 w-4" />,
  'TV 75"': <Tv className="h-4 w-4" />,
  'Ar Condicionado': <Wind className="h-4 w-4" />,
  'Minibar': <Coffee className="h-4 w-4" />,
  'Jacuzzi': <Bath className="h-4 w-4" />,
  'Vista Mar': <Mountain className="h-4 w-4" />,
  'Vista Jardim': <Mountain className="h-4 w-4" />,
  'Vista Panorâmica': <Mountain className="h-4 w-4" />,
  'Vista 360°': <Mountain className="h-4 w-4" />,
  'Cozinha': <UtensilsCrossed className="h-4 w-4" />,
  'Estacionamento': <Car className="h-4 w-4" />,
  'Ginásio': <Dumbbell className="h-4 w-4" />,
  'Mordomo': <Sparkles className="h-4 w-4" />,
  'Mordomo 24h': <Sparkles className="h-4 w-4" />,
};

interface RoomDetailsModalProps {
  room: Room | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function RoomDetailsModal({ room, isOpen, onClose }: RoomDetailsModalProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  if (!room) return null;

  const adults = room.capacityAdults ?? room.capacity?.adults ?? 2;
  const kids = room.capacityKids ?? room.capacity?.kids ?? 0;
  const amenities = room.amenities || [];

  const allImages = room.images?.length 
    ? room.images 
    : room.imageUrl 
      ? [room.imageUrl] 
      : [defaultRoomImage];

  const categoryLabels: Record<string, string> = {
    basic: 'Básico',
    premium: 'Premium',
    ultra: 'Ultra'
  };

  const categoryKey = room.categoryId || room.category || 'basic';
  const categoryLabel = room.category || categoryLabels[categoryKey] || categoryKey;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setCurrentImageIndex(0);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img 
            src={allImages[currentImageIndex]} 
            alt={room.name}
            className="w-full h-full object-cover"
          />
          {allImages.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                data-testid="button-prev-image"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={nextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                data-testid="button-next-image"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {allImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                    }`}
                    data-testid={`button-image-dot-${index}`}
                  />
                ))}
              </div>
            </>
          )}
          <Badge className="absolute top-3 right-3" variant="secondary">
            {categoryLabel}
          </Badge>
        </div>

        <div className="p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="font-serif text-2xl font-medium">{room.name}</DialogTitle>
          </DialogHeader>

          <p className="text-muted-foreground mb-6">{room.description}</p>

          <div className="flex items-center gap-2 text-sm mb-6">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>
              Capacidade: {adults} adulto{adults !== 1 ? 's' : ''}
              {kids > 0 ? ` e ${kids} criança${kids !== 1 ? 's' : ''}` : ''}
            </span>
          </div>

          {amenities.length > 0 && (
            <>
              <Separator className="my-4" />
              <div>
                <h4 className="font-medium mb-3">Comodidades</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {amenities.map((amenity: string, index: number) => (
                    <div 
                      key={index} 
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      {amenityIcons[amenity] || <Sparkles className="h-4 w-4" />}
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator className="my-6" />

          <div className="flex items-center justify-between">
            <div>
              {room.pricePerNight !== null && room.pricePerNight !== undefined ? (
                <>
                  <span className="text-2xl font-semibold">{room.pricePerNight.toFixed(0)}€</span>
                  <span className="text-muted-foreground"> /noite</span>
                </>
              ) : (
                <span className="text-muted-foreground">Preço variável por época</span>
              )}
            </div>
            <Link href="/reservar" onClick={onClose}>
              <Button className="gap-2" data-testid="button-book-from-modal">
                Reservar Agora
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
