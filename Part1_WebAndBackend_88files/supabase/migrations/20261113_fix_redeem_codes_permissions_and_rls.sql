-- NOTE: Before running in Supabase SQL Editor, replace all 'admin@example.com' placeholders with your own admin email.
-- 1. 補齊 redeem_codes 複合獎勵欄位
ALTER TABLE public.redeem_codes
  ADD COLUMN IF NOT EXISTS vip_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bonus_fish integer NOT NULL DEFAULT 0;

-- 2. 授予 authenticated 與 service_role 資料表及序列權限（anon 與 PUBLIC 已確認無任何權限）
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.redeem_codes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.redeem_logs TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.redeem_logs_id_seq TO authenticated;

GRANT ALL PRIVILEGES ON TABLE public.redeem_codes TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.redeem_logs TO service_role;
GRANT ALL PRIVILEGES ON SEQUENCE public.redeem_logs_id_seq TO service_role;

-- 3. 啟用 RLS 並以 ALTER POLICY / CREATE POLICY 將管理權限嚴格鎖定於站長帳號（不重疊 SELECT 政策）
ALTER TABLE public.redeem_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redeem_logs ENABLE ROW LEVEL SECURITY;

ALTER POLICY "Admin full access on redeem_codes"
  ON public.redeem_codes
  TO authenticated
  USING (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  )
  WITH CHECK (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

ALTER POLICY "Admin read redeem_logs"
  ON public.redeem_logs
  TO authenticated
  USING (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
  );

DO $pol$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'redeem_logs' AND policyname = 'Admin insert redeem_logs'
  ) THEN
    CREATE POLICY "Admin insert redeem_logs"
      ON public.redeem_logs
      FOR INSERT
      TO authenticated
      WITH CHECK (
        lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'redeem_logs' AND policyname = 'Admin update redeem_logs'
  ) THEN
    CREATE POLICY "Admin update redeem_logs"
      ON public.redeem_logs
      FOR UPDATE
      TO authenticated
      USING (
        lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      )
      WITH CHECK (
        lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'redeem_logs' AND policyname = 'Admin delete redeem_logs'
  ) THEN
    CREATE POLICY "Admin delete redeem_logs"
      ON public.redeem_logs
      FOR DELETE
      TO authenticated
      USING (
        lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      );
  END IF;
END
$pol$;

-- 4. 重建玩家安全原子兌換函數 public.redeem_gift_code（鎖定 search_path = ''、支援複合獎勵、防連點重刷）
CREATE OR REPLACE FUNCTION public.redeem_gift_code(p_code text, p_user_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_code text := upper(pg_catalog.btrim(coalesce(p_code, '')));
  v_auth_uid text := lower(coalesce((select auth.uid())::text, ''));
  v_effective_user text := CASE
    WHEN v_auth_uid <> '' THEN v_auth_uid
    ELSE pg_catalog.btrim(coalesce(p_user_id, ''))
  END;
  v_row public.redeem_codes%ROWTYPE;
  v_meta text[];
  v_meta_vip integer := 0;
  v_meta_tickets integer := 0;
  v_meta_fish integer := 0;
  v_vip_days integer := 0;
  v_bonus_tickets integer := 0;
  v_bonus_fish integer := 0;
  v_type_lower text;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'EMPTY_CODE',
      'server_time', pg_catalog.now()
    );
  END IF;

  IF v_effective_user = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'INVALID_USER',
      'server_time', pg_catalog.now()
    );
  END IF;

  SELECT * INTO v_row
  FROM public.redeem_codes
  WHERE code = v_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'NOT_FOUND',
      'server_time', pg_catalog.now()
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.redeem_logs
    WHERE code = v_row.code
      AND user_identifier = v_effective_user
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'ALREADY_REDEEMED',
      'server_time', pg_catalog.now()
    );
  END IF;

  IF v_row.expires_at IS NOT NULL AND v_row.expires_at < pg_catalog.now() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'EXPIRED',
      'server_time', pg_catalog.now()
    );
  END IF;

  IF coalesce(v_row.max_uses, 1) < 99999999
     AND coalesce(v_row.used_count, 0) >= coalesce(v_row.max_uses, 1) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'MAX_USES_REACHED',
      'server_time', pg_catalog.now()
    );
  END IF;

  INSERT INTO public.redeem_logs (code, user_identifier)
  VALUES (v_row.code, v_effective_user)
  ON CONFLICT (code, user_identifier) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'ALREADY_REDEEMED',
      'server_time', pg_catalog.now()
    );
  END IF;

  UPDATE public.redeem_codes
  SET used_count = coalesce(used_count, 0) + 1
  WHERE code = v_row.code;

  v_meta := pg_catalog.regexp_match(
    coalesce(v_row.note, ''),
    '^\s*\[META:vip=(\d+),tickets=(\d+),fish=(\d+)'
  );
  IF v_meta IS NOT NULL THEN
    v_meta_vip := coalesce(nullif(v_meta[1], '')::integer, 0);
    v_meta_tickets := coalesce(nullif(v_meta[2], '')::integer, 0);
    v_meta_fish := coalesce(nullif(v_meta[3], '')::integer, 0);
  END IF;

  v_type_lower := lower(pg_catalog.btrim(coalesce(v_row.reward_type, '')));

  IF v_type_lower LIKE '%vip%' THEN
    v_vip_days := GREATEST(
      coalesce(nullif(v_row.vip_days, 0), nullif(v_meta_vip, 0), nullif(v_row.reward_value, 0), 30),
      1
    );
    v_bonus_tickets := CASE
      WHEN v_meta IS NOT NULL THEN GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0)
      ELSE GREATEST(coalesce(v_row.bonus_tickets, 0), 0)
    END;
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSIF v_type_lower LIKE '%ticket%' THEN
    v_vip_days := 0;
    v_bonus_tickets := GREATEST(
      coalesce(nullif(v_row.reward_value, 0), nullif(v_row.bonus_tickets, 0), nullif(v_meta_tickets, 0), 1),
      1
    );
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSE
    v_vip_days := 0;
    v_bonus_fish := GREATEST(
      coalesce(nullif(v_row.bonus_fish, 0), nullif(v_row.reward_value, 0), nullif(v_meta_fish, 0), 50),
      1
    );
    v_bonus_tickets := CASE
      WHEN v_meta IS NOT NULL THEN GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0)
      ELSE 0
    END;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'success', true,
    'code', v_row.code,
    'reward_type', v_row.reward_type,
    'reward_value', v_row.reward_value,
    'vip_days', v_vip_days,
    'bonus_tickets', v_bonus_tickets,
    'bonus_fish', v_bonus_fish,
    'server_time', pg_catalog.now()
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.redeem_gift_code(text, text) TO anon, authenticated, service_role;
