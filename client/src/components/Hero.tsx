import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import BookingWidget from '@/components/BookingWidget';

export default function Hero() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pb-8">
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2000&q=80)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
      
      <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-7xl font-light text-white mb-6 tracking-tight" data-testid="hero-title">
          Bem-vindo ao<br />
          <span className="font-normal">BookHotel</span>
        </h1>
        <p className="text-lg sm:text-xl text-white/90 mb-8 max-w-2xl mx-auto font-light" data-testid="hero-subtitle">
          Descubra o refúgio perfeito para momentos inesquecíveis. 
          Luxo, conforto e hospitalidade portuguesa num só lugar.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <Link href="/reservar">
            <Button size="lg" className="gap-2 backdrop-blur-sm" data-testid="button-hero-reserve">
              Reservar Agora
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/quartos">
            <Button 
              variant="outline" 
              size="lg" 
              className="bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20"
              data-testid="button-hero-rooms"
            >
              Ver Quartos
            </Button>
          </Link>
        </div>
        <div className="w-full">
          <BookingWidget variant="hero" />
        </div>
      </div>
    </section>
  );
}
