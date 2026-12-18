import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { formatCurrency } from '../../../shared/utils/format-currency';
import type { Product } from '../../products/types/product.types';
import type {
  AcceptanceTokens,
  CheckoutStepOneData,
  CheckoutStepOneDraft,
} from '../types/checkout.types';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  isValidEmail,
  isValidPhone,
  stripNonDigits,
  validateCardNumber,
  validateCvc,
  validateExpiry,
} from '../utils/card.utils';
import { CardBrandBadge } from './CardBrandBadge';
import './CheckoutStepOneForm.css';

interface CheckoutStepOneFormProps {
  product: Product;
  initialData: CheckoutStepOneData | null;
  initialDraft?: CheckoutStepOneDraft | null;
  acceptanceTokens: AcceptanceTokens | null;
  acceptanceStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  acceptanceError: string | null;
  onDraftChange?: (draft: CheckoutStepOneDraft) => void;
  onRetryAcceptanceTokens: () => void;
  onCancel: () => void;
  onNext: (data: CheckoutStepOneData) => void;
}

type FieldName =
  | 'quantity'
  | 'cardNumber'
  | 'cardHolder'
  | 'expiry'
  | 'cvc'
  | 'country'
  | 'city'
  | 'address'
  | 'email'
  | 'phone';

type FormErrors = Partial<Record<FieldName, string>>;

