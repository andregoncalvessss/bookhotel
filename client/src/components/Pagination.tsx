import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showFirstLast?: boolean;
  maxVisiblePages?: number;
  size?: 'default' | 'sm';
  className?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  showFirstLast = true,
  maxVisiblePages = 5,
  size = 'default',
  className = ''
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const getVisiblePages = (): number[] => {
    const pages: number[] = [];
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  };

  const visiblePages = getVisiblePages();
  
  const isSmall = size === 'sm';
  const iconSize = isSmall ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const buttonSize = isSmall ? 'sm' : 'icon';

  return (
    <nav 
      className={`flex items-center justify-center gap-1.5 py-4 ${className}`}
      aria-label="Paginação"
      data-testid="pagination"
    >
      {showFirstLast && (
        <Button
          variant="ghost"
          size={buttonSize}
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          aria-label="Primeira página"
          data-testid="button-first-page"
        >
          <ChevronsLeft className={iconSize} />
        </Button>
      )}
      
      <Button
        variant="ghost"
        size={buttonSize}
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        aria-label="Página anterior"
        data-testid="button-prev-page"
      >
        <ChevronLeft className={iconSize} />
      </Button>

      <div className="flex items-center gap-1">
        {visiblePages[0] > 1 && (
          <>
            <Button
              variant={currentPage === 1 ? 'default' : 'ghost'}
              size={buttonSize}
              onClick={() => onPageChange(1)}
              aria-label="Página 1"
              aria-current={currentPage === 1 ? 'page' : undefined}
              data-testid="button-page-1"
            >
              1
            </Button>
            {visiblePages[0] > 2 && (
              <span className="px-1.5 text-muted-foreground text-sm select-none" aria-hidden="true">
                ...
              </span>
            )}
          </>
        )}

        {visiblePages.map((page) => (
          <Button
            key={page}
            variant={currentPage === page ? 'default' : 'ghost'}
            size={buttonSize}
            onClick={() => onPageChange(page)}
            aria-label={`Página ${page}`}
            aria-current={currentPage === page ? 'page' : undefined}
            data-testid={`button-page-${page}`}
          >
            {page}
          </Button>
        ))}

        {visiblePages[visiblePages.length - 1] < totalPages && (
          <>
            {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
              <span className="px-1.5 text-muted-foreground text-sm select-none" aria-hidden="true">
                ...
              </span>
            )}
            <Button
              variant={currentPage === totalPages ? 'default' : 'ghost'}
              size={buttonSize}
              onClick={() => onPageChange(totalPages)}
              aria-label={`Página ${totalPages}`}
              aria-current={currentPage === totalPages ? 'page' : undefined}
              data-testid={`button-page-${totalPages}`}
            >
              {totalPages}
            </Button>
          </>
        )}
      </div>

      <Button
        variant="ghost"
        size={buttonSize}
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        aria-label="Próxima página"
        data-testid="button-next-page"
      >
        <ChevronRight className={iconSize} />
      </Button>

      {showFirstLast && (
        <Button
          variant="ghost"
          size={buttonSize}
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          aria-label="Última página"
          data-testid="button-last-page"
        >
          <ChevronsRight className={iconSize} />
        </Button>
      )}
    </nav>
  );
}
