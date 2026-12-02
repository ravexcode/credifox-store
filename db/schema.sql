-- Credifox — esquema de base de datos (NeonDB / PostgreSQL 18)
-- Aplicar en el proyecto Neon "credifox" cuando DATABASE_URL esté disponible.
-- Regla: el stock NUNCA se edita directo; solo cambia vía movimientos de
-- inventario (compras/ajustes) o ventas. Toda venta genera un folio.
--
-- psql "$DATABASE_URL" -f db/schema.sql

CREATE TABLE IF NOT EXISTS products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  brand           TEXT NOT NULL,
  model           TEXT NOT NULL,
  category        TEXT NOT NULL DEFAULT 'telefono', -- telefono | mica | protector | accesorio
  description     TEXT NOT NULL DEFAULT '',
  specs           JSONB NOT NULL DEFAULT '{}'::jsonb, -- {ram, almacenamiento, pantalla, bateria, ...}
  image_url       TEXT,
  credit_available BOOLEAN NOT NULL DEFAULT false, -- true => "Disponible a crédito"
  active          BOOLEAN NOT NULL DEFAULT true,
  is_sample       BOOLEAN NOT NULL DEFAULT false, -- true = datos de ejemplo (seed)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- NOTA: no hay columna de precio. Los precios solo se dan en tienda.

CREATE TABLE IF NOT EXISTS variants (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label       TEXT NOT NULL, -- ej. "128 GB / Negro", "9H / iPhone 13"
  imei        TEXT UNIQUE,   -- solo para teléfonos; NULL para micas/accesorios
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name   TEXT NOT NULL,
  phone       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folio         TEXT NOT NULL UNIQUE, -- ej. CX-2026-0001, generado por la app
  customer_id   UUID REFERENCES customers(id),
  customer_name TEXT NOT NULL,
  payment_type  TEXT NOT NULL CHECK (payment_type IN ('contado', 'credito')),
  status        TEXT NOT NULL DEFAULT 'completada' CHECK (status IN ('completada', 'cancelada')),
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- El importe de la venta NO se guarda en la app pública; en el POS interno
-- el importe se registra solo como referencia de caja (ver sale_items.amount_cents
-- opcional). Si la tienda no quiere montos en la base, dejar amount_cents NULL.

CREATE TABLE IF NOT EXISTS sale_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id     UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  variant_id  UUID NOT NULL REFERENCES variants(id),
  quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  amount_cents INTEGER, -- opcional, solo referencia interna de caja; NULL = sin monto
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS credit_contracts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id         UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  customer_id     UUID REFERENCES customers(id),
  term_months     INTEGER NOT NULL DEFAULT 12 CHECK (term_months > 0),
  status          TEXT NOT NULL DEFAULT 'activo' CHECK (status IN ('activo', 'liquidado', 'cancelado')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- El monto mensual NUNCA se muestra en el catálogo público; solo en tienda.

CREATE TABLE IF NOT EXISTS abonos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_contract_id  UUID NOT NULL REFERENCES credit_contracts(id) ON DELETE CASCADE,
  amount_cents        INTEGER NOT NULL CHECK (amount_cents > 0),
  paid_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes               TEXT
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id  UUID NOT NULL REFERENCES variants(id),
  type        TEXT NOT NULL CHECK (type IN ('entrada', 'salida', 'ajuste', 'venta')),
  quantity    INTEGER NOT NULL, -- positivo para entrada, negativo para salida/venta
  reason      TEXT,
  sale_id     UUID REFERENCES sales(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_movements_variant ON inventory_movements(variant_id);
