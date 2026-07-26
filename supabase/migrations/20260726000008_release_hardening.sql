-- Release hardening
-- Fixes student-id consistency, account privacy, active-user enforcement,
-- storage bucket provisioning, and direct Data API grants.

-- ============================================================
-- 1. Student ID consistency and auth trigger hardening
-- ============================================================
ALTER TABLE public.students
  DROP CONSTRAINT IF EXISTS chk_student_id_format;

ALTER TABLE public.students
  ADD CONSTRAINT chk_student_id_format
  CHECK (student_id ~ '^[0-9]{10}$') NOT VALID;

-- Existing development rows must be corrected before this migration can finish.
ALTER TABLE public.students
  VALIDATE CONSTRAINT chk_student_id_format;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_student_id text;
  v_name text;
  v_role_id uuid;
BEGIN
  v_student_id := NEW.raw_user_meta_data->>'student_id';
  v_name := NULLIF(btrim(NEW.raw_user_meta_data->>'name'), '');

  IF v_student_id IS NULL OR v_student_id !~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'user_metadata.student_id must be exactly 10 digits';
  END IF;

  SELECT id INTO v_role_id
  FROM public.roles
  WHERE slug = 'student'
  LIMIT 1;

  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'student role is not configured';
  END IF;

  INSERT INTO public.students (id, student_id, name, email, role_id)
  VALUES (
    NEW.id,
    v_student_id,
    COALESCE(v_name, v_student_id),
    COALESCE(NEW.email, v_student_id || '@class2502.invalid'),
    v_role_id
  );

  INSERT INTO public.profiles (student_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$;

-- ============================================================
-- 2. Role helpers: active accounts only and fixed search_path
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS varchar(50)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.slug
  FROM public.students s
  JOIN public.roles r ON r.id = s.role_id
  WHERE s.id = auth.uid()
    AND s.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.id = auth.uid()
      AND s.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_committee_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.get_user_role() IN ('class_committee', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.get_user_role() = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.get_own_role_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.role_id
  FROM public.students s
  WHERE s.id = auth.uid()
    AND s.is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_user_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_committee_or_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_own_role_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_committee_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_own_role_id() TO authenticated;

-- ============================================================
-- 3. Private account tables + public-safe authenticated directory
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view students" ON public.students;
DROP POLICY IF EXISTS "Users can view own student record" ON public.students;
CREATE POLICY "Users can view own student record"
  ON public.students FOR SELECT
  USING (
    (id = auth.uid() AND is_active = true)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Students can update own record" ON public.students;
CREATE POLICY "Students can update own record"
  ON public.students FOR UPDATE
  USING (id = auth.uid() AND is_active = true)
  WITH CHECK (
    id = auth.uid()
    AND is_active = true
    AND role_id = public.get_own_role_id()
  );

DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (
    (student_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Students can update own profile" ON public.profiles;
CREATE POLICY "Students can update own profile"
  ON public.profiles FOR UPDATE
  USING (student_id = auth.uid() AND public.is_active_user())
  WITH CHECK (student_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "Students can insert own profile" ON public.profiles;
CREATE POLICY "Students can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (student_id = auth.uid() AND public.is_active_user());

DROP VIEW IF EXISTS public.member_directory;
CREATE VIEW public.member_directory
WITH (security_barrier = true)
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
JOIN public.roles r ON r.id = s.role_id
LEFT JOIN public.profiles p ON p.student_id = s.id
WHERE auth.uid() IS NOT NULL
  AND s.is_active = true;

REVOKE ALL ON public.member_directory FROM PUBLIC, anon;
GRANT SELECT ON public.member_directory TO authenticated;

-- ============================================================
-- 4. Content visibility hardening
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view roles" ON public.roles;
CREATE POLICY "Authenticated users can view roles"
  ON public.roles FOR SELECT
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Anyone can view courses" ON public.courses;
CREATE POLICY "Authenticated users can view active courses"
  ON public.courses FOR SELECT
  USING (
    public.is_active_user()
    AND (deleted_at IS NULL OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view course files" ON public.course_files;
CREATE POLICY "Authenticated users can view active course files"
  ON public.course_files FOR SELECT
  USING (
    public.is_active_user()
    AND (deleted_at IS NULL OR public.is_admin())
  );

DROP POLICY IF EXISTS "Uploader or admin can delete course files" ON public.course_files;
CREATE POLICY "Uploader or admin can delete course files"
  ON public.course_files FOR DELETE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view published notices" ON public.notices;
CREATE POLICY "Authenticated users can view notices"
  ON public.notices FOR SELECT
  USING (
    public.is_active_user()
    AND (
      (is_published = true AND deleted_at IS NULL)
      OR public.is_committee_or_admin()
    )
  );

DROP POLICY IF EXISTS "Author or admin can update notices" ON public.notices;
CREATE POLICY "Author or admin can update notices"
  ON public.notices FOR UPDATE
  USING (
    public.is_active_user()
    AND (author_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Author or admin can delete notices" ON public.notices;
CREATE POLICY "Author or admin can delete notices"
  ON public.notices FOR DELETE
  USING (
    public.is_active_user()
    AND (author_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view resources" ON public.resources;
CREATE POLICY "Authenticated users can view active resources"
  ON public.resources FOR SELECT
  USING (
    public.is_active_user()
    AND (deleted_at IS NULL OR public.is_admin())
  );

DROP POLICY IF EXISTS "Uploader or admin can update resources" ON public.resources;
CREATE POLICY "Uploader or admin can update resources"
  ON public.resources FOR UPDATE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Uploader or admin can delete resources" ON public.resources;
CREATE POLICY "Uploader or admin can delete resources"
  ON public.resources FOR DELETE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view activities" ON public.activities;
CREATE POLICY "Authenticated users can view activities"
  ON public.activities FOR SELECT
  USING (
    public.is_active_user()
    AND (
      (deleted_at IS NULL AND status <> 'draft')
      OR public.is_committee_or_admin()
    )
  );

DROP POLICY IF EXISTS "Organizer or admin can update activities" ON public.activities;
CREATE POLICY "Organizer or admin can update activities"
  ON public.activities FOR UPDATE
  USING (
    public.is_active_user()
    AND (organizer_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Organizer or admin can delete activities" ON public.activities;
CREATE POLICY "Organizer or admin can delete activities"
  ON public.activities FOR DELETE
  USING (
    public.is_active_user()
    AND (organizer_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view activity members" ON public.activity_members;
CREATE POLICY "Authenticated users can view activity members"
  ON public.activity_members FOR SELECT
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Students can register themselves" ON public.activity_members;
CREATE POLICY "Students can register themselves"
  ON public.activity_members FOR INSERT
  WITH CHECK (student_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "Students can cancel own registration" ON public.activity_members;
CREATE POLICY "Students can cancel own registration"
  ON public.activity_members FOR DELETE
  USING (student_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "Anyone can view albums" ON public.albums;
CREATE POLICY "Authenticated users can view albums"
  ON public.albums FOR SELECT
  USING (
    public.is_active_user()
    AND (
      (is_published = true AND deleted_at IS NULL)
      OR public.is_committee_or_admin()
    )
  );

DROP POLICY IF EXISTS "Creator or admin can update albums" ON public.albums;
CREATE POLICY "Creator or admin can update albums"
  ON public.albums FOR UPDATE
  USING (
    public.is_active_user()
    AND (created_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Creator or admin can delete albums" ON public.albums;
CREATE POLICY "Creator or admin can delete albums"
  ON public.albums FOR DELETE
  USING (
    public.is_active_user()
    AND (created_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view photos" ON public.photos;
CREATE POLICY "Authenticated users can view permitted photos"
  ON public.photos FOR SELECT
  USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1
      FROM public.albums a
      WHERE a.id = photos.album_id
        AND (
          (a.is_published = true AND a.deleted_at IS NULL)
          OR public.is_committee_or_admin()
        )
    )
  );

DROP POLICY IF EXISTS "Committee and admin can upload photos" ON public.photos;
CREATE POLICY "Album creator or admin can upload photos"
  ON public.photos FOR INSERT
  WITH CHECK (
    public.is_committee_or_admin()
    AND uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.albums a
      WHERE a.id = photos.album_id
        AND a.deleted_at IS NULL
        AND (a.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Uploader or admin can delete photos" ON public.photos;
CREATE POLICY "Uploader or admin can delete photos"
  ON public.photos FOR DELETE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Anyone can view files" ON public.files;
CREATE POLICY "Authenticated users can view active files"
  ON public.files FOR SELECT
  USING (
    public.is_active_user()
    AND (deleted_at IS NULL OR public.is_admin())
  );

DROP POLICY IF EXISTS "Uploader or admin can update files" ON public.files;
CREATE POLICY "Uploader or admin can update files"
  ON public.files FOR UPDATE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Uploader or admin can delete files" ON public.files;
CREATE POLICY "Uploader or admin can delete files"
  ON public.files FOR DELETE
  USING (
    public.is_active_user()
    AND (uploaded_by = auth.uid() OR public.is_admin())
  );

-- ============================================================
-- 5. Explicit Data API grants (new cloud projects do not auto-expose)
-- ============================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT ON
  public.roles,
  public.students,
  public.profiles,
  public.courses,
  public.course_files,
  public.notices,
  public.resources,
  public.activities,
  public.activity_members,
  public.albums,
  public.photos,
  public.files,
  public.admin_audit_logs,
  public.cleanup_jobs
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON
  public.courses,
  public.course_files,
  public.notices,
  public.resources,
  public.activities,
  public.activity_members,
  public.albums,
  public.photos,
  public.files
TO authenticated;

GRANT UPDATE (
  last_sign_in_at,
  password_changed_at
) ON public.students TO authenticated;

GRANT UPDATE (
  nickname,
  bio,
  phone,
  birthday,
  hometown,
  hobbies,
  social_links
) ON public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.cleanup_jobs TO authenticated;

-- ============================================================
-- 6. Provision private Storage buckets and tighten photo access
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('files', 'files', false, 52428800),
  ('course-files', 'course-files', false, 52428800),
  ('photos', 'photos', false, 6291456)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit;

DROP POLICY IF EXISTS "Authenticated users can download files" ON storage.objects;
CREATE POLICY "Authenticated users can download files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'files'
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "Authenticated users can download course files" ON storage.objects;
CREATE POLICY "Authenticated users can download course files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'course-files'
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "Authenticated users can view photos" ON storage.objects;
CREATE POLICY "Authenticated users can view permitted photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'photos'
    AND public.is_active_user()
    AND EXISTS (
      SELECT 1
      FROM public.albums a
      WHERE a.id::text = (storage.foldername(name))[2]
        AND (
          (a.is_published = true AND a.deleted_at IS NULL)
          OR public.is_committee_or_admin()
        )
    )
  );

DROP POLICY IF EXISTS "Committee and admin can upload course files" ON storage.objects;
CREATE POLICY "Committee and admin can upload course files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'course-files'
    AND public.is_committee_or_admin()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Uploader or admin can delete files" ON storage.objects;
CREATE POLICY "Uploader or admin can delete files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'files'
    AND public.is_active_user()
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Uploader or admin can delete course files" ON storage.objects;
CREATE POLICY "Uploader or admin can delete course files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'course-files'
    AND public.is_active_user()
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Committee and admin can upload photos to own dir" ON storage.objects;
CREATE POLICY "Committee and admin can upload photos to own dir"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'photos'
    AND public.is_committee_or_admin()
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1
      FROM public.albums a
      WHERE a.id::text = (storage.foldername(name))[2]
        AND a.deleted_at IS NULL
        AND (a.created_by = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Uploader or admin can delete photos" ON storage.objects;
CREATE POLICY "Uploader or admin can delete photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'photos'
    AND public.is_active_user()
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- Atomic album counters, including clearing a stale cover when the last photo is removed.
CREATE OR REPLACE FUNCTION public.maintain_album_photo_count(p_album_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
  v_cover text;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.photos
  WHERE album_id = p_album_id;

  SELECT url INTO v_cover
  FROM public.photos
  WHERE album_id = p_album_id
  ORDER BY sort_order ASC, created_at ASC
  LIMIT 1;

  UPDATE public.albums
  SET photo_count = GREATEST(v_count, 0),
      cover_photo_url = v_cover
  WHERE id = p_album_id;
END;
$$;
