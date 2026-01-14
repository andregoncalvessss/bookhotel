import { useState, useEffect } from 'react';
import { ModalDialog, ModalDialogContent, ModalDialogHeader, ModalDialogTitle, ModalDialogDescription } from '@/components/ui/modal-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Users, Baby, ChevronLeft, ChevronRight, X, CalendarDays, User, Mail, Phone, CreditCard, FileText } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { pt } from 'date-fns/locale';

const defaultImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=90';

interface ReservationRoom {
  id: number;
  name: string;
  categoryId: string;
  imageUrl: string | null;
  images?: string[];
}

interface Reservation {
  id: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  adults: number;
  kids: number;
  totalPrice: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  notes: string | null;
  createdAt: string;
  room?: ReservationRoom;
}

const statusLabels: Record<string, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada'
};

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  confirmed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
};

const categoryLabels: Record<string, string> = {
  basic: 'Básico',
  premium: 'Premium',
  ultra: 'Ultra'
};

interface ReservationDetailsModalProps {
  reservation: Reservation | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReservationDetailsModal({ reservation, isOpen, onClose }: ReservationDetailsModalProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set([0]));

  useEffect(() => {
    if (isOpen && reservation) {
      setLoadedImages(new Set([0]));
      setCurrentImageIndex(0);
    }
  }, [isOpen, reservation?.id]);

  if (!reservation) return null;

  const getImages = () => {
    if (reservation.room?.images?.length) {
      return reservation.room.images.map(img => img.replace(/w=\d+/, 'w=1200').replace(/q=\d+/, 'q=90'));
    }
    if (reservation.room?.imageUrl) {
      return [reservation.room.imageUrl.replace(/w=\d+/, 'w=1200').replace(/q=\d+/, 'q=90')];
    }
    return [defaultImage];
  };

  const allImages = getImages();

  const nights = differenceInDays(
    parseISO(reservation.checkOut), 
    parseISO(reservation.checkIn)
  );
  const pricePerNight = nights > 0 ? parseFloat(reservation.totalPrice) / nights : parseFloat(reservation.totalPrice);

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

  return (
    <>
      <ModalDialog open={isOpen} onOpenChange={handleOpenChange}>
        <ModalDialogContent className="max-w-5xl max-h-[90vh] overflow-hidden p-0 gap-0">
          <div className="grid md:grid-cols-[1.1fr_1fr] h-full">
            <div className="flex flex-col overflow-y-auto max-h-[50vh] md:max-h-[90vh] order-2 md:order-1">
              <div className="p-8 flex-1">
                <ModalDialogHeader className="mb-6 text-left">
                  <div className="space-y-3">
                    <Badge className={`${statusColors[reservation.status]} border-0 font-medium`}>
                      {statusLabels[reservation.status]}
                    </Badge>
                    <ModalDialogTitle className="font-serif text-2xl md:text-3xl font-medium leading-tight">
                      {reservation.room?.name || `Quarto #${reservation.roomId}`}
                    </ModalDialogTitle>
                    {reservation.room?.categoryId && (
                      <p className="text-sm text-muted-foreground">
                        Categoria: {categoryLabels[reservation.room.categoryId] || reservation.room.categoryId}
                      </p>
                    )}
                  </div>
                  <ModalDialogDescription className="sr-only">
                    Detalhes da reserva
                  </ModalDialogDescription>
                </ModalDialogHeader>

                <div className="bg-muted/50 rounded-lg p-5 mb-5">
                  <h4 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Datas da Estadia
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Check-in</span>
                      <span className="font-medium">
                        {format(parseISO(reservation.checkIn), "d 'de' MMMM 'de' yyyy", { locale: pt })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Check-out</span>
                      <span className="font-medium">
                        {format(parseISO(reservation.checkOut), "d 'de' MMMM 'de' yyyy", { locale: pt })}
                      </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duração</span>
                      <span className="font-medium">{nights} noite{nights !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-lg p-5 mb-5">
                  <h4 className="text-sm font-medium text-muted-foreground mb-4">Hóspedes</h4>
                  <div className="flex items-center gap-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-lg">{reservation.adults}</p>
                        <p className="text-xs text-muted-foreground">Adulto{reservation.adults !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    {reservation.kids > 0 && (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Baby className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-lg">{reservation.kids}</p>
                          <p className="text-xs text-muted-foreground">Criança{reservation.kids !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-muted/50 rounded-lg p-5 mb-5">
                  <h4 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Dados do Hóspede
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span>{reservation.guestName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="break-all">{reservation.guestEmail}</span>
                    </div>
                    {reservation.guestPhone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span>{reservation.guestPhone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {reservation.notes && (
                  <div className="bg-muted/50 rounded-lg p-5 mb-5">
                    <h4 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Observações
                    </h4>
                    <p className="text-sm">{reservation.notes}</p>
                  </div>
                )}
              </div>

              <div className="border-t bg-muted/30 px-8 py-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Resumo do Pagamento
                    </h4>
                    <div className="text-xs text-muted-foreground">
                      {pricePerNight.toFixed(2)}€ x {nights} noite{nights !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground mb-1">Total</p>
                    <p className="text-2xl font-semibold">
                      {parseFloat(reservation.totalPrice).toFixed(2)}€
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div 
              className="relative aspect-[4/3] md:aspect-auto md:h-full bg-black order-1 md:order-2 md:rounded-r-lg overflow-hidden cursor-pointer"
              onClick={() => setLightboxOpen(true)}
            >
              {allImages.map((img, index) => (
                <img 
                  key={index}
                  src={img} 
                  alt={reservation.room?.name || 'Quarto'}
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
                    data-testid="button-reservation-prev-image"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full transition-all shadow-lg backdrop-blur-sm"
                    data-testid="button-reservation-next-image"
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
                        data-testid={`button-reservation-image-dot-${index}`}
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
            data-testid="button-close-reservation-lightbox"
          >
            <X className="h-5 w-5" />
          </button>
          
          <div className="relative flex items-center justify-center w-full h-full min-h-[50vh]">
            {allImages.map((img, index) => (
              <img 
                key={index}
                src={img} 
                alt={reservation.room?.name || 'Quarto'}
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
                  data-testid="button-reservation-lightbox-prev"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition-all shadow-lg backdrop-blur-sm"
                  data-testid="button-reservation-lightbox-next"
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
                      data-testid={`button-reservation-lightbox-dot-${index}`}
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
