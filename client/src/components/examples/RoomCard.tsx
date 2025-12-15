import RoomCard, { type Room } from '../RoomCard';

// todo: remove mock functionality
const mockRoom: Room = {
  id: 1,
  category: 'premium',
  name: 'Suite Deluxe',
  description: 'Suite espaçosa com vista para o mar, varanda privada e amenidades de luxo.',
  capacity: { adults: 2, kids: 1 },
  pricePerNight: 180,
  imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
  isActive: true
};

export default function RoomCardExample() {
  return (
    <div className="max-w-sm">
      <RoomCard room={mockRoom} />
    </div>
  );
}
