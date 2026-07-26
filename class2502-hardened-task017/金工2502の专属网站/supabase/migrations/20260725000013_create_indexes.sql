-- Migration: Create performance indexes
-- Description: Indexes for frequently queried columns
-- Tables: all 12 tables

-- students
CREATE INDEX IF NOT EXISTS idx_students_role_id ON public.students(role_id);
CREATE INDEX IF NOT EXISTS idx_students_name ON public.students(name);

-- courses
CREATE INDEX IF NOT EXISTS idx_courses_semester ON public.courses(semester);
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON public.courses(created_by);

-- course_files
CREATE INDEX IF NOT EXISTS idx_course_files_course_id ON public.course_files(course_id);

-- notices
CREATE INDEX IF NOT EXISTS idx_notices_author_id ON public.notices(author_id);
CREATE INDEX IF NOT EXISTS idx_notices_published_at ON public.notices(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_is_pinned ON public.notices(is_pinned);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices(category);

-- resources
CREATE INDEX IF NOT EXISTS idx_resources_category ON public.resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_uploaded_by ON public.resources(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_resources_tags ON public.resources USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_resources_created_at ON public.resources(created_at DESC);

-- activities
CREATE INDEX IF NOT EXISTS idx_activities_status ON public.activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_start_time ON public.activities(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_activities_organizer_id ON public.activities(organizer_id);

-- activity_members
CREATE INDEX IF NOT EXISTS idx_activity_members_student_id ON public.activity_members(student_id);
CREATE INDEX IF NOT EXISTS idx_activity_members_status ON public.activity_members(status);

-- albums
CREATE INDEX IF NOT EXISTS idx_albums_created_at ON public.albums(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_albums_created_by ON public.albums(created_by);
CREATE INDEX IF NOT EXISTS idx_albums_activity_id ON public.albums(activity_id);

-- photos
CREATE INDEX IF NOT EXISTS idx_photos_album_id ON public.photos(album_id);
CREATE INDEX IF NOT EXISTS idx_photos_uploaded_by ON public.photos(uploaded_by);

-- files
CREATE INDEX IF NOT EXISTS idx_files_category ON public.files(category);
CREATE INDEX IF NOT EXISTS idx_files_folder_path ON public.files(folder_path);
CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON public.files(uploaded_by);
