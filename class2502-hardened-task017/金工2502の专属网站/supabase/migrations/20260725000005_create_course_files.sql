-- Migration: Create course_files table
-- Description: Courseware files linked to courses
-- Tables: public.course_files
-- Dependencies: public.courses, public.students

CREATE TABLE IF NOT EXISTS public.course_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  file_url text NOT NULL,
  file_type varchar(50) NOT NULL,
  file_size bigint,
  uploaded_by uuid REFERENCES public.students(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
