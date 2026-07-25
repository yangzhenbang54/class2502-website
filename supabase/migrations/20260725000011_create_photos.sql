-- Migration: Create photos table
-- Description: Individual photos within albums
-- Tables: public.photos
-- Dependencies: public.albums, public.students

CREATE TABLE IF NOT EXISTS public.photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  title varchar(255),
  url text NOT NULL,
  thumbnail_url text,
  file_size bigint,
  width int,
  height int,
  sort_order int NOT NULL DEFAULT 0,
  uploaded_by uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  taken_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
