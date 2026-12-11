CREATE TABLE IF NOT EXISTS ai_assistant_usages (
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (salon_id, month)
);
