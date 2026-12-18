-- ============================================================================
-- ChibiMate 商業化與 API 成本防護 — 後端權威狀態、能量合成、聊天計費、帳單防重放與破產熔斷
-- Migration: 20261215_commercialization_cost_guard.sql
-- 所有跨日重置一律採用 Supabase Postgres 固定伺服器時區 UTC (now() AT TIME ZONE 'UTC')
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. 工具函式：安全解析歷史 vip_expiry（支援毫秒數字字串與 ISO 8601）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.try_parse_vip_expiry(p_val text)
RETURNS timestamptz
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_clean text := pg_catalog.btrim(coalesce(p_val, ''));
  v_num double precision;
BEGIN
  IF v_clean = '' THEN
    RETURN NULL;
  END IF;
  IF v_clean ~ '^\d+$' THEN
    v_num := v_clean::double precision;
    IF v_num >= 1000000000000 THEN
      RETURN pg_catalog.to_timestamp(v_num / 1000.0);
    ELSIF v_num >= 1000000000 THEN
      RETURN pg_catalog.to_timestamp(v_num);
    END IF;
    RETURN NULL;
  END IF;
  RETURN v_clean::timestamptz;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.try_parse_vip_expiry(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.try_parse_vip_expiry(text) TO service_role;

-- ----------------------------------------------------------------------------
-- 1. 核心權威狀態表：public.user_quota_state
--    所有額度、能量、小魚乾、每日次數、VIP 狀態一律以此表為唯一權威來源
--    authenticated 僅限 SELECT 自己資料列，嚴禁前端直接 INSERT/UPDATE/DELETE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_quota_state (
  user_id text PRIMARY KEY,
  email text,
  google_account_id text,
  summon_tickets integer NOT NULL DEFAULT 0 CHECK (summon_tickets >= 0),
  fish_count integer NOT NULL DEFAULT 20 CHECK (fish_count >= 0),
  is_vip boolean NOT NULL DEFAULT false,
  vip_expiry timestamptz,
  last_vip_monthly_grant text NOT NULL DEFAULT '',
  ad_energy_count integer NOT NULL DEFAULT 0 CHECK (ad_energy_count >= 0 AND ad_energy_count <= 5),
  daily_ad_watch_count integer NOT NULL DEFAULT 0 CHECK (daily_ad_watch_count >= 0),
  last_ad_watch_date date,
  last_energy_ad_at timestamptz,
  daily_chat_count integer NOT NULL DEFAULT 0 CHECK (daily_chat_count >= 0),
  last_chat_date date,
  daily_chat_ad_watch_count integer NOT NULL DEFAULT 0 CHECK (daily_chat_ad_watch_count >= 0),
  last_chat_ad_watch_date date,
  last_chat_ad_at timestamptz,
  last_check_in_date date,
  total_check_in_days integer NOT NULL DEFAULT 0 CHECK (total_check_in_days >= 0),
  last_surprise_gift_date date,
  daily_surprise_gift_count integer NOT NULL DEFAULT 0 CHECK (daily_surprise_gift_count >= 0),
  last_activity_fish_date date,
  daily_activity_fish_earned integer NOT NULL DEFAULT 0 CHECK (daily_activity_fish_earned >= 0),
  has_claimed_google_bind_bonus boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_quota_state_google_account_id
  ON public.user_quota_state (google_account_id)
  WHERE google_account_id IS NOT NULL;

ALTER TABLE public.user_quota_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_quota_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_quota_state TO authenticated;

DROP POLICY IF EXISTS "Users read own quota state" ON public.user_quota_state;
CREATE POLICY "Users read own quota state"
  ON public.user_quota_state
  FOR SELECT
  TO authenticated
  USING (
    user_id = ((select auth.uid()))::text
    OR (((select auth.jwt()) ->> 'email'::text) = 'admin@example.com'::text)
  );

-- 既有 user_profiles 資產遷移回填（保留既有測試帳號與站長帳號餘額）
INSERT INTO public.user_quota_state (
  user_id,
  email,
  summon_tickets,
  fish_count,
  is_vip,
  vip_expiry,
  last_vip_monthly_grant,
  total_check_in_days,
  has_claimed_google_bind_bonus,
  updated_at
)
SELECT
  up.user_id,
  lower(btrim(coalesce(up.email, ''))),
  GREATEST(0, coalesce(up.summon_tickets, 0)),
  GREATEST(0, coalesce(up.fish_count, up.fish_coins, 20)),
  coalesce(up.is_vip, false),
  public.try_parse_vip_expiry(up.vip_expiry),
  coalesce(up.last_vip_monthly_grant, ''),
  GREATEST(0, coalesce(up.total_check_in_days, 0)),
  coalesce(up.has_claimed_bind_bonus, up.has_claimed_google_bind, false),
  coalesce(up.updated_at, now())
FROM public.user_profiles up
ON CONFLICT (user_id) DO NOTHING;

-- 修正 legacy 預設值，避免新列出現預設 2 張券或 78 魚
ALTER TABLE public.user_profiles ALTER COLUMN summon_tickets SET DEFAULT 0;
ALTER TABLE public.user_profiles ALTER COLUMN ticket_count SET DEFAULT 0;
ALTER TABLE public.user_profiles ALTER COLUMN fish_count SET DEFAULT 20;
ALTER TABLE public.user_profiles ALTER COLUMN fish_coins SET DEFAULT 20;

-- ----------------------------------------------------------------------------
-- 2. 防止前端透過 user_profiles 直接篡改資產與 VIP 欄位的 Trigger
--    一般 authenticated 用戶仍可同步 characters / save_data / display_name，
--    但無法自行修改 is_vip / vip_expiry / summon_tickets / fish_count / is_admin 等欄位
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_user_profiles_entitlement_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.user_quota_state%ROWTYPE;
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      SELECT * INTO v_q
      FROM public.user_quota_state
      WHERE user_id = NEW.user_id;

      NEW.is_admin := false;
      IF FOUND THEN
        NEW.summon_tickets := v_q.summon_tickets;
        NEW.ticket_count := v_q.summon_tickets;
        NEW.fish_count := v_q.fish_count;
        NEW.fish_coins := v_q.fish_count;
        NEW.is_vip := v_q.is_vip;
        NEW.vip_expiry := CASE
          WHEN v_q.vip_expiry IS NOT NULL THEN (EXTRACT(EPOCH FROM v_q.vip_expiry) * 1000)::bigint::text
          ELSE NULL
        END;
        NEW.has_claimed_bind_bonus := v_q.has_claimed_google_bind_bonus;
        NEW.has_claimed_google_bind := v_q.has_claimed_google_bind_bonus;
        NEW.last_vip_monthly_grant := v_q.last_vip_monthly_grant;
        NEW.total_check_in_days := v_q.total_check_in_days;
        NEW.last_check_in_date := coalesce(v_q.last_check_in_date::text, '');
      ELSE
        NEW.summon_tickets := 0;
        NEW.ticket_count := 0;
        NEW.fish_count := 20;
        NEW.fish_coins := 20;
        NEW.is_vip := false;
        NEW.vip_expiry := NULL;
        NEW.has_claimed_bind_bonus := false;
        NEW.has_claimed_google_bind := false;
        NEW.last_vip_monthly_grant := '';
        NEW.total_check_in_days := 0;
        NEW.last_check_in_date := '';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.is_admin := OLD.is_admin;
      NEW.is_vip := OLD.is_vip;
      NEW.vip_expiry := OLD.vip_expiry;
      NEW.summon_tickets := OLD.summon_tickets;
      NEW.ticket_count := OLD.ticket_count;
      NEW.fish_count := OLD.fish_count;
      NEW.fish_coins := OLD.fish_coins;
      NEW.has_claimed_bind_bonus := OLD.has_claimed_bind_bonus;
      NEW.has_claimed_google_bind := OLD.has_claimed_google_bind;
      NEW.last_vip_monthly_grant := OLD.last_vip_monthly_grant;
      NEW.total_check_in_days := OLD.total_check_in_days;
      NEW.last_check_in_date := OLD.last_check_in_date;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_user_profiles_entitlement_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_user_profiles_entitlements ON public.user_profiles;
CREATE TRIGGER trg_protect_user_profiles_entitlements
  BEFORE INSERT OR UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_profiles_entitlement_columns();

-- ----------------------------------------------------------------------------
-- 3. Google 綁定獎勵終身去重表 + 同 IP 防湧入限流表
--    即使刪除帳號或重裝 App 亦保留紀錄，確保每個 Google ID 終身只領 1 次
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.google_bind_bonus_claims (
  google_account_id text PRIMARY KEY,
  first_user_id text,
  email text,
  claimed_ip text,
  bonus_granted boolean NOT NULL DEFAULT true,
  reason text NOT NULL DEFAULT 'granted',
  claimed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.google_bind_bonus_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.google_bind_bonus_claims FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.google_bind_ip_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_address text NOT NULL,
  google_account_id text NOT NULL,
  user_id text,
  granted boolean NOT NULL DEFAULT true,
  reason text NOT NULL DEFAULT 'granted',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_google_bind_ip_logs_ip_created
  ON public.google_bind_ip_logs (ip_address, created_at DESC)
  WHERE granted = true;

ALTER TABLE public.google_bind_ip_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.google_bind_ip_logs FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. AdMob SSV 與激勵廣告防重放紀錄表
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admob_ssv_events (
  transaction_id text PRIMARY KEY,
  user_id text NOT NULL,
  reward_kind text NOT NULL CHECK (reward_kind IN ('energy', 'chat_fish')),
  source text NOT NULL DEFAULT 'client_rpc' CHECK (source IN ('ssv', 'client_rpc')),
  ad_unit_id text,
  reward_amount integer NOT NULL DEFAULT 1,
  raw_query text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admob_ssv_events_user_created
  ON public.admob_ssv_events (user_id, created_at DESC);

ALTER TABLE public.admob_ssv_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admob_ssv_events FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. 全站營運風控設定、API 預算監控與破產恢復廣播（Singleton id = 1）
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_runtime_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enable_google_bind_bonus boolean NOT NULL DEFAULT true,
  is_image_gen_paused boolean NOT NULL DEFAULT false,
  pause_reason text,
  paused_at timestamptz,
  consecutive_image_failures integer NOT NULL DEFAULT 0 CHECK (consecutive_image_failures >= 0),
  budget_limit_usd numeric(10, 4) NOT NULL DEFAULT 25.0000 CHECK (budget_limit_usd > 0),
  budget_spent_usd numeric(10, 4) NOT NULL DEFAULT 0.0000 CHECK (budget_spent_usd >= 0),
  budget_cycle_id integer NOT NULL DEFAULT 1,
  budget_80_alert_sent_cycle integer NOT NULL DEFAULT 0,
  broadcast_id text,
  broadcast_message text,
  restored_at timestamptz,
  ssv_required boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_runtime_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_runtime_config FROM PUBLIC, anon, authenticated;

INSERT INTO public.app_runtime_config (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. API 呼叫預扣交易與預估花費稽核表 + 開發者告警紀錄表
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.api_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,
  action text NOT NULL,
  model_used text,
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'confirmed', 'refunded', 'failed')),
  currency_type text NOT NULL DEFAULT 'none' CHECK (currency_type IN ('ticket', 'fish', 'none')),
  currency_amount integer NOT NULL DEFAULT 0 CHECK (currency_amount >= 0),
  prompt_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  estimated_cost_usd numeric(10, 6) NOT NULL DEFAULT 0,
  http_status integer,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created
  ON public.api_usage_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_api_usage_logs_user_created
  ON public.api_usage_logs (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.api_usage_logs FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.admin_alerts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  alert_type text NOT NULL,
  severity text NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_acknowledged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_alerts_created
  ON public.admin_alerts (created_at DESC);

ALTER TABLE public.admin_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_alerts FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. 公開安全狀態查詢 RPC（僅回傳非敏感前端必要開關與廣播資訊）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_runtime_status()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'enableGoogleBindBonus', c.enable_google_bind_bonus,
    'isImageGenPaused', c.is_image_gen_paused,
    'pausedAt', c.paused_at,
    'broadcastId', c.broadcast_id,
    'broadcastMessage', c.broadcast_message,
    'restoredAt', c.restored_at,
    'ssvRequired', c.ssv_required,
    'serverTimeUtc', pg_catalog.now(),
    'serverDateUtc', (pg_catalog.now() AT TIME ZONE 'UTC')::date::text
  )
  FROM public.app_runtime_config c
  WHERE c.id = 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_runtime_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_runtime_status() TO service_role;

-- ----------------------------------------------------------------------------
-- 8. 內部輔助：同步權威餘額回 user_profiles（僅供 SECURITY DEFINER RPC 呼叫）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._sync_quota_mirror_to_profile(p_user_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.user_quota_state%ROWTYPE;
  v_exp_ms text;
BEGIN
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_exp_ms := CASE
    WHEN v_q.vip_expiry IS NOT NULL THEN (EXTRACT(EPOCH FROM v_q.vip_expiry) * 1000)::bigint::text
    ELSE NULL
  END;

  UPDATE public.user_profiles
  SET
    summon_tickets = v_q.summon_tickets,
    ticket_count = v_q.summon_tickets,
    fish_count = v_q.fish_count,
    fish_coins = v_q.fish_count,
    is_vip = v_q.is_vip,
    vip_expiry = v_exp_ms,
    has_claimed_bind_bonus = v_q.has_claimed_google_bind_bonus,
    has_claimed_google_bind = v_q.has_claimed_google_bind_bonus,
    last_vip_monthly_grant = v_q.last_vip_monthly_grant,
    last_check_in_date = coalesce(v_q.last_check_in_date::text, ''),
    total_check_in_days = v_q.total_check_in_days,
    updated_at = pg_catalog.now()
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public._sync_quota_mirror_to_profile(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._sync_quota_mirror_to_profile(text) TO service_role;

-- ----------------------------------------------------------------------------
-- 9. RPC: 確保並讀取用戶權威額度狀態（含固定 UTC 跨日重置計算）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_user_quota_row(
  p_user_id text,
  p_email text DEFAULT NULL,
  p_google_account_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_gid text := nullif(pg_catalog.btrim(coalesce(p_google_account_id, '')), '');
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_cfg public.app_runtime_config%ROWTYPE;
  v_is_admin boolean := (v_email = 'admin@example.com');
  v_is_vip_active boolean;
  v_daily_ad_count integer;
  v_daily_chat_count integer;
  v_daily_chat_ad_count integer;
  v_chat_limit integer;
  v_has_checked_in_today boolean;
  v_energy_cd_left integer;
  v_chat_ad_cd_left integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  INSERT INTO public.user_quota_state (
    user_id,
    email,
    google_account_id,
    summon_tickets,
    fish_count,
    is_vip,
    vip_expiry
  )
  VALUES (
    v_uid,
    nullif(v_email, ''),
    v_gid,
    0,
    20,
    v_is_admin,
    CASE WHEN v_is_admin THEN '2099-12-31T00:00:00Z'::timestamptz ELSE NULL END
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = COALESCE(NULLIF(EXCLUDED.email, ''), public.user_quota_state.email),
    google_account_id = COALESCE(EXCLUDED.google_account_id, public.user_quota_state.google_account_id),
    updated_at = pg_catalog.now();

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid;
  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1;

  v_is_vip_active := v_is_admin OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());
  v_daily_ad_count := CASE WHEN v_q.last_ad_watch_date = v_today_utc THEN v_q.daily_ad_watch_count ELSE 0 END;
  v_daily_chat_count := CASE WHEN v_q.last_chat_date = v_today_utc THEN v_q.daily_chat_count ELSE 0 END;
  v_daily_chat_ad_count := CASE WHEN v_q.last_chat_ad_watch_date = v_today_utc THEN v_q.daily_chat_ad_watch_count ELSE 0 END;
  v_has_checked_in_today := (v_q.last_check_in_date = v_today_utc);

  v_chat_limit := CASE
    WHEN v_is_admin THEN 999999
    WHEN v_is_vip_active THEN 40
    ELSE 20 + LEAST(2, v_daily_chat_ad_count) * 10
  END;

  v_energy_cd_left := CASE
    WHEN v_q.last_energy_ad_at IS NULL THEN 0
    ELSE GREATEST(0, CEIL(30.0 - EXTRACT(EPOCH FROM (pg_catalog.now() - v_q.last_energy_ad_at)))::integer)
  END;

  v_chat_ad_cd_left := CASE
    WHEN v_q.last_chat_ad_at IS NULL THEN 0
    ELSE GREATEST(0, CEIL(30.0 - EXTRACT(EPOCH FROM (pg_catalog.now() - v_q.last_chat_ad_at)))::integer)
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'userId', v_q.user_id,
    'summonTickets', v_q.summon_tickets,
    'customGenCredits', v_q.summon_tickets,
    'fishCount', v_q.fish_count,
    'isVip', v_is_vip_active,
    'vipExpiresAt', CASE WHEN v_q.vip_expiry IS NOT NULL THEN (EXTRACT(EPOCH FROM v_q.vip_expiry) * 1000)::bigint ELSE NULL END,
    'lastVipMonthlyGrantMonth', v_q.last_vip_monthly_grant,
    'adEnergyCount', v_q.ad_energy_count,
    'dailyAdWatchCount', v_daily_ad_count,
    'dailyAdWatchLimit', 2,
    'lastAdWatchDate', coalesce(v_q.last_ad_watch_date::text, ''),
    'energyAdCooldownRemainingSec', v_energy_cd_left,
    'dailyChatCount', v_daily_chat_count,
    'dailyChatBaseLimit', CASE WHEN v_is_vip_active THEN 40 ELSE 20 END,
    'dailyChatEffectiveLimit', v_chat_limit,
    'lastChatDate', coalesce(v_q.last_chat_date::text, ''),
    'dailyChatAdWatchCount', v_daily_chat_ad_count,
    'dailyChatAdWatchLimit', 2,
    'lastChatAdWatchDate', coalesce(v_q.last_chat_ad_watch_date::text, ''),
    'chatAdCooldownRemainingSec', v_chat_ad_cd_left,
    'hasCheckedInToday', v_has_checked_in_today,
    'lastCheckInDate', coalesce(v_q.last_check_in_date::text, ''),
    'totalCheckInDays', v_q.total_check_in_days,
    'hasClaimedGoogleBindReward', v_q.has_claimed_google_bind_bonus,
    'serverTimeUtc', pg_catalog.now(),
    'serverDateUtc', v_today_utc::text,
    'runtimeConfig', jsonb_build_object(
      'enableGoogleBindBonus', v_cfg.enable_google_bind_bonus,
      'isImageGenPaused', v_cfg.is_image_gen_paused,
      'broadcastId', v_cfg.broadcast_id,
      'broadcastMessage', v_cfg.broadcast_message,
      'restoredAt', v_cfg.restored_at,
      'ssvRequired', v_cfg.ssv_required
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_user_quota_row(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_user_quota_row(text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 10. RPC: Google 帳號首綁獎勵（+1 次自訂生圖/召喚券 + 終身去重 + 同 IP 限流 + 後台開關）
--     同一 IP：每小時最多 1 次、24 小時內最多 2 次；超過限流或後台關閉仍正常綁定，但不發券
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_google_bind_bonus(
  p_user_id text,
  p_email text,
  p_google_account_id text,
  p_client_ip text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_gid text := pg_catalog.btrim(coalesce(p_google_account_id, ''));
  v_ip text := coalesce(nullif(pg_catalog.btrim(coalesce(p_client_ip, '')), ''), 'unknown');
  v_enable_bonus boolean;
  v_q public.user_quota_state%ROWTYPE;
  v_existing_claim public.google_bind_bonus_claims%ROWTYPE;
  v_ip_1h integer;
  v_ip_24h integer;
BEGIN
  IF v_uid = '' OR v_gid = '' THEN
    RETURN jsonb_build_object('ok', false, 'granted', false, 'reason', 'INVALID_PARAMS');
  END IF;

  -- Advisory locks 防止並發同帳號或同 IP 競態雙領
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('gbind:gid:' || v_gid));
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('gbind:ip:' || v_ip));

  PERFORM public.ensure_user_quota_row(v_uid, v_email, v_gid);

  SELECT enable_google_bind_bonus INTO v_enable_bonus
  FROM public.app_runtime_config
  WHERE id = 1;

  SELECT * INTO v_q
  FROM public.user_quota_state
  WHERE user_id = v_uid
  FOR UPDATE;

  SELECT * INTO v_existing_claim
  FROM public.google_bind_bonus_claims
  WHERE google_account_id = v_gid;

  IF FOUND OR v_q.has_claimed_google_bind_bonus THEN
    UPDATE public.user_quota_state
    SET has_claimed_google_bind_bonus = true, google_account_id = v_gid, updated_at = pg_catalog.now()
    WHERE user_id = v_uid;
    PERFORM public._sync_quota_mirror_to_profile(v_uid);
    RETURN jsonb_build_object(
      'ok', true,
      'granted', false,
      'reason', 'already_claimed',
      'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
    );
  END IF;

  IF NOT coalesce(v_enable_bonus, true) THEN
    INSERT INTO public.google_bind_ip_logs (ip_address, google_account_id, user_id, granted, reason)
    VALUES (v_ip, v_gid, v_uid, false, 'disabled_by_admin');

    RETURN jsonb_build_object(
      'ok', true,
      'granted', false,
      'reason', 'disabled_by_admin',
      'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
    );
  END IF;

  IF v_ip <> 'unknown' THEN
    SELECT count(*) INTO v_ip_1h
    FROM public.google_bind_ip_logs
    WHERE ip_address = v_ip
      AND granted = true
      AND created_at >= pg_catalog.now() - interval '1 hour';

    IF v_ip_1h >= 1 THEN
      INSERT INTO public.google_bind_ip_logs (ip_address, google_account_id, user_id, granted, reason)
      VALUES (v_ip, v_gid, v_uid, false, 'ip_hourly_limit');

      -- 標記為已綁定但不發放免費生圖額度
      INSERT INTO public.google_bind_bonus_claims (google_account_id, first_user_id, email, claimed_ip, bonus_granted, reason)
      VALUES (v_gid, v_uid, nullif(v_email, ''), v_ip, false, 'ip_hourly_limit')
      ON CONFLICT (google_account_id) DO NOTHING;

      UPDATE public.user_quota_state
      SET has_claimed_google_bind_bonus = true, google_account_id = v_gid, updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
      PERFORM public._sync_quota_mirror_to_profile(v_uid);

      RETURN jsonb_build_object(
        'ok', true,
        'granted', false,
        'reason', 'ip_hourly_limit',
        'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
      );
    END IF;

    SELECT count(*) INTO v_ip_24h
    FROM public.google_bind_ip_logs
    WHERE ip_address = v_ip
      AND granted = true
      AND created_at >= pg_catalog.now() - interval '24 hours';

    IF v_ip_24h >= 2 THEN
      INSERT INTO public.google_bind_ip_logs (ip_address, google_account_id, user_id, granted, reason)
      VALUES (v_ip, v_gid, v_uid, false, 'ip_daily_limit');

      INSERT INTO public.google_bind_bonus_claims (google_account_id, first_user_id, email, claimed_ip, bonus_granted, reason)
      VALUES (v_gid, v_uid, nullif(v_email, ''), v_ip, false, 'ip_daily_limit')
      ON CONFLICT (google_account_id) DO NOTHING;

      UPDATE public.user_quota_state
      SET has_claimed_google_bind_bonus = true, google_account_id = v_gid, updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
      PERFORM public._sync_quota_mirror_to_profile(v_uid);

      RETURN jsonb_build_object(
        'ok', true,
        'granted', false,
        'reason', 'ip_daily_limit',
        'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
      );
    END IF;
  END IF;

  INSERT INTO public.google_bind_bonus_claims (google_account_id, first_user_id, email, claimed_ip, bonus_granted, reason)
  VALUES (v_gid, v_uid, nullif(v_email, ''), v_ip, true, 'granted');

  INSERT INTO public.google_bind_ip_logs (ip_address, google_account_id, user_id, granted, reason)
  VALUES (v_ip, v_gid, v_uid, true, 'granted');

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + 1,
    has_claimed_google_bind_bonus = true,
    google_account_id = v_gid,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'granted', true,
    'grantedTickets', 1,
    'reason', 'granted',
    'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_google_bind_bonus(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_google_bind_bonus(text, text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 11. RPC: 能量集氣 → 6 顆原子合成 1 張召喚券（每日最多 2 次、UTC 跨日、30 秒冷卻）
--     生圖暫停期間仍可照常集能量與合成召喚券，絕不讓用戶白看廣告！
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_rewarded_ad_energy(
  p_user_id text,
  p_source text DEFAULT 'client_rpc',
  p_tx_id text DEFAULT NULL,
  p_ad_unit_id text DEFAULT NULL,
  p_raw_query text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_source text := CASE WHEN p_source = 'ssv' THEN 'ssv' ELSE 'client_rpc' END;
  v_tx text := nullif(pg_catalog.btrim(coalesce(p_tx_id, '')), '');
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_ssv_required boolean;
  v_daily_count integer;
  v_next_energy integer;
  v_crafted boolean := false;
  v_cd_left integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  SELECT ssv_required INTO v_ssv_required FROM public.app_runtime_config WHERE id = 1;
  IF coalesce(v_ssv_required, false) AND v_source <> 'ssv' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SSV_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);

  SELECT * INTO v_q
  FROM public.user_quota_state
  WHERE user_id = v_uid
  FOR UPDATE;

  IF v_tx IS NOT NULL THEN
    INSERT INTO public.admob_ssv_events (transaction_id, user_id, reward_kind, source, ad_unit_id, reward_amount, raw_query)
    VALUES (v_tx, v_uid, 'energy', v_source, p_ad_unit_id, 1, p_raw_query)
    ON CONFLICT (transaction_id) DO NOTHING;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'ok', true,
        'duplicate', true,
        'craftedTicket', false,
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
  END IF;

  v_daily_count := CASE
    WHEN v_q.last_ad_watch_date = v_today_utc THEN v_q.daily_ad_watch_count
    ELSE 0
  END;

  IF v_daily_count >= 2 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'DAILY_ENERGY_AD_LIMIT_REACHED',
      'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
    );
  END IF;

  IF v_source <> 'ssv' AND v_q.last_energy_ad_at IS NOT NULL THEN
    v_cd_left := CEIL(30.0 - EXTRACT(EPOCH FROM (pg_catalog.now() - v_q.last_energy_ad_at)))::integer;
    IF v_cd_left > 0 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'COOLDOWN_ACTIVE',
        'retryAfterSeconds', v_cd_left,
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
  END IF;

  v_next_energy := v_q.ad_energy_count + 1;
  IF v_next_energy >= 6 THEN
    v_crafted := true;
    v_next_energy := v_next_energy - 6;
  END IF;

  UPDATE public.user_quota_state
  SET
    ad_energy_count = v_next_energy,
    summon_tickets = summon_tickets + CASE WHEN v_crafted THEN 1 ELSE 0 END,
    daily_ad_watch_count = v_daily_count + 1,
    last_ad_watch_date = v_today_utc,
    last_energy_ad_at = pg_catalog.now(),
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'craftedTicket', v_crafted,
    'energyAdded', 1,
    'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_rewarded_ad_energy(text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_rewarded_ad_energy(text, text, text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 12. RPC: 小魚乾補聊激勵廣告（1 支廣告 = +10 條小魚乾、每日上限 2 支、與集氣獨立計數、30 秒冷卻）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_rewarded_ad_chat_fish(
  p_user_id text,
  p_source text DEFAULT 'client_rpc',
  p_tx_id text DEFAULT NULL,
  p_ad_unit_id text DEFAULT NULL,
  p_raw_query text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_source text := CASE WHEN p_source = 'ssv' THEN 'ssv' ELSE 'client_rpc' END;
  v_tx text := nullif(pg_catalog.btrim(coalesce(p_tx_id, '')), '');
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_ssv_required boolean;
  v_daily_chat_ads integer;
  v_cd_left integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  SELECT ssv_required INTO v_ssv_required FROM public.app_runtime_config WHERE id = 1;
  IF coalesce(v_ssv_required, false) AND v_source <> 'ssv' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SSV_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);

  SELECT * INTO v_q
  FROM public.user_quota_state
  WHERE user_id = v_uid
  FOR UPDATE;

  IF v_tx IS NOT NULL THEN
    INSERT INTO public.admob_ssv_events (transaction_id, user_id, reward_kind, source, ad_unit_id, reward_amount, raw_query)
    VALUES (v_tx, v_uid, 'chat_fish', v_source, p_ad_unit_id, 10, p_raw_query)
    ON CONFLICT (transaction_id) DO NOTHING;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'ok', true,
        'duplicate', true,
        'fishAdded', 0,
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
  END IF;

  v_daily_chat_ads := CASE
    WHEN v_q.last_chat_ad_watch_date = v_today_utc THEN v_q.daily_chat_ad_watch_count
    ELSE 0
  END;

  IF v_daily_chat_ads >= 2 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'DAILY_CHAT_AD_LIMIT_REACHED',
      'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
    );
  END IF;

  IF v_source <> 'ssv' AND v_q.last_chat_ad_at IS NOT NULL THEN
    v_cd_left := CEIL(30.0 - EXTRACT(EPOCH FROM (pg_catalog.now() - v_q.last_chat_ad_at)))::integer;
    IF v_cd_left > 0 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'COOLDOWN_ACTIVE',
        'retryAfterSeconds', v_cd_left,
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
  END IF;

  UPDATE public.user_quota_state
  SET
    fish_count = fish_count + 10,
    daily_chat_ad_watch_count = v_daily_chat_ads + 1,
    last_chat_ad_watch_date = v_today_utc,
    last_chat_ad_at = pg_catalog.now(),
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'fishAdded', 10,
    'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_rewarded_ad_chat_fish(text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_rewarded_ad_chat_fish(text, text, text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 13. RPC: 生圖前檢查與原子預扣（防連點、全站暫停檢查、失敗可完整退還）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_image_generation(
  p_user_id text,
  p_is_admin boolean DEFAULT false,
  p_skip_ticket boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_cfg public.app_runtime_config%ROWTYPE;
  v_q public.user_quota_state%ROWTYPE;
  v_res_id uuid;
  v_deduct integer := 0;
BEGIN
  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1;

  IF v_cfg.is_image_gen_paused AND NOT coalesce(p_is_admin, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'IMAGE_GEN_PAUSED',
      'pauseReason', v_cfg.pause_reason,
      'pausedAt', v_cfg.paused_at
    );
  END IF;

  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);

  SELECT * INTO v_q
  FROM public.user_quota_state
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT coalesce(p_is_admin, false) AND NOT coalesce(p_skip_ticket, false) THEN
    IF v_q.summon_tickets < 1 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'INSUFFICIENT_TICKETS',
        'summonTickets', v_q.summon_tickets
      );
    END IF;
    v_deduct := 1;
    UPDATE public.user_quota_state
    SET summon_tickets = summon_tickets - 1, updated_at = pg_catalog.now()
    WHERE user_id = v_uid;
    PERFORM public._sync_quota_mirror_to_profile(v_uid);
  END IF;

  INSERT INTO public.api_usage_logs (
    user_id, action, status, currency_type, currency_amount
  )
  VALUES (
    v_uid,
    'generateImage',
    'reserved',
    CASE WHEN v_deduct > 0 THEN 'ticket' ELSE 'none' END,
    v_deduct
  )
  RETURNING id INTO v_res_id;

  RETURN jsonb_build_object(
    'ok', true,
    'reservationId', v_res_id,
    'deductedTickets', v_deduct,
    'remainingTickets', GREATEST(0, v_q.summon_tickets - v_deduct)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_image_generation(text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_image_generation(text, boolean, boolean) TO service_role;

-- ----------------------------------------------------------------------------
-- 14. RPC: 生圖結算（成功確認 + 計費 + 預算/熔斷判定；失敗原子退還召喚券）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finalize_image_generation(
  p_reservation_id uuid,
  p_success boolean,
  p_model_used text DEFAULT NULL,
  p_prompt_tokens integer DEFAULT 0,
  p_output_tokens integer DEFAULT 0,
  p_cost_usd numeric DEFAULT 0,
  p_http_status integer DEFAULT 200,
  p_error_code text DEFAULT NULL,
  p_is_billing_exhausted boolean DEFAULT false,
  p_is_transient_429 boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_log public.api_usage_logs%ROWTYPE;
  v_cfg public.app_runtime_config%ROWTYPE;
  v_next_spent numeric(10, 4);
  v_next_failures integer;
  v_trigger_80_alert boolean := false;
  v_just_paused boolean := false;
  v_pause_reason text := NULL;
BEGIN
  SELECT * INTO v_log
  FROM public.api_usage_logs
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'RESERVATION_NOT_FOUND');
  END IF;

  IF v_log.status <> 'reserved' THEN
    RETURN jsonb_build_object('ok', true, 'alreadyFinalized', true, 'status', v_log.status);
  END IF;

  SELECT * INTO v_cfg
  FROM public.app_runtime_config
  WHERE id = 1
  FOR UPDATE;

  IF p_success THEN
    v_next_spent := v_cfg.budget_spent_usd + GREATEST(0, coalesce(p_cost_usd, 0));
    v_next_failures := 0;

    UPDATE public.api_usage_logs
    SET
      status = 'confirmed',
      model_used = p_model_used,
      prompt_tokens = GREATEST(0, coalesce(p_prompt_tokens, 0)),
      output_tokens = GREATEST(0, coalesce(p_output_tokens, 0)),
      estimated_cost_usd = GREATEST(0, coalesce(p_cost_usd, 0)),
      http_status = p_http_status,
      updated_at = pg_catalog.now()
    WHERE id = p_reservation_id;
  ELSE
    -- 失敗退還預扣召喚券
    IF v_log.user_id IS NOT NULL AND v_log.currency_type = 'ticket' AND v_log.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET summon_tickets = summon_tickets + v_log.currency_amount, updated_at = pg_catalog.now()
      WHERE user_id = v_log.user_id;
      PERFORM public._sync_quota_mirror_to_profile(v_log.user_id);
    END IF;

    v_next_spent := v_cfg.budget_spent_usd;
    -- 偶發單次 429 僅 +1（< 3 不會觸發全站暫停）；連續失敗達 3 次或帳單/額度歸零錯誤才自動觸發全站暫停
    v_next_failures := CASE
      WHEN coalesce(p_is_billing_exhausted, false) THEN GREATEST(3, v_cfg.consecutive_image_failures + 1)
      ELSE v_cfg.consecutive_image_failures + 1
    END;

    UPDATE public.api_usage_logs
    SET
      status = 'refunded',
      model_used = p_model_used,
      http_status = p_http_status,
      error_code = p_error_code,
      updated_at = pg_catalog.now()
    WHERE id = p_reservation_id;
  END IF;

  -- 檢查 80% 預算警示（每個預算週期只觸發一次）
  IF v_next_spent >= (v_cfg.budget_limit_usd * 0.80)
     AND v_cfg.budget_80_alert_sent_cycle < v_cfg.budget_cycle_id THEN
    v_trigger_80_alert := true;
    INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
    VALUES (
      'budget_80_pct',
      'warning',
      '⚠️ Gemini API 預估花費已達預算 80%',
      pg_catalog.format(
        '目前累計預估花費 US$%s / 上限 US$%s（第 %s 週期），請準備儲值或留意用量。',
        round(v_next_spent, 4),
        round(v_cfg.budget_limit_usd, 2),
        v_cfg.budget_cycle_id
      ),
      jsonb_build_object(
        'spentUsd', v_next_spent,
        'limitUsd', v_cfg.budget_limit_usd,
        'cycleId', v_cfg.budget_cycle_id
      )
    );
  END IF;

  -- 檢查全站生圖暫停熔斷條件：
  -- 1) 帳單/額度歸零錯誤；2) 連續失敗達 3 次；3) 累計預估花費達設定上限（US$25）
  IF NOT v_cfg.is_image_gen_paused THEN
    IF coalesce(p_is_billing_exhausted, false) THEN
      v_just_paused := true;
      v_pause_reason := 'billing_quota_exhausted';
    ELSIF v_next_failures >= 3 THEN
      v_just_paused := true;
      v_pause_reason := 'consecutive_failures_3';
    ELSIF v_next_spent >= v_cfg.budget_limit_usd THEN
      v_just_paused := true;
      v_pause_reason := 'budget_cap_reached';
    END IF;

    IF v_just_paused THEN
      INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
      VALUES (
        'image_gen_auto_paused',
        'critical',
        '🚨 全站生圖服務已自動暫停（破產欠條啟動）',
        pg_catalog.format(
          '觸發原因：%s｜累計花費：US$%s / US$%s｜連續失敗：%s 次。用戶額度與召喚券已安全鎖定保留。',
          v_pause_reason,
          round(v_next_spent, 4),
          round(v_cfg.budget_limit_usd, 2),
          v_next_failures
        ),
        jsonb_build_object(
          'reason', v_pause_reason,
          'spentUsd', v_next_spent,
          'limitUsd', v_cfg.budget_limit_usd,
          'consecutiveFailures', v_next_failures
        )
      );
    END IF;
  END IF;

  UPDATE public.app_runtime_config
  SET
    budget_spent_usd = v_next_spent,
    consecutive_image_failures = v_next_failures,
    budget_80_alert_sent_cycle = CASE WHEN v_trigger_80_alert THEN v_cfg.budget_cycle_id ELSE v_cfg.budget_80_alert_sent_cycle END,
    is_image_gen_paused = CASE WHEN v_just_paused THEN true ELSE v_cfg.is_image_gen_paused END,
    pause_reason = CASE WHEN v_just_paused THEN v_pause_reason ELSE v_cfg.pause_reason END,
    paused_at = CASE WHEN v_just_paused THEN pg_catalog.now() ELSE v_cfg.paused_at END,
    updated_at = pg_catalog.now()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'ok', true,
    'refunded', (NOT p_success AND v_log.currency_amount > 0),
    'budgetSpentUsd', v_next_spent,
    'budgetLimitUsd', v_cfg.budget_limit_usd,
    'consecutiveFailures', v_next_failures,
    'isImageGenPaused', (v_cfg.is_image_gen_paused OR v_just_paused),
    'justPaused', v_just_paused,
    'pauseReason', coalesce(v_pause_reason, v_cfg.pause_reason),
    'trigger80Alert', v_trigger_80_alert
  );
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_image_generation(uuid, boolean, text, integer, integer, numeric, integer, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_image_generation(uuid, boolean, text, integer, integer, numeric, integer, text, boolean, boolean) TO service_role;

-- ----------------------------------------------------------------------------
-- 15. RPC: 聊天前檢查與原子預扣（嚴格小魚乾計費：每則扣 1 🐟 + 每日上限免費 20 / 補聊最高 +20 / VIP 40）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_chat_message(
  p_user_id text,
  p_is_admin boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_is_vip_active boolean;
  v_daily_chat integer;
  v_daily_chat_ads integer;
  v_effective_limit integer;
  v_deduct integer := 0;
  v_res_id uuid;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);

  SELECT * INTO v_q
  FROM public.user_quota_state
  WHERE user_id = v_uid
  FOR UPDATE;

  v_is_vip_active := coalesce(p_is_admin, false) OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());
  v_daily_chat := CASE WHEN v_q.last_chat_date = v_today_utc THEN v_q.daily_chat_count ELSE 0 END;
  v_daily_chat_ads := CASE WHEN v_q.last_chat_ad_watch_date = v_today_utc THEN v_q.daily_chat_ad_watch_count ELSE 0 END;

  v_effective_limit := CASE
    WHEN coalesce(p_is_admin, false) THEN 999999
    WHEN v_is_vip_active THEN 40
    ELSE 20 + LEAST(2, v_daily_chat_ads) * 10
  END;

  IF NOT coalesce(p_is_admin, false) THEN
    IF v_daily_chat >= v_effective_limit THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'DAILY_CHAT_LIMIT_REACHED',
        'isVip', v_is_vip_active,
        'dailyChatCount', v_daily_chat,
        'dailyChatLimit', v_effective_limit,
        'dailyChatAdWatchCount', v_daily_chat_ads,
        'canWatchChatAd', (NOT v_is_vip_active AND v_daily_chat_ads < 2),
        'fishCount', v_q.fish_count
      );
    END IF;

    IF v_q.fish_count < 1 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'INSUFFICIENT_FISH',
        'isVip', v_is_vip_active,
        'dailyChatCount', v_daily_chat,
        'dailyChatLimit', v_effective_limit,
        'dailyChatAdWatchCount', v_daily_chat_ads,
        'canWatchChatAd', (v_daily_chat_ads < 2),
        'fishCount', v_q.fish_count
      );
    END IF;

    v_deduct := 1;
    UPDATE public.user_quota_state
    SET
      fish_count = fish_count - 1,
      daily_chat_count = v_daily_chat + 1,
      last_chat_date = v_today_utc,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;

    PERFORM public._sync_quota_mirror_to_profile(v_uid);
  END IF;

  INSERT INTO public.api_usage_logs (
    user_id,
    action,
    status,
    currency_type,
    currency_amount
  )
  VALUES (
    v_uid,
    CASE WHEN v_is_vip_active THEN 'chat_standard' ELSE 'chat_flash' END,
    'reserved',
    CASE WHEN v_deduct > 0 THEN 'fish' ELSE 'none' END,
    v_deduct
  )
  RETURNING id INTO v_res_id;

  RETURN jsonb_build_object(
    'ok', true,
    'reservationId', v_res_id,
    'isVip', v_is_vip_active,
    'remainingFish', GREATEST(0, v_q.fish_count - v_deduct),
    'dailyChatCount', CASE WHEN v_deduct > 0 THEN v_daily_chat + 1 ELSE v_daily_chat END,
    'dailyChatLimit', v_effective_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_chat_message(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_chat_message(text, boolean) TO service_role;

-- ----------------------------------------------------------------------------
-- 16. RPC: 聊天結算（成功累加成本與 80%/100% 預算檢查；失敗退還 1 🐟 與今日次數）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finalize_chat_message(
  p_reservation_id uuid,
  p_success boolean,
  p_model_used text DEFAULT NULL,
  p_prompt_tokens integer DEFAULT 0,
  p_output_tokens integer DEFAULT 0,
  p_cost_usd numeric DEFAULT 0,
  p_http_status integer DEFAULT 200,
  p_error_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_log public.api_usage_logs%ROWTYPE;
  v_cfg public.app_runtime_config%ROWTYPE;
  v_next_spent numeric(10, 4);
  v_trigger_80_alert boolean := false;
  v_just_paused boolean := false;
BEGIN
  SELECT * INTO v_log
  FROM public.api_usage_logs
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'RESERVATION_NOT_FOUND');
  END IF;

  IF v_log.status <> 'reserved' THEN
    RETURN jsonb_build_object('ok', true, 'alreadyFinalized', true);
  END IF;

  SELECT * INTO v_cfg
  FROM public.app_runtime_config
  WHERE id = 1
  FOR UPDATE;

  IF p_success THEN
    v_next_spent := v_cfg.budget_spent_usd + GREATEST(0, coalesce(p_cost_usd, 0));
    UPDATE public.api_usage_logs
    SET
      status = 'confirmed',
      model_used = p_model_used,
      prompt_tokens = GREATEST(0, coalesce(p_prompt_tokens, 0)),
      output_tokens = GREATEST(0, coalesce(p_output_tokens, 0)),
      estimated_cost_usd = GREATEST(0, coalesce(p_cost_usd, 0)),
      http_status = p_http_status,
      updated_at = pg_catalog.now()
    WHERE id = p_reservation_id;
  ELSE
    IF v_log.user_id IS NOT NULL AND v_log.currency_type = 'fish' AND v_log.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET
        fish_count = fish_count + v_log.currency_amount,
        daily_chat_count = GREATEST(0, daily_chat_count - 1),
        updated_at = pg_catalog.now()
      WHERE user_id = v_log.user_id;
      PERFORM public._sync_quota_mirror_to_profile(v_log.user_id);
    END IF;
    v_next_spent := v_cfg.budget_spent_usd;
    UPDATE public.api_usage_logs
    SET
      status = 'refunded',
      model_used = p_model_used,
      http_status = p_http_status,
      error_code = p_error_code,
      updated_at = pg_catalog.now()
    WHERE id = p_reservation_id;
  END IF;

  IF v_next_spent >= (v_cfg.budget_limit_usd * 0.80)
     AND v_cfg.budget_80_alert_sent_cycle < v_cfg.budget_cycle_id THEN
    v_trigger_80_alert := true;
    INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
    VALUES (
      'budget_80_pct',
      'warning',
      '⚠️ Gemini API 預估花費已達預算 80%',
      pg_catalog.format(
        '目前累計預估花費 US$%s / 上限 US$%s（第 %s 週期），請準備儲值或留意用量。',
        round(v_next_spent, 4),
        round(v_cfg.budget_limit_usd, 2),
        v_cfg.budget_cycle_id
      ),
      jsonb_build_object(
        'spentUsd', v_next_spent,
        'limitUsd', v_cfg.budget_limit_usd,
        'cycleId', v_cfg.budget_cycle_id
      )
    );
  END IF;

  IF NOT v_cfg.is_image_gen_paused AND v_next_spent >= v_cfg.budget_limit_usd THEN
    v_just_paused := true;
    INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
    VALUES (
      'image_gen_auto_paused',
      'critical',
      '🚨 API 累計預估花費達上限，已自動暫停生圖服務',
      pg_catalog.format(
        '累計預估花費已達 US$%s / US$%s，全站生圖服務已自動切換為破產欠條狀態。',
        round(v_next_spent, 4),
        round(v_cfg.budget_limit_usd, 2)
      ),
      jsonb_build_object('reason', 'budget_cap_reached', 'spentUsd', v_next_spent, 'limitUsd', v_cfg.budget_limit_usd)
    );
  END IF;

  UPDATE public.app_runtime_config
  SET
    budget_spent_usd = v_next_spent,
    budget_80_alert_sent_cycle = CASE WHEN v_trigger_80_alert THEN v_cfg.budget_cycle_id ELSE v_cfg.budget_80_alert_sent_cycle END,
    is_image_gen_paused = CASE WHEN v_just_paused THEN true ELSE v_cfg.is_image_gen_paused END,
    pause_reason = CASE WHEN v_just_paused THEN 'budget_cap_reached' ELSE v_cfg.pause_reason END,
    paused_at = CASE WHEN v_just_paused THEN pg_catalog.now() ELSE v_cfg.paused_at END,
    updated_at = pg_catalog.now()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'ok', true,
    'refunded', (NOT p_success AND v_log.currency_amount > 0),
    'budgetSpentUsd', v_next_spent,
    'budgetLimitUsd', v_cfg.budget_limit_usd,
    'trigger80Alert', v_trigger_80_alert,
    'justPaused', v_just_paused
  );
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_chat_message(uuid, boolean, text, integer, integer, numeric, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_chat_message(uuid, boolean, text, integer, integer, numeric, integer, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 17. RPC: 非扣點 Gemini 呼叫（如 vision_flash / dialogue_flash_lite）成本記帳
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_aux_api_cost(
  p_user_id text,
  p_action text,
  p_model_used text,
  p_prompt_tokens integer,
  p_output_tokens integer,
  p_cost_usd numeric,
  p_http_status integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg public.app_runtime_config%ROWTYPE;
  v_next_spent numeric(10, 4);
  v_trigger_80_alert boolean := false;
  v_just_paused boolean := false;
BEGIN
  INSERT INTO public.api_usage_logs (
    user_id, action, model_used, status, currency_type, currency_amount,
    prompt_tokens, output_tokens, estimated_cost_usd, http_status
  )
  VALUES (
    nullif(pg_catalog.btrim(coalesce(p_user_id, '')), ''),
    coalesce(nullif(p_action, ''), 'vision_flash'),
    p_model_used,
    CASE WHEN p_http_status BETWEEN 200 AND 299 THEN 'confirmed' ELSE 'failed' END,
    'none',
    0,
    GREATEST(0, coalesce(p_prompt_tokens, 0)),
    GREATEST(0, coalesce(p_output_tokens, 0)),
    GREATEST(0, coalesce(p_cost_usd, 0)),
    p_http_status
  );

  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1 FOR UPDATE;
  v_next_spent := v_cfg.budget_spent_usd + GREATEST(0, coalesce(p_cost_usd, 0));

  IF v_next_spent >= (v_cfg.budget_limit_usd * 0.80)
     AND v_cfg.budget_80_alert_sent_cycle < v_cfg.budget_cycle_id THEN
    v_trigger_80_alert := true;
    INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
    VALUES (
      'budget_80_pct',
      'warning',
      '⚠️ Gemini API 預估花費已達預算 80%',
      pg_catalog.format(
        '目前累計預估花費 US$%s / 上限 US$%s（第 %s 週期）。',
        round(v_next_spent, 4),
        round(v_cfg.budget_limit_usd, 2),
        v_cfg.budget_cycle_id
      ),
      jsonb_build_object('spentUsd', v_next_spent, 'limitUsd', v_cfg.budget_limit_usd, 'cycleId', v_cfg.budget_cycle_id)
    );
  END IF;

  IF NOT v_cfg.is_image_gen_paused AND v_next_spent >= v_cfg.budget_limit_usd THEN
    v_just_paused := true;
    INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
    VALUES (
      'image_gen_auto_paused',
      'critical',
      '🚨 API 累計預估花費達上限，已自動暫停生圖服務',
      pg_catalog.format('累計預估花費已達 US$%s / US$%s。', round(v_next_spent, 4), round(v_cfg.budget_limit_usd, 2)),
      jsonb_build_object('reason', 'budget_cap_reached', 'spentUsd', v_next_spent, 'limitUsd', v_cfg.budget_limit_usd)
    );
  END IF;

  UPDATE public.app_runtime_config
  SET
    budget_spent_usd = v_next_spent,
    budget_80_alert_sent_cycle = CASE WHEN v_trigger_80_alert THEN v_cfg.budget_cycle_id ELSE v_cfg.budget_80_alert_sent_cycle END,
    is_image_gen_paused = CASE WHEN v_just_paused THEN true ELSE v_cfg.is_image_gen_paused END,
    pause_reason = CASE WHEN v_just_paused THEN 'budget_cap_reached' ELSE v_cfg.pause_reason END,
    paused_at = CASE WHEN v_just_paused THEN pg_catalog.now() ELSE v_cfg.paused_at END,
    updated_at = pg_catalog.now()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'ok', true,
    'budgetSpentUsd', v_next_spent,
    'budgetLimitUsd', v_cfg.budget_limit_usd,
    'trigger80Alert', v_trigger_80_alert,
    'justPaused', v_just_paused
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_aux_api_cost(text, text, text, integer, integer, numeric, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_aux_api_cost(text, text, text, integer, integer, numeric, integer) TO service_role;

-- ----------------------------------------------------------------------------
-- 18. RPC: Google Play 驗單成功後原子入帳（以 purchase_token 唯一鍵防重放，嚴禁重複發放）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.grant_verified_play_purchase(
  p_purchase_token text,
  p_user_id text,
  p_user_email text,
  p_product_id text,
  p_product_type text,
  p_verification_status text,
  p_play_order_id text DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL,
  p_raw_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token text := pg_catalog.btrim(coalesce(p_purchase_token, ''));
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_user_email, '')));
  v_sku text := pg_catalog.btrim(coalesce(p_product_id, ''));
  v_type text := CASE WHEN p_product_type = 'subs' THEN 'subs' ELSE 'inapp' END;
  v_existing public.play_purchase_receipts%ROWTYPE;
  v_q public.user_quota_state%ROWTYPE;
  v_add_tickets integer := 0;
  v_add_fish integer := 0;
  v_grants_vip boolean := false;
  v_new_expiry timestamptz;
  v_month_key text := to_char(pg_catalog.now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_vip_monthly_granted boolean := false;
BEGIN
  IF v_token = '' OR v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'status', 'rejected', 'message', 'Missing purchaseToken or authenticated user');
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('play_receipt:' || v_token));
  PERFORM public.ensure_user_quota_row(v_uid, v_email, NULL);

  SELECT * INTO v_existing
  FROM public.play_purchase_receipts
  WHERE purchase_token = v_token
  FOR UPDATE;

  IF FOUND THEN
    IF v_type = 'inapp' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'message', '此購買憑證已領取過，無法重複兌換'
      );
    END IF;

    IF v_existing.user_id IS NOT NULL AND v_existing.user_id <> '' AND v_existing.user_id <> v_uid THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'message', '此訂閱憑證已綁定其他帳號'
      );
    END IF;

    -- 同帳號恢復或續訂檢查：僅更新到期日，月卡贈券依月份防重不重複發
    SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;
    v_new_expiry := GREATEST(
      coalesce(v_q.vip_expiry, pg_catalog.now()),
      coalesce(p_expires_at, v_existing.expires_at, pg_catalog.now() + interval '31 days')
    );

    -- 若已進入新續訂月份且 Google 確認仍有效，補發本月月卡 2 張召喚券（既有規則不變）
    IF v_new_expiry > pg_catalog.now() AND v_q.last_vip_monthly_grant <> v_month_key THEN
      v_add_tickets := 2;
      v_vip_monthly_granted := true;
    END IF;

    UPDATE public.play_purchase_receipts
    SET
      expires_at = v_new_expiry,
      play_order_id = coalesce(p_play_order_id, play_order_id),
      verification_status = p_verification_status,
      raw_payload = coalesce(p_raw_payload, raw_payload),
      updated_at = pg_catalog.now()
    WHERE purchase_token = v_token;

    UPDATE public.user_quota_state
    SET
      is_vip = (v_new_expiry > pg_catalog.now()),
      vip_expiry = v_new_expiry,
      summon_tickets = summon_tickets + v_add_tickets,
      last_vip_monthly_grant = CASE WHEN v_vip_monthly_granted THEN v_month_key ELSE last_vip_monthly_grant END,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;

    PERFORM public._sync_quota_mirror_to_profile(v_uid);

    RETURN jsonb_build_object(
      'ok', true,
      'status', 'already_verified',
      'grantedTickets', v_add_tickets,
      'grantedFish', 0,
      'expiresAt', v_new_expiry,
      'orderId', coalesce(p_play_order_id, v_existing.play_order_id),
      'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
    );
  END IF;

  -- 新憑證發放商品（保留既有 SKU 與月卡規則）
  IF v_sku IN ('summon_ticket_1', 'single_summon_ticket') THEN
    v_add_tickets := 1;
  ELSIF v_sku = 'summon_ticket_5' THEN
    v_add_tickets := 5;
  ELSIF v_sku IN ('fish_pack_small', 'fish_pack_150') THEN
    v_add_fish := 150;
  ELSIF v_sku = 'fish_pack_large' THEN
    v_add_fish := 600;
  ELSIF v_sku = 'mochi_vip_monthly' THEN
    v_grants_vip := true;
  ELSE
    RETURN jsonb_build_object('ok', false, 'status', 'rejected', 'message', 'Unsupported SKU: ' || v_sku);
  END IF;

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF v_grants_vip THEN
    v_new_expiry := GREATEST(
      coalesce(v_q.vip_expiry, pg_catalog.now()),
      coalesce(p_expires_at, pg_catalog.now() + interval '31 days')
    );
    IF v_q.last_vip_monthly_grant <> v_month_key THEN
      v_add_tickets := 2;
      v_vip_monthly_granted := true;
    END IF;
  END IF;

  INSERT INTO public.play_purchase_receipts (
    purchase_token, user_id, user_email, product_id, product_type,
    verification_status, play_order_id, expires_at, raw_payload, updated_at
  )
  VALUES (
    v_token, v_uid, nullif(v_email, ''), v_sku, v_type,
    p_verification_status, p_play_order_id, v_new_expiry, coalesce(p_raw_payload, '{}'::jsonb), pg_catalog.now()
  );

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + v_add_tickets,
    fish_count = fish_count + v_add_fish,
    is_vip = CASE WHEN v_grants_vip THEN true ELSE is_vip END,
    vip_expiry = CASE WHEN v_grants_vip THEN v_new_expiry ELSE vip_expiry END,
    last_vip_monthly_grant = CASE WHEN v_vip_monthly_granted THEN v_month_key ELSE last_vip_monthly_grant END,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'status', p_verification_status,
    'grantedTickets', v_add_tickets,
    'grantedFish', v_add_fish,
    'expiresAt', v_new_expiry,
    'orderId', p_play_order_id,
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) TO service_role;

