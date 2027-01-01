-- Durable current state only; no per-run history and no visitor data.
CREATE TABLE jt_indexnow_sites (
 host text PRIMARY KEY,
 acknowledged jsonb,
 latest jsonb NOT NULL DEFAULT '{}'::jsonb,
 last_notified_at timestamptz,
 retry_after timestamptz
);
CREATE TABLE jt_indexnow_monitor (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 owner uuid,
 lock_until timestamptz,
 last_started_at timestamptz,
 last_finished_at timestamptz,
 reason text,
 last_error text
);
INSERT INTO jt_indexnow_monitor(id) VALUES(true);
