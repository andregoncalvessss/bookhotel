import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface LightboxProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  roomName?: string;
}

export default function Lightbox({ images, initialIndex = 0, isOpen, onClose, roomName }: LightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setIsZoomed(false);
  }, [initialIndex, isOpen]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
    setIsZoomed(false);
  }, [images.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
    setIsZoomed(false);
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
      <DialogContent className="max-w-[95vw] w-full max-h-[95vh] p-0 bg-black/98 border-none overflow-hidden">
        <div className="relative w-full h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/80 to-transparent absolute top-0 left-0 right-0 z-50">
            <div className="flex items-center gap-4">
              {roomName && (
                <h3 className="font-serif text-white/90 text-lg tracking-wide">
                  {roomName}
                </h3>
              )}
              <span className="text-white/60 text-sm font-light">
                {currentIndex + 1} / {images.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="text-white/70 hover:text-white hover:bg-white/10 transition-all duration-300"
                onClick={() => setIsZoomed(!isZoomed)}
                data-testid="button-lightbox-zoom"
              >
                <ZoomIn className="h-5 w-5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="text-white/70 hover:text-white hover:bg-white/10 transition-all duration-300"
                onClick={onClose}
                data-testid="button-lightbox-close"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Main Image Area */}
          <div className="relative flex-1 flex items-center justify-center min-h-[60vh] px-16">
            {/* Navigation Arrows */}
            {images.length > 1 && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-40 w-12 h-12 rounded-full bg-white/5 text-white/70 hover:bg-white/15 hover:text-white backdrop-blur-sm border border-white/10 transition-all duration-300"
                  onClick={handlePrev}
                  data-testid="button-lightbox-prev"
                >
                  <ChevronLeft className="h-6 w-6" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-40 w-12 h-12 rounded-full bg-white/5 text-white/70 hover:bg-white/15 hover:text-white backdrop-blur-sm border border-white/10 transition-all duration-300"
                  onClick={handleNext}
                  data-testid="button-lightbox-next"
                >
                  <ChevronRight className="h-6 w-6" />
                </Button>
              </>
            )}

            {/* Image with Animation */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="relative max-w-full max-h-[65vh] flex items-center justify-center"
              >
                <img
                  src={images[currentIndex]}
                  alt={`Imagem ${currentIndex + 1} de ${images.length}`}
                  className={`max-w-full max-h-[65vh] object-contain rounded-lg shadow-2xl transition-transform duration-500 ${
                    isZoomed ? 'scale-150 cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                  onClick={() => setIsZoomed(!isZoomed)}
                  data-testid="img-lightbox-main"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="bg-gradient-to-t from-black/80 to-transparent px-6 py-6">
              <div className="flex justify-center gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {images.map((img, index) => (
                  <motion.button
                    key={index}
                    onClick={() => {
                      setCurrentIndex(index);
                      setIsZoomed(false);
                    }}
                    className={`relative flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300 ${
                      index === currentIndex
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-black/80 scale-105'
                        : 'opacity-50 hover:opacity-80'
                    }`}
                    whileHover={{ scale: index === currentIndex ? 1.05 : 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    data-testid={`button-lightbox-thumb-${index}`}
                  >
                    <img
                      src={img}
                      alt={`Miniatura ${index + 1}`}
                      className="w-24 h-16 object-cover"
                    />
                    {index === currentIndex && (
                      <motion.div
                        layoutId="thumbnail-indicator"
                        className="absolute inset-0 border-2 border-white rounded-lg"
                        transition={{ duration: 0.2 }}
                      />
                    )}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Keyboard Hint */}
          <div className="absolute bottom-2 right-6 text-white/30 text-xs font-light hidden md:block">
            Use ← → para navegar
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
