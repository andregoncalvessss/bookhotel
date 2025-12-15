import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RoomCard, { type Room } from '@/components/RoomCard';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useState } from 'react';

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
    category: 'basic',
    name: 'Quarto Duplo Standard',
    description: 'Quarto duplo com duas camas de solteiro e vista para o jardim.',
    capacity: { adults: 2, kids: 1 },
    pricePerNight: 110,
    imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 3,
    category: 'premium',
    name: 'Suite Deluxe',
    description: 'Suite espaçosa com vista para o mar, varanda privada e amenidades de luxo.',
    capacity: { adults: 2, kids: 1 },
    pricePerNight: 180,
    imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 4,
    category: 'premium',
    name: 'Suite Família',
    description: 'Ideal para famílias, com dois quartos conectados e área de estar.',
    capacity: { adults: 4, kids: 2 },
    pricePerNight: 250,
    imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 5,
    category: 'ultra',
    name: 'Suite Presidencial',
    description: 'A experiência definitiva em luxo com sala de estar privada e serviço de mordomo.',
    capacity: { adults: 4, kids: 2 },
    pricePerNight: 350,
    imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    isActive: true
  },
  {
    id: 6,
    category: 'ultra',
    name: 'Penthouse Rosa',
    description: 'O topo do luxo com terraço privado, jacuzzi e vista panorâmica de 360 graus.',
    capacity: { adults: 6, kids: 2 },
    pricePerNight: 500,
    imageUrl: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=80',
    isActive: true
  }
];

export default function Rooms() {
  const [filter, setFilter] = useState<'all' | 'basic' | 'premium' | 'ultra'>('all');

  const filteredRooms = filter === 'all' 
    ? mockRooms 
    : mockRooms.filter(room => room.category === filter);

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

          <div className="flex justify-center mb-8">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <TabsList>
                <TabsTrigger value="all" data-testid="filter-all">Todos</TabsTrigger>
                <TabsTrigger value="basic" data-testid="filter-basic">Básico</TabsTrigger>
                <TabsTrigger value="premium" data-testid="filter-premium">Premium</TabsTrigger>
                <TabsTrigger value="ultra" data-testid="filter-ultra">Ultra</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>

          {filteredRooms.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              Nenhum quarto encontrado para esta categoria.
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
