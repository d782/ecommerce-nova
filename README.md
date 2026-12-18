# E-Commerce Store Monorepo

Monorepo de e-commerce gestionado con **npm workspaces**, compuesto por un backend en **NestJS** con arquitectura hexagonal y un frontend en **React + Vite + Redux Toolkit** organizado por features.

## Estructura del monorepo

```text
ecommerce-store/
├── apps/
│   ├── backend/          # NestJS v12 + TypeORM + PostgreSQL (Supabase) — Arquitectura Hexagonal
│   └── frontend/         # React 19 + Vite + TypeScript + Redux Toolkit — Arquitectura por Features
├── docs/
│   └── postman/
│       └── store-api.postman_collection.json
├── packages/             # Paquetes compartidos del monorepo
└── package.json
```

---

## Configuración y ejecución

### 1. Instalar dependencias (desde la raíz)

```bash
npm install
```

### 2. Variables de entorno

- **Backend (`apps/backend/.env`)**: copia `apps/backend/.env.example` y configura tu conexión a Supabase PostgreSQL:
  ```env
  PORT=3000
  DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
  DB_SSL=true
  DB_SYNCHRONIZE=true
  PAYMENT_GATEWAY_URL=https://api-sandbox.example.com/v1
  PAYMENT_GATEWAY_PUBLIC_KEY=pub_test_your_public_key
  PAYMENT_GATEWAY_PRIVATE_KEY=prv_test_your_private_key
  PAYMENT_GATEWAY_INTEGRITY_SECRET=test_integrity_your_secret
  ```
- **Frontend (`apps/frontend/.env.development` y `apps/frontend/.env.production`)**: copia desde los archivos `.example`:
  ```env
  VITE_APP_ENV=development
  VITE_API_URL=http://localhost:3000
  ```

> Todos los archivos `.env` y `.env.*` (excepto `*.example`) están ignorados en `.gitignore`.

### 3. Comandos principales (desde la raíz)

| Comando | Descripción |
| --- | --- |
| `npm run dev:backend` | Levanta el backend en modo watch (`http://localhost:3000`) |
| `npm run dev:frontend` | Levanta el frontend en entorno `development` |
| `npm run dev:frontend:prod` | Levanta el frontend apuntando al entorno `production` |
| `npm run build` | Compila backend y frontend (`production`) |
| `npm run build:frontend:dev` | Compila el frontend con el entorno `development` |
| `npm run lint` | Ejecuta Oxlint en todo el monorepo |
| `npm run test` | Ejecuta pruebas unitarias y de componentes con Vitest (backend y frontend) |
| `npm run test:backend` | Ejecuta las pruebas del backend |
| `npm run test:frontend` | Ejecuta las pruebas del frontend |
| `npm run test:cov` | Ejecuta las pruebas con reporte de cobertura (`v8`) en backend y frontend |

### 4. Levantar todo en local con Docker Compose (incluye PostgreSQL + seed)

```bash
docker compose up --build
```

- **PostgreSQL (`db`):** se levanta en `localhost:5432` y carga automáticamente los productos de `products_rows.json` mediante `docker/postgres/init-products.sql` en el primer arranque.
- **Backend (`backend`):** disponible en `http://localhost:3000` (toma las llaves `PAYMENT_GATEWAY_*` desde `apps/backend/.env` si existe y apunta automáticamente a la BD local `db`).
- **Frontend (`frontend`):** disponible en `http://localhost:8080`.
- Para reiniciar la BD y volver a ejecutar el seed desde cero:
  ```bash
  docker compose down -v && docker compose up --build
  ```

---

## Formato estándar de respuesta de la API

Todas las respuestas de la API (tanto exitosas como de error) siguen el mismo contrato JSON:

```json
{
  "success": true,
  "message": "OK",
  "data": {},
  "meta": null
}
```

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `success` | `boolean` | `true` en respuestas `2xx`, `false` en errores `4xx`/`5xx` |
| `message` | `string` | Mensaje descriptivo del resultado o del error |
| `data` | `T \| null` | Payload de respuesta (`null` en eliminaciones o errores) |
| `meta` | `PaginationMeta \| null` | Metadatos de paginación (`{ page, limit, total, totalPages }`) o `null` |

### Ejemplo de error (`4xx` / `5xx`)

