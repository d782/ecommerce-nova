import type { PaginationMeta } from '../../../shared/api/api-response.types';
import type { Product } from '../types/product.types';
import { Pagination } from './Pagination';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './ProductCardSkeleton';
import './ProductList.css';

interface ProductListProps {
  products: Product[];
  meta: PaginationMeta | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  onRetry: () => void;
  onPayWithCard: (product: Product) => void;
}

const SKELETON_COUNT = 8;

export function ProductList({
  products,
  meta,
  status,
  error,
  onPageChange,
  onLimitChange,
  onRetry,
  onPayWithCard,
}: ProductListProps) {
  if (status === 'loading' || status === 'idle') {
    return (
      <div
        className="product-grid"
        aria-busy="true"
        aria-label="Cargando productos"
      >
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="product-state product-state--error" role="alert">
        <h2 className="product-state__title">No pudimos cargar el catálogo</h2>
        <p className="product-state__message">
          {error ?? 'Ocurrió un error al consultar los productos.'}
        </p>
        <button
          type="button"
          className="product-state__button"
          onClick={onRetry}
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="product-state">
        <h2 className="product-state__title">Aún no hay productos disponibles</h2>
        <p className="product-state__message">
          Vuelve pronto para descubrir los artículos de nuestra tienda.
        </p>
      </div>
    );
  }

  return (
    <div className="product-list">
      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onPayWithCard={onPayWithCard}
          />
        ))}
      </div>

      {meta && (
        <Pagination
          meta={meta}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
    </div>
  );
}
