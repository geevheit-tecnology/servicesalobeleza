-- ==============================================================================
-- Migração Aditiva de Segurança, LGPD e Assinaturas (007 + RLS)
-- Segura para execução em banco existente no Supabase (NÃO apaga dados)
-- ==============================================================================
BEGIN;
SET LOCAL search_path = public;
SELECT pg_advisory_xact_lock(7300411);
ALTER TABLE users
ADD COLUMN IF NOT EXISTS mfa_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE users
ADD COLUMN IF NOT EXISTS mfa_secret_enc text NOT NULL DEFAULT '';
ALTER TABLE users
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;
ALTER TABLE users
ADD COLUMN IF NOT EXISTS terms_version text NOT NULL DEFAULT '';
ALTER TABLE users
ADD COLUMN IF NOT EXISTS privacy_version text NOT NULL DEFAULT '';
ALTER TABLE users
ADD COLUMN IF NOT EXISTS terms_accepted_ip text NOT NULL DEFAULT '';
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false;
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS canceled_at timestamptz;
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS cancellation_reason text NOT NULL DEFAULT '';
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS renewal_notified_at timestamptz;
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS payment_failed_at timestamptz;
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS external_subscription_id text NOT NULL DEFAULT '';
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'paid';
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'manual_pix';
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS refunded_at timestamptz;
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  request_ip text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
CREATE TABLE IF NOT EXISTS consent_records (
  id uuid PRIMARY KEY,
  user_id uuid,
  salon_id uuid,
  consent_type text NOT NULL,
  version text NOT NULL,
  granted boolean NOT NULL DEFAULT true,
  metadata text NOT NULL DEFAULT '{}',
  ip_address text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_consent_records_user_id ON consent_records(user_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_salon_id ON consent_records(salon_id);
CREATE TABLE IF NOT EXISTS refund_requests (
  id uuid PRIMARY KEY,
  protocol text NOT NULL UNIQUE,
  salon_id uuid NOT NULL,
  subscription_id uuid NOT NULL,
  payment_id uuid NOT NULL,
  user_id uuid NOT NULL,
  amount decimal(10, 2) NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_refund_requests_salon_id ON refund_requests(salon_id);
CREATE TABLE IF NOT EXISTS billing_webhook_events (
  id uuid PRIMARY KEY,
  event_id text NOT NULL UNIQUE,
  provider text NOT NULL,
  event_type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);
-- RLS ativo nas novas tabelas (bloqueia acesso direto indevido via PostgREST anon key)
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_webhook_events ENABLE ROW LEVEL SECURITY;
INSERT INTO schema_migrations(version)
VALUES ('007_security_lgpd_compliance.sql') ON CONFLICT (version) DO NOTHING;
COMMIT;