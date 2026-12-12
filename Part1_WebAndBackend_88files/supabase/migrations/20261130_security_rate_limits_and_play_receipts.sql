-- NOTE: Before running in Supabase SQL Editor, replace all 'admin@example.com' placeholders with your own admin email.
-- ============================================================================
-- ChibiMate 安全性強化與金流憑證資料庫遷移 (2026-11-30)
-- 1. 新增 public.api_rate_limits 與 atomic RPC public.consume_api_rate_limit
--    供 Edge Function gemini-proxy / verify-play-purchase 執行伺服器端限流防刷
-- 2. 新增 public.play_purchase_receipts 儲存 Google Play 內購與訂閱憑證（防重複領取與審計）
-- 3. 修復 Supabase Security / Performance Advisors 建議：
--    - 固定 public.get_server_time search_path
--    - 收回 anon 對 public.delete_my_account 之執行權限
--    - 優化 user_profiles / character_variant_pool / shared_character_pool RLS (select auth.*) initplan
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (bucket_key, window_start)
);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.api_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_api_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_max_requests integer
)
RETURNS TABLE (
  allowed boolean,
  current_count integer,
  remaining integer,
  retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_window_sec integer := GREATEST(1, COALESCE(p_window_seconds, 60));
  v_max integer := GREATEST(1, COALESCE(p_max_requests, 1));
  v_epoch double precision := EXTRACT(EPOCH FROM now());
  v_win_epoch double precision := floor(v_epoch / v_window_sec) * v_window_sec;
  v_win_start timestamptz := to_timestamp(v_win_epoch);
  v_cnt integer;
  v_retry integer;
BEGIN
  INSERT INTO public.api_rate_limits (bucket_key, window_start, request_count, updated_at)
  VALUES (p_bucket_key, v_win_start, 1, now())
  ON CONFLICT (bucket_key, window_start)
  DO UPDATE SET
    request_count = public.api_rate_limits.request_count + 1,
    updated_at = now()
  RETURNING public.api_rate_limits.request_count INTO v_cnt;

  IF random() < 0.02 THEN
    DELETE FROM public.api_rate_limits
    WHERE window_start < now() - interval '2 days';
  END IF;

  v_retry := GREATEST(1, CEIL((v_win_epoch + v_window_sec) - v_epoch)::integer);
  RETURN QUERY SELECT
    (v_cnt <= v_max),
    v_cnt,
    GREATEST(0, v_max - v_cnt),
    v_retry;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_api_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(text, integer, integer) TO service_role;

CREATE TABLE IF NOT EXISTS public.play_purchase_receipts (
  purchase_token text PRIMARY KEY,
  user_id text,
  user_email text,
  product_id text NOT NULL,
  product_type text NOT NULL,
  verification_status text NOT NULL,
  play_order_id text,
  expires_at timestamptz,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_play_purchase_receipts_user_created
  ON public.play_purchase_receipts (user_id, created_at DESC);

ALTER TABLE public.play_purchase_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.play_purchase_receipts FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.play_purchase_receipts TO authenticated;

DROP POLICY IF EXISTS "Users can read own play purchase receipts" ON public.play_purchase_receipts;
CREATE POLICY "Users can read own play purchase receipts"
  ON public.play_purchase_receipts
  FOR SELECT
  TO authenticated
  USING (user_id = ((select auth.uid()))::text);

-- Advisor 修復：search_path / anon RPC 收權 / RLS initplan 優化
ALTER FUNCTION public.get_server_time() SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

DROP POLICY IF EXISTS "Allow individual full access" ON public.user_profiles;
CREATE POLICY "Allow individual full access"
  ON public.user_profiles
  FOR ALL
  TO authenticated
  USING (
    (user_id = ((select auth.uid()))::text)
    OR (((select auth.jwt()) ->> 'email'::text) = 'admin@example.com'::text)
  )
  WITH CHECK (
    (user_id = ((select auth.uid()))::text)
    OR (((select auth.jwt()) ->> 'email'::text) = 'admin@example.com'::text)
  );

DROP POLICY IF EXISTS "Admin delete pool" ON public.character_variant_pool;
CREATE POLICY "Admin delete pool"
  ON public.character_variant_pool
  FOR DELETE
  TO public
  USING ((((select auth.jwt()) ->> 'email'::text) = 'admin@example.com'::text));

DROP POLICY IF EXISTS "Admin delete shared pool" ON public.shared_character_pool;
CREATE POLICY "Admin delete shared pool"
  ON public.shared_character_pool
  FOR DELETE
  TO public
  USING ((((select auth.jwt()) ->> 'email'::text) = 'admin@example.com'::text));

COMMIT;
