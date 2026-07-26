-- Migration: Create activities table
-- Description: Class events and activities
-- Tables: public.activities
-- Dependencies: public.students

CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  location varchar(255),
  start_time timestamptz NOT NULL,
  end_time timestamptz,
  cover_image_url text,
  max_participants int,
  status varchar(20) NOT NULL DEFAULT 'draft',
  organizer_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
