-- Anonymous, replay-validated maths duels. No names, ages or learning profiles.
CREATE TABLE jt_calcu_runs (
 id uuid PRIMARY KEY,
 difficulty text NOT NULL CHECK(difficulty IN ('easy','medium','hard')),
 ruleset text NOT NULL,
 correct integer NOT NULL CHECK(correct BETWEEN 0 AND 10),
 response_ms integer NOT NULL CHECK(response_ms BETWEEN 10 AND 200000),
 completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jt_calcu_ranking ON jt_calcu_runs(ruleset,difficulty,correct DESC,response_ms,completed_at,id);
CREATE INDEX jt_calcu_period ON jt_calcu_runs(completed_at);
CREATE TABLE jt_calcu_tickets (
 token_hash text PRIMARY KEY,
 seed bigint NOT NULL CHECK(seed BETWEEN 0 AND 4294967295),
 difficulty text NOT NULL CHECK(difficulty IN ('easy','medium','hard')),
 ruleset text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 submitted_run_id uuid REFERENCES jt_calcu_runs(id)
);
CREATE INDEX jt_calcu_expiry ON jt_calcu_tickets(expires_at);
