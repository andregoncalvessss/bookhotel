import ReservationCalendar, { type CalendarReservation } from '../../admin/ReservationCalendar';
import { addDays } from 'date-fns';

// todo: remove mock functionality
const today = new Date();
const mockReservations: CalendarReservation[] = [
  {
    id: 1,
    roomName: 'Suite Deluxe',
    guestName: 'João Silva',
    checkIn: today,
    checkOut: addDays(today, 3),
    status: 'confirmed'
  },
  {
    id: 2,
    roomName: 'Quarto Standard',
    guestName: 'Maria Santos',
    checkIn: addDays(today, 2),
    checkOut: addDays(today, 5),
    status: 'pending'
  },
  {
    id: 3,
    roomName: 'Suite Presidencial',
    guestName: 'Pedro Costa',
    checkIn: addDays(today, 7),
    checkOut: addDays(today, 10),
    status: 'confirmed'
  },
];

export default function ReservationCalendarExample() {
  return (
    <div className="max-w-4xl">
      <ReservationCalendar 
        reservations={mockReservations}
        onDayClick={(date, reservations) => console.log('Day clicked:', date, reservations)}
      />
    </div>
  );
}
