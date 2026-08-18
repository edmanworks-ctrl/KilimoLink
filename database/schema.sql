-- ============================================================
-- KilimoLink PostgreSQL Schema — Phase 1 (Security Hardened)
-- ============================================================

-- Enable UUID extension for token families
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------
-- USERS
-- --------------------------------------------------------------
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('supplier','buyer','admin')),
  password_hash TEXT NOT NULL,
  region        TEXT,
  phone         TEXT,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW(),
  deleted_at    TIMESTAMP          -- soft delete
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role  ON users(role);
CREATE INDEX idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;

-- --------------------------------------------------------------
-- REFRESH TOKENS (for rotation + reuse detection)
-- --------------------------------------------------------------
CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family      UUID NOT NULL DEFAULT uuid_generate_v4(),
  issued_at   TIMESTAMP DEFAULT NOW(),
  expires_at  TIMESTAMP NOT NULL,
  revoked_at  TIMESTAMP,
  replaced_by UUID REFERENCES refresh_tokens(id) ON DELETE SET NULL,
  user_agent  TEXT,
  ip_address  INET
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens(family);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);

-- --------------------------------------------------------------
-- PRODUCTS
-- --------------------------------------------------------------
CREATE TABLE products (
  id            SERIAL PRIMARY KEY,
  supplier_id   INTEGER NOT NULL REFERENCES users(id),
  product_name  TEXT NOT NULL,
  grade         TEXT,
  moisture      NUMERIC(5,2),
  foreign_matter NUMERIC(5,2),
  broken_ratio  NUMERIC(5,2),
  packing       TEXT,
  quantity_mt   NUMERIC,
  price_tzs     NUMERIC,
  region        TEXT,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  qc_seal       BOOLEAN DEFAULT FALSE,
  qc_date       DATE,
  images        TEXT[],
  description   TEXT,
  harvest_date  DATE,
  storage       TEXT,
  certification TEXT,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW(),
  deleted_at    TIMESTAMP
);

CREATE INDEX idx_products_supplier ON products(supplier_id);
CREATE INDEX idx_products_status    ON products(status);
CREATE INDEX idx_products_region    ON products(region);
CREATE INDEX idx_products_deleted   ON products(deleted_at) WHERE deleted_at IS NULL;

-- --------------------------------------------------------------
-- ORDERS
-- --------------------------------------------------------------
CREATE TABLE orders (
  id            SERIAL PRIMARY KEY,
  buyer_id      INTEGER NOT NULL REFERENCES users(id),
  product_id    INTEGER NOT NULL REFERENCES products(id),
  quantity_mt   NUMERIC NOT NULL,
  total_kes     NUMERIC NOT NULL,
  status        TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','in_transit','delivered','disputed','cancelled')),
  escrow_id     INTEGER,
  tracking      JSONB DEFAULT '[]',
  dispute_active BOOLEAN DEFAULT FALSE,
  accepted      BOOLEAN DEFAULT FALSE,
  delivery_accepted_at TIMESTAMP,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW(),
  deleted_at    TIMESTAMP
);

CREATE INDEX idx_orders_buyer    ON orders(buyer_id);
CREATE INDEX idx_orders_product  ON orders(product_id);
CREATE INDEX idx_orders_status   ON orders(status);
CREATE INDEX idx_orders_deleted  ON orders(deleted_at) WHERE deleted_at IS NULL;

-- --------------------------------------------------------------
-- ESCROW RECORDS
-- --------------------------------------------------------------
CREATE TABLE escrow_records (
  id            SERIAL PRIMARY KEY,
  order_id      INTEGER NOT NULL REFERENCES orders(id),
  balance_kes   NUMERIC NOT NULL,
  status        TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held','released','disputed','refunded')),
  supplier_pct  NUMERIC NOT NULL DEFAULT 90,
  platform_pct  NUMERIC NOT NULL DEFAULT 10,
  released_at   TIMESTAMP,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_escrow_order ON escrow_records(order_id);
CREATE INDEX idx_escrow_status ON escrow_records(status);

-- --------------------------------------------------------------
-- AUDIT LOG (append-only, immutable)
-- --------------------------------------------------------------
CREATE TABLE audit_log (
  id            SERIAL PRIMARY KEY,
  action        TEXT NOT NULL,
  entity_type   TEXT,               -- e.g. 'product','order','escrow'
  entity_id     INTEGER,
  user_id       INTEGER REFERENCES users(id),
  user_email    TEXT,
  ip_address    INET,
  user_agent    TEXT,
  notes         TEXT,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_action   ON audit_log(action);
CREATE INDEX idx_audit_entity   ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_user     ON audit_log(user_id);
CREATE INDEX idx_audit_created  ON audit_log(created_at);

-- --------------------------------------------------------------
-- TRIGGER: auto-update updated_at
-- --------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