```json
{
  "success": false,
  "message": "Insufficient stock: requested 5, available 2",
  "data": null,
  "meta": null
}
```

---

## Referencia de Endpoints

**Base URL local:** `http://localhost:3000`

### Health

#### `GET /`
Verifica que el servicio esté activo.

- **Parámetros:** ninguno.
- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "OK",
    "data": "Hello World!",
    "meta": null
  }
  ```

---

### Products (`/products`)

#### `POST /products`
Crea un nuevo producto.

- **Body (`application/json`):**
  | Campo | Tipo | Requerido | Reglas |
  | --- | --- | --- | --- |
  | `name` | `string` | Sí | Texto no vacío |
  | `units` | `number` | Sí | Entero `>= 0` |
  | `description` | `string` | Sí | Texto no vacío |
  | `price` | `number` | Sí | Número finito `>= 0` |
  | `imageUrl` | `string` | Sí | URL válida `http://` o `https://` |

- **Respuesta `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Product created successfully",
    "data": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Audífonos Bluetooth Pro",
      "units": 15,
      "description": "Audífonos inalámbricos con cancelación activa de ruido.",
      "price": 249900,
      "imageUrl": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"
    },
    "meta": null
  }
  ```

---

#### `GET /products`
Lista los productos de forma paginada.

- **Query Params:**
  | Parámetro | Tipo | Default | Reglas |
  | --- | --- | --- | --- |
  | `page` | `number` | `1` | Entero `>= 1` |
  | `limit` | `number` | `10` | Entero entre `1` y `100` |

- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Products retrieved successfully",
    "data": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "Audífonos Bluetooth Pro",
        "units": 15,
        "description": "Audífonos inalámbricos con cancelación activa de ruido.",
        "price": 249900,
        "imageUrl": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
  ```

---

#### `GET /products/:id`
Obtiene el detalle de un producto por su UUID.

- **Path Params:**
  | Parámetro | Tipo | Reglas |
  | --- | --- | --- |
  | `id` | `string` | UUID válido |

- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Product retrieved successfully",
    "data": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Audífonos Bluetooth Pro",
      "units": 15,
      "description": "Audífonos inalámbricos con cancelación activa de ruido.",
      "price": 249900,
      "imageUrl": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"
    },
    "meta": null
  }
  ```
- **Errores posibles:** `400` (UUID inválido), `404` (producto no encontrado).

---

#### `PATCH /products/:id`
Actualiza parcialmente uno o más campos de un producto.

- **Path Params:** `id` (UUID válido).
- **Body (`application/json`):** cualquiera de los campos opcionales: `name`, `units`, `description`, `price`, `imageUrl`.
- **Respuesta `200 OK`:** devuelve el producto actualizado dentro de `data` con `message: "Product updated successfully"`.
- **Errores posibles:** `400` (datos o UUID inválidos), `404` (producto no encontrado).

---

#### `DELETE /products/:id`
Elimina un producto por su UUID.

- **Path Params:** `id` (UUID válido).
- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Product deleted successfully",
    "data": null,
    "meta": null
  }
  ```
- **Errores posibles:** `400` (UUID inválido), `404` (producto no encontrado).

---

### Customers (`/customers`)

La tabla `customers` usa `email` como clave única y se pobla/actualiza automáticamente con la información de envío cada vez que se crea una transacción (`POST /transactions`), enlazándola mediante `orders.user_id`.

#### `GET /customers/:email` (`GetCustomerByEmailUseCase`)
Consulta un cliente por su correo electrónico.

- **Path Params:**
  | Parámetro | Tipo | Reglas |
  | --- | --- | --- |
  | `email` | `string` | Email válido (se normaliza a minúsculas) |

- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Customer retrieved successfully",
    "data": {
      "id": "880e8400-e29b-41d4-a716-446655440010",
      "name": "María Gómez",
      "email": "maria@example.com",
      "phone": "+57 300 123 4567",
      "country": "Colombia",
      "city": "Medellín",
      "address": "Calle 10 # 43A - 25, Apto 302"
    },
    "meta": null
  }
  ```
- **Errores posibles:** `400` (email inválido), `404` (cliente no encontrado).

---

### Payments (`/payments`)

