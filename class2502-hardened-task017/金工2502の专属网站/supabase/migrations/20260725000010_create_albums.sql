-- Migration: Create albums table
-- Description: Photo albums, optionally linked to activities
-- Tables: public.albums
-- Dependencies: public.students, public.activities

CREATE TABLE IF NOT EXISTS public.albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  description text,
  cover_photo_url text,
  photo_count int NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  activity_id uuid REFERENCES public.activities(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
