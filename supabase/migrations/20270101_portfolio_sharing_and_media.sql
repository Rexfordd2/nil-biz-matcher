-- ============================================================================
-- Migration: portfolio share links, contact requests and cloud media
-- ============================================================================
-- Created: 2027-01-01
-- Purpose:
--   1) portfolio_shares: one share link per athlete. The row holds a copy of the
--      public portfolio page (only fields that may appear in public). Only the
--      owner can read or change it directly; the public page is served by
--      /api/portfolio/share, which reads with the server key and checks revoked_at.
--   2) portfolio_contact_requests: messages from recruiters, coaches and brands
--      sent from a shared page. Inserted only by the server route; the owner can
--      read, mark read and delete their own.
--   3) Storage bucket portfolio-media (private). Each athlete writes only inside
--      a folder named for their user id. The public page gets short-lived signed
--      links from the server route; nothing in the bucket is public.
-- Safe to run more than once.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.portfolio_shares (
  slug text PRIMARY KEY CHECK (slug ~ '^[A-Za-z0-9]{10,24}$'),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  model jsonb NOT NULL CHECK (jsonb_typeof(model) = 'object'),
  minors_mode boolean NOT NULL DEFAULT false,
  guardian_approved_by text CHECK (guardian_approved_by IS NULL OR char_length(guardian_approved_by) BETWEEN 2 AND 120),
  guardian_approved_at timestamptz,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  -- A minor's page can be shared only after a parent or guardian approves it.
  CONSTRAINT portfolio_shares_minor_needs_guardian CHECK (NOT minors_mode OR guardian_approved_by IS NOT NULL),
  -- Keeps the public response under the hosting limit.
  CONSTRAINT portfolio_shares_model_size CHECK (pg_column_size(model) < 3500000)
);

ALTER TABLE public.portfolio_shares ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_portfolio_shares_updated_at ON public.portfolio_shares;
CREATE TRIGGER trg_portfolio_shares_updated_at
  BEFORE UPDATE ON public.portfolio_shares
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS portfolio_shares_select_own ON public.portfolio_shares;
CREATE POLICY portfolio_shares_select_own ON public.portfolio_shares
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS portfolio_shares_insert_own ON public.portfolio_shares;
CREATE POLICY portfolio_shares_insert_own ON public.portfolio_shares
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS portfolio_shares_update_own ON public.portfolio_shares;
CREATE POLICY portfolio_shares_update_own ON public.portfolio_shares
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS portfolio_shares_delete_own ON public.portfolio_shares;
CREATE POLICY portfolio_shares_delete_own ON public.portfolio_shares
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.portfolio_contact_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text NOT NULL,
  sender_name text NOT NULL CHECK (char_length(sender_name) BETWEEN 2 AND 120),
  sender_role text NOT NULL CHECK (sender_role IN ('college_coach', 'recruiter', 'brand', 'local_business', 'agency', 'nonprofit', 'media', 'other')),
  organization text CHECK (organization IS NULL OR char_length(organization) <= 160),
  sender_email text NOT NULL CHECK (sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND char_length(sender_email) <= 200),
  message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

ALTER TABLE public.portfolio_contact_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_portfolio_contact_requests_user_id ON public.portfolio_contact_requests (user_id, created_at DESC);

DROP POLICY IF EXISTS portfolio_contact_requests_select_own ON public.portfolio_contact_requests;
CREATE POLICY portfolio_contact_requests_select_own ON public.portfolio_contact_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS portfolio_contact_requests_update_own ON public.portfolio_contact_requests;
CREATE POLICY portfolio_contact_requests_update_own ON public.portfolio_contact_requests
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS portfolio_contact_requests_delete_own ON public.portfolio_contact_requests;
CREATE POLICY portfolio_contact_requests_delete_own ON public.portfolio_contact_requests
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
-- No insert policy: only the server route adds requests, after its own checks.

-- Storage: private bucket, 50 MB per file (the Supabase free plan limit).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media', 'portfolio-media', false, 52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS portfolio_media_select_own ON storage.objects;
CREATE POLICY portfolio_media_select_own ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS portfolio_media_insert_own ON storage.objects;
CREATE POLICY portfolio_media_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS portfolio_media_update_own ON storage.objects;
CREATE POLICY portfolio_media_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS portfolio_media_delete_own ON storage.objects;
CREATE POLICY portfolio_media_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = auth.uid()::text);
