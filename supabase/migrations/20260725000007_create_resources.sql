-- Migration: Create resources table
-- Description: Shared learning resources (exam prep, certifications, etc.)
-- Tables: public.resources
-- Dependencies: public.students

CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  category varchar(50) NOT NULL DEFAULT 'other',
  file_url text,
  file_type varchar(50),
  file_size bigint,
  tags text[] DEFAULT '{}'::text[],
  download_count int NOT NULL DEFAULT 0,
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