#### `GET /payments/acceptance-tokens` (`GetAcceptanceTokensUseCase`)
Consulta los tokens de aceptación prefirmados en la pasarela externa (`GET /merchants/info` con el header `x-merchant-public-key`) y los devuelve desacoplados en formato estándar.

- **Parámetros:** ninguno (la llave pública se lee de `PAYMENT_GATEWAY_PUBLIC_KEY` en el backend).
- **Respuesta `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Acceptance tokens retrieved successfully",
    "data": {
      "endUserPolicy": {
        "acceptanceToken": "eyJhbGciOiJIUzI1NiJ9...",
        "permalink": "https://cdn.example.com/terms.pdf",
        "type": "END_USER_POLICY"
      },
      "personalDataAuth": {
        "acceptanceToken": "eyJhbGciOiJIUzI1NiJ9...",
        "permalink": "https://cdn.example.com/privacy.pdf",
        "type": "PERSONAL_DATA_AUTH"
      }
    },
    "meta": null
  }
  ```
- **Errores posibles:** `500` (variables `PAYMENT_GATEWAY_URL` / `PAYMENT_GATEWAY_PUBLIC_KEY` faltantes), `502` (error de red, estado no exitoso o respuesta inválida de la pasarela externa).

---

### Transactions / Orders (`/transactions`)

Constantes de tarifas calculadas en el backend:
- `baseFee`: `5000`
- `deliveryFee`: `3000`

#### `POST /transactions` (`CreateTransactionUseCase`)
Dentro de una sola transacción de base de datos con bloqueo pesimista (`pessimistic_write` / `SELECT ... FOR UPDATE`), verifica que el producto exista y tenga stock suficiente (`units >= quantity`), **reserva (descuenta) el stock atómicamente** para evitar sobreventa en compras concurrentes, calcula `productAmount`, `baseFee`, `deliveryFee` y `totalAmount` en el backend y crea la orden en estado `PENDING`.

Es **idempotente** mediante el header obligatorio `Idempotency-Key`:
- Si se repite la misma llave con el mismo `productId` y `quantity`, devuelve la orden existente sin descontar stock dos veces.
- Si se reutiliza la misma llave con distinto `productId` o `quantity`, responde `409 Conflict`.

- **Headers:**
  | Header | Requerido | Reglas |
  | --- | --- | --- |
  | `Idempotency-Key` | Sí | Clave única por intento de compra (1 a 255 caracteres, ej. UUID v4) |

- **Body (`application/json`):**
  | Campo | Tipo | Requerido | Reglas |
  | --- | --- | --- | --- |
  | `productId` | `string` | Sí | UUID válido del producto |
  | `quantity` | `number` | Sí | Entero `>= 1` y `<= product.units` |
  | `name` | `string` | Sí | Nombre del cliente (no vacío) |
  | `country` | `string` | Sí | País de envío (no vacío) |
  | `city` | `string` | Sí | Ciudad de envío (no vacío) |
  | `address` | `string` | Sí | Dirección completa (no vacía) |
  | `email` | `string` | Sí | Email válido |
  | `phone` | `string` | Sí | Teléfono con 7 a 15 dígitos |

- **Respuesta `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Transaction created successfully",
    "data": {
      "transactionId": "660e8400-e29b-41d4-a716-446655440001",
      "productId": "550e8400-e29b-41d4-a716-446655440000",
      "quantity": 2,
      "productAmount": 499800,
      "baseFee": 5000,
      "deliveryFee": 3000,
      "totalAmount": 507800,
      "status": "PENDING",
      "name": "María Gómez",
      "country": "Colombia",
      "city": "Medellín",
      "address": "Calle 10 # 43A - 25, Apto 302",
      "email": "maria@example.com",
      "phone": "+57 300 123 4567",
      "paymentReference": null,
      "externalTransactionId": null
    },
    "meta": null
  }
  ```
- **Errores posibles:** `400` (payload inválido o falta `Idempotency-Key`), `404` (producto no encontrado), `409` (stock insuficiente o `Idempotency-Key` reutilizada con otro payload).

---

#### `GET /transactions/:id` (`GetTransactionByIdUseCase`)
Consulta el estado actual de una transacción y su entrega asociada (usado por el frontend para recuperar la pantalla de confirmación tras recargar la página).

