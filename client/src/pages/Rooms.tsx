import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';

interface RoomData {
  id: number;
  categoryId: string;
  name: string;
  description: string | null;
  capacityAdults: number;
  capacityKids: number;
  imageUrl: string | null;
  amenities: string[] | null;
  isActive: boolean;
  category: string;
  pricePerNight: number | null;
}

interface CategoryData {
  id: string;
  name: string;
  description: string | null;
}

const defaultImage = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';

export default function Rooms() {
  const [filter, setFilter] = useState<string>('all');

  const { data: rooms = [], isLoading: isLoadingRooms } = useQuery<RoomData[]>({
    queryKey: ['/api/rooms'],
  });

  const { data: categories = [], isLoading: isLoadingCategories } = useQuery<CategoryData[]>({
    queryKey: ['/api/categories'],
  });

  const filteredRooms = filter === 'all' 
    ? rooms 
    : rooms.filter(room => room.categoryId === filter);

  const isLoading = isLoadingRooms || isLoadingCategories;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-light mb-4">Os Nossos Quartos</h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Descubra o conforto e elegância dos nossos espaços cuidadosamente decorados
            </p>
          </div>

          {categories.length > 0 && (
            <div className="flex justify-center mb-8">
              <Tabs value={filter} onValueChange={setFilter}>
                <TabsList>
                  <TabsTrigger value="all" data-testid="filter-all">Todos</TabsTrigger>
                  {categories.map((cat) => (
                    <TabsTrigger 
                      key={cat.id} 
                      value={cat.id}
                      data-testid={`filter-${cat.id}`}
                    >
                      {cat.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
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
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRooms.map((room) => (
                <Card key={room.id} className="overflow-hidden hover-elevate" data-testid={`card-room-${room.id}`}>
                  <div className="relative aspect-[4/3]">
                    <img 
                      src={room.imageUrl || defaultImage} 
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
          )}

          {!isLoading && filteredRooms.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              {rooms.length === 0 ? (
                <p>Ainda não existem quartos disponíveis.</p>
              ) : (
                <p>Nenhum quarto encontrado para esta categoria.</p>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
