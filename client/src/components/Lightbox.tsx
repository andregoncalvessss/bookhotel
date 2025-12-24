import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface LightboxProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  roomName?: string;
}

export default function Lightbox({ images, initialIndex = 0, isOpen, onClose, roomName }: LightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, isOpen]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  }, [images.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  }, [images.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handlePrev, handleNext, onClose]);

  if (images.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-full p-0 bg-background border rounded-lg overflow-hidden">
        <div className="relative">
          <Button
            size="icon"
            variant="ghost"
            className="absolute top-3 right-3 z-50"
            onClick={onClose}
            data-testid="button-lightbox-close"
          >
            <X className="h-5 w-5" />
          </Button>

          <div className="relative aspect-[16/10] bg-muted">
            {images.length > 1 && (
              <>
                <Button
                  size="icon"
                  variant="secondary"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-40"
                  onClick={handlePrev}
                  data-testid="button-lightbox-prev"
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-40"
                  onClick={handleNext}
                  data-testid="button-lightbox-next"
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </>
            )}

            <img
              src={images[currentIndex]}
              alt={`Imagem ${currentIndex + 1} de ${images.length}`}
              className="w-full h-full object-cover"
              data-testid="img-lightbox-main"
            />
          </div>

          {(roomName || images.length > 1) && (
            <div className="px-4 py-3 flex items-center justify-between border-t">
              {roomName && (
                <span className="font-serif text-lg">{roomName}</span>
              )}
              {images.length > 1 && (
                <span className="text-sm text-muted-foreground ml-auto">
                  {currentIndex + 1} / {images.length}
                </span>
              )}
            </div>
          )}

          {images.length > 1 && (
            <div className="px-4 pb-4 flex gap-2 overflow-x-auto">
              {images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`flex-shrink-0 w-16 h-12 rounded overflow-hidden border-2 transition-all ${
                    index === currentIndex
                      ? 'border-primary'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  data-testid={`button-lightbox-thumb-${index}`}
                >
                  <img
                    src={img}
                    alt={`Miniatura ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
