import { Link } from 'wouter';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Star, Shield, Clock, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

interface RoomData {
  id: number;
  categoryId: string;
  name: string;
  description: string | null;
  capacityAdults: number;
  capacityKids: number;
  imageUrl: string | null;
  isActive: boolean;
  category: string;
  pricePerNight: number | null;
}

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

const defaultRoomImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';
const defaultNewsImage = 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';

export default function Home() {
  const { data: rooms = [], isLoading: isLoadingRooms } = useQuery<RoomData[]>({
    queryKey: ['/api/rooms'],
  });

  const { data: news = [], isLoading: isLoadingNews } = useQuery<NewsData[]>({
    queryKey: ['/api/news'],
  });

  const featuredRooms = rooms.slice(0, 3);
  const featuredNews = news.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        <Hero />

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
            
            {isLoadingRooms ? (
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredRooms.map((room) => (
                  <Card key={room.id} className="overflow-hidden hover-elevate" data-testid={`card-room-${room.id}`}>
                    <div className="relative aspect-[4/3]">
                      <img 
                        src={room.imageUrl || defaultRoomImage} 
                        alt={room.name}
                        className="w-full h-full object-cover"
                      />
                      <Badge className="absolute top-3 right-3 ml-[30px] mr-[30px]" variant="secondary">
                        {room.category}
                      </Badge>
                    </div>
                    <CardContent className="p-5">
                      <h3 className="font-serif text-xl font-medium mb-2">{room.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {room.description}
                      </p>
                      
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                        <Users className="h-4 w-4" />
                        <span>
                          Até {room.capacityAdults} adulto{room.capacityAdults !== 1 ? 's' : ''}
                          {room.capacityKids > 0 ? ` e ${room.capacityKids} criança${room.capacityKids !== 1 ? 's' : ''}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          {room.pricePerNight !== null ? (
                            <>
                              <span className="text-lg font-semibold">{room.pricePerNight.toFixed(0)}€</span>
                              <span className="text-sm text-muted-foreground">/noite</span>
                            </>
                          ) : (
                            <span className="text-sm text-muted-foreground">Preço variável</span>
                          )}
                        </div>
                        <Link href="/reservar">
                          <Button data-testid={`button-book-${room.id}`}>Reservar</Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>Brevemente disponível.</p>
              </div>
            )}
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
            
            {isLoadingNews ? (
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredNews.map((item) => (
                  <Card key={item.id} className="overflow-hidden hover-elevate" data-testid={`card-news-${item.id}`}>
                    <div className="aspect-[16/9]">
                      <img 
                        src={item.imageUrl || defaultNewsImage} 
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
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
              <div className="text-center py-12 text-muted-foreground">
                <p>Não há notícias de momento.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
