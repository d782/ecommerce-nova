import './StoreFooter.css';

const CURRENT_YEAR = new Date().getFullYear();

export function StoreFooter() {
  return (
    <footer className="store-footer">
      <div className="store-container store-footer__top">
        <div className="store-footer__brand-col">
          <div className="store-footer__brand">
            <span className="store-footer__mark" aria-hidden="true">
              N
            </span>
            <span className="store-footer__name">Nova Store</span>
          </div>
          <p className="store-footer__tagline">
            Experiencia de compra rápida, inventario en tiempo real y pagos con
            tarjeta protegidos de extremo a extremo.
          </p>
          <span className="store-footer__secure-chip">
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
            Conexión cifrada TLS / SSL
          </span>
        </div>

        <div className="store-footer__col">
          <h3 className="store-footer__heading">Tienda</h3>
          <ul className="store-footer__list">
            <li>
              <a href="#top" className="store-footer__link">
                Catálogo de productos
              </a>
            </li>
            <li>
              <span className="store-footer__item">
                Disponibilidad en tiempo real
              </span>
            </li>
            <li>
              <span className="store-footer__item">
                Envíos nacionales seguros
              </span>
            </li>
          </ul>
        </div>

        <div className="store-footer__col">
          <h3 className="store-footer__heading">Confianza</h3>
          <ul className="store-footer__list">
            <li>
              <span className="store-footer__item">
                Confirmación inmediata
              </span>
            </li>
            <li>
              <span className="store-footer__item">
                Política de privacidad
              </span>
            </li>
            <li>
              <span className="store-footer__item">
                Tratamiento de datos
              </span>
            </li>
          </ul>
        </div>

        <div className="store-footer__col">
          <h3 className="store-footer__heading">Medios de pago</h3>
          <div className="store-footer__payments" aria-label="Tarjetas aceptadas">
            <span className="footer-card-badge footer-card-badge--visa" title="Visa">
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
              className="footer-card-badge footer-card-badge--mc"
              title="Mastercard"
            >
              <svg viewBox="0 0 36 22" aria-hidden="true">
                <circle cx="13" cy="11" r="8" fill="#eb001b" />
                <circle cx="23" cy="11" r="8" fill="#f79e1b" fillOpacity="0.92" />
              </svg>
            </span>
          </div>
          <p className="store-footer__payment-note">
            Aceptamos tarjetas de crédito Visa y Mastercard con validación y
            tokenización segura.
          </p>
        </div>
      </div>

      <div className="store-footer__bottom">
        <div className="store-container store-footer__bottom-inner">
          <span>© {CURRENT_YEAR} Nova Store. Todos los derechos reservados.</span>
          <span className="store-footer__bottom-meta">
            Estándares de seguridad en pagos electrónicos
          </span>
        </div>
      </div>
    </footer>
  );
}
