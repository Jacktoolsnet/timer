-- Bound the first step of the public, cross-board activity feed to ten rows.
CREATE INDEX jt_racer_runs_recent ON jt_racer_runs(game,completed_at DESC,id DESC);
CREATE INDEX jt_invaders_runs_recent ON jt_invaders_runs(game,completed_at DESC,id DESC);
CREATE INDEX jt_robby_runs_recent ON jt_robby_runs(game,completed_at DESC,id DESC);
CREATE INDEX jt_doku_runs_recent ON jt_doku_runs(game,completed_at DESC,id DESC);
