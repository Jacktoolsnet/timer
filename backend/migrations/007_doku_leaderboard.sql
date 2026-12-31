-- Anonymous Sudoku results. Difficulty and ruleset remain isolated.
CREATE TABLE jt_doku_runs (
 id uuid PRIMARY KEY,
 game text NOT NULL CHECK(game='jackdoku'),
 mode text NOT NULL CHECK(mode='random'),
 track text NOT NULL CHECK(track IN ('easy','medium','hard')),
 ruleset text NOT NULL,
 elapsed_ms integer NOT NULL CHECK(elapsed_ms BETWEEN 1000 AND 86400000),
 checks integer NOT NULL CHECK(checks BETWEEN 0 AND 100000),
 hints integer NOT NULL CHECK(hints BETWEEN 0 AND 100000),
 tier integer GENERATED ALWAYS AS (CASE WHEN hints>0 THEN 2 WHEN checks>0 THEN 1 ELSE 0 END) STORED,
 completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jt_doku_runs_ranking ON jt_doku_runs(game,mode,track,ruleset,tier,elapsed_ms,hints,checks,completed_at,id);
CREATE INDEX jt_doku_runs_period ON jt_doku_runs(game,mode,track,ruleset,completed_at);
CREATE TABLE jt_doku_tickets (
 token_hash text PRIMARY KEY,
 game text NOT NULL,
 mode text NOT NULL,
 track text NOT NULL,
 ruleset text NOT NULL,
 seed bigint NOT NULL CHECK(seed BETWEEN 0 AND 4294967295),
 started_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days',
 submitted_run_id uuid REFERENCES jt_doku_runs(id)
);
CREATE INDEX jt_doku_tickets_expiry ON jt_doku_tickets(expires_at);
