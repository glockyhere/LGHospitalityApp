CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE ota_artifacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  semver TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN (
    'procentric-smart-v2','procentric-smart-v3',
    'procentric-stay-v1','procentric-stay-v2',
    'webos-signage-3.2','webos-signage-4.1',
    'webos-hospitality-6.0','webos-hospitality-22'
  )),
  supported_model_series TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  channel TEXT NOT NULL CHECK (channel IN ('canary','stable','lts')),
  sha256 CHAR(64) NOT NULL,
  size_bytes BIGINT NOT NULL,
  signing_authority TEXT NOT NULL,
  tenant_fingerprint TEXT NOT NULL,
  epk_filename TEXT NOT NULL,
  proidiom_compatible BOOLEAN NOT NULL DEFAULT TRUE,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant, semver, platform, channel)
);

CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  name TEXT NOT NULL,
  pms_ref TEXT,
  room_count INTEGER NOT NULL DEFAULT 0,
  si_server_host TEXT,
  procentric_mode TEXT NOT NULL CHECK (procentric_mode IN ('direct','smart','stay')),
  proidiom_mode TEXT NOT NULL CHECK (proidiom_mode IN ('b-lan','ip-only','hybrid')),
  ftg_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  country_code CHAR(2) NOT NULL,
  rf_channel_map_id UUID,
  ez_manager_seed TEXT,
  ccms_endpoint TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE devices (
  device_id TEXT PRIMARY KEY,
  tenant TEXT NOT NULL,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  serial_number TEXT NOT NULL,
  model_series TEXT NOT NULL,
  platform TEXT NOT NULL,
  firmware_semver TEXT NOT NULL,
  channel TEXT NOT NULL,
  room_number TEXT,
  status TEXT NOT NULL DEFAULT 'offline',
  lg_rtu_code TEXT,
  paired_remote_id TEXT,
  last_seen_at TIMESTAMPTZ,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant, serial_number)
);

CREATE TABLE ipk_apps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  bundle_id TEXT NOT NULL,
  name TEXT NOT NULL,
  semver TEXT NOT NULL,
  ipk_filename TEXT NOT NULL,
  sha256 CHAR(64) NOT NULL,
  size_bytes BIGINT NOT NULL,
  signed_by TEXT NOT NULL,
  target_channel_number INTEGER,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant, bundle_id, semver)
);

CREATE TABLE channel_maps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  name TEXT NOT NULL,
  country_code CHAR(2) NOT NULL,
  rf_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  ip_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  default_rf_first_slot INTEGER,
  ftg_xml_sha256 CHAR(64),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE proidiom_key_blocks (
  block_id TEXT PRIMARY KEY,
  tenant TEXT NOT NULL,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  wrapped_key TEXT NOT NULL,
  rotated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  retires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE si_handshakes (
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  si_app_version TEXT NOT NULL,
  procentric_mode TEXT NOT NULL,
  pulled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  signed_ack TEXT NOT NULL,
  PRIMARY KEY (property_id, pulled_at)
);

CREATE TABLE ota_campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  label TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('draft','rolling-forward','pinned','halted','rolling-back','completed')),
  artifact_id UUID NOT NULL REFERENCES ota_artifacts(id),
  previous_artifact_id UUID REFERENCES ota_artifacts(id),
  strategy TEXT NOT NULL,
  cohort_selector JSONB NOT NULL DEFAULT '{}'::jsonb,
  rollback_target UUID REFERENCES ota_artifacts(id),
  rollback_reason TEXT,
  rollback_started_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_progress_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  halted_at TIMESTAMPTZ
);

CREATE TABLE ota_cohorts (
  campaign_id UUID NOT NULL REFERENCES ota_campaigns(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_count INTEGER NOT NULL,
  applied_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  promoted_at TIMESTAMPTZ,
  last_progress_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_id, name)
);

CREATE TABLE ota_policy (
  tenant TEXT PRIMARY KEY,
  blackout_windows JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_blast_radius INTEGER NOT NULL DEFAULT 500,
  permitted_channels TEXT[] NOT NULL DEFAULT ARRAY['canary','stable']
);

CREATE INDEX ota_campaigns_tenant_started_idx ON ota_campaigns (tenant, started_at DESC);
CREATE INDEX ota_artifacts_tenant_channel_idx ON ota_artifacts (tenant, channel, registered_at DESC);

CREATE TABLE property_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE properties ADD COLUMN group_id UUID REFERENCES property_groups(id);
ALTER TABLE properties ADD COLUMN lat DOUBLE PRECISION;
ALTER TABLE properties ADD COLUMN lng DOUBLE PRECISION;

CREATE TABLE remote_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant TEXT NOT NULL,
  device_id TEXT NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK (state IN ('active','expired','pending-consent')),
  assigned_operator TEXT,
  operator_channel_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  attached_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ
);

CREATE TABLE ipk_deployments (
  ipk_app_id UUID NOT NULL REFERENCES ipk_apps(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_at TIMESTAMPTZ,
  PRIMARY KEY (ipk_app_id, property_id)
);
