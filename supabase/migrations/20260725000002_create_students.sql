-- Migration: Create students table
-- Description: Core user table linked to auth.users
-- Tables: public.students
-- Dependencies: public.roles

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY,
  student_id varchar(20) NOT NULL UNIQUE,
  name varchar(100) NOT NULL,
  email varchar(255) NOT NULL,
  avatar_url text,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  last_sign_in_at timestamptz,
  password_changed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_student_id_format CHECK (student_id ~ '^\d{6}$')
);
