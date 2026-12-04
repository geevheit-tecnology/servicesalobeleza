-- Incremental additive migration for vertical differentials (disabled by default) and Shop the Look items.
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS shop_look_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS return_radar_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS flash_fill_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS instagram_ai_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.shop_look_items (
  id uuid PRIMARY KEY,
  salon_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  service_id uuid NOT NULL,
  professional_id uuid,
  display_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_shop_look_items_salon_id ON public.shop_look_items(salon_id);
CREATE INDEX IF NOT EXISTS idx_shop_look_items_service_id ON public.shop_look_items(service_id);

ALTER TABLE public.shop_look_items ENABLE ROW LEVEL SECURITY;
