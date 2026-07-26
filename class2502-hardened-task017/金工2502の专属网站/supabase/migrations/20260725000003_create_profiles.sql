-- Migration: Create profiles table
-- Description: Extended student profile (1:1 with students)
-- Tables: public.profiles
-- Dependencies: public.students

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  nickname varchar(100),
  bio text,
  phone varchar(20),
  birthday date,
  hometown varchar(100),
  hobbies text[] DEFAULT '{}'::text[],
  social_links jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
