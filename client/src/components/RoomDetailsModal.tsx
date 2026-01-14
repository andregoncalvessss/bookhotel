import { useState, useEffect, type ReactNode } from 'react';
import { ModalDialog, ModalDialogContent, ModalDialogHeader, ModalDialogTitle, ModalDialogDescription } from '@/components/ui/modal-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Users, Baby, Wifi, Tv, Wind, Coffee, Bath, Mountain, UtensilsCrossed, Car, Dumbbell, Sparkles, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Room } from './RoomCard';

const defaultRoomImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=90';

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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set([0]));

  useEffect(() => {
    if (isOpen && room) {
      setLoadedImages(new Set([0]));
      setCurrentImageIndex(0);
    }
  }, [isOpen, room?.id]);

  if (!room) return null;

  const adults = room.capacityAdults ?? room.capacity?.adults ?? 2;
  const kids = room.capacityKids ?? room.capacity?.kids ?? 0;
  const amenities = room.amenities || [];

  const allImages = room.images?.length 
    ? room.images.map(img => img.replace(/w=\d+/, 'w=1200').replace(/q=\d+/, 'q=90'))
    : room.imageUrl 
      ? [room.imageUrl.replace(/w=\d+/, 'w=1200').replace(/q=\d+/, 'q=90')] 
      : [defaultRoomImage];

  const categoryLabels: Record<string, string> = {
    basic: 'Básico',
    premium: 'Premium',
    ultra: 'Ultra'
  };

  const categoryColors: Record<string, string> = {
    basic: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    premium: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
    ultra: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300'
  };

  const categoryKey = room.categoryId || room.category || 'basic';
  const categoryLabel = categoryLabels[categoryKey] || room.category || categoryKey;
  const categoryColor = categoryColors[categoryKey] || categoryColors.basic;

  const preloadImage = (index: number) => {
    if (!loadedImages.has(index)) {
      const img = new Image();
      img.src = allImages[index];
      img.onload = () => {
        setLoadedImages(prev => {
          const newSet = new Set(Array.from(prev));
          newSet.add(index);
          return newSet;
        });
      };
    }
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextIndex = (currentImageIndex + 1) % allImages.length;
    preloadImage(nextIndex);
    preloadImage((nextIndex + 1) % allImages.length);
    setCurrentImageIndex(nextIndex);
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const prevIndex = (currentImageIndex - 1 + allImages.length) % allImages.length;
    preloadImage(prevIndex);
    preloadImage((prevIndex - 1 + allImages.length) % allImages.length);
    setCurrentImageIndex(prevIndex);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setCurrentImageIndex(0);
      onClose();
    }
  };

  const openLightbox = () => {
    setLightboxOpen(true);
  };

  return (
    <>
      <ModalDialog open={isOpen} onOpenChange={handleOpenChange}>
        <ModalDialogContent className="max-w-5xl max-h-[90vh] overflow-hidden p-0 gap-0">
          <div className="grid md:grid-cols-[1.1fr_1fr] h-full">
            <div className="flex flex-col overflow-y-auto max-h-[50vh] md:max-h-[90vh] order-2 md:order-1">
              <div className="p-8 flex-1">
                <ModalDialogHeader className="mb-6 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-3">
                      <Badge className={`${categoryColor} border-0 font-medium`}>
                        {categoryLabel}
                      </Badge>
                      <ModalDialogTitle className="font-serif text-2xl md:text-3xl font-medium leading-tight">
                        {room.name}
                      </ModalDialogTitle>
                    </div>
                  </div>
                  <ModalDialogDescription className="sr-only">
                    Detalhes do quarto {room.name}
                  </ModalDialogDescription>
                </ModalDialogHeader>

                <p className="text-muted-foreground leading-relaxed mb-8">
                  {room.description}
                </p>

                <div className="bg-muted/50 rounded-lg p-5 mb-6">
                  <h4 className="text-sm font-medium text-muted-foreground mb-4">Capacidade</h4>
                  <div className="flex items-center gap-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-lg">{adults}</p>
                        <p className="text-xs text-muted-foreground">Adulto{adults !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    {kids > 0 && (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Baby className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-lg">{kids}</p>
                          <p className="text-xs text-muted-foreground">Criança{kids !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {amenities.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-muted-foreground mb-4">Comodidades</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {amenities.map((amenity: string, index: number) => (
                        <div 
                          key={index} 
                          className="flex items-center gap-3 text-sm py-2.5 px-3 rounded-md bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <span className="text-primary">
                            {amenityIcons[amenity] || <Sparkles className="h-4 w-4" />}
                          </span>
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t bg-muted/30 px-8 py-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Preço por noite</p>
                    {room.pricePerNight !== null && room.pricePerNight !== undefined ? (
                      <p className="text-2xl font-semibold">
                        {room.pricePerNight.toFixed(0)}€
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Variável por época</p>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground max-w-[180px] text-right">
                    Para reservar, visite a página de reservas
                  </p>
                </div>
              </div>
            </div>

            <div 
              className="relative aspect-[4/3] md:aspect-auto md:h-full bg-black order-1 md:order-2 md:rounded-r-lg overflow-hidden cursor-pointer"
              onClick={openLightbox}
            >
              {allImages.map((img, index) => (
                <img 
                  key={index}
                  src={img} 
                  alt={room.name}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                    index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                  }`}
                  onLoad={() => setLoadedImages(prev => {
                    const newSet = new Set(Array.from(prev));
                    newSet.add(index);
                    return newSet;
                  })}
                />
              ))}
              
              {allImages.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all shadow-lg backdrop-blur-sm"
                    data-testid="button-prev-image"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all shadow-lg backdrop-blur-sm"
                    data-testid="button-next-image"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/40 px-3 py-2 rounded-full backdrop-blur-sm">
                    {allImages.map((_, index) => (
                      <button
                        key={index}
                        onClick={(e) => {
                          e.stopPropagation();
                          preloadImage(index);
                          setCurrentImageIndex(index);
                        }}
                        className={`w-2.5 h-2.5 rounded-full transition-all ${
                          index === currentImageIndex 
                            ? 'bg-white scale-110' 
                            : 'bg-white/50 hover:bg-white/70'
                        }`}
                        data-testid={`button-image-dot-${index}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </ModalDialogContent>
      </ModalDialog>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] w-auto h-auto p-0 bg-black border-0">
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 z-50 rounded-full bg-black/60 p-2 text-white ring-offset-background transition-all hover:bg-black/80 focus:outline-none backdrop-blur-sm"
            data-testid="button-close-lightbox"
          >
            <X className="h-5 w-5" />
          </button>
          
          <div className="relative flex items-center justify-center w-full h-full min-h-[50vh]">
            {allImages.map((img, index) => (
              <img 
                key={index}
                src={img} 
                alt={room.name}
                className={`max-w-full max-h-[90vh] object-contain transition-opacity duration-200 ${
                  index === currentImageIndex ? 'opacity-100' : 'opacity-0 absolute'
                }`}
              />
            ))}
            
            {allImages.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition-all shadow-lg backdrop-blur-sm"
                  data-testid="button-lightbox-prev"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition-all shadow-lg backdrop-blur-sm"
                  data-testid="button-lightbox-next"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
                
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">
                  {allImages.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === currentImageIndex 
                          ? 'bg-white scale-110' 
                          : 'bg-white/50 hover:bg-white/70'
                      }`}
                      data-testid={`button-lightbox-dot-${index}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
