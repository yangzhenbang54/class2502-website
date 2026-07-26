-- Migration: Activity registration RPC functions
-- Description: Atomic join/leave with concurrency protection (FOR UPDATE)
-- Security: SECURITY INVOKER, relies on existing RLS

-- ============================================================
-- join_activity: Atomically register a student for an activity
-- ============================================================
CREATE OR REPLACE FUNCTION public.join_activity(p_activity_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = 'public'
AS $$
DECLARE
  v_student_id uuid;
  v_activity record;
  v_existing record;
  v_current_count int;
BEGIN
  -- Get current student ID from auth
  SELECT id INTO v_student_id FROM public.students WHERE id = auth.uid();
  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'AUTH_REQUIRED', 'message', '请先登录');
  END IF;

  -- Lock activity row to prevent race conditions
  SELECT * INTO v_activity
  FROM public.activities
  WHERE id = p_activity_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'NOT_FOUND', 'message', '活动不存在');
  END IF;

  -- Validate activity state
  IF v_activity.deleted_at IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'NOT_FOUND', 'message', '活动不存在');
  END IF;

  IF v_activity.status NOT IN ('open', 'ongoing') THEN
    RETURN jsonb_build_object('success', false, 'error', 'ACTIVITY_NOT_OPEN', 'message', '该活动暂未开放报名');
  END IF;

  IF v_activity.start_time <= now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'ACTIVITY_NOT_OPEN', 'message', '活动已开始，无法报名');
  END IF;

  -- Check for duplicate registration
  SELECT * INTO v_existing
  FROM public.activity_members
  WHERE activity_id = p_activity_id AND student_id = v_student_id;

  IF FOUND THEN
    IF v_existing.status = 'cancelled' THEN
      -- Re-activate cancelled registration
      UPDATE public.activity_members
      SET status = 'registered', registered_at = now()
      WHERE id = v_existing.id;
      RETURN jsonb_build_object('success', true, 'data', jsonb_build_object('id', v_existing.id, 'rejoined', true));
    ELSE
      RETURN jsonb_build_object('success', false, 'error', 'ALREADY_REGISTERED', 'message', '您已报名该活动');
    END IF;
  END IF;

  -- Check capacity
  IF v_activity.max_participants IS NOT NULL THEN
    SELECT count(*) INTO v_current_count
    FROM public.activity_members
    WHERE activity_id = p_activity_id AND status IN ('registered', 'attended');

    IF v_current_count >= v_activity.max_participants THEN
      RETURN jsonb_build_object('success', false, 'error', 'ACTIVITY_FULL', 'message', '报名人数已满');
    END IF;
  END IF;

  -- Insert registration
  INSERT INTO public.activity_members (activity_id, student_id, status)
  VALUES (p_activity_id, v_student_id, 'registered')
  RETURNING id INTO v_existing.id;

  RETURN jsonb_build_object('success', true, 'data', jsonb_build_object('id', v_existing.id));
END;
$$;

-- ============================================================
-- leave_activity: Cancel own registration
-- ============================================================
CREATE OR REPLACE FUNCTION public.leave_activity(p_activity_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = 'public'
AS $$
DECLARE
  v_student_id uuid;
  v_member record;
BEGIN
  SELECT id INTO v_student_id FROM public.students WHERE id = auth.uid();
  IF v_student_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'AUTH_REQUIRED', 'message', '请先登录');
  END IF;

  SELECT * INTO v_member
  FROM public.activity_members
  WHERE activity_id = p_activity_id AND student_id = v_student_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'NOT_FOUND', 'message', '未找到报名记录');
  END IF;

  IF v_member.status = 'cancelled' THEN
    RETURN jsonb_build_object('success', false, 'error', 'ALREADY_REGISTERED', 'message', '报名已取消');
  END IF;

  UPDATE public.activity_members
  SET status = 'cancelled'
  WHERE id = v_member.id;

  RETURN jsonb_build_object('success', true, 'data', jsonb_build_object('id', v_member.id));
END;
$$;

-- Restrict execution to authenticated users only
REVOKE EXECUTE ON FUNCTION public.join_activity(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.leave_activity(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_activity(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_activity(uuid) TO authenticated;
