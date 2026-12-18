import { formatCurrency } from '../../../shared/utils/format-currency';
import type { Product } from '../types/product.types';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
  onPayWithCard: (product: Product) => void;
}

export function ProductCard({ product, onPayWithCard }: ProductCardProps) {
  const isOutOfStock = product.units <= 0;
  const isLowStock = product.units > 0 && product.units <= 5;

  const stockLabel = isOutOfStock
    ? 'Agotado'
    : isLowStock
      ? `Últimas ${product.units} uds.`
      : `${product.units} disponibles`;

  const stockVariant = isOutOfStock
    ? 'out'
    : isLowStock
      ? 'low'
      : 'available';

  return (
    <article className="product-card">
      <div className="product-card__media">
        <img
          className="product-card__image"
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
        />

        <span
          className={`product-card__badge product-card__badge--${stockVariant}`}
        >
          {stockLabel}
        </span>
      </div>

      <div className="product-card__body">
        <div className="product-card__info">
          <h3 className="product-card__title" title={product.name}>
            {product.name}
          </h3>
          <p className="product-card__description">{product.description}</p>
        </div>

        <div className="product-card__footer">
          <div className="product-card__price-row">
            <span className="product-card__price">
              {formatCurrency(product.price)}
            </span>
            <span className="product-card__units">
              {product.units === 1
                ? '1 unidad'
                : `${product.units} unidades`}
            </span>
          </div>

          <button
            type="button"
            className="product-card__cta"
            disabled={isOutOfStock}
            onClick={() => onPayWithCard(product)}
          >
            <svg
              className="product-card__cta-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            <span>Pagar con tarjeta de credito</span>
          </button>
        </div>
      </div>
    </article>
  );
}
