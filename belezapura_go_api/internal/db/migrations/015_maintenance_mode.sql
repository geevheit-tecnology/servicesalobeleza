ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS maintenance_mode boolean NOT NULL DEFAULT false;
ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS maintenance_message text NOT NULL DEFAULT 'Estamos realizando uma manutenção programada para melhorar sua experiência. Voltamos em breve!';
ALTER TABLE system_settings ADD COLUMN IF NOT EXISTS maintenance_updated_at timestamptz;
