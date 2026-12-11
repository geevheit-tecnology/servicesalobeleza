ALTER TABLE salons ADD COLUMN IF NOT EXISTS extra_professionals INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS extra_user_price DECIMAL(10,2) NOT NULL DEFAULT 29.90;
ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS admin_whatsapp TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS addon_requests (
  id UUID PRIMARY KEY,
  salon_id UUID REFERENCES salons(id) ON DELETE SET NULL,
  addon_type TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  client_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  contact TEXT NOT NULL,
  current_plan TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  applied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_addon_requests_status ON addon_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_addon_requests_salon ON addon_requests(salon_id, created_at DESC);
