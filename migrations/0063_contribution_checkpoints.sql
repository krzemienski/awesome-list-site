CREATE TABLE IF NOT EXISTS contribution_checkpoints (
  key text PRIMARY KEY,
  payload text NOT NULL,
  expires timestamptz NOT NULL
);
