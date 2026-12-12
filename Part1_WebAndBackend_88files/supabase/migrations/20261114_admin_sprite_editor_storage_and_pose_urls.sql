-- NOTE: Before running in Supabase SQL Editor, replace all 'admin@example.com' placeholders with your own admin email.
-- Add pose URL columns to public.shared_character_pool and admin UPDATE policy on storage.objects
ALTER TABLE public.shared_character_pool
  ADD COLUMN IF NOT EXISTS sit_url text,
  ADD COLUMN IF NOT EXISTS idle_url text,
  ADD COLUMN IF NOT EXISTS happy_url text,
  ADD COLUMN IF NOT EXISTS angry_url text,
  ADD COLUMN IF NOT EXISTS panic_url text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Admin update character sprites'
  ) THEN
    CREATE POLICY "Admin update character sprites"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'character-sprites'
        AND lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      )
      WITH CHECK (
        bucket_id = 'character-sprites'
        AND lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      );
  END IF;
END $$;
