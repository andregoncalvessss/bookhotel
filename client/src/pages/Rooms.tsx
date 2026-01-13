import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RoomCard from '@/components/RoomCard';
import RoomDetailsModal from '@/components/RoomDetailsModal';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import type { Room } from '@/components/RoomCard';

interface RoomData {
  id: number;
  categoryId: string;
  name: string;
  description: string | null;
  capacityAdults: number;
  capacityKids: number;
  imageUrl: string | null;
  images: string[] | null;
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

export default function Rooms() {
  const [filter, setFilter] = useState<string>('all');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const handleViewDetails = (room: RoomData) => {
    setSelectedRoom(room as Room);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedRoom(null);
  };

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
                <RoomCard 
                  key={room.id} 
                  room={room} 
                  onViewDetails={() => handleViewDetails(room)}
                />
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

      <RoomDetailsModal 
        room={selectedRoom}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}
