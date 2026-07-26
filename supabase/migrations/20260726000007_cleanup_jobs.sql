-- Migration: Cleanup jobs table for orphaned objects
-- Description: Tracks cleanup tasks for storage objects, failed uploads, compensation
CREATE TABLE IF NOT EXISTS public.cleanup_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type varchar(50) NOT NULL,
  target_id uuid,
  storage_bucket varchar(100),
  storage_path text,
  error_message text,
  attempts int NOT NULL DEFAULT 0,
  max_attempts int NOT NULL DEFAULT 5,
  status varchar(20) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cleanup_jobs_status ON public.cleanup_jobs(status);
CREATE INDEX IF NOT EXISTS idx_cleanup_jobs_type ON public.cleanup_jobs(target_type);

ALTER TABLE public.cleanup_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view cleanup jobs" ON public.cleanup_jobs FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert cleanup jobs" ON public.cleanup_jobs FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update cleanup jobs" ON public.cleanup_jobs FOR UPDATE USING (public.is_admin());

-- Fix guard_last_admin: use advisory lock for reliable exclusion
CREATE OR REPLACE FUNCTION public.guard_last_admin(p_target_id uuid, p_action text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count int;
  v_locked boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('success', false, 'message', '仅管理员可执行');
  END IF;

  IF p_target_id = auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', '不能操作自己');
  END IF;

  -- Acquire transaction-level advisory lock on a fixed key (hashed from 'guard_last_admin')
  PERFORM pg_advisory_xact_lock(hashtext('guard_last_admin'));

  -- Count active admins excluding target
  SELECT count(*) INTO v_count
  FROM public.students s
  JOIN public.roles r ON s.role_id = r.id
  WHERE r.slug = 'admin' AND s.is_active = true AND s.id <> p_target_id;

  IF v_count < 1 THEN
    RETURN jsonb_build_object('success', false, 'message', '不能移除最后一个活跃管理员');
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.guard_last_admin(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_last_admin(uuid, text) TO authenticated;
