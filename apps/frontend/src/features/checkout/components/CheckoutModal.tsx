import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { fetchProducts } from '../../products/store/products.slice';
import {
  closeCheckout,
  fetchAcceptanceTokens,
  fetchTransactionById,
  goToCheckoutStep,
  saveStepOneAndContinue,
  submitCheckoutPayment,
  updateStepOneDraft,
} from '../store/checkout.slice';
import type {
  CheckoutStep,
  CheckoutStepOneDraft,
} from '../types/checkout.types';
import './CheckoutModal.css';
import { CheckoutStepOneForm } from './CheckoutStepOneForm';
import { CheckoutStepThreeConfirmation } from './CheckoutStepThreeConfirmation';
import { CheckoutStepTwoSummary } from './CheckoutStepTwoSummary';

const STEPS: { step: CheckoutStep; label: string }[] = [
  { step: 1, label: 'Pago y envío' },
  { step: 2, label: 'Resumen' },
  { step: 3, label: 'Confirmación' },
];

export function CheckoutModal() {
  const dispatch = useAppDispatch();
  const {
    isOpen,
    selectedProduct,
    currentStep,
    stepOneDraft,
    stepOneData,
    idempotencyKey,
    activeTransactionId,
    acceptanceTokens,
    acceptanceStatus,
    acceptanceError,
    paymentStatus,
    paymentError,
    transactionResult,
  } = useAppSelector((state) => state.checkout);
  const { page, limit } = useAppSelector((state) => state.products);
  const recoveredTxIdRef = useRef<string | null>(null);

  const isSubmitting = paymentStatus === 'submitting';

  const handleClose = useCallback(() => {
    if (isSubmitting) {
      return;
    }

    const shouldRefreshCatalog =
      currentStep === 3 || paymentStatus === 'failed';
    dispatch(closeCheckout());

    if (shouldRefreshCatalog) {
      void dispatch(fetchProducts({ page, limit }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isSubmitting, currentStep, paymentStatus, dispatch, page, limit]);

  const handleDraftChange = useCallback(
    (draft: CheckoutStepOneDraft) => {
      dispatch(updateStepOneDraft(draft));
    },
    [dispatch],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const request = dispatch(fetchAcceptanceTokens());
    return () => {
      request.abort();
    };
  }, [isOpen, dispatch]);

  useEffect(() => {
    if (!isOpen || !activeTransactionId) {
      recoveredTxIdRef.current = null;
      return;
    }

    if (recoveredTxIdRef.current === activeTransactionId) {
      return;
    }

    // Al recargar en Paso 3 o tras iniciar un pago, consultamos el estado real al backend
    if (currentStep === 3 || !stepOneData) {
      recoveredTxIdRef.current = activeTransactionId;
      const request = dispatch(fetchTransactionById(activeTransactionId));
      return () => {
        request.abort();
      };
    }
  }, [isOpen, activeTransactionId, currentStep, stepOneData, dispatch]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen || !selectedProduct) {
    return null;
  }

  return (
    <div
      className="checkout-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
      >
        <header className="checkout-modal__header">
          <div className="checkout-modal__title-row">
            <div>
              <h2 id="checkout-modal-title" className="checkout-modal__title">
                Pago con tarjeta de crédito
              </h2>
              <p className="checkout-modal__subtitle">
                Completa los pasos para finalizar tu compra de forma segura
              </p>
            </div>

            <button
              type="button"
              className="checkout-modal__close"
              onClick={handleClose}
              disabled={isSubmitting}
              aria-label="Cerrar modal"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <ol className="checkout-stepper" aria-label="Pasos de compra">
            {STEPS.map(({ step, label }) => {
              const isActive = currentStep === step;
              const isCompleted = currentStep > step;

              return (
                <li
                  key={step}
                  className={`checkout-stepper__item ${
                    isActive ? 'is-active' : ''
                  } ${isCompleted ? 'is-completed' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="checkout-stepper__dot">
                    {isCompleted ? '✓' : step}
                  </span>
                  <span className="checkout-stepper__label">{label}</span>
                </li>
              );
            })}
          </ol>
        </header>

        <div className="checkout-modal__body">
          {currentStep === 1 && (
            <CheckoutStepOneForm
              product={selectedProduct}
              initialData={stepOneData}
              initialDraft={stepOneDraft}
              acceptanceTokens={acceptanceTokens}
              acceptanceStatus={acceptanceStatus}
              acceptanceError={acceptanceError}
              onDraftChange={handleDraftChange}
              onRetryAcceptanceTokens={() => {
                void dispatch(fetchAcceptanceTokens());
              }}
              onCancel={handleClose}
              onNext={(data) => dispatch(saveStepOneAndContinue(data))}
            />
          )}

          {currentStep === 2 && (stepOneData || stepOneDraft) && (
            <CheckoutStepTwoSummary
              product={selectedProduct}
              stepOneData={stepOneData}
              stepOneDraft={stepOneDraft}
              isSubmitting={isSubmitting}
              error={paymentError}
              onBack={() => dispatch(goToCheckoutStep(1))}
              onPayNow={() => {
                if (isSubmitting || !idempotencyKey || !stepOneData) {
                  return;
                }
                void dispatch(
                  submitCheckoutPayment({
                    product: selectedProduct,
                    stepOneData,
                    idempotencyKey,
                  }),
                );
              }}
            />
          )}

          {currentStep === 3 && transactionResult && (
            <CheckoutStepThreeConfirmation
              product={selectedProduct}
              result={transactionResult}
              onRedirectHome={handleClose}
            />
          )}

          {currentStep === 3 && !transactionResult && (
            <div className="checkout-recovery-state" role="status">
              <p>Recuperando el estado de tu transacción...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