- **Path Params:** `id` (`transactionId`, UUID válido).
- **Respuesta `200 OK`:** devuelve `{ order, delivery }` dentro de `data` con `message: "Transaction retrieved successfully"`.
- **Errores posibles:** `400` (UUID inválido), `404` (transacción no encontrada).

---

#### `PATCH /transactions/:id` (`CompleteTransactionUseCase`)
Procesa una transacción existente en estado `PENDING` contra el puerto de pasarela de pago (`PaymentGatewayPort`) y persiste el resultado dentro de **una sola transacción de base de datos**:
- Actualiza `status` (`APPROVED`, `DECLINED` o `ERROR`), `paymentReference` y `externalTransactionId`.
- **Si `status === "APPROVED"`**: el stock ya quedó reservado en `POST /transactions` (no se descuenta dos veces) y se crea el registro de entrega en `deliveries`.
- **Si `status === "DECLINED"` o `"ERROR"`**: libera (restaura) atómicamente el stock reservado (`products.units += quantity`).

> `ExternalPaymentGateway` ejecuta el flujo completo de forma desacoplada en este orden: 1) obtiene los tokens de aceptación (`GET /merchants/info`), 2) obtiene la llave pública de tokenización (`GET /tokens/keys/tokenization`), 3) cifra y tokeniza la tarjeta en JWE (`POST /tokens/cards`), 4) firma con SHA-256 (`reference + amount_in_cents + currency + integrity_secret`), crea la transacción (`POST /transactions`) y, si inicia en `PENDING`, consulta `GET /transactions/{id}` hasta obtener un estado final (`VOIDED` se mapea a `DECLINED` en el dominio). El `id` devuelto por la pasarela se guarda en `externalTransactionId` (`external_transaction_id`) para rastreo.

- **Path Params:**
  | Parámetro | Tipo | Reglas |
  | --- | --- | --- |
  | `id` | `string` | `transactionId` (UUID válido) |

- **Body (`application/json`):**
  | Campo | Tipo | Requerido | Reglas |
  | --- | --- | --- | --- |
  | `cardNumber` | `string` | Sí | 13 a 19 dígitos |
  | `cardHolder` | `string` | Sí | Mínimo 3 caracteres |
  | `expiry` | `string` | Sí | Formato `MM/AA` |
  | `cvc` | `string` | Sí | 3 o 4 dígitos |
  | `acceptanceToken` | `string` | No | Si se omite, el backend lo consulta automáticamente vía `getAcceptanceTokens()` |
  | `installments` | `number` | No | Entero entre 1 y 48 (por defecto `1`) |

- **Respuesta `200 OK` (ejemplo `DECLINED`):**
  ```json
  {
    "success": true,
    "message": "Transaction processed successfully",
    "data": {
      "order": {
        "transactionId": "660e8400-e29b-41d4-a716-446655440001",
        "productId": "550e8400-e29b-41d4-a716-446655440000",
        "quantity": 2,
        "productAmount": 499800,
        "baseFee": 5000,
        "deliveryFee": 3000,
        "totalAmount": 507800,
        "status": "DECLINED",
        "name": "María Gómez",
        "country": "Colombia",
        "city": "Medellín",
        "address": "Calle 10 # 43A - 25, Apto 302",
        "email": "maria@example.com",
        "phone": "+57 300 123 4567",
        "paymentReference": "pay-stub-660e8400-e29b-41d4-a716-446655440001",
        "externalTransactionId": "1292-1602113476-10985"
      },
      "delivery": null
    },
    "meta": null
  }
  ```

- **Respuesta `200 OK` (cuando el estado es `APPROVED`):**
  ```json
  {
    "success": true,
    "message": "Transaction processed successfully",
    "data": {
      "order": {
        "transactionId": "660e8400-e29b-41d4-a716-446655440001",
        "productId": "550e8400-e29b-41d4-a716-446655440000",
        "quantity": 2,
        "productAmount": 499800,
        "baseFee": 5000,
        "deliveryFee": 3000,
        "totalAmount": 507800,
        "status": "APPROVED",
        "name": "María Gómez",
        "country": "Colombia",
        "city": "Medellín",
        "address": "Calle 10 # 43A - 25, Apto 302",
        "email": "maria@example.com",
        "phone": "+57 300 123 4567",
        "paymentReference": "pay-tx-123456",
        "externalTransactionId": "1292-1602113476-10985"
      },
      "delivery": {
        "id": "770e8400-e29b-41d4-a716-446655440002",
        "transactionId": "660e8400-e29b-41d4-a716-446655440001",
        "productId": "550e8400-e29b-41d4-a716-446655440000",
        "quantity": 2,
        "name": "María Gómez",
        "country": "Colombia",
        "city": "Medellín",
        "address": "Calle 10 # 43A - 25, Apto 302",
        "email": "maria@example.com",
        "phone": "+57 300 123 4567",
        "status": "ASSIGNED"
      }
    },
    "meta": null
  }
  ```
