-- Migration: Photos bucket storage RLS
-- Bucket: photos (Private)
-- Path: photos/{userId}/{albumId}/{uuid}.{ext}

CREATE POLICY "Authenticated users can view photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'photos' AND auth.role() = 'authenticated');

CREATE POLICY "Committee and admin can upload photos to own dir"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'photos'
    AND auth.role() = 'authenticated'
    AND public.is_committee_or_admin()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Uploader or admin can delete photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'photos'
    AND auth.role() = 'authenticated'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
