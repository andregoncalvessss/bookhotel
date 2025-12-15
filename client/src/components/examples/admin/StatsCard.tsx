import StatsCard from '../../admin/StatsCard';
import { Calendar } from 'lucide-react';

export default function StatsCardExample() {
  return (
    <div className="max-w-xs">
      <StatsCard 
        title="Reservas Este Mês"
        value={42}
        description="12 confirmadas, 5 pendentes"
        icon={Calendar}
        trend={{ value: 12, isPositive: true }}
      />
    </div>
  );
}
