/**
 * ============================================================================
 * PÁGINA: HOME - BookHotel
 * ============================================================================
 * Página inicial do site que apresenta o hotel aos visitantes.
 * 
 * Secções:
 * - Hero: Imagem de destaque com chamada para ação
 * - Benefícios: Por que escolher o BookHotel (3 cartões)
 * - Quartos em Destaque: Apresenta os primeiros 3 quartos
 * - Notícias: Apresenta as últimas 3 notícias publicadas
 * 
 * Dados carregados:
 * - /api/rooms - Lista de quartos ativos
 * - /api/news - Lista de notícias publicadas
 * ============================================================================
 */

import { Link } from 'wouter';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import RoomCard from '@/components/RoomCard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Star, Shield, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

/**
 * Interface dos dados de um quarto retornado pela API.
 */
interface RoomData {
  id: number;
  categoryId: string;
  name: string;
  description: string | null;
  capacityAdults: number;
  capacityKids: number;
  imageUrl: string | null;
  images: string[] | null;
  isActive: boolean;
  category: string;           // Nome da categoria enriquecido pela API
  pricePerNight: number | null; // Preço atual baseado na época
}

/**
 * Interface dos dados de uma notícia retornada pela API.
 */
interface NewsData {
  id: number;
  title: string;
  content: string;
  excerpt: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

// Imagens padrão para quando não há imagem definida
const defaultRoomImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';
const defaultNewsImage = 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

/**
 * Componente principal da página Home.
 */
export default function Home() {
  // Query para carregar quartos
  const { data: rooms = [], isLoading: isLoadingRooms } = useQuery<RoomData[]>({
    queryKey: ['/api/rooms'],
  });

  // Query para carregar notícias
  const { data: news = [], isLoading: isLoadingNews } = useQuery<NewsData[]>({
    queryKey: ['/api/news'],
  });

  // Mostrar apenas os primeiros 3 quartos e notícias
  const featuredRooms = rooms.slice(0, 3);
  const featuredNews = news.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Cabeçalho com navegação */}
      <Header />
      
      <main className="flex-1">
        {/* Secção Hero com imagem de destaque */}
        <Hero />

        {/* Secção de Benefícios/Vantagens */}
        <section className="py-20 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="font-serif text-3xl lg:text-4xl font-light mb-4">
                Por que escolher o BookHotel
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Mais do que um hotel, uma experiência inesquecível
              </p>
            </div>
            
            {/* Grelha com 3 benefícios */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Benefício 1: Excelência */}
              <div className="text-center p-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium text-lg mb-2">Excelência 5 Estrelas</h3>
                <p className="text-sm text-muted-foreground">
                  Serviço impecável e atenção aos detalhes em cada momento da sua estadia.
                </p>
              </div>
              
              {/* Benefício 2: Segurança */}
              <div className="text-center p-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium text-lg mb-2">Reserva Segura</h3>
                <p className="text-sm text-muted-foreground">
                  Cancelamento gratuito até 48h antes do check-in. Sem complicações.
                </p>
              </div>
              
              {/* Benefício 3: Suporte */}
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

        {/* Secção de Quartos em Destaque */}
        <section className="py-20 px-4 bg-card">
          <div className="max-w-7xl mx-auto">
            {/* Cabeçalho da secção com link para ver todos */}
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
            
            {/* Estado de carregamento ou lista de quartos */}
            {isLoadingRooms ? (
              // Skeletons enquanto carrega
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <Skeleton className="aspect-[4/3]" />
                    <CardContent className="p-5">
                      <Skeleton className="h-6 w-2/3 mb-2" />
                      <Skeleton className="h-4 w-full mb-4" />
                      <Skeleton className="h-10 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : featuredRooms.length > 0 ? (
              // Cartões de quartos
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredRooms.map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
            ) : (
              // Mensagem quando não há quartos
              <div className="text-center py-12 text-muted-foreground">
                <p>Brevemente disponível.</p>
              </div>
            )}
          </div>
        </section>

        {/* Secção de Notícias */}
        <section className="py-20 px-4">
          <div className="max-w-7xl mx-auto">
            {/* Cabeçalho da secção com link para ver todas */}
            <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
              <div>
                <h2 className="font-serif text-3xl lg:text-4xl font-light mb-2">
                  Notícias e Novidades
                </h2>
                <p className="text-muted-foreground">
                  Fique a par das últimas novidades do BookHotel
                </p>
              </div>
              <Link href="/noticias">
                <Button variant="outline" className="gap-2">
                  Ver Todas
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            {/* Estado de carregamento ou lista de notícias */}
            {isLoadingNews ? (
              // Skeletons enquanto carrega
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <Skeleton className="aspect-[16/9]" />
                    <CardContent className="p-5">
                      <Skeleton className="h-6 w-2/3 mb-2" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : featuredNews.length > 0 ? (
              // Cartões de notícias
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredNews.map((item) => (
                  <Card key={item.id} className="overflow-hidden hover-elevate" data-testid={`card-news-${item.id}`}>
                    {/* Imagem da notícia */}
                    <div className="aspect-[16/9]">
                      <img 
                        src={item.imageUrl || defaultNewsImage} 
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {/* Conteúdo da notícia */}
                    <CardContent className="p-5">
                      <p className="text-sm text-muted-foreground mb-2">
                        {item.publishedAt ? format(parseISO(item.publishedAt), "d 'de' MMMM, yyyy", { locale: pt }) : ''}
                      </p>
                      <h3 className="font-serif text-lg font-medium mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {item.excerpt || item.content.substring(0, 150)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              // Mensagem quando não há notícias
              <div className="text-center py-12 text-muted-foreground">
                <p>Não há notícias de momento.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Rodapé */}
      <Footer />
    </div>
  );
}
