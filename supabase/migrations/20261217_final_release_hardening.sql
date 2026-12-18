-- ChibiMate v3.2.2 Final Release Hardening Migration
-- Fixes P0-4 (lock down direct public SELECT on character_variant_pool & shared_character_pool;
-- all non-admin cache summons & Super VVVVVIP pool browsing go through authenticated economy-actions Edge Function).

SET lock_timeout = '5s';

ALTER POLICY "Allow public read pool"
  ON public.character_variant_pool
  TO authenticated
  USING (
    lower(coalesce(((SELECT auth.jwt()) ->> 'email'), '')) = 'admin@example.com'
  );

ALTER POLICY "Allow public read shared pool"
  ON public.shared_character_pool
  TO authenticated
  USING (
    lower(coalesce(((SELECT auth.jwt()) ->> 'email'), '')) = 'admin@example.com'
  );
