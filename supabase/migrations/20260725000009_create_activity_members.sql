-- Migration: Create activity_members table
-- Description: Many-to-many relationship between students and activities
-- Tables: public.activity_members
-- Dependencies: public.activities, public.students

CREATE TABLE IF NOT EXISTS public.activity_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'registered',
  registered_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  UNIQUE(activity_id, student_id)
);
