import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../../shared/utils/format-currency';
import type { Product } from '../../products/types/product.types';
import type {
  CompleteTransactionResult,
  OrderStatus,
} from '../types/checkout.types';
import './CheckoutStepThreeConfirmation.css';

interface CheckoutStepThreeConfirmationProps {
  product: Product;
  result: CompleteTransactionResult;
  onRedirectHome: () => void;
}

const REDIRECT_SECONDS = 10;

const STATUS_CONTENT: Record<
  OrderStatus,
  {
    variant: 'approved' | 'declined' | 'error';
    badge: string;
    title: string;
    description: string;
  }
> = {
  APPROVED: {
    variant: 'approved',
    badge: 'APPROVED',
    title: '¡Pago aprobado!',
    description:
      'Tu compra fue procesada con éxito y tu envío ya quedó asignado.',
  },
  DECLINED: {
    variant: 'declined',
    badge: 'DECLINED',
    title: 'Pago rechazado',
    description:
      'La pasarela rechazó la transacción. No se descontó stock ni se realizó el cobro.',
  },
  ERROR: {
    variant: 'error',
    badge: 'ERROR',
    title: 'Error en el pago',
    description:
      'Ocurrió un error al procesar la transacción. Puedes intentarlo nuevamente desde el inicio.',
  },
  PENDING: {
    variant: 'declined',
    badge: 'PENDING',
    title: 'Transacción pendiente',
    description: 'Tu transacción sigue en proceso de verificación.',
  },
};

export function CheckoutStepThreeConfirmation({
  product,
  result,
  onRedirectHome,
}: CheckoutStepThreeConfirmationProps) {
  const { order, delivery } = result;
  const content = STATUS_CONTENT[order.status];

  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const onRedirectRef = useRef(onRedirectHome);

  useEffect(() => {
    onRedirectRef.current = onRedirectHome;
  }, [onRedirectHome]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          onRedirectRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyTransactionId = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(order.transactionId);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = order.transactionId;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }

      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  };

  const progressPercent = (secondsLeft / REDIRECT_SECONDS) * 100;

  return (
    <div className="confirmation">
      <div
        className={`confirmation__hero confirmation__hero--${content.variant}`}
      >
        <div
          className={`confirmation__icon confirmation__icon--${content.variant}`}
          aria-hidden="true"
        >
          {content.variant === 'approved' ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          )}
        </div>

        <span
          className={`confirmation__badge confirmation__badge--${content.variant}`}
        >
          {content.badge}
        </span>

        <h3 className="confirmation__title">{content.title}</h3>
        <p className="confirmation__description">{content.description}</p>
      </div>

      <section className="checkout-section confirmation__tx-card">
        <span className="confirmation__tx-label">ID de transacción</span>
        <div className="confirmation__tx-row">
          <code className="confirmation__tx-id">{order.transactionId}</code>
          <button
            type="button"
            className={`confirmation__copy-btn ${copied ? 'is-copied' : ''}`}
            onClick={() => void handleCopyTransactionId()}
          >
            {copied ? (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>Copiado</span>
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </section>

      <section className="checkout-section">
        <dl className="confirmation__details">
          <div className="confirmation__detail">
            <dt>Producto</dt>
            <dd>
              {product.name} ({order.quantity}{' '}
              {order.quantity === 1 ? 'unidad' : 'unidades'})
            </dd>
          </div>
          <div className="confirmation__detail">
            <dt>Total</dt>
            <dd className="confirmation__detail--amount">
              {formatCurrency(order.totalAmount)}
            </dd>
          </div>
          {order.externalTransactionId && (
            <div className="confirmation__detail">
              <dt>ID de rastreo (pasarela)</dt>
              <dd className="confirmation__detail--mono">
                {order.externalTransactionId}
              </dd>
            </div>
          )}
          {order.paymentReference && (
            <div className="confirmation__detail">
              <dt>Referencia de pago</dt>
              <dd className="confirmation__detail--mono">
                {order.paymentReference}
              </dd>
            </div>
          )}
          {delivery && (
            <div className="confirmation__detail">
              <dt>Envío</dt>
              <dd>
                Asignado · {delivery.city}, {delivery.country}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <div className="confirmation__redirect">
        <div className="confirmation__redirect-text">
          Redirigiendo al inicio en{' '}
          <strong>
            {secondsLeft} {secondsLeft === 1 ? 'segundo' : 'segundos'}
          </strong>
          ...
        </div>
        <div className="confirmation__progress" aria-hidden="true">
          <div
            className="confirmation__progress-bar"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <button
          type="button"
          className="checkout-btn checkout-btn--primary confirmation__home-btn"
          onClick={onRedirectHome}
        >
          Volver al inicio ahora
        </button>
      </div>
    </div>
  );
}
