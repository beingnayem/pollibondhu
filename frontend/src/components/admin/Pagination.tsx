import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  className = '',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = totalItems && itemsPerPage ? (currentPage - 1) * itemsPerPage + 1 : null;
  const endItem = totalItems && itemsPerPage ? Math.min(currentPage * itemsPerPage, totalItems) : null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 0',
        width: '100%',
        flexWrap: 'wrap',
        gap: '1rem'
      }}
      className={`pagination-bar ${className}`.trim()}
    >
      {/* Range Status */}
      <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
        {startItem !== null && endItem !== null && totalItems !== undefined ? (
          <>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{startItem}</strong> to{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{endItem}</strong> of{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{totalItems}</strong> entries
          </>
        ) : (
          `Page ${currentPage} of ${totalPages}`
        )}
      </div>

      {/* Button Controls */}
      <div className="pagination-controls" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="btn btn-secondary"
          style={{
            padding: '0.5rem',
            minWidth: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            opacity: currentPage === 1 ? 0.5 : 1
          }}
          aria-label="Previous Page"
        >
          <ChevronLeft size={16} />
        </button>

        {/* Dynamic page numbers */}
        {Array.from({ length: totalPages }).map((_, idx) => {
          const page = idx + 1;
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={isActive ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{
                minWidth: '2rem',
                height: '2rem',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500
              }}
            >
              {page}
            </button>
          );
        })}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="btn btn-secondary"
          style={{
            padding: '0.5rem',
            minWidth: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            opacity: currentPage === totalPages ? 0.5 : 1
          }}
          aria-label="Next Page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
