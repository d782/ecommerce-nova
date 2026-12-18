import './Pagination.css';
import type { PaginationMeta } from '../../../shared/api/api-response.types';

interface PaginationProps {
  meta: PaginationMeta;
  pageSizeOptions?: number[];
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

const DEFAULT_PAGE_SIZE_OPTIONS = [4, 8, 12, 24];

function buildPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: (number | 'ellipsis')[] = [1];

  if (currentPage > 3) {
    pages.push('ellipsis');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  if (currentPage < totalPages - 2) {
    pages.push('ellipsis');
  }

  pages.push(totalPages);
  return pages;
}

export function Pagination({
  meta,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  const { page, limit, total, totalPages } = meta;

  if (total <= 0) {
    return null;
  }

  const safeTotalPages = Math.max(totalPages, 1);
  const rangeStart = (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, total);
  const pageItems = buildPageNumbers(page, safeTotalPages);

  return (
    <nav className="pagination-bar" aria-label="Paginación de productos">
      <p className="pagination-bar__summary">
        Mostrando{' '}
        <strong>
          {rangeStart}–{rangeEnd}
        </strong>{' '}
        de <strong>{total}</strong>{' '}
        {total === 1 ? 'producto' : 'productos'}
      </p>

      <div className="pagination-bar__controls">
        <button
          type="button"
          className="pagination-bar__nav-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>Anterior</span>
        </button>

        <div className="pagination-bar__pages" role="group" aria-label="Páginas">
          {pageItems.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                className="pagination-bar__ellipsis"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={`pagination-bar__page-btn ${
                  item === page ? 'is-active' : ''
                }`}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Página ${item}`}
                onClick={() => {
                  if (item !== page) {
                    onPageChange(item);
                  }
                }}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="pagination-bar__nav-btn"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Siguiente</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <div className="pagination-bar__size">
        <label htmlFor="products-page-size" className="pagination-bar__size-label">
          Por página
        </label>
        <select
          id="products-page-size"
          className="pagination-bar__size-select"
          value={limit}
          onChange={(event) => onLimitChange(Number(event.target.value))}
        >
          {pageSizeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
    </nav>
  );
}