-- ----------------------------------------------------------------------------
-- 19. RPC: 每日簽到（後端 UTC 權威驗證，保留既有 10 日里程碑與月卡規則）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_daily_check_in_server(
  p_user_id text,
  p_email text DEFAULT NULL,
  p_banner_boost boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_is_admin boolean := (v_email = 'admin@example.com');
  v_is_vip_active boolean;
  v_next_days integer;
  v_is_milestone boolean;
  v_base_fish integer;
  v_daily_fish integer;
  v_milestone_fish integer;
  v_milestone_tickets integer;
  v_total_fish integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, v_email, NULL);

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF v_q.last_check_in_date = v_today_utc THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'ALREADY_CHECKED_IN',
      'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
    );
  END IF;

  v_is_vip_active := v_is_admin OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());
  v_next_days := v_q.total_check_in_days + 1;
  v_is_milestone := (v_next_days % 10 = 0);
  v_base_fish := CASE WHEN v_is_vip_active THEN 10 ELSE 5 END;
  v_daily_fish := CASE WHEN coalesce(p_banner_boost, false) OR v_is_admin THEN v_base_fish * 2 ELSE v_base_fish END;
  v_milestone_fish := CASE WHEN v_is_milestone THEN (CASE WHEN v_is_vip_active THEN 100 ELSE 50 END) ELSE 0 END;
  v_milestone_tickets := CASE WHEN v_is_milestone THEN 1 ELSE 0 END;
  v_total_fish := v_daily_fish + v_milestone_fish;

  UPDATE public.user_quota_state
  SET
    fish_count = fish_count + v_total_fish,
    summon_tickets = summon_tickets + v_milestone_tickets,
    last_check_in_date = v_today_utc,
    total_check_in_days = v_next_days,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'totalCheckInDays', v_next_days,
    'isMilestone10', v_is_milestone,
    'isVip', v_is_vip_active,
    'bannerBoost', (coalesce(p_banner_boost, false) OR v_is_admin),
    'grantedFish', v_total_fish,
    'grantedTickets', v_milestone_tickets,
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_daily_check_in_server(text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_check_in_server(text, text, boolean) TO service_role;

-- ----------------------------------------------------------------------------
-- 20. RPC: 遊戲互動小魚乾獎勵（摸頭驚喜 / 升級 / 番茄鐘 — 後端設安全上限防刷）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_activity_fish_reward(
  p_user_id text,
  p_kind text,
  p_amount integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_kind text := lower(pg_catalog.btrim(coalesce(p_kind, '')));
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_q public.user_quota_state%ROWTYPE;
  v_safe_amount integer := GREATEST(1, LEAST(coalesce(p_amount, 1), 20));
  v_daily_gifts integer;
  v_daily_activity integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  v_daily_gifts := CASE WHEN v_q.last_surprise_gift_date = v_today_utc THEN v_q.daily_surprise_gift_count ELSE 0 END;
  v_daily_activity := CASE WHEN v_q.last_activity_fish_date = v_today_utc THEN v_q.daily_activity_fish_earned ELSE 0 END;

  IF v_kind = 'surprise_gift' THEN
    IF v_daily_gifts >= 6 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'DAILY_SURPRISE_LIMIT');
    END IF;
    v_safe_amount := LEAST(v_safe_amount, 3);
    UPDATE public.user_quota_state
    SET
      fish_count = fish_count + v_safe_amount,
      daily_surprise_gift_count = v_daily_gifts + 1,
      last_surprise_gift_date = v_today_utc,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;
  ELSE
    -- 番茄鐘 / 升級等互動獎勵：每日上限 30 條防腳本刷魚
    IF v_daily_activity >= 30 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'DAILY_ACTIVITY_FISH_LIMIT');
    END IF;
    v_safe_amount := LEAST(v_safe_amount, 30 - v_daily_activity);
    UPDATE public.user_quota_state
    SET
      fish_count = fish_count + v_safe_amount,
      daily_activity_fish_earned = v_daily_activity + v_safe_amount,
      last_activity_fish_date = v_today_utc,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;
  END IF;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'grantedFish', v_safe_amount,
    'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_activity_fish_reward(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_activity_fish_reward(text, text, integer) TO service_role;

