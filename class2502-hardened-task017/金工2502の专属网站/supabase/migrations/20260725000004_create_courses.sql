-- Migration: Create courses table
-- Description: Semester course information
-- Tables: public.courses
-- Dependencies: public.students

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(200) NOT NULL,
  code varchar(50),
  semester varchar(20) NOT NULL,
  teacher varchar(100),
  description text,
  schedule jsonb DEFAULT '{}'::jsonb,
  classroom varchar(100),
  credits numeric(3,1),
  course_type varchar(50) DEFAULT '必修',
  color varchar(7) DEFAULT '#3B82F6',
  sort_order int NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.students(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
