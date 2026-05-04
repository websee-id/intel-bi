CREATE TABLE IF NOT EXISTS regions (
  region_key TEXT PRIMARY KEY,
  code TEXT,
  province_key TEXT NOT NULL,
  province_name TEXT NOT NULL,
  region_name TEXT NOT NULL,
  region_type TEXT NOT NULL,
  display_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS provinces (
  province_key TEXT PRIMARY KEY,
  code TEXT,
  province_name TEXT NOT NULL,
  display_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS packages (
  id BIGSERIAL PRIMARY KEY,
  source_id TEXT,
  schema_version TEXT,
  owner_name TEXT NOT NULL,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('central', 'provinsi', 'kabkota', 'other')),
  satker TEXT,
  package_name TEXT NOT NULL,
  location_raw TEXT,
  budget NUMERIC DEFAULT 0,
  funding_source TEXT,
  procurement_type TEXT,
  procurement_method TEXT,
  selection_date TEXT,
  potential_waste NUMERIC DEFAULT 0,
  severity TEXT CHECK (severity IN ('low', 'med', 'high', 'absurd')),
  reason TEXT,
  is_mencurigakan BOOLEAN,
  is_pemborosan BOOLEAN,
  risk_score INTEGER DEFAULT 0,
  active_tag_count INTEGER DEFAULT 0,
  is_priority BOOLEAN DEFAULT false,
  is_flagged BOOLEAN DEFAULT false,
  mapped_region_count INTEGER DEFAULT 0,
  inserted_order BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS package_regions (
  package_id BIGINT NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  region_key TEXT NOT NULL REFERENCES regions(region_key) ON DELETE CASCADE,
  PRIMARY KEY (package_id, region_key)
);

CREATE TABLE IF NOT EXISTS package_provinces (
  package_id BIGINT NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  province_key TEXT NOT NULL REFERENCES provinces(province_key) ON DELETE CASCADE,
  PRIMARY KEY (package_id, province_key)
);

CREATE TABLE IF NOT EXISTS region_metrics (
  region_key TEXT PRIMARY KEY REFERENCES regions(region_key) ON DELETE CASCADE,
  total_packages INTEGER NOT NULL DEFAULT 0,
  total_priority_packages INTEGER NOT NULL DEFAULT 0,
  total_flagged_packages INTEGER NOT NULL DEFAULT 0,
  total_potential_waste NUMERIC NOT NULL DEFAULT 0,
  total_budget NUMERIC NOT NULL DEFAULT 0,
  avg_risk_score NUMERIC NOT NULL DEFAULT 0,
  max_risk_score INTEGER NOT NULL DEFAULT 0,
  central_packages INTEGER NOT NULL DEFAULT 0,
  provincial_packages INTEGER NOT NULL DEFAULT 0,
  local_packages INTEGER NOT NULL DEFAULT 0,
  other_packages INTEGER NOT NULL DEFAULT 0,
  central_priority_packages INTEGER NOT NULL DEFAULT 0,
  provincial_priority_packages INTEGER NOT NULL DEFAULT 0,
  local_priority_packages INTEGER NOT NULL DEFAULT 0,
  other_priority_packages INTEGER NOT NULL DEFAULT 0,
  central_potential_waste NUMERIC NOT NULL DEFAULT 0,
  provincial_potential_waste NUMERIC NOT NULL DEFAULT 0,
  local_potential_waste NUMERIC NOT NULL DEFAULT 0,
  other_potential_waste NUMERIC NOT NULL DEFAULT 0,
  central_budget NUMERIC NOT NULL DEFAULT 0,
  provincial_budget NUMERIC NOT NULL DEFAULT 0,
  local_budget NUMERIC NOT NULL DEFAULT 0,
  other_budget NUMERIC NOT NULL DEFAULT 0,
  med_severity_packages INTEGER NOT NULL DEFAULT 0,
  high_severity_packages INTEGER NOT NULL DEFAULT 0,
  absurd_severity_packages INTEGER NOT NULL DEFAULT 0,
  dominant_owner_type TEXT
);

CREATE TABLE IF NOT EXISTS province_metrics (
  province_key TEXT PRIMARY KEY REFERENCES provinces(province_key) ON DELETE CASCADE,
  total_packages INTEGER NOT NULL DEFAULT 0,
  total_priority_packages INTEGER NOT NULL DEFAULT 0,
  total_flagged_packages INTEGER NOT NULL DEFAULT 0,
  total_potential_waste NUMERIC NOT NULL DEFAULT 0,
  total_budget NUMERIC NOT NULL DEFAULT 0,
  avg_risk_score NUMERIC NOT NULL DEFAULT 0,
  max_risk_score INTEGER NOT NULL DEFAULT 0,
  med_severity_packages INTEGER NOT NULL DEFAULT 0,
  high_severity_packages INTEGER NOT NULL DEFAULT 0,
  absurd_severity_packages INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS owner_metrics (
  owner_type TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  total_packages INTEGER NOT NULL DEFAULT 0,
  total_priority_packages INTEGER NOT NULL DEFAULT 0,
  total_flagged_packages INTEGER NOT NULL DEFAULT 0,
  total_potential_waste NUMERIC NOT NULL DEFAULT 0,
  total_budget NUMERIC NOT NULL DEFAULT 0,
  med_severity_packages INTEGER NOT NULL DEFAULT 0,
  high_severity_packages INTEGER NOT NULL DEFAULT 0,
  absurd_severity_packages INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner_type, owner_name)
);

CREATE OR REPLACE VIEW national_summary AS
SELECT
  COUNT(*)::int AS total_packages,
  COALESCE(SUM(CASE WHEN is_priority THEN 1 ELSE 0 END), 0)::int AS total_priority_packages,
  COALESCE(SUM(potential_waste), 0) AS total_potential_waste,
  COALESCE(SUM(budget), 0) AS total_budget,
  COALESCE(SUM(CASE WHEN mapped_region_count = 0 THEN 1 ELSE 0 END), 0)::int AS unmapped_packages,
  COALESCE(SUM(CASE WHEN mapped_region_count > 1 THEN 1 ELSE 0 END), 0)::int AS multi_location_packages
FROM packages;

CREATE INDEX IF NOT EXISTS idx_packages_owner_lookup ON packages(owner_type, owner_name);
CREATE INDEX IF NOT EXISTS idx_packages_severity_priority ON packages(severity, is_priority);
CREATE INDEX IF NOT EXISTS idx_package_regions_region_key ON package_regions(region_key);
CREATE INDEX IF NOT EXISTS idx_package_provinces_province_key ON package_provinces(province_key);
