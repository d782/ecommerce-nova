import { fireEvent, render, screen } from '@testing-library/react';
import type { Product } from '../../products/types/product.types';
import type { CheckoutStepOneDraft } from '../types/checkout.types';
import { CheckoutStepTwoSummary } from './CheckoutStepTwoSummary';

describe('CheckoutStepTwoSummary', () => {
  const product: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 5,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const draft: CheckoutStepOneDraft = {
    quantity: 2,
    shipping: {
      country: 'Colombia',
      city: 'Medellín',
      address: 'Calle 10 # 43A - 25',
      email: 'maria@example.com',
      phone: '+57 300 123 4567',
    },
    acceptedPolicies: true,
    acceptedPersonalData: true,
  };

  it('recovers summary after F5 refresh, warns to re-enter card, and disables Pagar ahora', () => {
    const onBack = vi.fn();

    render(
      <CheckoutStepTwoSummary
        product={product}
        stepOneData={null}
        stepOneDraft={draft}
        isSubmitting={false}
        error={null}
        onBack={onBack}
        onPayNow={vi.fn()}
      />,
    );

    expect(screen.getByText('Audífonos Pro')).toBeInTheDocument();
    expect(screen.getByText('maria@example.com')).toBeInTheDocument();
    expect(
      screen.getByText(/datos de tu tarjeta no se guardan al recargar/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Pagar ahora/i }),
    ).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Volver/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
