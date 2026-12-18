import './ProductCard.css';

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton" aria-hidden="true">
      <div className="product-card__media">
        <div className="skeleton-box skeleton-box--media" />
      </div>
      <div className="product-card__body">
        <div className="product-card__info">
          <div className="skeleton-box skeleton-box--title" />
          <div className="skeleton-box skeleton-box--text" />
          <div className="skeleton-box skeleton-box--text-short" />
        </div>
        <div className="product-card__footer">
          <div className="skeleton-box skeleton-box--price" />
          <div className="skeleton-box skeleton-box--button" />
        </div>
      </div>
    </div>
  );
}
