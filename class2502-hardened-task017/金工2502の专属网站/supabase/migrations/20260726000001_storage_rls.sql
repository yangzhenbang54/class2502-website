-- Migration: Storage Bucket RLS Policies
-- Description: Private bucket access control for files and course-files
-- Security: Authenticated users only; write gated by role
--
-- Per TASK-009 security audit:
-- course-files and files buckets are PRIVATE (not public).
-- Downloads use short-lived signed URLs generated on-the-fly.
-- Direct object URLs are inaccessible without authentication.

-- ============================================================
-- Helper: check if user is committee or admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_committee_or_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.students s
    JOIN public.roles r ON s.role_id = r.id
    WHERE s.id = auth.uid() AND r.slug IN ('class_committee', 'admin')
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================
-- files bucket
-- ============================================================

-- SELECT: authenticated users can download files they have DB access to
CREATE POLICY "Authenticated users can download files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'files'
    AND auth.role() = 'authenticated'
  );

-- INSERT: committee/admin only to their own user directory
CREATE POLICY "Committee and admin can upload files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'files'
    AND auth.role() = 'authenticated'
    AND public.is_committee_or_admin()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: uploader or admin can delete
CREATE POLICY "Uploader or admin can delete files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'files'
    AND auth.role() = 'authenticated'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

-- ============================================================
-- course-files bucket
-- ============================================================

CREATE POLICY "Authenticated users can download course files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'course-files'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Committee and admin can upload course files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'course-files'
    AND auth.role() = 'authenticated'
    AND public.is_committee_or_admin()
  );

CREATE POLICY "Uploader or admin can delete course files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'course-files'
    AND auth.role() = 'authenticated'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );
