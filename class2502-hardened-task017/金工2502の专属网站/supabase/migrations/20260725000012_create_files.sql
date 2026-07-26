-- Migration: Create files table
-- Description: General file center (non-course, non-resource files)
-- Tables: public.files
-- Dependencies: public.students

CREATE TABLE IF NOT EXISTS public.files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  original_name varchar(500) NOT NULL,
  file_url text NOT NULL,
  file_type varchar(100) NOT NULL,
  file_size bigint NOT NULL,
  category varchar(50) NOT NULL DEFAULT 'other',
  folder_path varchar(500) DEFAULT '/',
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  download_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
