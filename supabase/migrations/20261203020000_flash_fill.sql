-- Incremental additive migration for Flash Fill (Preenchimento Relâmpago).
CREATE TABLE IF NOT EXISTS public.waitlist_entries (
  id uuid PRIMARY KEY,
  salon_id uuid NOT NULL,
  service_id uuid,
  professional_id uuid,
  client_name text NOT NULL,
  client_phone text NOT NULL,
  preferred_date text NOT NULL DEFAULT '',
  preferred_period text NOT NULL DEFAULT 'qualquer',
  status text NOT NULL DEFAULT 'waiting',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_waitlist_entries_salon_id ON waitlist_entries(salon_id);

CREATE TABLE IF NOT EXISTS public.flash_fill_offers (
  id uuid PRIMARY KEY,
  salon_id uuid NOT NULL,
  appointment_id uuid,
  service_id uuid NOT NULL,
  professional_id uuid NOT NULL,
  slot_date timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  discount_percent integer NOT NULL DEFAULT 0,
  token text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'open',
  held_by_phone text NOT NULL DEFAULT '',
  held_until timestamptz,
  claimed_appointment_id uuid,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_flash_fill_offers_salon_id ON flash_fill_offers(salon_id);

ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flash_fill_offers ENABLE ROW LEVEL SECURITY;
