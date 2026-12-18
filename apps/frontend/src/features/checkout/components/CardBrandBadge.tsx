import type { CardBrand } from '../types/checkout.types';

interface CardBrandBadgeProps {
  brand: CardBrand;
}

export function CardBrandBadge({ brand }: CardBrandBadgeProps) {
  return (
    <div className="card-brands" aria-label="Franquicias aceptadas">
      <span
        className={`card-brand-pill card-brand-pill--visa ${
          brand === 'visa'
            ? 'is-active'
            : brand === 'mastercard'
              ? 'is-dimmed'
              : ''
        }`}
        title="Visa"
      >
        <svg viewBox="0 0 48 16" aria-hidden="true">
          <text
            x="24"
            y="13"
            textAnchor="middle"
            fontFamily="system-ui, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="14"
            fill="currentColor"
          >
            VISA
          </text>
        </svg>
      </span>

      <span
        className={`card-brand-pill card-brand-pill--mastercard ${
          brand === 'mastercard'
            ? 'is-active'
            : brand === 'visa'
              ? 'is-dimmed'
              : ''
        }`}
        title="Mastercard"
      >
        <svg viewBox="0 0 36 22" aria-hidden="true">
          <circle cx="13" cy="11" r="8" fill="#eb001b" />
          <circle cx="23" cy="11" r="8" fill="#f79e1b" fillOpacity="0.9" />
        </svg>
      </span>
    </div>
  );
}
