-- Public browsing mode
--
-- The class site can be browsed without an account. Write operations remain
-- protected by the existing authenticated/role policies.

-- Public-safe member directory (no email, phone, birthday, or auth metadata).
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
WHERE s.is_active = true;

REVOKE ALL ON public.member_directory FROM PUBLIC;
GRANT SELECT ON public.member_directory TO anon, authenticated;

-- Existing hardening policies are intentionally kept for authenticated users;
-- these additional policies grant read-only access to anonymous visitors.
GRANT USAGE ON SCHEMA public TO anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO anon;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO anon;
GRANT EXECUTE ON FUNCTION public.is_committee_or_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.get_own_role_id() TO anon;

DROP POLICY IF EXISTS "Public can view roles" ON public.roles;
CREATE POLICY "Public can view roles"
  ON public.roles FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view active courses" ON public.courses;
CREATE POLICY "Public can view active courses"
  ON public.courses FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view active course files" ON public.course_files;
CREATE POLICY "Public can view active course files"
  ON public.course_files FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view published notices" ON public.notices;
CREATE POLICY "Public can view published notices"
  ON public.notices FOR SELECT TO anon, authenticated
  USING (is_published = true AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view active resources" ON public.resources;
CREATE POLICY "Public can view active resources"
  ON public.resources FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view active activities" ON public.activities;
CREATE POLICY "Public can view active activities"
  ON public.activities FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL AND status <> 'draft');

DROP POLICY IF EXISTS "Public can view activity members" ON public.activity_members;
CREATE POLICY "Public can view activity members"
  ON public.activity_members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view published albums" ON public.albums;
CREATE POLICY "Public can view published albums"
  ON public.albums FOR SELECT TO anon, authenticated
  USING (is_published = true AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view published photos" ON public.photos;
CREATE POLICY "Public can view published photos"
  ON public.photos FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.albums a
      WHERE a.id = photos.album_id
        AND a.is_published = true
        AND a.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS "Public can view active files" ON public.files;
CREATE POLICY "Public can view active files"
  ON public.files FOR SELECT TO anon, authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Public can view resource files" ON public.resource_files;
CREATE POLICY "Public can view resource files"
  ON public.resource_files FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON
  public.roles,
  public.courses,
  public.course_files,
  public.notices,
  public.resources,
  public.activities,
  public.activity_members,
  public.albums,
  public.photos,
  public.files,
  public.resource_files
TO anon;

-- Public buckets allow visitors to download files linked from public pages.
UPDATE storage.buckets
SET public = true
WHERE id IN ('files', 'course-files', 'photos');
