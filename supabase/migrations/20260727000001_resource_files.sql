-- Migration: Resource-File junction table + folder enhancements
-- Description: Link resources to files (many-to-many), add folder support
-- Tables: public.resource_files

-- ============================================================
-- resource_files: many-to-many junction
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resource_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  file_id uuid NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(resource_id, file_id)
);

CREATE INDEX IF NOT EXISTS idx_resource_files_resource_id ON public.resource_files(resource_id);
CREATE INDEX IF NOT EXISTS idx_resource_files_file_id ON public.resource_files(file_id);

-- RLS for resource_files
ALTER TABLE public.resource_files ENABLE ROW LEVEL SECURITY;

-- Anyone who can view resources can view their file links
CREATE POLICY "Anyone can view resource files"
  ON public.resource_files FOR SELECT
  USING (true);

-- Committee/admin can manage resource files
CREATE POLICY "Committee and admin can insert resource files"
  ON public.resource_files FOR INSERT
  WITH CHECK (public.is_committee_or_admin());

CREATE POLICY "Committee and admin can update resource files"
  ON public.resource_files FOR UPDATE
  USING (public.is_committee_or_admin());

CREATE POLICY "Committee and admin can delete resource files"
  ON public.resource_files FOR DELETE
  USING (public.is_committee_or_admin());
