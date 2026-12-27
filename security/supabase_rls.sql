-- ==============================================================================
-- BWAN CLUB — Supabase / PostgreSQL Row Level Security (RLS) Policies
-- Apply in Supabase SQL Editor if migrating persistence from Redis/JSON to Postgres.
-- ==============================================================================

-- 1. Club Member Registrations (Student PII — STRICTLY PRIVATE)
CREATE TABLE IF NOT EXISTS public.club_registrations (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  grade_class TEXT NOT NULL,
  division TEXT NOT NULL,
  motivation TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.club_registrations ENABLE ROW LEVEL SECURITY;

-- Deny all anon/authenticated reads & writes; only backend `service_role` bypasses RLS
REVOKE ALL ON TABLE public.club_registrations FROM anon, authenticated;

-- 2. Verified PayOS Donations (Server-Written Only, Sanitized Public Read)
CREATE TABLE IF NOT EXISTS public.verified_donations (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  payment_link_id TEXT UNIQUE NOT NULL,
  donor_name TEXT NOT NULL,
  affiliation TEXT NOT NULL DEFAULT 'Nhà hảo tâm BWAN CLUB',
  amount_vnd BIGINT NOT NULL CHECK (amount_vnd > 0),
  message TEXT NOT NULL DEFAULT '',
  receipt_code TEXT NOT NULL,
  wish_locked BOOLEAN NOT NULL DEFAULT FALSE,
  wish_attached_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.verified_donations ENABLE ROW LEVEL SECURITY;

-- Block direct writes from anon/authenticated browsers completely
REVOKE INSERT, UPDATE, DELETE ON TABLE public.verified_donations FROM anon, authenticated;

-- Allow public SELECT only on sanitized public columns via a dedicated View
CREATE OR REPLACE VIEW public.public_top_donate_view AS
SELECT
  id,
  donor_name,
  affiliation,
  amount_vnd,
  message,
  receipt_code,
  created_at
FROM public.verified_donations
WHERE amount_vnd > 0
ORDER BY created_at DESC;

GRANT SELECT ON public.public_top_donate_view TO anon, authenticated;
