-- Incremental additive migration for Marketplace directory (/buscar) with geolocation.
-- Controlled per salon by SuperAdmin (marketplace_listed defaults to false).

ALTER TABLE salons ADD COLUMN IF NOT EXISTS marketplace_listed boolean NOT NULL DEFAULT false;
ALTER TABLE salons ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE salons ADD COLUMN IF NOT EXISTS longitude double precision;
CREATE INDEX IF NOT EXISTS idx_salons_marketplace_listed ON salons(marketplace_listed) WHERE marketplace_listed = true;
