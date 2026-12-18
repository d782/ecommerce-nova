import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { CheckoutModal } from '../../checkout/components/CheckoutModal';
import { openCheckout } from '../../checkout/store/checkout.slice';
import { ProductList } from '../../products/components/ProductList';
import { fetchProducts } from '../../products/store/products.slice';
import type { Product } from '../../products/types/product.types';
import { StoreFooter } from '../components/StoreFooter';
import './HomePage.css';

export function HomePage() {
  const dispatch = useAppDispatch();
  const { items, meta, page, limit, status, error } = useAppSelector(
    (state) => state.products,
  );

  useEffect(() => {
    const request = dispatch(fetchProducts({ page: 1, limit: 8 }));
    return () => {
      request.abort();
    };
  }, [dispatch]);

  const handlePageChange = (nextPage: number) => {
    void dispatch(fetchProducts({ page: nextPage, limit }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLimitChange = (nextLimit: number) => {
    void dispatch(fetchProducts({ page: 1, limit: nextLimit }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetry = () => {
    void dispatch(fetchProducts({ page, limit }));
  };

  const handlePayWithCard = (product: Product) => {
    dispatch(openCheckout(product));
  };

  return (
    <div id="top" className="store-shell">
      <header className="store-header">
        <div className="store-container store-header__inner">
          <div className="store-brand">
            <span className="store-brand__mark" aria-hidden="true">
              N
            </span>
            <span className="store-brand__name">Nova Store</span>
          </div>

          <div className="store-header__meta">
            <span className="store-trust-pill">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Pago seguro con tarjeta
            </span>
          </div>
        </div>
      </header>

      <main className="store-main">
        <div className="store-container">
          <section className="catalog-hero">
            <div className="catalog-hero__copy">
              <span className="catalog-hero__eyebrow">Tienda oficial</span>
              <h1 className="catalog-hero__title">
                Descubre nuestros productos
              </h1>
              <p className="catalog-hero__subtitle">
                Compra fácil, rápido y seguro con entrega garantizada.
              </p>
            </div>

            {meta && (
              <div className="catalog-hero__summary">
                <span className="catalog-hero__count">{meta.total}</span>
                <span className="catalog-hero__count-label">
                  {meta.total === 1
                    ? 'producto disponible'
                    : 'productos disponibles'}
                </span>
              </div>
            )}
          </section>

          <section aria-label="Listado de productos">
            <ProductList
              products={items}
              meta={meta}
              status={status}
              error={error}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              onRetry={handleRetry}
              onPayWithCard={handlePayWithCard}
            />
          </section>
        </div>
      </main>

      <StoreFooter />

      <CheckoutModal />
    </div>
  );
}
