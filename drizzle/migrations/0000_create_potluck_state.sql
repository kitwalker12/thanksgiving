CREATE TABLE public.potluck_state (
  id text PRIMARY KEY DEFAULT 'main',
  data jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.potluck_state TO service_role;

ALTER TABLE public.potluck_state ENABLE ROW LEVEL SECURITY;
-- No policies: only the app's server (service role) reads and writes, after applying the potluck rules.