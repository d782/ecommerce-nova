CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  units integer NOT NULL,
  description text NOT NULL,
  price numeric(12, 2) NOT NULL,
  image_url varchar(2048) NOT NULL
);

INSERT INTO products (id, name, units, description, price, image_url)
SELECT
  item.id,
  item.name,
  item.units,
  item.description,
  item.price,
  item.image_url
FROM jsonb_to_recordset(
  pg_read_file('/seed/products_rows.json')::jsonb
) AS item(
  id uuid,
  name varchar(255),
  units integer,
  description text,
  price numeric(12, 2),
  image_url varchar(2048)
)
ON CONFLICT (id) DO NOTHING;
