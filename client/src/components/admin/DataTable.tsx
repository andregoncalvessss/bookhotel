import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Eye } from 'lucide-react';
import Pagination from '@/components/Pagination';

export interface Column<T> {
  key: keyof T | string;
  header: string | React.ReactNode;
  render?: (item: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  onView?: (item: T) => void;
  idKey?: keyof T;
  itemsPerPage?: number;
  showPagination?: boolean;
}

export default function DataTable<T>({ 
  columns, 
  data, 
  onEdit, 
  onDelete,
  onView,
  idKey = 'id' as keyof T,
  itemsPerPage = 10,
  showPagination = true
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = showPagination ? data.slice(startIndex, endIndex) : data;

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (currentPage > totalPages && totalPages > 0) {
    setCurrentPage(totalPages);
  }

  const getItemId = (item: T): string | number => {
    const value = (item as Record<string, unknown>)[idKey as string];
    return value as string | number ?? '';
  };

  const getCellValue = (item: T, key: string): React.ReactNode => {
    const keys = key.split('.');
    let value: unknown = item;
    for (const k of keys) {
      value = (value as Record<string, unknown>)?.[k];
    }
    if (typeof value === 'boolean') {
      return value ? (
        <Badge className="bg-green-500/20 text-green-700 dark:text-green-400 no-default-hover-elevate no-default-active-elevate">Ativo</Badge>
      ) : (
        <Badge className="bg-red-500/20 text-red-700 dark:text-red-400 no-default-hover-elevate no-default-active-elevate">Inativo</Badge>
      );
    }
    return String(value ?? '-');
  };

  return (
    <div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={String(col.key)} className="text-center">{col.header}</TableHead>
              ))}
              {(onEdit || onDelete || onView) && <TableHead className="w-[120px] text-center">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="text-center py-8 text-muted-foreground">
                  Sem dados para apresentar
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((item, index) => {
                const itemId = getItemId(item) || index;
                return (
                  <TableRow key={String(itemId)} data-testid={`table-row-${itemId}`}>
                    {columns.map((col) => (
                      <TableCell key={String(col.key)} className="text-center">
                        {col.render ? col.render(item) : getCellValue(item, String(col.key))}
                      </TableCell>
                    ))}
                    {(onEdit || onDelete || onView) && (
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          {onView && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onView(item)}
                              data-testid={`button-view-${itemId}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          {onEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit(item)}
                              data-testid={`button-edit-${itemId}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {onDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDelete(item)}
                              className="text-destructive hover:text-destructive"
                              data-testid={`button-delete-${itemId}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      
      {showPagination && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            A mostrar {startIndex + 1}-{Math.min(endIndex, data.length)} de {data.length} registos
          </p>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            showFirstLast={false}
            maxVisiblePages={5}
          />
        </div>
      )}
    </div>
  );
}
