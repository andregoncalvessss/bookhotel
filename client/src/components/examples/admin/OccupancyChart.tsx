import OccupancyChart from '../../admin/OccupancyChart';

// todo: remove mock functionality
const mockData = [
  { month: 'Jan', occupancy: 65, reservations: 42 },
  { month: 'Fev', occupancy: 58, reservations: 38 },
  { month: 'Mar', occupancy: 72, reservations: 51 },
  { month: 'Abr', occupancy: 78, reservations: 56 },
  { month: 'Mai', occupancy: 85, reservations: 62 },
  { month: 'Jun', occupancy: 92, reservations: 74 },
  { month: 'Jul', occupancy: 98, reservations: 82 },
  { month: 'Ago', occupancy: 96, reservations: 79 },
  { month: 'Set', occupancy: 82, reservations: 58 },
  { month: 'Out', occupancy: 75, reservations: 52 },
  { month: 'Nov', occupancy: 68, reservations: 45 },
  { month: 'Dez', occupancy: 88, reservations: 68 },
];

export default function OccupancyChartExample() {
  return (
    <div className="max-w-3xl">
      <OccupancyChart data={mockData} />
    </div>
  );
}
