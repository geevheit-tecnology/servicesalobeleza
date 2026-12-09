-- Persistent brute-force lockout tracking for serverless environments.
CREATE TABLE IF NOT EXISTS login_attempts (
  attempt_key text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_attempt timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_last_attempt ON login_attempts(last_attempt);
