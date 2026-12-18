import { fireEvent, render, screen } from '@testing-library/react';
import type { Product } from '../../products/types/product.types';
import type { AcceptanceTokens } from '../types/checkout.types';
import { CheckoutStepOneForm } from './CheckoutStepOneForm';

describe('CheckoutStepOneForm', () => {
  const product: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 3,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const acceptanceTokens: AcceptanceTokens = {
    endUserPolicy: {
      acceptanceToken: 'tok-end-user',
      permalink: 'https://cdn.example.com/terms.pdf',
      type: 'END_USER_POLICY',
    },
    personalDataAuth: {
      acceptanceToken: 'tok-personal-data',
      permalink: 'https://cdn.example.com/privacy.pdf',
      type: 'PERSONAL_DATA_AUTH',
    },
  };

  it('clamps typed quantity so it never exceeds available product.units', () => {
    render(
      <CheckoutStepOneForm
        product={product}
        initialData={null}
        acceptanceTokens={acceptanceTokens}
        acceptanceStatus="succeeded"
        acceptanceError={null}
        onRetryAcceptanceTokens={vi.fn()}
        onCancel={vi.fn()}
        onNext={vi.fn()}
      />,
    );

    const qtyInput = screen.getByLabelText('Cantidad de unidades');
    fireEvent.change(qtyInput, { target: { value: '99' } });
    expect(qtyInput).toHaveValue('3');

    fireEvent.change(qtyInput, { target: { value: '0' } });
    expect(qtyInput).toHaveValue('1');
  });

  it('keeps Siguiente disabled until both acceptance checkboxes are checked and links point to token URLs', () => {
    const onNext = vi.fn();

    render(
      <CheckoutStepOneForm
        product={product}
        initialData={null}
        acceptanceTokens={acceptanceTokens}
        acceptanceStatus="succeeded"
        acceptanceError={null}
        onRetryAcceptanceTokens={vi.fn()}
        onCancel={vi.fn()}
        onNext={onNext}
      />,
    );

    const nextButton = screen.getByRole('button', { name: /Siguiente/i });
    expect(nextButton).toBeDisabled();

    const policyLink = screen.getByRole('link', {
      name: /reglamentos y politica de privacidad/i,
    });
    const privacyLink = screen.getByRole('link', {
      name: /tratamiento de datos personales/i,
    });
    expect(policyLink).toHaveAttribute(
      'href',
      'https://cdn.example.com/terms.pdf',
    );
    expect(privacyLink).toHaveAttribute(
      'href',
      'https://cdn.example.com/privacy.pdf',
    );

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);

    fireEvent.click(checkboxes[0]);
    expect(nextButton).toBeDisabled();

    fireEvent.click(checkboxes[1]);
    expect(nextButton).toBeEnabled();

    fireEvent.change(screen.getByLabelText(/Número de tarjeta/i), {
      target: { value: '4532015112830366' },
    });
    fireEvent.change(screen.getByLabelText(/Nombre en la tarjeta/i), {
      target: { value: 'María Gómez' },
    });
    fireEvent.change(screen.getByLabelText(/Expiración/i), {
      target: { value: '0835' },
    });
    fireEvent.change(screen.getByLabelText(/CVC/i), {
      target: { value: '123' },
    });
    fireEvent.change(screen.getByLabelText(/País/i), {
      target: { value: 'Colombia' },
    });
    fireEvent.change(screen.getByLabelText(/Ciudad/i), {
      target: { value: 'Medellín' },
    });
    fireEvent.change(screen.getByLabelText(/Dirección completa/i), {
      target: { value: 'Calle 10 # 43A - 25' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'maria@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Teléfono/i), {
      target: { value: '+57 300 123 4567' },
    });

    fireEvent.click(nextButton);

    expect(onNext).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: 1,
        acceptanceToken: 'tok-end-user',
        acceptedPolicies: true,
        acceptedPersonalData: true,
        card: expect.objectContaining({ brand: 'visa' }),
      }),
    );
  });
});
