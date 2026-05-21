CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('active','trial','suspended','churned')),
  billing_bracket TEXT NOT NULL CHECK (billing_bracket IN ('starter','core','scale','enterprise')),
  preferred_region TEXT NOT NULL,
  tenant_fingerprint TEXT NOT NULL,
  stripe_customer_id TEXT,
  property_count INTEGER NOT NULL DEFAULT 0,
  device_count INTEGER NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT 'EUR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  suspended_at TIMESTAMPTZ,
  suspended_reason TEXT
);

CREATE TABLE metered_events (
  id BIGSERIAL PRIMARY KEY,
  tenant TEXT NOT NULL REFERENCES tenants(slug) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  device_hours NUMERIC(12, 4) NOT NULL,
  source TEXT NOT NULL DEFAULT 'telemetry-rollup'
);

CREATE INDEX metered_events_tenant_ts_idx ON metered_events (tenant, ts DESC);

CREATE TABLE settled_cycles (
  tenant TEXT NOT NULL REFERENCES tenants(slug) ON DELETE CASCADE,
  cycle TEXT NOT NULL,
  total_minor BIGINT NOT NULL,
  stripe_invoice_id TEXT NOT NULL,
  settled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant, cycle)
);
