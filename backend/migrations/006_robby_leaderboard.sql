-- Anonymous, independently versioned per-level puzzle results.
CREATE TABLE jt_robby_runs (
 id uuid PRIMARY KEY,
 game text NOT NULL,
 mode text NOT NULL,
 track text NOT NULL,
 ruleset text NOT NULL,
 points integer NOT NULL CHECK(points >= 800),
 steps integer NOT NULL CHECK(steps > 0),
 elapsed_ms integer NOT NULL CHECK(elapsed_ms > 0),
 completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jt_robby_runs_ranking ON jt_robby_runs
 (game,mode,track,ruleset,points DESC,steps,elapsed_ms,completed_at,id);
CREATE INDEX jt_robby_runs_period ON jt_robby_runs(game,mode,track,ruleset,completed_at);
CREATE TABLE jt_robby_tickets (
 token_hash text PRIMARY KEY,
 game text NOT NULL,
 mode text NOT NULL,
 track text NOT NULL,
 ruleset text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 submitted_run_id uuid REFERENCES jt_robby_runs(id)
);
CREATE INDEX jt_robby_tickets_expiry ON jt_robby_tickets(expires_at);
