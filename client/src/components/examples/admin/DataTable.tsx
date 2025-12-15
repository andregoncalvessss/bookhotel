import DataTable, { type Column } from '../../admin/DataTable';

interface MockRoom {
  id: number;
  name: string;
  category: string;
  capacity: number;
  isActive: boolean;
}

// todo: remove mock functionality
const mockRooms: MockRoom[] = [
  { id: 1, name: 'Suite Deluxe', category: 'Premium', capacity: 3, isActive: true },
  { id: 2, name: 'Quarto Standard', category: 'Básico', capacity: 2, isActive: true },
  { id: 3, name: 'Suite Presidencial', category: 'Ultra', capacity: 4, isActive: false },
];

const columns: Column<MockRoom>[] = [
  { key: 'name', header: 'Nome' },
  { key: 'category', header: 'Categoria' },
  { key: 'capacity', header: 'Capacidade' },
  { key: 'isActive', header: 'Estado' },
];

export default function DataTableExample() {
  return (
    <div className="max-w-3xl">
      <DataTable 
        columns={columns}
        data={mockRooms}
        onEdit={(item) => console.log('Edit:', item)}
        onDelete={(item) => console.log('Delete:', item)}
      />
    </div>
  );
}
