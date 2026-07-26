-- Migration: Enable RLS and create security policies
-- Description: Row Level Security for all 12 tables
-- Security: student / class_committee / admin role-based access

-- ============================================================
-- RLS Helper Functions
-- ============================================================

-- Get current user's role slug
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS varchar(50) AS $$
  SELECT r.slug
  FROM public.students s
  JOIN public.roles r ON s.role_id = r.id
  WHERE s.id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Check if current user is committee or admin
CREATE OR REPLACE FUNCTION public.is_committee_or_admin()
RETURNS boolean AS $$
  SELECT get_user_role() IN ('class_committee', 'admin');
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT get_user_role() = 'admin';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================
-- 1. roles
-- ============================================================
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view roles"
  ON public.roles FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert roles"
  ON public.roles FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update roles"
  ON public.roles FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admins can delete roles"
  ON public.roles FOR DELETE
  USING (is_admin());

-- ============================================================
-- 2. students
-- ============================================================
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view students"
  ON public.students FOR SELECT
  USING (true);

CREATE POLICY "Students can update own record"
  ON public.students FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role_id = (SELECT role_id FROM public.students WHERE id = auth.uid()));

CREATE POLICY "Admins can update any student"
  ON public.students FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admins can delete students"
  ON public.students FOR DELETE
  USING (is_admin());

-- ============================================================
-- 3. profiles
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Students can update own profile"
  ON public.profiles FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  USING (is_admin());

-- ============================================================
-- 4. courses
-- ============================================================
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view courses"
  ON public.courses FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can create courses"
  ON public.courses FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Committee and admin can update courses"
  ON public.courses FOR UPDATE
  USING (is_committee_or_admin());

CREATE POLICY "Committee and admin can delete courses"
  ON public.courses FOR DELETE
  USING (is_committee_or_admin());

-- ============================================================
-- 5. course_files
-- ============================================================
ALTER TABLE public.course_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view course files"
  ON public.course_files FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload course files"
  ON public.course_files FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can delete course files"
  ON public.course_files FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());

-- ============================================================
-- 6. notices
-- ============================================================
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published notices"
  ON public.notices FOR SELECT
  USING (is_published = true OR is_committee_or_admin());

CREATE POLICY "Committee and admin can create notices"
  ON public.notices FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Author or admin can update notices"
  ON public.notices FOR UPDATE
  USING (author_id = auth.uid() OR is_admin());

CREATE POLICY "Author or admin can delete notices"
  ON public.notices FOR DELETE
  USING (author_id = auth.uid() OR is_admin());

-- ============================================================
-- 7. resources
-- ============================================================
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view resources"
  ON public.resources FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload resources"
  ON public.resources FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can update resources"
  ON public.resources FOR UPDATE
  USING (uploaded_by = auth.uid() OR is_admin());

CREATE POLICY "Uploader or admin can delete resources"
  ON public.resources FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());

-- ============================================================
-- 8. activities
-- ============================================================
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view activities"
  ON public.activities FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can create activities"
  ON public.activities FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Organizer or admin can update activities"
  ON public.activities FOR UPDATE
  USING (organizer_id = auth.uid() OR is_admin());

CREATE POLICY "Organizer or admin can delete activities"
  ON public.activities FOR DELETE
  USING (organizer_id = auth.uid() OR is_admin());

-- ============================================================
-- 9. activity_members
-- ============================================================
ALTER TABLE public.activity_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view activity members"
  ON public.activity_members FOR SELECT
  USING (true);

CREATE POLICY "Students can register themselves"
  ON public.activity_members FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can cancel own registration"
  ON public.activity_members FOR DELETE
  USING (student_id = auth.uid());

CREATE POLICY "Committee and admin can manage registrations"
  ON public.activity_members FOR UPDATE
  USING (is_committee_or_admin());

-- ============================================================
-- 10. albums
-- ============================================================
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view albums"
  ON public.albums FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can create albums"
  ON public.albums FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Creator or admin can update albums"
  ON public.albums FOR UPDATE
  USING (created_by = auth.uid() OR is_admin());

CREATE POLICY "Creator or admin can delete albums"
  ON public.albums FOR DELETE
  USING (created_by = auth.uid() OR is_admin());

-- ============================================================
-- 11. photos
-- ============================================================
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view photos"
  ON public.photos FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload photos"
  ON public.photos FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can delete photos"
  ON public.photos FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());

-- ============================================================
-- 12. files
-- ============================================================
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view files"
  ON public.files FOR SELECT
  USING (true);

CREATE POLICY "Committee and admin can upload files"
  ON public.files FOR INSERT
  WITH CHECK (is_committee_or_admin());

CREATE POLICY "Uploader or admin can update files"
  ON public.files FOR UPDATE
  USING (uploaded_by = auth.uid() OR is_admin());

CREATE POLICY "Uploader or admin can delete files"
  ON public.files FOR DELETE
  USING (uploaded_by = auth.uid() OR is_admin());
