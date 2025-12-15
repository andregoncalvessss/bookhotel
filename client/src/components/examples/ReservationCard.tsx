import ReservationCard, { type Reservation } from '../ReservationCard';

// todo: remove mock functionality
const mockReservation: Reservation = {
  id: 1,
  roomName: 'Suite Deluxe',
  roomCategory: 'Premium',
  checkIn: new Date('2025-12-20'),
  checkOut: new Date('2025-12-25'),
  adults: 2,
  kids: 1,
  totalPrice: 900,
  status: 'confirmed',
  imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=400&q=80'
};

export default function ReservationCardExample() {
  return (
    <div className="max-w-2xl">
      <ReservationCard 
        reservation={mockReservation}
        onEdit={() => console.log('Edit clicked')}
        onCancel={() => console.log('Cancel clicked')}
      />
    </div>
  );
}
