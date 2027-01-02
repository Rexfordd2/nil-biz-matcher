-- ============================================================================
-- Migration: IRS exempt organizations (nonprofits) for the Atlas
-- ============================================================================
-- Created: 2027-01-02
-- Source: IRS Exempt Organizations Business Master File (EO BMF), which is
-- public information published by the IRS. Loaded by scripts/import-irs-eo-bmf.mjs
-- with the server key. Anyone may read it; nobody can write it from the app.
-- Safe to run more than once.
-- ============================================================================

-- Supabase keeps extensions in their own schema, not public.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.nonprofit_orgs (
  ein text PRIMARY KEY CHECK (ein ~ '^[0-9]{9}$'),
  name text NOT NULL,
  care_of text,
  street text,
  city text,
  state text,
  zip text,
  subsection text,
  foundation text,
  ntee_code text,
  ruling text,
  asset_amount bigint,
  income_amount bigint,
  revenue_amount bigint,
  source_file text,
  imported_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.nonprofit_orgs ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_nonprofit_orgs_state_city ON public.nonprofit_orgs (state, city);
CREATE INDEX IF NOT EXISTS idx_nonprofit_orgs_ntee ON public.nonprofit_orgs (ntee_code);
CREATE INDEX IF NOT EXISTS idx_nonprofit_orgs_name_trgm ON public.nonprofit_orgs USING gin (name extensions.gin_trgm_ops);

-- Public IRS data: readable by everyone, no write policies at all.
DROP POLICY IF EXISTS nonprofit_orgs_read_all ON public.nonprofit_orgs;
CREATE POLICY nonprofit_orgs_read_all ON public.nonprofit_orgs
  FOR SELECT TO anon, authenticated USING (true);
