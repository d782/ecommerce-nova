import { fireEvent, render, screen } from '@testing-library/react';
import type { Product } from '../types/product.types';
import { ProductCard } from './ProductCard';

describe('ProductCard', () => {
  const baseProduct: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Bluetooth Pro',
    units: 12,
    description: 'Cancelación activa de ruido',
    price: 150000,
    imageUrl: 'https://example.com/headphones.png',
  };

  it('renders product info, image from imageUrl, and triggers onPayWithCard', () => {
    const onPayWithCard = vi.fn();

    render(<ProductCard product={baseProduct} onPayWithCard={onPayWithCard} />);

    expect(screen.getByText('Audífonos Bluetooth Pro')).toBeInTheDocument();
    expect(screen.getByText('Cancelación activa de ruido')).toBeInTheDocument();
    expect(screen.getByText('12 disponibles')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'Audífonos Bluetooth Pro' });
    expect(img).toHaveAttribute('src', 'https://example.com/headphones.png');

    const cta = screen.getByRole('button', {
      name: /Pagar con tarjeta de credito/i,
    });
    expect(cta).toBeEnabled();

    fireEvent.click(cta);
    expect(onPayWithCard).toHaveBeenCalledWith(baseProduct);
  });

  it('shows low-stock badge when units <= 5 and disables button when out of stock', () => {
    const { rerender } = render(
      <ProductCard
        product={{ ...baseProduct, units: 3 }}
        onPayWithCard={vi.fn()}
      />,
    );

    expect(screen.getByText('Últimas 3 uds.')).toBeInTheDocument();

    rerender(
      <ProductCard
        product={{ ...baseProduct, units: 0 }}
        onPayWithCard={vi.fn()}
      />,
    );

    expect(screen.getByText('Agotado')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Pagar con tarjeta de credito/i }),
    ).toBeDisabled();
  });
});
