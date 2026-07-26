-- Migration: Atomic download counter + photo_count maintenance RPC
-- Security: SECURITY INVOKER

-- ============================================================
-- record_resource_download: atomic download_count increment
-- SECURITY DEFINER required because students lack UPDATE on resources
-- but should be able to increment download_count.
-- Strictly limited: only increments count, cannot modify other fields.
-- ============================================================
CREATE OR REPLACE FUNCTION public.record_resource_download(p_resource_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_resource record;
BEGIN
  -- Re-authenticate: caller must have a valid session
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, deleted_at INTO v_resource FROM public.resources WHERE id = p_resource_id;
  IF NOT FOUND OR v_resource.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Resource not found';
  END IF;

  -- Only allowed operation: atomic increment
  UPDATE public.resources SET download_count = download_count + 1 WHERE id = p_resource_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_resource_download(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_resource_download(uuid) TO authenticated;

-- ============================================================
-- maintain_album_photo_count: atomic photo_count + cover recalculation
-- ============================================================
CREATE OR REPLACE FUNCTION public.maintain_album_photo_count(p_album_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = 'public'
AS $$
DECLARE
  v_count int;
  v_cover text;
BEGIN
  SELECT count(*) INTO v_count FROM public.photos WHERE album_id = p_album_id;
  SELECT url INTO v_cover FROM public.photos WHERE album_id = p_album_id ORDER BY sort_order ASC, created_at ASC LIMIT 1;

  UPDATE public.albums
  SET photo_count = GREATEST(v_count, 0),
      cover_photo_url = COALESCE(v_cover, cover_photo_url)
  WHERE id = p_album_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.maintain_album_photo_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.maintain_album_photo_count(uuid) TO authenticated;