export function CheckoutStepOneForm({
  product,
  initialData,
  initialDraft = null,
  acceptanceTokens,
  acceptanceStatus,
  acceptanceError,
  onDraftChange,
  onRetryAcceptanceTokens,
  onCancel,
  onNext,
}: CheckoutStepOneFormProps) {
  const seed = initialData ?? initialDraft;
  const initialQuantity = Math.min(
    Math.max(seed?.quantity ?? 1, 1),
    Math.max(product.units, 1),
  );
  const [quantity, setQuantity] = useState(initialQuantity);
  const [quantityInput, setQuantityInput] = useState(String(initialQuantity));
  const [cardNumber, setCardNumber] = useState(
    initialData ? formatCardNumber(initialData.card.cardNumber) : '',
  );
  const [cardHolder, setCardHolder] = useState(
    initialData?.card.cardHolder ?? '',
  );
  const [expiry, setExpiry] = useState(initialData?.card.expiry ?? '');
  const [cvc, setCvc] = useState(initialData?.card.cvc ?? '');

  const [country, setCountry] = useState(seed?.shipping.country ?? '');
  const [city, setCity] = useState(seed?.shipping.city ?? '');
  const [address, setAddress] = useState(seed?.shipping.address ?? '');
  const [email, setEmail] = useState(seed?.shipping.email ?? '');
  const [phone, setPhone] = useState(seed?.shipping.phone ?? '');
  const [acceptedPolicies, setAcceptedPolicies] = useState(
    seed?.acceptedPolicies ?? false,
  );
  const [acceptedPersonalData, setAcceptedPersonalData] = useState(
    seed?.acceptedPersonalData ?? false,
  );

  useEffect(() => {
    onDraftChange?.({
      quantity,
      shipping: {
        country,
        city,
        address,
        email,
        phone,
      },
      acceptedPolicies,
      acceptedPersonalData,
    });
  }, [
    onDraftChange,
    quantity,
    country,
    city,
    address,
    email,
    phone,
    acceptedPolicies,
    acceptedPersonalData,
  ]);

  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>(
    {},
  );
  const [submitted, setSubmitted] = useState(false);

  const brand = useMemo(() => detectCardBrand(cardNumber), [cardNumber]);
  const subtotal = product.price * quantity;

  const errors = useMemo<FormErrors>(() => {
    const nextErrors: FormErrors = {};

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.units) {
      nextErrors.quantity = `Selecciona entre 1 y ${product.units} unidades.`;
    }

    const cardNumberError = validateCardNumber(cardNumber);
    if (cardNumberError) {
      nextErrors.cardNumber = cardNumberError;
    }

    if (cardHolder.trim().length < 3) {
      nextErrors.cardHolder = 'Ingresa el nombre tal como aparece en la tarjeta.';
    }

    const expiryError = validateExpiry(expiry);
    if (expiryError) {
      nextErrors.expiry = expiryError;
    }

    const cvcError = validateCvc(cvc);
    if (cvcError) {
      nextErrors.cvc = cvcError;
    }

    if (country.trim().length < 2) {
      nextErrors.country = 'Ingresa el país de envío.';
    }

    if (city.trim().length < 2) {
      nextErrors.city = 'Ingresa la ciudad de envío.';
    }

    if (address.trim().length < 5) {
      nextErrors.address = 'Ingresa la dirección completa de entrega.';
    }

    if (!isValidEmail(email)) {
      nextErrors.email = 'Ingresa un correo electrónico válido.';
    }

    if (!isValidPhone(phone)) {
      nextErrors.phone = 'Ingresa un teléfono válido (7 a 15 dígitos).';
    }

    return nextErrors;
  }, [
    quantity,
    product.units,
    cardNumber,
    cardHolder,
    expiry,
    cvc,
    country,
    city,
    address,
    email,
    phone,
  ]);

  const getVisibleError = (field: FieldName): string | undefined =>
    submitted || touched[field] ? errors[field] : undefined;

  const markTouched = (field: FieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleQuantityStep = (delta: number) => {
    const next = Math.min(Math.max(quantity + delta, 1), product.units);
    setQuantity(next);
    setQuantityInput(String(next));
    markTouched('quantity');
  };

  const handleQuantityChange = (rawValue: string) => {
    const digits = stripNonDigits(rawValue);
    if (digits === '') {
      setQuantityInput('');
      return;
    }

    const parsed = Number(digits);
    const clamped = Math.min(Math.max(parsed, 1), product.units);
    setQuantity(clamped);
    setQuantityInput(String(clamped));
  };

  const handleQuantityBlur = () => {
    if (quantityInput === '') {
      setQuantity(1);
      setQuantityInput('1');
    }
    markTouched('quantity');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);

    if (
      Object.keys(errors).length > 0 ||
      !acceptanceTokens ||
      !acceptedPolicies ||
      !acceptedPersonalData
    ) {
      return;
    }

    onNext({
      quantity,
      card: {
        cardNumber: stripNonDigits(cardNumber),
        cardHolder: cardHolder.trim(),
        expiry: expiry.trim(),
        cvc: stripNonDigits(cvc),
        brand,
      },
      shipping: {
        country: country.trim(),
        city: city.trim(),
        address: address.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },
      acceptanceToken: acceptanceTokens.endUserPolicy.acceptanceToken,
      acceptedPolicies,
      acceptedPersonalData,
    });
  };

  const isCardRecognizedAndValid = !errors.cardNumber && brand !== 'unknown';

  return (
    <form className="checkout-form" onSubmit={handleSubmit} noValidate>
      <section className="checkout-section checkout-product-bar">
        <div className="checkout-product-bar__left">
          <img
            className="checkout-product-bar__thumb"
            src={product.imageUrl}
            alt={product.name}
          />
          <div className="checkout-product-bar__info">
            <h3 className="checkout-product-bar__name">{product.name}</h3>
            <span className="checkout-product-bar__unit-price">
              {formatCurrency(product.price)} c/u · {product.units} disponibles
            </span>
          </div>
        </div>

        <div className="checkout-product-bar__right">
          <div className="qty-control">
            <label htmlFor="checkout-quantity" className="qty-control__label">
              Cantidad
            </label>
            <div className="qty-stepper">
              <button
                type="button"
                className="qty-stepper__btn"
                onClick={() => handleQuantityStep(-1)}
                disabled={quantity <= 1}
                aria-label="Disminuir cantidad"
              >
                −
              </button>
              <input
                id="checkout-quantity"
                type="text"
                inputMode="numeric"
                className="qty-stepper__input"
                value={quantityInput}
                onChange={(e) => handleQuantityChange(e.target.value)}
                onBlur={handleQuantityBlur}
                aria-label="Cantidad de unidades"
              />
              <button
                type="button"
                className="qty-stepper__btn"
                onClick={() => handleQuantityStep(1)}
                disabled={quantity >= product.units}
                aria-label="Aumentar cantidad"
              >
                +
              </button>
            </div>
          </div>

          <div className="checkout-subtotal">
            <span className="checkout-subtotal__label">Subtotal</span>
            <strong className="checkout-subtotal__value">
              {formatCurrency(subtotal)}
            </strong>
          </div>
        </div>

        {getVisibleError('quantity') && (
          <p className="field-error checkout-product-bar__error">
            {getVisibleError('quantity')}
          </p>
        )}
      </section>

      <section className="checkout-section">
        <div className="checkout-section__header">
          <div>
            <h3 className="checkout-section__title">Tarjeta de crédito</h3>
            <p className="checkout-section__hint">
              Aceptamos Visa y Mastercard
            </p>
          </div>
          {isCardRecognizedAndValid && (
            <span className="card-detected-chip">
              {brand === 'visa' ? 'Visa válida' : 'Mastercard válida'}
            </span>
          )}
        </div>

        <div className="form-grid">
          <div className="form-field form-field--full">
            <label htmlFor="checkout-card-number" className="form-label">
              Número de tarjeta
            </label>
            <div
              className={`card-input-wrap ${
                getVisibleError('cardNumber') ? 'has-error' : ''
              }`}
            >
              <input
                id="checkout-card-number"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="4532 0151 1283 0366"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                onBlur={() => markTouched('cardNumber')}
                className="form-input form-input--card"
              />
              <CardBrandBadge brand={brand} />
            </div>
            {getVisibleError('cardNumber') && (
              <span className="field-error">
                {getVisibleError('cardNumber')}
              </span>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="checkout-card-holder" className="form-label">
              Nombre en la tarjeta
            </label>
            <input
              id="checkout-card-holder"
              type="text"
              autoComplete="cc-name"
              placeholder="Ej. María Gómez"
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
              onBlur={() => markTouched('cardHolder')}
              className={`form-input ${
                getVisibleError('cardHolder') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('cardHolder') && (
              <span className="field-error">
                {getVisibleError('cardHolder')}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkout-expiry" className="form-label">
              Expiración (MM/AA)
            </label>
            <input
              id="checkout-expiry"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="08/29"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              onBlur={() => markTouched('expiry')}
              className={`form-input ${
                getVisibleError('expiry') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('expiry') && (
              <span className="field-error">{getVisibleError('expiry')}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkout-cvc" className="form-label">
              CVC
            </label>
            <input
              id="checkout-cvc"
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              maxLength={3}
              placeholder="123"
              value={cvc}
              onChange={(e) => setCvc(stripNonDigits(e.target.value).slice(0, 3))}
              onBlur={() => markTouched('cvc')}
              className={`form-input ${
                getVisibleError('cvc') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('cvc') && (
              <span className="field-error">{getVisibleError('cvc')}</span>
            )}
          </div>
        </div>
      </section>

      <section className="checkout-section">
        <div className="checkout-section__header">
          <div>
            <h3 className="checkout-section__title">Información de envío</h3>
            <p className="checkout-section__hint">
              Datos para la entrega de tu pedido
            </p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="checkout-country" className="form-label">
              País
            </label>
            <input
              id="checkout-country"
              type="text"
              autoComplete="country-name"
              placeholder="Ej. Colombia"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              onBlur={() => markTouched('country')}
              className={`form-input ${
                getVisibleError('country') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('country') && (
              <span className="field-error">{getVisibleError('country')}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkout-city" className="form-label">
              Ciudad
            </label>
            <input
              id="checkout-city"
              type="text"
              autoComplete="address-level2"
              placeholder="Ej. Medellín"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onBlur={() => markTouched('city')}
              className={`form-input ${
                getVisibleError('city') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('city') && (
              <span className="field-error">{getVisibleError('city')}</span>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="checkout-address" className="form-label">
              Dirección completa
            </label>
            <input
              id="checkout-address"
              type="text"
              autoComplete="street-address"
              placeholder="Calle 10 # 43A - 25, Apto 302"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onBlur={() => markTouched('address')}
              className={`form-input ${
                getVisibleError('address') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('address') && (
              <span className="field-error">{getVisibleError('address')}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkout-email" className="form-label">
              Email
            </label>
            <input
              id="checkout-email"
              type="email"
              autoComplete="email"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => markTouched('email')}
              className={`form-input ${
                getVisibleError('email') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('email') && (
              <span className="field-error">{getVisibleError('email')}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkout-phone" className="form-label">
              Teléfono
            </label>
            <input
              id="checkout-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+57 300 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => markTouched('phone')}
              className={`form-input ${
                getVisibleError('phone') ? 'has-error' : ''
              }`}
            />
            {getVisibleError('phone') && (
              <span className="field-error">{getVisibleError('phone')}</span>
            )}
          </div>
        </div>
      </section>

      <section className="checkout-section checkout-acceptance">
        {acceptanceStatus === 'loading' || acceptanceStatus === 'idle' ? (
          <p className="acceptance-status">
            Cargando reglamentos y autorizaciones...
          </p>
        ) : acceptanceStatus === 'failed' || !acceptanceTokens ? (
          <div className="acceptance-error" role="alert">
            <span>
              {acceptanceError ??
                'No pudimos cargar los términos y autorizaciones.'}
            </span>
            <button
              type="button"
              className="acceptance-retry-btn"
              onClick={onRetryAcceptanceTokens}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div className="acceptance-list">
            <label className="acceptance-option">
              <input
                type="checkbox"
                className="acceptance-checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
              />
              <span className="acceptance-text">
                Acepto haber leído los{' '}
                <a
                  href={acceptanceTokens.endUserPolicy.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="acceptance-link"
                >
                  reglamentos y politica de privacidad
                </a>
              </span>
            </label>

            <label className="acceptance-option">
              <input
                type="checkbox"
                className="acceptance-checkbox"
                checked={acceptedPersonalData}
                onChange={(e) => setAcceptedPersonalData(e.target.checked)}
              />
              <span className="acceptance-text">
                Acepto el{' '}
                <a
                  href={acceptanceTokens.personalDataAuth.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="acceptance-link"
                >
                  tratamiento de datos personales
                </a>
              </span>
            </label>
          </div>
        )}
      </section>

      <div className="checkout-form__actions">
        <button
          type="button"
          className="checkout-btn checkout-btn--secondary"
          onClick={onCancel}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="checkout-btn checkout-btn--primary"
          disabled={
            !acceptanceTokens || !acceptedPolicies || !acceptedPersonalData
          }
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
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </button>
      </div>
    </form>
  );
}