-- ----------------------------------------------------------------------------
-- 21. RPC: 親友禮包兌換碼後端權威入帳（包裝既有 redeem_gift_code 並直接原子入帳）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.apply_redeem_code_server(
  p_user_id text,
  p_email text,
  p_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_res jsonb;
  v_vip_days integer;
  v_bonus_tickets integer;
  v_bonus_fish integer;
  v_q public.user_quota_state%ROWTYPE;
  v_new_expiry timestamptz;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, v_email, NULL);

  v_res := public.redeem_gift_code(p_code, v_uid);
  IF coalesce((v_res ->> 'ok')::boolean, false) = false THEN
    RETURN v_res;
  END IF;

  v_vip_days := GREATEST(0, coalesce((v_res ->> 'vip_days')::integer, 0));
  v_bonus_tickets := GREATEST(0, coalesce((v_res ->> 'bonus_tickets')::integer, 0));
  v_bonus_fish := GREATEST(0, coalesce((v_res ->> 'bonus_fish')::integer, 0));

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF v_vip_days > 0 THEN
    v_new_expiry := GREATEST(coalesce(v_q.vip_expiry, pg_catalog.now()), pg_catalog.now()) + (v_vip_days || ' days')::interval;
  END IF;

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + v_bonus_tickets,
    fish_count = fish_count + v_bonus_fish,
    is_vip = CASE WHEN v_vip_days > 0 THEN true ELSE is_vip END,
    vip_expiry = CASE WHEN v_vip_days > 0 THEN v_new_expiry ELSE vip_expiry END,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN v_res || jsonb_build_object(
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.apply_redeem_code_server(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_redeem_code_server(text, text, text) TO service_role;

-- ----------------------------------------------------------------------------
-- 22. RPC: 站長後台管理（更新開關、解除生圖暫停並發送恢復廣播、重設預算週期）
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_ops_dashboard()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg public.app_runtime_config%ROWTYPE;
  v_alerts jsonb;
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_today_images integer;
  v_today_chats integer;
  v_today_cost numeric(10, 4);
  v_bind_claims_24h integer;
BEGIN
  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1;

  SELECT coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_alerts
  FROM (
    SELECT id, alert_type, severity, title, message, metadata, is_acknowledged, created_at
    FROM public.admin_alerts
    ORDER BY created_at DESC
    LIMIT 30
  ) t;

  SELECT
    count(*) FILTER (WHERE action = 'generateImage' AND status = 'confirmed'),
    count(*) FILTER (WHERE action IN ('chat_flash', 'chat_standard') AND status = 'confirmed'),
    coalesce(sum(estimated_cost_usd) FILTER (WHERE status = 'confirmed'), 0)
  INTO v_today_images, v_today_chats, v_today_cost
  FROM public.api_usage_logs
  WHERE (created_at AT TIME ZONE 'UTC')::date = v_today_utc;

  SELECT count(*) INTO v_bind_claims_24h
  FROM public.google_bind_ip_logs
  WHERE granted = true
    AND created_at >= pg_catalog.now() - interval '24 hours';

  RETURN jsonb_build_object(
    'ok', true,
    'config', jsonb_build_object(
      'enableGoogleBindBonus', v_cfg.enable_google_bind_bonus,
      'isImageGenPaused', v_cfg.is_image_gen_paused,
      'pauseReason', v_cfg.pause_reason,
      'pausedAt', v_cfg.paused_at,
      'consecutiveImageFailures', v_cfg.consecutive_image_failures,
      'budgetLimitUsd', v_cfg.budget_limit_usd,
      'budgetSpentUsd', v_cfg.budget_spent_usd,
      'budgetPercent', CASE WHEN v_cfg.budget_limit_usd > 0 THEN round((v_cfg.budget_spent_usd / v_cfg.budget_limit_usd) * 100.0, 2) ELSE 0 END,
      'budgetCycleId', v_cfg.budget_cycle_id,
      'budget80AlertSent', (v_cfg.budget_80_alert_sent_cycle >= v_cfg.budget_cycle_id),
      'broadcastId', v_cfg.broadcast_id,
      'broadcastMessage', v_cfg.broadcast_message,
      'restoredAt', v_cfg.restored_at,
      'ssvRequired', v_cfg.ssv_required,
      'updatedAt', v_cfg.updated_at
    ),
    'stats', jsonb_build_object(
      'todayUtc', v_today_utc::text,
      'todayImages', coalesce(v_today_images, 0),
      'todayChats', coalesce(v_today_chats, 0),
      'todayCostUsd', coalesce(v_today_cost, 0),
      'bindBonusesGranted24h', coalesce(v_bind_claims_24h, 0)
    ),
    'alerts', v_alerts
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_ops_dashboard() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_ops_dashboard() TO service_role;

CREATE OR REPLACE FUNCTION public.admin_update_runtime_config(
  p_enable_google_bind_bonus boolean DEFAULT NULL,
  p_is_image_gen_paused boolean DEFAULT NULL,
  p_pause_reason text DEFAULT NULL,
  p_budget_limit_usd numeric DEFAULT NULL,
  p_reset_budget_spend boolean DEFAULT false,
  p_ssv_required boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg public.app_runtime_config%ROWTYPE;
  v_next_cycle integer;
BEGIN
  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1 FOR UPDATE;
  v_next_cycle := CASE WHEN coalesce(p_reset_budget_spend, false) THEN v_cfg.budget_cycle_id + 1 ELSE v_cfg.budget_cycle_id END;

  UPDATE public.app_runtime_config
  SET
    enable_google_bind_bonus = coalesce(p_enable_google_bind_bonus, enable_google_bind_bonus),
    is_image_gen_paused = coalesce(p_is_image_gen_paused, is_image_gen_paused),
    pause_reason = CASE
      WHEN p_is_image_gen_paused = false THEN NULL
      WHEN p_is_image_gen_paused = true THEN coalesce(nullif(p_pause_reason, ''), 'manual_admin_pause')
      ELSE pause_reason
    END,
    paused_at = CASE
      WHEN p_is_image_gen_paused = true THEN pg_catalog.now()
      WHEN p_is_image_gen_paused = false THEN NULL
      ELSE paused_at
    END,
    consecutive_image_failures = CASE WHEN p_is_image_gen_paused = false THEN 0 ELSE consecutive_image_failures END,
    budget_limit_usd = CASE
      WHEN p_budget_limit_usd IS NOT NULL AND p_budget_limit_usd > 0 THEN p_budget_limit_usd
      ELSE budget_limit_usd
    END,
    budget_spent_usd = CASE WHEN coalesce(p_reset_budget_spend, false) THEN 0 ELSE budget_spent_usd END,
    budget_cycle_id = v_next_cycle,
    ssv_required = coalesce(p_ssv_required, ssv_required),
    updated_at = pg_catalog.now()
  WHERE id = 1;

  RETURN public.admin_get_ops_dashboard();
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_runtime_config(boolean, boolean, text, numeric, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_runtime_config(boolean, boolean, text, numeric, boolean, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_resume_and_broadcast(
  p_broadcast_message text,
  p_reset_budget_spend boolean DEFAULT true,
  p_add_budget_usd numeric DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg public.app_runtime_config%ROWTYPE;
  v_msg text := nullif(pg_catalog.btrim(coalesce(p_broadcast_message, '')), '');
  v_broadcast_id text := 'restore_' || (EXTRACT(EPOCH FROM pg_catalog.now()) * 1000)::bigint::text;
  v_next_cycle integer;
  v_next_limit numeric(10, 4);
  v_next_spent numeric(10, 4);
BEGIN
  IF v_msg IS NULL THEN
    v_msg := '💳 刷卡成功！開發者原地復活，API 額度已補滿，快回來召喚你的 Q 版桌寵吧！';
  END IF;

  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1 FOR UPDATE;

  v_next_limit := CASE
    WHEN coalesce(p_add_budget_usd, 0) > 0 THEN v_cfg.budget_limit_usd + p_add_budget_usd
    ELSE v_cfg.budget_limit_usd
  END;

  IF coalesce(p_reset_budget_spend, true) THEN
    v_next_spent := 0;
    v_next_cycle := v_cfg.budget_cycle_id + 1;
  ELSE
    v_next_spent := v_cfg.budget_spent_usd;
    v_next_cycle := CASE WHEN v_next_limit > v_cfg.budget_limit_usd THEN v_cfg.budget_cycle_id + 1 ELSE v_cfg.budget_cycle_id END;
  END IF;

  UPDATE public.app_runtime_config
  SET
    is_image_gen_paused = false,
    pause_reason = NULL,
    paused_at = NULL,
    consecutive_image_failures = 0,
    budget_limit_usd = v_next_limit,
    budget_spent_usd = v_next_spent,
    budget_cycle_id = v_next_cycle,
    broadcast_id = v_broadcast_id,
    broadcast_message = v_msg,
    restored_at = pg_catalog.now(),
    updated_at = pg_catalog.now()
  WHERE id = 1;

  INSERT INTO public.admin_alerts (alert_type, severity, title, message, metadata)
  VALUES (
    'image_gen_resumed_broadcast',
    'info',
    '💳 已解除生圖暫停並發送恢復廣播',
    v_msg,
    jsonb_build_object(
      'broadcastId', v_broadcast_id,
      'budgetSpentUsd', v_next_spent,
      'budgetLimitUsd', v_next_limit,
      'cycleId', v_next_cycle
    )
  );

  RETURN public.admin_get_ops_dashboard() || jsonb_build_object(
    'broadcastId', v_broadcast_id,
    'broadcastMessage', v_msg
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_resume_and_broadcast(text, boolean, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resume_and_broadcast(text, boolean, numeric) TO service_role;

-- ----------------------------------------------------------------------------
-- 23. 更新 delete_my_account：刪除 user_quota_state，但永久保留 google_bind_bonus_claims 與收據防重刷
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (select auth.uid());
  v_email text := (select auth.jwt()) ->> 'email';
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_AUTHENTICATED');
  END IF;

  DELETE FROM public.user_profiles
  WHERE user_id = v_uid::text OR (v_email IS NOT NULL AND user_id = v_email);

  DELETE FROM public.user_quota_state
  WHERE user_id = v_uid::text;

  -- 注意：刻意不刪除 public.google_bind_bonus_claims、google_bind_ip_logs 與 play_purchase_receipts
  -- 防止透過「刪號重辦」重複領取 Google 首綁生圖獎勵或重放內購憑證！

  DELETE FROM auth.users WHERE id = v_uid;
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

CREATE OR REPLACE FUNCTION public.consume_ticket_for_cache_summon(
  p_user_id text,
  p_is_admin boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_q public.user_quota_state%ROWTYPE;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;
  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF coalesce(p_is_admin, false) THEN
    RETURN jsonb_build_object('ok', true, 'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id));
  END IF;

  IF v_q.summon_tickets < 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INSUFFICIENT_TICKETS', 'summonTickets', v_q.summon_tickets);
  END IF;

  UPDATE public.user_quota_state
  SET summon_tickets = summon_tickets - 1, updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ticket_for_cache_summon(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ticket_for_cache_summon(text, boolean) TO service_role;

