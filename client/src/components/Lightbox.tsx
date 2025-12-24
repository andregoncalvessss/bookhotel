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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    setIsLoading(true);
  }, [currentIndex]);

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
      <DialogContent className="max-w-5xl w-[95vw] p-0 bg-card border shadow-2xl rounded-xl overflow-hidden">
        <div className="flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b bg-card">
            <div className="flex items-center gap-3">
              {roomName && (
                <h3 className="font-serif text-xl tracking-wide">{roomName}</h3>
              )}
            </div>
            <div className="flex items-center gap-3">
              {images.length > 1 && (
                <span className="text-sm text-muted-foreground">
                  {currentIndex + 1} de {images.length}
                </span>
              )}
              <Button
                size="icon"
                variant="ghost"
                onClick={onClose}
                data-testid="button-lightbox-close"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Main Image */}
          <div className="relative bg-muted/30">
            {images.length > 1 && (
              <>
                <Button
                  size="icon"
                  variant="secondary"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-40 shadow-lg"
                  onClick={handlePrev}
                  data-testid="button-lightbox-prev"
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-40 shadow-lg"
                  onClick={handleNext}
                  data-testid="button-lightbox-next"
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </>
            )}

            <div className="flex items-center justify-center min-h-[50vh] max-h-[65vh] p-4">
              <img
                src={images[currentIndex]}
                alt={`Imagem ${currentIndex + 1} de ${images.length}`}
                className={`max-w-full max-h-[60vh] object-contain rounded-lg shadow-md transition-opacity duration-300 ${
                  isLoading ? 'opacity-0' : 'opacity-100'
                }`}
                onLoad={() => setIsLoading(false)}
                data-testid="img-lightbox-main"
              />
            </div>
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="px-5 py-4 border-t bg-card">
              <div className="flex justify-center gap-2 overflow-x-auto">
                {images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`flex-shrink-0 rounded-md overflow-hidden transition-all duration-200 ${
                      index === currentIndex
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-card'
                        : 'opacity-50 hover:opacity-80'
                    }`}
                    data-testid={`button-lightbox-thumb-${index}`}
                  >
                    <img
                      src={img}
                      alt={`Miniatura ${index + 1}`}
                      className="w-20 h-14 object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
