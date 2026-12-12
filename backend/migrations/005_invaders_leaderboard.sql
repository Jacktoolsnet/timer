-- Separate versioned anonymous formation-shooter boards. No player profiles.
CREATE TABLE jt_invaders_runs (
 id uuid PRIMARY KEY,
 game text NOT NULL,
 mode text NOT NULL,
 track text NOT NULL,
 ruleset text NOT NULL,
 seed bigint NOT NULL CHECK(seed BETWEEN 0 AND 4294967295),
 points integer NOT NULL CHECK(points >= 0),
 wave integer NOT NULL CHECK(wave > 0),
 kills integer NOT NULL CHECK(kills >= 0),
 elapsed_ms integer NOT NULL CHECK(elapsed_ms > 0),
 completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jt_invaders_runs_ranking ON jt_invaders_runs
 (game,mode,track,ruleset,points DESC,wave DESC,kills DESC,completed_at,id);
CREATE INDEX jt_invaders_runs_period ON jt_invaders_runs (game,mode,track,ruleset,completed_at);
CREATE TABLE jt_invaders_tickets (
 token_hash text PRIMARY KEY,
 seed bigint NOT NULL CHECK(seed BETWEEN 0 AND 4294967295),
 game text NOT NULL,
 mode text NOT NULL,
 track text NOT NULL,
 ruleset text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 submitted_run_id uuid REFERENCES jt_invaders_runs(id)
);
CREATE INDEX jt_invaders_tickets_expiry ON jt_invaders_tickets(expires_at);
