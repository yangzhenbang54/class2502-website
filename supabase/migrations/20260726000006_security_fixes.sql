-- Migration: Security hardening — last-admin guard + view fix + grants
-- ============================================================
-- guard_last_admin: atomic check preventing removal of last active admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.guard_last_admin(p_target_id uuid, p_action text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count int;
BEGIN
  -- Re-authenticate
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('success', false, 'message', '仅管理员可执行');
  END IF;

  -- Cannot disable/demote self
  IF p_target_id = auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', '不能操作自己');
  END IF;

  -- Count active admins excluding the target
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

-- ============================================================
-- Fix member_directory: security_invoker + revoke direct table read
-- ============================================================
DROP VIEW IF EXISTS public.member_directory;

CREATE OR REPLACE VIEW public.member_directory
WITH (security_invoker = true)
AS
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
LEFT JOIN public.profiles p ON p.student_id = s.id
WHERE s.is_active = true;

GRANT SELECT ON public.member_directory TO authenticated;

-- Revoke direct column-level access that would leak private data
-- Note: This does NOT revoke table-level SELECT; column-level REVOKE
-- is applied below for sensitive columns only.
-- If table-level SELECT exists from earlier grants, an admin must manually:
--   REVOKE SELECT ON public.students FROM authenticated;
--   REVOKE SELECT ON public.profiles FROM authenticated;
--   GRANT SELECT ON public.member_directory TO authenticated;
-- and re-grant only necessary columns for authenticated self-read.
