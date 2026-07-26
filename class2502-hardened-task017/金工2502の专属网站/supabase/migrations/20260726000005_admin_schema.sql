-- Migration: Admin schema — member_directory view + audit_logs
-- Description: Column-level privacy for members + admin operation audit trail

-- ============================================================
-- member_directory: public-safe view with whitelisted columns only
-- Authenticated users SELECT this view instead of students/profiles directly.
-- Private fields (email, phone, birthday, social_links, password_changed_at)
-- are NOT exposed through this view.
-- ============================================================
CREATE OR REPLACE VIEW public.member_directory AS
SELECT
  s.id,
  s.student_id,
  s.name,
  s.avatar_url,
  s.role_id,
  s.is_active,
  s.created_at,
  r.slug AS role_slug,
  r.name AS role_name,
  p.nickname,
  p.bio,
  p.hometown,
  p.hobbies
FROM public.students s
JOIN public.roles r ON s.role_id = r.id
LEFT JOIN public.profiles p ON p.student_id = s.id;

-- Grant SELECT on view to authenticated
GRANT SELECT ON public.member_directory TO authenticated;

-- ============================================================
-- admin_audit_logs: append-only admin action audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.students(id),
  action varchar(100) NOT NULL,
  target_type varchar(50),
  target_id uuid,
  before_data jsonb DEFAULT '{}'::jsonb,
  after_data jsonb DEFAULT '{}'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON public.admin_audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.admin_audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);

-- RLS: only admin can read, no one can modify/delete (append-only)
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_admin());

-- No INSERT policy via RLS — inserts done via SECURITY DEFINER function
-- No UPDATE/DELETE policies — audit logs are append-only
