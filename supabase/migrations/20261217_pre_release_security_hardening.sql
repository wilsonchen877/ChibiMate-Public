-- ============================================================================
-- ChibiMate v3.2.0 Pre-Release Security Hardening Migration (2026-12-17)
-- 1. Lock down storage.objects (character-sprites): remove public DELETE & anon INSERT
-- 2. Lock down shared_character_pool & character_variant_pool: stop anon/public tampering
-- 3. Lock down legacy public.redeem_gift_code RPC to service_role only (used via apply_redeem_code_server)
-- 4. Harden check_is_admin() & delete_my_account() (clean up user_quota_state + search_path = '')
-- ============================================================================

-- 1. Storage bucket `character-sprites` RLS hardening
DROP POLICY IF EXISTS "Allow delete rejected sprites" ON storage.objects;
DROP POLICY IF EXISTS "Public upload character sprites" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload character sprites" ON storage.objects;
DROP POLICY IF EXISTS "Admin or own profile delete character sprites" ON storage.objects;

CREATE POLICY "Authenticated upload character sprites"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'character-sprites');

CREATE POLICY "Admin or own profile delete character sprites"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'character-sprites'
    AND (
      lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      OR name LIKE ('profile_sprites/' || ((SELECT auth.uid())::text) || '/%')
    )
  );

-- 2. `public.shared_character_pool` RLS hardening
DROP POLICY IF EXISTS "Allow public insert shared pool" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Allow public update usage count" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Admin delete shared pool" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Authenticated insert pending shared pool" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Admin update shared pool" ON public.shared_character_pool;

CREATE POLICY "Authenticated insert pending shared pool"
  ON public.shared_character_pool
  FOR INSERT
  TO authenticated
  WITH CHECK (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
    OR coalesce(status, 'pending') = 'pending'
  );

CREATE POLICY "Admin update shared pool"
  ON public.shared_character_pool
  FOR UPDATE
  TO authenticated
  USING (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  )
  WITH CHECK (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

CREATE POLICY "Admin delete shared pool"
  ON public.shared_character_pool
  FOR DELETE
  TO authenticated
  USING (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

-- 3. `public.character_variant_pool` RLS hardening (public read-only cache; writes strictly admin-only)
DROP POLICY IF EXISTS "Allow public write pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Allow public update pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Admin delete pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Admin insert variant pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Admin update variant pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Admin delete variant pool" ON public.character_variant_pool;

CREATE POLICY "Admin insert variant pool"
  ON public.character_variant_pool
  FOR INSERT
  TO authenticated
  WITH CHECK (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

CREATE POLICY "Admin update variant pool"
  ON public.character_variant_pool
  FOR UPDATE
  TO authenticated
  USING (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  )
  WITH CHECK (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

CREATE POLICY "Admin delete variant pool"
  ON public.character_variant_pool
  FOR DELETE
  TO authenticated
  USING (
    lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

-- 4. Lock down legacy public.redeem_gift_code to service_role only
REVOKE ALL ON FUNCTION public.redeem_gift_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_gift_code(text, text) TO service_role;

-- 5. Harden public.check_is_admin()
CREATE OR REPLACE FUNCTION public.check_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT lower(coalesce(((SELECT auth.jwt()) ->> 'email'), '')) = 'admin@example.com';
$function$;

REVOKE ALL ON FUNCTION public.check_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_is_admin() TO authenticated, service_role;

-- 6. Harden public.delete_my_account() for complete Play Store account deletion compliance
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_email text := lower(coalesce((SELECT auth.jwt()) ->> 'email', ''));
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_AUTHENTICATED');
  END IF;

  DELETE FROM public.user_profiles
  WHERE user_id = v_uid::text
     OR (v_email <> '' AND lower(coalesce(email, '')) = v_email);

  DELETE FROM public.user_quota_state
  WHERE user_id = v_uid::text;

  DELETE FROM auth.users
  WHERE id = v_uid;

  RETURN jsonb_build_object('ok', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
