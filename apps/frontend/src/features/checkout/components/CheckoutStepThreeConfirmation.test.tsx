import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Product } from '../../products/types/product.types';
import type { CompleteTransactionResult } from '../types/checkout.types';
import { CheckoutStepThreeConfirmation } from './CheckoutStepThreeConfirmation';

describe('CheckoutStepThreeConfirmation', () => {
  const product: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 5,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const approvedResult: CompleteTransactionResult = {
    order: {
      transactionId: '660e8400-e29b-41d4-a716-446655440001',
      productId: product.id,
      quantity: 2,
      productAmount: 200000,
      baseFee: 5000,
      deliveryFee: 3000,
      totalAmount: 208000,
      status: 'APPROVED',
      name: 'María Gómez',
      country: 'Colombia',
      city: 'Medellín',
      address: 'Calle 10 # 43A - 25',
      email: 'maria@example.com',
      phone: '+57 300 123 4567',
      paymentReference: '660e8400-e29b-41d4-a716-446655440001',
      externalTransactionId: '1292-1602113476-10985',
      idempotencyKey: 'idem-1',
    },
    delivery: {
      id: '770e8400-e29b-41d4-a716-446655440002',
      transactionId: '660e8400-e29b-41d4-a716-446655440001',
      productId: product.id,
      quantity: 2,
      name: 'María Gómez',
      country: 'Colombia',
      city: 'Medellín',
      address: 'Calle 10 # 43A - 25',
      email: 'maria@example.com',
      phone: '+57 300 123 4567',
      status: 'ASSIGNED',
    },
  };

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('displays transactionId, externalTransactionId, copies transactionId, and auto-redirects after 10 seconds', async () => {
    vi.useFakeTimers();
    const onRedirectHome = vi.fn();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(
      <CheckoutStepThreeConfirmation
        product={product}
        result={approvedResult}
        onRedirectHome={onRedirectHome}
      />,
    );

    expect(screen.getByText('¡Pago aprobado!')).toBeInTheDocument();
    expect(
      screen.getByText('660e8400-e29b-41d4-a716-446655440001', {
        selector: 'code',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('1292-1602113476-10985')).toBeInTheDocument();

    const copyBtn = screen.getByRole('button', { name: /Copiar/i });
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(writeTextMock).toHaveBeenCalledWith(
      '660e8400-e29b-41d4-a716-446655440001',
    );
    expect(screen.getByText('Copiado')).toBeInTheDocument();

    expect(onRedirectHome).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(onRedirectHome).toHaveBeenCalledTimes(1);
  });
});
