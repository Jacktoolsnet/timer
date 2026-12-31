-- One immutable shared definition per Berlin calendar day, created on first read.
CREATE TABLE jt_doku_daily (
 day date PRIMARY KEY,
 difficulty text NOT NULL CHECK(difficulty IN ('easy','medium','hard')),
 seed bigint NOT NULL CHECK(seed BETWEEN 0 AND 4294967295),
 ruleset text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE jt_doku_runs DROP CONSTRAINT jt_doku_runs_mode_check;
ALTER TABLE jt_doku_runs ADD COLUMN challenge_day date REFERENCES jt_doku_daily(day);
ALTER TABLE jt_doku_runs ADD CONSTRAINT jt_doku_runs_mode_day_check CHECK
 ((mode='random' AND challenge_day IS NULL) OR (mode='daily' AND challenge_day IS NOT NULL));
ALTER TABLE jt_doku_tickets ADD COLUMN challenge_day date REFERENCES jt_doku_daily(day);
ALTER TABLE jt_doku_tickets ADD CONSTRAINT jt_doku_tickets_mode_day_check CHECK
 ((mode='random' AND challenge_day IS NULL) OR (mode='daily' AND challenge_day IS NOT NULL));
CREATE INDEX jt_doku_runs_daily_ranking ON jt_doku_runs
 (challenge_day,track,ruleset,tier,elapsed_ms,hints,checks,completed_at,id) WHERE mode='daily';
