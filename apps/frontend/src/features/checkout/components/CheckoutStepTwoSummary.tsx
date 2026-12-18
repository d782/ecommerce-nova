import { formatCurrency } from '../../../shared/utils/format-currency';
import type { Product } from '../../products/types/product.types';
import { BASE_FEE, DELIVERY_FEE } from '../constants/checkout.constants';
import type {
  CheckoutStepOneData,
  CheckoutStepOneDraft,
} from '../types/checkout.types';
import { CardBrandBadge } from './CardBrandBadge';
import './CheckoutStepTwoSummary.css';

interface CheckoutStepTwoSummaryProps {
  product: Product;
  stepOneData: CheckoutStepOneData | null;
  stepOneDraft: CheckoutStepOneDraft | null;
  isSubmitting: boolean;
  error: string | null;
  onBack: () => void;
  onPayNow: () => void;
}

export function CheckoutStepTwoSummary({
  product,
  stepOneData,
  stepOneDraft,
  isSubmitting,
  error,
  onBack,
  onPayNow,
}: CheckoutStepTwoSummaryProps) {
  const activeDraft = stepOneData ?? stepOneDraft;
  if (!activeDraft) {
    return null;
  }

  const { quantity, shipping } = activeDraft;
  const card = stepOneData?.card ?? null;
  const subtotal = product.price * quantity;
  const total = subtotal + BASE_FEE + DELIVERY_FEE;
  const lastFour = card ? card.cardNumber.slice(-4) : null;
  const needsCardReentry = card === null;

  return (
    <div className="checkout-summary">
      <section className="checkout-section">
        <div className="checkout-section__header">
          <div>
            <h3 className="checkout-section__title">Resumen del pedido</h3>
            <p className="checkout-section__hint">
              Verifica el detalle antes de realizar el pago
            </p>
          </div>
        </div>

        <div className="summary-product">
          <img
            className="summary-product__thumb"
            src={product.imageUrl}
            alt={product.name}
          />
          <div className="summary-product__info">
            <h4 className="summary-product__name">{product.name}</h4>
            <span className="summary-product__meta">
              {formatCurrency(product.price)} c/u ·{' '}
              <strong>
                {quantity} {quantity === 1 ? 'unidad' : 'unidades'}
              </strong>
            </span>
          </div>
          <strong className="summary-product__subtotal">
            {formatCurrency(subtotal)}
          </strong>
        </div>

        <dl className="summary-breakdown">
          <div className="summary-breakdown__row">
            <dt>
              Productos ({quantity} {quantity === 1 ? 'unidad' : 'unidades'})
            </dt>
            <dd>{formatCurrency(subtotal)}</dd>
          </div>
          <div className="summary-breakdown__row">
            <dt>Base fee</dt>
            <dd>{formatCurrency(BASE_FEE)}</dd>
          </div>
          <div className="summary-breakdown__row">
            <dt>Delivery fee</dt>
            <dd>{formatCurrency(DELIVERY_FEE)}</dd>
          </div>
          <div className="summary-breakdown__row summary-breakdown__row--total">
            <dt>Total a pagar</dt>
            <dd>{formatCurrency(total)}</dd>
          </div>
        </dl>
      </section>

      <section className="checkout-section">
        <div className="checkout-section__header">
          <div>
            <h3 className="checkout-section__title">Información del cliente</h3>
            <p className="checkout-section__hint">
              Datos de contacto y dirección de entrega
            </p>
          </div>
        </div>

        <dl className="summary-details-grid">
          {card && (
            <div className="summary-detail">
              <dt>Titular</dt>
              <dd>{card.cardHolder}</dd>
            </div>
          )}
          <div className="summary-detail">
            <dt>Email</dt>
            <dd>{shipping.email}</dd>
          </div>
          <div className="summary-detail">
            <dt>Teléfono</dt>
            <dd>{shipping.phone}</dd>
          </div>
          <div className="summary-detail">
            <dt>Ciudad / País</dt>
            <dd>
              {shipping.city}, {shipping.country}
            </dd>
          </div>
          <div className="summary-detail summary-detail--full">
            <dt>Dirección completa</dt>
            <dd>{shipping.address}</dd>
          </div>
        </dl>
      </section>

      {card && lastFour ? (
        <section className="checkout-section summary-card-box">
          <div className="summary-card-box__left">
            <span className="summary-card-box__label">Método de pago</span>
            <strong className="summary-card-box__number">
              {card.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• {lastFour}
            </strong>
            <span className="summary-card-box__expiry">
              Expira {card.expiry}
            </span>
          </div>
          <CardBrandBadge brand={card.brand} />
        </section>
      ) : (
        <div className="summary-security-notice" role="status">
          Por seguridad, los datos de tu tarjeta no se guardan al recargar la
          página. Pulsa <strong>Volver</strong> para reingresar tu tarjeta (tu
          cantidad y envío ya están guardados).
        </div>
      )}

      {error && (
        <div className="summary-error-banner" role="alert">
          {error}
        </div>
      )}

      <div className="checkout-form__actions">
        <button
          type="button"
          className="checkout-btn checkout-btn--secondary"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Volver
        </button>

        <button
          type="button"
          className="checkout-btn checkout-btn--primary"
          onClick={onPayNow}
          disabled={isSubmitting || needsCardReentry}
        >
          {isSubmitting ? (
            <>
              <span className="checkout-spinner" aria-hidden="true" />
              <span>Procesando pago...</span>
            </>
          ) : (
            <>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Pagar ahora</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