- **Errores posibles:** `400` (UUID o tarjeta inválidos), `404` (transacción no encontrada), `408` (timeout de la petición), `409` (la transacción ya no está en `PENDING`), `502` / `504` (error o timeout en la pasarela externa).

---

## Rate Limiting

La API implementa *rate limiting* por IP con `@nestjs/throttler` (y `trust proxy` habilitado para despliegues detrás de proxy/balanceador):

| Grupo de endpoints | Ráfaga (`short`) | Por minuto (`default`) |
| --- | --- | --- |
| Global / lecturas (`GET /`, `GET /products*`) | `10 / 10s` | `60 / min` |
| Lectura de pagos (`GET /payments/acceptance-tokens`, `GET /transactions/:id`) | `5 / 10s` | `20 / min` |
| Escrituras de catálogo (`POST/PATCH/DELETE /products`) | `5 / 10s` | `20 / min` |
| Consulta de cliente (`GET /customers/:email`) | `3 / 10s` | `10 / min` |
| Transacciones y pagos (`POST /transactions`, `PATCH /transactions/:id`) | `2 / 10s` | `5 / min` |

Al superar el límite, responde **`429 Too Many Requests`** con el formato estándar (`message: "Too many requests. Please try again later."`).

---

## Resiliencia, caché y timeouts

- **Timeouts HTTP:** `AbortSignal.timeout()` (`504`) en llamadas salientes a la pasarela, `HttpTimeoutInterceptor` (`408`) en NestJS con `@RequestTimeout(45_000)` en `PATCH /transactions/:id`, timeouts de socket en Node (`keepAliveTimeout`, `headersTimeout`, `requestTimeout`) y timeouts de conexión/consulta en `pg`.
- **Caché de tokens de aceptación:** caché en memoria de 5 minutos (`PAYMENT_GATEWAY_ACCEPTANCE_TTL_MS`) con deduplicación de peticiones concurrentes.
- **Prevención de sobreventa e idempotencia:** bloqueo pesimista (`pessimistic_write`), reserva atómica de stock en `POST /transactions`, restauración en `DECLINED`/`ERROR` y llave única `Idempotency-Key`.
- **Recuperación tras recarga (F5) en frontend:** el estado del checkout vive en Redux Toolkit y sincroniza únicamente datos no sensibles en `localStorage` (nunca datos de tarjeta), rehidratando Paso 1, Paso 2 (conservando `idempotencyKey`) y Paso 3 vía `GET /transactions/:id`.

---

## Cobertura de pruebas (`npm run test:cov`)

Resultados obtenidos con Vitest + `@vitest/coverage-v8`:

| Workspace | Suites | Tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- | --- |
| `@store/backend` | 17 passed | 66 passed | **92.00%** | **80.96%** | **95.74%** | **92.15%** |
| `@store/frontend` | 13 passed | 35 passed | **80.52%** | **71.90%** | **77.61%** | **80.45%** |

---

## Colección de Postman

La colección lista para importar se encuentra en:

- `docs/postman/store-api.postman_collection.json`

### Cómo usarla
1. Abre Postman → **Import** → selecciona `docs/postman/store-api.postman_collection.json`.
2. Verifica la variable de colección `baseUrl` (por defecto `http://localhost:3000`).
3. Ejecuta **Create Product** (`POST /products`): un script automático guarda el `id` en `{{productId}}`.
4. Ejecuta **Create Transaction** (`POST /transactions`): guarda automáticamente el `transactionId` en `{{transactionId}}`.
5. Ejecuta **Complete Transaction** (`PATCH /transactions/{{transactionId}}`) para completar el flujo.
