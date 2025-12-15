import { Link } from 'wouter';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import BookingWidget from '@/components/BookingWidget';
import RoomCard, { type Room } from '@/components/RoomCard';
import NewsCard, { type NewsItem } from '@/components/NewsCard';
import { Button } from '@/components/ui/button';
import { ArrowRight, Star, Shield, Clock } from 'lucide-react';

// todo: remove mock functionality
const mockRooms: Room[] = [
  {
    id: 1,
    category: 'basic',
    name: 'Quarto Conforto',
    description: 'Quarto acolhedor com todas as comodidades essenciais para uma estadia relaxante.',
    capacity: { adults: 2, kids: 0 },
    pricePerNight: 95,
    imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 2,
    category: 'premium',
    name: 'Suite Deluxe',
    description: 'Suite espaçosa com vista para o mar, varanda privada e amenidades de luxo.',
    capacity: { adults: 2, kids: 1 },
    pricePerNight: 180,
    imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 3,
    category: 'ultra',
    name: 'Suite Presidencial',
    description: 'A experiência definitiva em luxo com sala de estar privada e serviço de mordomo.',
    capacity: { adults: 4, kids: 2 },
    pricePerNight: 350,
    imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    isActive: true
  }
];

const mockNews: NewsItem[] = [
  {
    id: 1,
    title: 'Nova Spa de Luxo Abre Portas no Hotel Rosa',
    content: 'Conteúdo completo...',
    excerpt: 'Descubra o nosso novo espaço de bem-estar com tratamentos exclusivos e uma equipa de profissionais dedicados.',
    date: new Date('2025-12-10'),
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 2,
    title: 'Novo Menu de Inverno no Restaurante Panorâmico',
    content: 'Conteúdo completo...',
    excerpt: 'Chef premiado apresenta criações sazonais com ingredientes locais da mais alta qualidade.',
    date: new Date('2025-12-05'),
    imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 3,
    title: 'Pacote Especial de Ano Novo',
    content: 'Conteúdo completo...',
    excerpt: 'Celebre a passagem de ano connosco com um programa exclusivo de jantar, festa e alojamento.',
    date: new Date('2025-12-01'),
    imageUrl: 'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?auto=format&fit=crop&w=800&q=80'
  }
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        <Hero />
        
        <div className="max-w-5xl mx-auto px-4 -mt-20 relative z-20">
          <BookingWidget variant="hero" />
        </div>

        <section className="py-20 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="font-serif text-3xl lg:text-4xl font-light mb-4">
                Por que escolher o Hotel Rosa
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Mais do que um hotel, uma experiência inesquecível
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium text-lg mb-2">Excelência 5 Estrelas</h3>
                <p className="text-sm text-muted-foreground">
                  Serviço impecável e atenção aos detalhes em cada momento da sua estadia.
                </p>
              </div>
              <div className="text-center p-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium text-lg mb-2">Reserva Segura</h3>
                <p className="text-sm text-muted-foreground">
                  Cancelamento gratuito até 48h antes do check-in. Sem complicações.
                </p>
              </div>
              <div className="text-center p-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium text-lg mb-2">Suporte 24/7</h3>
                <p className="text-sm text-muted-foreground">
                  Estamos sempre disponíveis para garantir o seu conforto e satisfação.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-4 bg-card">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
              <div>
                <h2 className="font-serif text-3xl lg:text-4xl font-light mb-2">
                  Os Nossos Quartos
                </h2>
                <p className="text-muted-foreground">
                  Escolha o espaço perfeito para a sua estadia
                </p>
              </div>
              <Link href="/quartos">
                <Button variant="outline" className="gap-2">
                  Ver Todos
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockRooms.map((room) => (
                <RoomCard key={room.id} room={room} />
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
              <div>
                <h2 className="font-serif text-3xl lg:text-4xl font-light mb-2">
                  Notícias e Novidades
                </h2>
                <p className="text-muted-foreground">
                  Fique a par das últimas novidades do Hotel Rosa
                </p>
              </div>
              <Link href="/noticias">
                <Button variant="outline" className="gap-2">
                  Ver Todas
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockNews.map((news) => (
                <NewsCard key={news.id} news={news} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
