-- Incremental additive migration for Return Radar (Radar de Retorno).
CREATE TABLE IF NOT EXISTS public.return_radar_configs (
  id uuid PRIMARY KEY,
  salon_id uuid NOT NULL UNIQUE,
  default_days integer NOT NULL DEFAULT 30,
  message_template text NOT NULL DEFAULT '',
  auto_send boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.return_radar_dispatches (
  id uuid PRIMARY KEY,
  salon_id uuid NOT NULL,
  client_id uuid NOT NULL,
  service_id uuid,
  channel text NOT NULL DEFAULT 'whatsapp',
  status text NOT NULL DEFAULT 'sent',
  message text NOT NULL DEFAULT '',
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_return_radar_dispatches_salon_id ON public.return_radar_dispatches(salon_id);
CREATE INDEX IF NOT EXISTS idx_return_radar_dispatches_client_id ON public.return_radar_dispatches(client_id);

ALTER TABLE public.return_radar_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_radar_dispatches ENABLE ROW LEVEL SECURITY;
