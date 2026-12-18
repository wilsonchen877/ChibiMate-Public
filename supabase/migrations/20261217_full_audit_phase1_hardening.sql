-- ============================================================================
-- ChibiMate v3.2.2 Full-Audit Phase 1 Security, Economy & Billing Hardening
-- Fixes:
--   P0-1: Apply check-in free-user no-ticket rule + 5s interstitial chat-fish rule
--   P0-2: Server-issued single-use VIP free reroll credit (vip_free_reroll_credits)
--   P0-3: Exclude transient 429 & client/safety errors from consecutive_image_failures DoS
--   P0-5: Deduplicate VIP monthly +2 tickets by Google Play play_order_id (not YYYY-MM)
--   P0-7: Insert admob_ssv_events AFTER cap/cooldown checks + cross-channel 25s SSV/client dedup
--   P0-8: Dedicated banner_retro validation (last_check_in_boosted / last_banner_retro_date)
--         + always return authoritative `state` on activity fish error for client rollback
--   P0-9: Fix redeem_codes.max_uses IS NULL semantics + google_account_id anti-resignup dedup
--   P0-14: Lock down storage.objects INSERT/DELETE prefixes + anonymize PII in delete_my_account
--   P0-15: Server-side claim_cache_pool_summon RPC validating __super_vvvvvip__ & ticket burn
--   P1-25: Do not burn lifetime Google bind bonus when blocked by shared Wi-Fi IP rate limit
--   P2-7: Cross-midnight chat refund guard + self-healing stale reserved usage logs (>5 min)
--   P3-7: Replace legacy protect_user_profiles_is_admin trigger cleanly
-- ============================================================================

-- 1. Schema additions on public.user_quota_state
ALTER TABLE public.user_quota_state
  ADD COLUMN IF NOT EXISTS vip_free_reroll_credits integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_check_in_boosted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_banner_retro_date date,
  ADD COLUMN IF NOT EXISTS banner_unlock_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_vip_granted_order_id text NOT NULL DEFAULT '';

-- 2. Dedicated VIP renewal order-id grant ledger (prevents cross-month 4-ticket double-claim)
CREATE TABLE IF NOT EXISTS public.play_vip_order_grants (
  play_order_id text PRIMARY KEY,
  purchase_token text NOT NULL,
  user_id text NOT NULL,
  granted_tickets integer NOT NULL DEFAULT 2,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.play_vip_order_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.play_vip_order_grants FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.play_vip_order_grants TO service_role;

-- Backfill existing VIP receipts so an already-granted current cycle cannot double-grant on next restore
INSERT INTO public.play_vip_order_grants (play_order_id, purchase_token, user_id, granted_tickets)
SELECT
  r.play_order_id,
  r.purchase_token,
  r.user_id,
  2
FROM public.play_purchase_receipts r
WHERE r.product_type = 'subs'
  AND r.play_order_id IS NOT NULL
  AND pg_catalog.btrim(r.play_order_id) <> ''
ON CONFLICT (play_order_id) DO NOTHING;

-- 3. Add google_account_id anti-resignup column to public.redeem_logs
ALTER TABLE public.redeem_logs
  ADD COLUMN IF NOT EXISTS google_account_id text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_redeem_logs_code_google_account_id
  ON public.redeem_logs (code, google_account_id)
  WHERE google_account_id IS NOT NULL AND pg_catalog.btrim(google_account_id) <> '';

-- 4. Self-healing stale reserved logs (> 5 min without finalize) helper for a single user
CREATE OR REPLACE FUNCTION public._refund_stale_reservations_for_user(p_user_id text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_rec record;
  v_refunded_count integer := 0;
  v_today_utc date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF v_uid = '' THEN
    RETURN 0;
  END IF;

  FOR v_rec IN
    SELECT id, currency_type, currency_amount, created_at
    FROM public.api_usage_logs
    WHERE user_id = v_uid
      AND status = 'reserved'
      AND created_at < pg_catalog.now() - interval '5 minutes'
    FOR UPDATE SKIP LOCKED
  LOOP
    IF v_rec.currency_type = 'ticket' AND v_rec.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET summon_tickets = summon_tickets + v_rec.currency_amount,
          updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
    ELSIF v_rec.currency_type = 'vip_reroll' AND v_rec.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET vip_free_reroll_credits = LEAST(1, vip_free_reroll_credits + 1),
          updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
    ELSIF v_rec.currency_type = 'fish' AND v_rec.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET fish_count = fish_count + v_rec.currency_amount,
          daily_chat_count = CASE
            WHEN last_chat_date = (v_rec.created_at AT TIME ZONE 'UTC')::date
              AND last_chat_date = v_today_utc
              THEN GREATEST(0, daily_chat_count - 1)
            ELSE daily_chat_count
          END,
          updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
    END IF;

    UPDATE public.api_usage_logs
    SET status = 'refunded',
        error_code = 'STALE_RESERVATION_AUTO_REFUND',
        updated_at = pg_catalog.now()
    WHERE id = v_rec.id;

    v_refunded_count := v_refunded_count + 1;
  END LOOP;

  IF v_refunded_count > 0 THEN
    PERFORM public._sync_quota_mirror_to_profile(v_uid);
  END IF;

  RETURN v_refunded_count;
END;
$$;

REVOKE ALL ON FUNCTION public._refund_stale_reservations_for_user(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._refund_stale_reservations_for_user(text) TO service_role;

-- 5. Upgrade ensure_user_quota_row (exposes vipFreeRerollCredits, lastCheckInBoosted, dailySurpriseGiftCount, dailyActivityFishEarned, hasSuperVvvvvip)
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
  v_has_super_vip boolean;
  v_daily_ad_count integer;
  v_daily_chat_count integer;
  v_daily_chat_ad_count integer;
  v_daily_surprise_count integer;
  v_daily_activity_fish integer;
  v_chat_limit integer;
  v_has_checked_in_today boolean;
  v_check_in_boosted_today boolean;
  v_energy_cd_left integer;
  v_chat_ad_cd_left integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  INSERT INTO public.user_quota_state (
    user_id, email, google_account_id, summon_tickets, fish_count, is_vip, vip_expiry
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

  -- Self-heal any orphaned reservations (>5 min old) for this user
  IF EXISTS (
    SELECT 1 FROM public.api_usage_logs
    WHERE user_id = v_uid
      AND status = 'reserved'
      AND created_at < pg_catalog.now() - interval '5 minutes'
  ) THEN
    PERFORM public._refund_stale_reservations_for_user(v_uid);
  END IF;

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid;
  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1;

  v_is_admin := v_is_admin OR (lower(coalesce(v_q.email, '')) = 'admin@example.com');
  v_is_vip_active := v_is_admin OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());
  v_has_super_vip := v_is_admin OR (coalesce(v_q.unlocked_characters, '{}'::text[]) @> ARRAY['__super_vvvvvip__']::text[]);
  v_daily_ad_count := CASE WHEN v_q.last_ad_watch_date = v_today_utc THEN v_q.daily_ad_watch_count ELSE 0 END;
  v_daily_chat_count := CASE WHEN v_q.last_chat_date = v_today_utc THEN v_q.daily_chat_count ELSE 0 END;
  v_daily_chat_ad_count := CASE WHEN v_q.last_chat_ad_watch_date = v_today_utc THEN v_q.daily_chat_ad_watch_count ELSE 0 END;
  v_daily_surprise_count := CASE WHEN v_q.last_surprise_gift_date = v_today_utc THEN v_q.daily_surprise_gift_count ELSE 0 END;
  v_daily_activity_fish := CASE WHEN v_q.last_activity_fish_date = v_today_utc THEN v_q.daily_activity_fish_earned ELSE 0 END;
  v_has_checked_in_today := (v_q.last_check_in_date = v_today_utc);
  v_check_in_boosted_today := v_has_checked_in_today AND (v_q.last_check_in_boosted OR v_q.last_banner_retro_date = v_today_utc);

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
    'hasSuperVvvvvip', v_has_super_vip,
    'vipFreeRerollCredits', CASE WHEN v_is_admin THEN 999 WHEN v_is_vip_active THEN GREATEST(0, v_q.vip_free_reroll_credits) ELSE 0 END,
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
    'dailySurpriseGiftCount', v_daily_surprise_count,
    'dailyActivityFishEarned', v_daily_activity_fish,
    'hasCheckedInToday', v_has_checked_in_today,
    'hasCheckInBannerBoostToday', v_check_in_boosted_today,
    'lastCheckInDate', coalesce(v_q.last_check_in_date::text, ''),
    'totalCheckInDays', v_q.total_check_in_days,
    'hasClaimedGoogleBindReward', v_q.has_claimed_google_bind_bonus,
    'unlockedCharacters', coalesce(to_jsonb(v_q.unlocked_characters), '[]'::jsonb),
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

-- 6. Fix P0-1 & P0-8: claim_daily_check_in_server (VIP-only milestone ticket + record last_check_in_boosted)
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
  v_boosted boolean;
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
  v_boosted := coalesce(p_banner_boost, false) OR v_is_admin;
  v_daily_fish := CASE WHEN v_boosted THEN v_base_fish * 2 ELSE v_base_fish END;
  v_milestone_fish := CASE WHEN v_is_milestone THEN (CASE WHEN v_is_vip_active THEN 100 ELSE 50 END) ELSE 0 END;
  -- CRITICAL RULE (P0-1): ONLY active VIP (or admin) receives +1 Summon Ticket on Day 10/20/30 milestones
  v_milestone_tickets := CASE WHEN v_is_milestone AND v_is_vip_active THEN 1 ELSE 0 END;
  v_total_fish := v_daily_fish + v_milestone_fish;

  UPDATE public.user_quota_state
  SET
    fish_count = fish_count + v_total_fish,
    summon_tickets = summon_tickets + v_milestone_tickets,
    last_check_in_date = v_today_utc,
    last_check_in_boosted = v_boosted,
    total_check_in_days = v_next_days,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'totalCheckInDays', v_next_days,
    'isMilestone10', v_is_milestone,
    'isVip', v_is_vip_active,
    'bannerBoost', v_boosted,
    'grantedFish', v_total_fish,
    'grantedTickets', v_milestone_tickets,
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_daily_check_in_server(text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_check_in_server(text, text, boolean) TO service_role;

-- 7. Fix P0-8: claim_activity_fish_reward (dedicated banner_retro branch + always return state on error)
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
  v_is_vip_active boolean;
  v_retro_fish integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  v_daily_gifts := CASE WHEN v_q.last_surprise_gift_date = v_today_utc THEN v_q.daily_surprise_gift_count ELSE 0 END;
  v_daily_activity := CASE WHEN v_q.last_activity_fish_date = v_today_utc THEN v_q.daily_activity_fish_earned ELSE 0 END;
  v_is_vip_active := (lower(coalesce(v_q.email, '')) = 'admin@example.com')
    OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());

  IF v_kind = 'banner_retro' THEN
    IF v_q.last_check_in_date IS DISTINCT FROM v_today_utc
       OR v_q.last_check_in_boosted
       OR v_q.last_banner_retro_date = v_today_utc THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'BANNER_RETRO_NOT_ELIGIBLE',
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
    v_retro_fish := CASE WHEN v_is_vip_active THEN 10 ELSE 5 END;
    UPDATE public.user_quota_state
    SET
      fish_count = fish_count + v_retro_fish,
      last_check_in_boosted = true,
      last_banner_retro_date = v_today_utc,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;

    PERFORM public._sync_quota_mirror_to_profile(v_uid);

    RETURN jsonb_build_object(
      'ok', true,
      'grantedFish', v_retro_fish,
      'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
    );
  ELSIF v_kind = 'surprise_gift' THEN
    IF v_daily_gifts >= 6 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'DAILY_SURPRISE_LIMIT',
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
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
    -- pomodoro / level_up / activity
    IF v_daily_activity >= 30 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'DAILY_ACTIVITY_FISH_LIMIT',
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
    v_safe_amount := LEAST(v_safe_amount, 10, 30 - v_daily_activity);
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

-- 8. Fix P0-7: claim_rewarded_ad_energy (insert txId AFTER cap/cooldown + cross-channel 25s SSV/client dedup)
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
  v_recent_other_source boolean := false;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  SELECT ssv_required INTO v_ssv_required FROM public.app_runtime_config WHERE id = 1;
  IF coalesce(v_ssv_required, false) AND v_source <> 'ssv' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SSV_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  -- Fast duplicate check BEFORE mutating anything (idempotent on exact txId replay)
  IF v_tx IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.admob_ssv_events WHERE transaction_id = v_tx
  ) THEN
    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'craftedTicket', false,
      'energyAdded', 0,
      'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
    );
  END IF;

  -- Cross-channel SSV <-> client_rpc dedup within 25s window for the same ad view
  IF v_q.last_energy_ad_at IS NOT NULL
     AND EXTRACT(EPOCH FROM (pg_catalog.now() - v_q.last_energy_ad_at)) < 25.0 THEN
    SELECT EXISTS (
      SELECT 1 FROM public.admob_ssv_events
      WHERE user_id = v_uid
        AND reward_kind = 'energy'
        AND source <> v_source
        AND created_at >= pg_catalog.now() - interval '25 seconds'
    ) INTO v_recent_other_source;

    IF v_recent_other_source THEN
      IF v_tx IS NOT NULL THEN
        INSERT INTO public.admob_ssv_events (transaction_id, user_id, reward_kind, source, ad_unit_id, reward_amount, raw_query)
        VALUES (v_tx, v_uid, 'energy', v_source, p_ad_unit_id, 0, p_raw_query)
        ON CONFLICT (transaction_id) DO NOTHING;
      END IF;
      RETURN jsonb_build_object(
        'ok', true,
        'duplicate', true,
        'craftedTicket', false,
        'energyAdded', 0,
        'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
      );
    END IF;
  END IF;

  v_daily_count := CASE WHEN v_q.last_ad_watch_date = v_today_utc THEN v_q.daily_ad_watch_count ELSE 0 END;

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

  -- Record transaction AFTER cap & cooldown pass (prevents permanently burning tx_id on rejected calls)
  IF v_tx IS NOT NULL THEN
    INSERT INTO public.admob_ssv_events (transaction_id, user_id, reward_kind, source, ad_unit_id, reward_amount, raw_query)
    VALUES (v_tx, v_uid, 'energy', v_source, p_ad_unit_id, 1, p_raw_query)
    ON CONFLICT (transaction_id) DO NOTHING;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'ok', true,
        'duplicate', true,
        'craftedTicket', false,
        'energyAdded', 0,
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

-- 9. Fix P0-1 & P0-7: claim_rewarded_ad_chat_fish (allow 5s interstitial + insert txId AFTER cap/cooldown)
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
  v_daily_chat_ads integer;
  v_cd_left integer;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF v_tx IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.admob_ssv_events WHERE transaction_id = v_tx
  ) THEN
    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'fishAdded', 0,
      'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
    );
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

-- 10. Fix P0-2: reserve_image_generation (enforce server-issued vip_free_reroll_credits for p_skip_ticket)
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
  v_currency_type text := 'none';
  v_is_vip_active boolean := false;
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
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  v_is_vip_active := coalesce(p_is_admin, false)
    OR (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());

  IF NOT coalesce(p_is_admin, false) THEN
    IF coalesce(p_skip_ticket, false) THEN
      -- P0-2 FIX: Require BOTH active VIP AND a server-issued vip_free_reroll_credits >= 1
      IF NOT v_is_vip_active OR coalesce(v_q.vip_free_reroll_credits, 0) < 1 THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', 'NO_VIP_REROLL_CREDIT',
          'summonTickets', v_q.summon_tickets,
          'vipFreeRerollCredits', coalesce(v_q.vip_free_reroll_credits, 0)
        );
      END IF;
      v_deduct := 1;
      v_currency_type := 'vip_reroll';
      UPDATE public.user_quota_state
      SET vip_free_reroll_credits = GREATEST(0, vip_free_reroll_credits - 1),
          updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
    ELSE
      IF v_q.summon_tickets < 1 THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', 'INSUFFICIENT_TICKETS',
          'summonTickets', v_q.summon_tickets
        );
      END IF;
      v_deduct := 1;
      v_currency_type := 'ticket';
      UPDATE public.user_quota_state
      SET summon_tickets = summon_tickets - 1,
          updated_at = pg_catalog.now()
      WHERE user_id = v_uid;
      PERFORM public._sync_quota_mirror_to_profile(v_uid);
    END IF;
  END IF;

  INSERT INTO public.api_usage_logs (
    user_id, action, status, currency_type, currency_amount
  )
  VALUES (
    v_uid,
    CASE WHEN v_currency_type = 'vip_reroll' THEN 'generateImage_vip_reroll' ELSE 'generateImage' END,
    'reserved',
    v_currency_type,
    v_deduct
  )
  RETURNING id INTO v_res_id;

  RETURN jsonb_build_object(
    'ok', true,
    'reservationId', v_res_id,
    'deductedTickets', CASE WHEN v_currency_type = 'ticket' THEN v_deduct ELSE 0 END,
    'usedVipRerollCredit', (v_currency_type = 'vip_reroll'),
    'remainingTickets', CASE WHEN v_currency_type = 'ticket' THEN GREATEST(0, v_q.summon_tickets - v_deduct) ELSE v_q.summon_tickets END,
    'remainingVipRerollCredits', CASE WHEN v_currency_type = 'vip_reroll' THEN GREATEST(0, v_q.vip_free_reroll_credits - 1) ELSE v_q.vip_free_reroll_credits END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_image_generation(text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_image_generation(text, boolean, boolean) TO service_role;

-- 11. Fix P0-2 & P0-3: finalize_image_generation (grant VIP reroll credit on paid summon success; refund vip_reroll on failure; stop 429/safety DoS)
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
  p_is_transient_429 boolean DEFAULT false,
  p_is_client_or_safety_error boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_log public.api_usage_logs%ROWTYPE;
  v_cfg public.app_runtime_config%ROWTYPE;
  v_q public.user_quota_state%ROWTYPE;
  v_next_spent numeric(10, 4);
  v_next_failures integer;
  v_trigger_80_alert boolean := false;
  v_just_paused boolean := false;
  v_pause_reason text := NULL;
  v_granted_vip_reroll boolean := false;
BEGIN
  SELECT * INTO v_log FROM public.api_usage_logs WHERE id = p_reservation_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'RESERVATION_NOT_FOUND');
  END IF;
  IF v_log.status <> 'reserved' THEN
    RETURN jsonb_build_object('ok', true, 'alreadyFinalized', true, 'status', v_log.status);
  END IF;

  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1 FOR UPDATE;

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

    -- P0-2: Issue 1 single-use VIP free reroll credit ONLY when an active VIP completes a real ticket-paid summon
    IF v_log.user_id IS NOT NULL AND v_log.currency_type = 'ticket' AND v_log.currency_amount > 0 THEN
      SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_log.user_id FOR UPDATE;
      IF FOUND AND v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now() THEN
        UPDATE public.user_quota_state
        SET vip_free_reroll_credits = 1,
            updated_at = pg_catalog.now()
        WHERE user_id = v_log.user_id;
        v_granted_vip_reroll := true;
      END IF;
    END IF;
  ELSE
    IF v_log.user_id IS NOT NULL AND v_log.currency_type = 'ticket' AND v_log.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET summon_tickets = summon_tickets + v_log.currency_amount, updated_at = pg_catalog.now()
      WHERE user_id = v_log.user_id;
      PERFORM public._sync_quota_mirror_to_profile(v_log.user_id);
    ELSIF v_log.user_id IS NOT NULL AND v_log.currency_type = 'vip_reroll' AND v_log.currency_amount > 0 THEN
      UPDATE public.user_quota_state
      SET vip_free_reroll_credits = LEAST(1, vip_free_reroll_credits + 1), updated_at = pg_catalog.now()
      WHERE user_id = v_log.user_id;
    END IF;

    v_next_spent := v_cfg.budget_spent_usd;
    -- P0-3 DoS FIX: Never trip consecutive_image_failures on transient 429 or user safety/no-image blocks
    v_next_failures := CASE
      WHEN coalesce(p_is_billing_exhausted, false) THEN GREATEST(3, v_cfg.consecutive_image_failures + 1)
      WHEN coalesce(p_is_transient_429, false) OR coalesce(p_is_client_or_safety_error, false) THEN v_cfg.consecutive_image_failures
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
      jsonb_build_object('spentUsd', v_next_spent, 'limitUsd', v_cfg.budget_limit_usd, 'cycleId', v_cfg.budget_cycle_id)
    );
  END IF;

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
        jsonb_build_object('reason', v_pause_reason, 'spentUsd', v_next_spent, 'limitUsd', v_cfg.budget_limit_usd, 'consecutiveFailures', v_next_failures)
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
    'grantedVipRerollCredit', v_granted_vip_reroll,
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

-- Drop old 10-arg overload so there is only one unambiguous 11-arg function with default
DROP FUNCTION IF EXISTS public.finalize_image_generation(uuid, boolean, text, integer, integer, numeric, integer, text, boolean, boolean);
REVOKE ALL ON FUNCTION public.finalize_image_generation(uuid, boolean, text, integer, integer, numeric, integer, text, boolean, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_image_generation(uuid, boolean, text, integer, integer, numeric, integer, text, boolean, boolean, boolean) TO service_role;

-- 12. Fix P2-7: finalize_chat_message cross-midnight daily_chat_count refund guard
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
  SELECT * INTO v_log FROM public.api_usage_logs WHERE id = p_reservation_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'RESERVATION_NOT_FOUND');
  END IF;
  IF v_log.status <> 'reserved' THEN
    RETURN jsonb_build_object('ok', true, 'alreadyFinalized', true);
  END IF;

  SELECT * INTO v_cfg FROM public.app_runtime_config WHERE id = 1 FOR UPDATE;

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
        daily_chat_count = CASE
          WHEN last_chat_date = (v_log.created_at AT TIME ZONE 'UTC')::date
            THEN GREATEST(0, daily_chat_count - 1)
          ELSE daily_chat_count
        END,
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
      pg_catalog.format('累計預估花費已達 US$%s / US$%s，全站生圖服務已自動切換為破產欠條狀態。', round(v_next_spent, 4), round(v_cfg.budget_limit_usd, 2)),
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

-- 13. Fix P0-2 & P0-15: consume_ticket_for_cache_summon (issues VIP reroll credit + optional server-verified __super_vvvvvip__ bypass)
CREATE OR REPLACE FUNCTION public.consume_ticket_for_cache_summon(
  p_user_id text,
  p_is_admin boolean DEFAULT false,
  p_use_super_vip boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_q public.user_quota_state%ROWTYPE;
  v_is_vip_active boolean;
  v_has_super_vip boolean;
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;
  PERFORM public.ensure_user_quota_row(v_uid, NULL, NULL);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF coalesce(p_is_admin, false) THEN
    RETURN jsonb_build_object('ok', true, 'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id));
  END IF;

  v_has_super_vip := (coalesce(v_q.unlocked_characters, '{}'::text[]) @> ARRAY['__super_vvvvvip__']::text[]);
  IF coalesce(p_use_super_vip, false) THEN
    IF NOT v_has_super_vip THEN
      RETURN jsonb_build_object('ok', false, 'error', 'SUPER_VIP_REQUIRED');
    END IF;
    RETURN jsonb_build_object('ok', true, 'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id));
  END IF;

  IF v_q.summon_tickets < 1 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INSUFFICIENT_TICKETS', 'summonTickets', v_q.summon_tickets);
  END IF;

  v_is_vip_active := (v_q.is_vip AND v_q.vip_expiry IS NOT NULL AND v_q.vip_expiry > pg_catalog.now());

  UPDATE public.user_quota_state
  SET summon_tickets = summon_tickets - 1,
      vip_free_reroll_credits = CASE WHEN v_is_vip_active THEN 1 ELSE vip_free_reroll_credits END,
      updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'state', public.ensure_user_quota_row(v_uid, v_q.email, v_q.google_account_id)
  );
END;
$$;

DROP FUNCTION IF EXISTS public.consume_ticket_for_cache_summon(text, boolean);
REVOKE ALL ON FUNCTION public.consume_ticket_for_cache_summon(text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ticket_for_cache_summon(text, boolean, boolean) TO service_role;

-- 14. Fix P0-5: grant_verified_play_purchase (deduplicate VIP +2 tickets by play_order_id instead of YYYY-MM)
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
  v_raw_sku text := pg_catalog.btrim(coalesce(p_product_id, ''));
  v_sku text := CASE
    WHEN v_raw_sku = 'single_summon_ticket' THEN 'summon_ticket_1'
    WHEN v_raw_sku = 'fish_pack_150' THEN 'fish_pack_small'
    ELSE v_raw_sku
  END;
  v_existing_sku text;
  v_type text := CASE WHEN p_product_type = 'subs' THEN 'subs' ELSE 'inapp' END;
  v_existing public.play_purchase_receipts%ROWTYPE;
  v_q public.user_quota_state%ROWTYPE;
  v_add_tickets integer := 0;
  v_add_fish integer := 0;
  v_grants_vip boolean := false;
  v_unlock_char_id text := NULL;
  v_new_expiry timestamptz;
  v_month_key text := to_char(pg_catalog.now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_order_key text := nullif(pg_catalog.btrim(coalesce(p_play_order_id, '')), '');
  v_vip_grant_key text;
  v_vip_monthly_granted boolean := false;
  v_final_unlocked text[];
BEGIN
  IF v_token = '' OR v_uid = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 'rejected',
      'message', 'Missing purchaseToken or authenticated user'
    );
  END IF;

  IF v_sku = 'char_obo_owl' THEN
    v_unlock_char_id := 'paid-obo-owl';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('play_receipt:' || v_token));
  PERFORM public.ensure_user_quota_row(v_uid, v_email, NULL);

  SELECT * INTO v_existing
  FROM public.play_purchase_receipts
  WHERE purchase_token = v_token
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.user_id IS DISTINCT FROM v_uid THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'boundToOtherAccount', true,
        'message', '此購買憑證已綁定其他帳號，無法於此帳號恢復或重複領取'
      );
    END IF;

    v_existing_sku := CASE
      WHEN pg_catalog.btrim(coalesce(v_existing.product_id, '')) = 'single_summon_ticket' THEN 'summon_ticket_1'
      WHEN pg_catalog.btrim(coalesce(v_existing.product_id, '')) = 'fish_pack_150' THEN 'fish_pack_small'
      ELSE pg_catalog.btrim(coalesce(v_existing.product_id, ''))
    END;
    IF v_existing_sku <> v_sku THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'rejected',
        'message', '購買憑證商品項目不符，已拒絕發放'
      );
    END IF;

    IF v_unlock_char_id IS NOT NULL THEN
      SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;
      v_final_unlocked := CASE
        WHEN coalesce(v_q.unlocked_characters, '{}'::text[]) @> ARRAY[v_unlock_char_id]::text[]
          THEN coalesce(v_q.unlocked_characters, '{}'::text[])
        ELSE array_append(coalesce(v_q.unlocked_characters, '{}'::text[]), v_unlock_char_id)
      END;

      UPDATE public.user_quota_state
      SET
        unlocked_characters = v_final_unlocked,
        updated_at = pg_catalog.now()
      WHERE user_id = v_uid;

      UPDATE public.play_purchase_receipts
      SET
        play_order_id = coalesce(v_order_key, play_order_id),
        verification_status = p_verification_status,
        raw_payload = coalesce(p_raw_payload, raw_payload),
        updated_at = pg_catalog.now()
      WHERE purchase_token = v_token;

      PERFORM public._sync_quota_mirror_to_profile(v_uid);

      RETURN jsonb_build_object(
        'ok', true,
        'status', 'already_verified',
        'grantedTickets', 0,
        'grantedFish', 0,
        'unlockedCharacterId', v_unlock_char_id,
        'unlockedCharacters', to_jsonb(v_final_unlocked),
        'orderId', coalesce(v_order_key, v_existing.play_order_id),
        'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
      );
    END IF;

    IF v_type = 'inapp' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'boundToOtherAccount', false,
        'message', '此購買憑證已領取過，無法重複兌換'
      );
    END IF;

    -- SUBS renewal/restore for same owner: gate +2 tickets STRICTLY by play_order_id (P0-5 fix)
    SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;
    v_new_expiry := GREATEST(
      coalesce(v_q.vip_expiry, pg_catalog.now()),
      coalesce(p_expires_at, v_existing.expires_at, pg_catalog.now() + interval '31 days')
    );

    v_vip_grant_key := coalesce(
      v_order_key,
      nullif(pg_catalog.btrim(coalesce(v_existing.play_order_id, '')), ''),
      'subtok:' || v_token
    );

    IF v_new_expiry > pg_catalog.now() THEN
      INSERT INTO public.play_vip_order_grants (play_order_id, purchase_token, user_id, granted_tickets)
      VALUES (v_vip_grant_key, v_token, v_uid, 2)
      ON CONFLICT (play_order_id) DO NOTHING;

      IF FOUND THEN
        v_add_tickets := 2;
        v_vip_monthly_granted := true;
      END IF;
    END IF;

    UPDATE public.play_purchase_receipts
    SET
      expires_at = v_new_expiry,
      play_order_id = coalesce(v_order_key, play_order_id),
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
      last_vip_granted_order_id = CASE WHEN v_vip_monthly_granted THEN v_vip_grant_key ELSE last_vip_granted_order_id END,
      updated_at = pg_catalog.now()
    WHERE user_id = v_uid;

    PERFORM public._sync_quota_mirror_to_profile(v_uid);

    RETURN jsonb_build_object(
      'ok', true,
      'status', 'already_verified',
      'grantedTickets', v_add_tickets,
      'grantedFish', 0,
      'expiresAt', v_new_expiry,
      'orderId', coalesce(v_order_key, v_existing.play_order_id),
      'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
    );
  END IF;

  -- First-time purchase claim
  IF v_sku = 'summon_ticket_1' THEN
    v_add_tickets := 1;
  ELSIF v_sku = 'summon_ticket_5' THEN
    v_add_tickets := 5;
  ELSIF v_sku = 'fish_pack_small' THEN
    v_add_fish := 150;
  ELSIF v_sku = 'fish_pack_large' THEN
    v_add_fish := 600;
  ELSIF v_sku = 'mochi_vip_monthly' THEN
    v_grants_vip := true;
  ELSIF v_sku = 'char_obo_owl' THEN
    v_unlock_char_id := 'paid-obo-owl';
  ELSE
    RETURN jsonb_build_object('ok', false, 'status', 'rejected', 'message', 'Unsupported SKU: ' || v_sku);
  END IF;

  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  IF v_grants_vip THEN
    v_new_expiry := GREATEST(
      coalesce(v_q.vip_expiry, pg_catalog.now()),
      coalesce(p_expires_at, pg_catalog.now() + interval '31 days')
    );
    v_vip_grant_key := coalesce(v_order_key, 'subtok:' || v_token);
    IF v_new_expiry > pg_catalog.now() THEN
      INSERT INTO public.play_vip_order_grants (play_order_id, purchase_token, user_id, granted_tickets)
      VALUES (v_vip_grant_key, v_token, v_uid, 2)
      ON CONFLICT (play_order_id) DO NOTHING;

      IF FOUND THEN
        v_add_tickets := 2;
        v_vip_monthly_granted := true;
      END IF;
    END IF;
  END IF;

  v_final_unlocked := coalesce(v_q.unlocked_characters, '{}'::text[]);
  IF v_unlock_char_id IS NOT NULL AND NOT (v_final_unlocked @> ARRAY[v_unlock_char_id]::text[]) THEN
    v_final_unlocked := array_append(v_final_unlocked, v_unlock_char_id);
  END IF;

  INSERT INTO public.play_purchase_receipts (
    purchase_token, user_id, user_email, product_id, product_type,
    verification_status, play_order_id, expires_at, raw_payload, updated_at
  )
  VALUES (
    v_token, v_uid, nullif(v_email, ''), v_sku, v_type,
    p_verification_status, v_order_key, v_new_expiry, coalesce(p_raw_payload, '{}'::jsonb), pg_catalog.now()
  );

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + v_add_tickets,
    fish_count = fish_count + v_add_fish,
    is_vip = CASE WHEN v_grants_vip THEN true ELSE is_vip END,
    vip_expiry = CASE WHEN v_grants_vip THEN v_new_expiry ELSE vip_expiry END,
    last_vip_monthly_grant = CASE WHEN v_vip_monthly_granted THEN v_month_key ELSE last_vip_monthly_grant END,
    last_vip_granted_order_id = CASE WHEN v_vip_monthly_granted THEN v_vip_grant_key ELSE last_vip_granted_order_id END,
    unlocked_characters = v_final_unlocked,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'status', p_verification_status,
    'grantedTickets', v_add_tickets,
    'grantedFish', v_add_fish,
    'unlockedCharacterId', v_unlock_char_id,
    'unlockedCharacters', to_jsonb(v_final_unlocked),
    'expiresAt', v_new_expiry,
    'orderId', v_order_key,
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) TO service_role;

-- 15. Fix P0-9: redeem_gift_code (NULL max_uses = unlimited, google_account_id anti-resignup dedup, preserve bonus_tickets on char codes)
CREATE OR REPLACE FUNCTION public.redeem_gift_code(
  p_code text,
  p_user_id text,
  p_google_account_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code text := upper(pg_catalog.btrim(coalesce(p_code, '')));
  v_auth_uid text := lower(coalesce((select auth.uid())::text, ''));
  v_effective_user text := CASE
    WHEN v_auth_uid <> '' THEN v_auth_uid
    ELSE pg_catalog.btrim(coalesce(p_user_id, ''))
  END;
  v_gid text := nullif(pg_catalog.btrim(coalesce(p_google_account_id, '')), '');
  v_row public.redeem_codes%ROWTYPE;
  v_meta text[];
  v_char_meta text[];
  v_meta_vip integer := 0;
  v_meta_tickets integer := 0;
  v_meta_fish integer := 0;
  v_meta_char text := NULL;
  v_vip_days integer := 0;
  v_bonus_tickets integer := 0;
  v_bonus_fish integer := 0;
  v_unlock_character_id text := NULL;
  v_is_super_vvvvvip boolean := false;
  v_type_lower text;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'EMPTY_CODE', 'server_time', pg_catalog.now());
  END IF;

  IF v_effective_user = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER', 'server_time', pg_catalog.now());
  END IF;

  SELECT * INTO v_row
  FROM public.redeem_codes
  WHERE code = v_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'server_time', pg_catalog.now());
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.redeem_logs
    WHERE code = v_row.code
      AND (
        user_identifier = v_effective_user
        OR (v_gid IS NOT NULL AND google_account_id = v_gid)
      )
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ALREADY_REDEEMED', 'server_time', pg_catalog.now());
  END IF;

  IF v_row.expires_at IS NOT NULL AND v_row.expires_at < pg_catalog.now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'EXPIRED', 'server_time', pg_catalog.now());
  END IF;

  -- Align with Admin UI: max_uses IS NULL or >= 99999999 means unlimited
  IF v_row.max_uses IS NOT NULL
     AND v_row.max_uses < 99999999
     AND coalesce(v_row.used_count, 0) >= v_row.max_uses THEN
    RETURN jsonb_build_object('ok', false, 'error', 'MAX_USES_REACHED', 'server_time', pg_catalog.now());
  END IF;

  INSERT INTO public.redeem_logs (code, user_identifier, google_account_id)
  VALUES (v_row.code, v_effective_user, v_gid)
  ON CONFLICT DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ALREADY_REDEEMED', 'server_time', pg_catalog.now());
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

  v_char_meta := pg_catalog.regexp_match(
    coalesce(v_row.note, ''),
    '\[META:[^\]]*,char=([A-Za-z0-9_-]+)'
  );
  IF v_char_meta IS NOT NULL THEN
    v_meta_char := nullif(pg_catalog.btrim(v_char_meta[1]), '');
  END IF;

  v_type_lower := lower(pg_catalog.btrim(coalesce(v_row.reward_type, '')));
  v_unlock_character_id := coalesce(
    nullif(pg_catalog.btrim(coalesce(v_row.unlock_character_id, '')), ''),
    v_meta_char,
    CASE
      WHEN v_type_lower = 'super_vvvvvip' OR v_type_lower LIKE '%vvvvvip%' OR v_type_lower LIKE '%all_char%' THEN '__super_vvvvvip__'
      WHEN v_type_lower = 'char_obo_owl' OR v_type_lower LIKE '%obo%' THEN 'paid-obo-owl'
      ELSE NULL
    END
  );

  v_is_super_vvvvvip := (
    v_type_lower = 'super_vvvvvip'
    OR v_type_lower LIKE '%vvvvvip%'
    OR v_unlock_character_id = '__super_vvvvvip__'
  );

  IF v_is_super_vvvvvip THEN
    v_unlock_character_id := '__super_vvvvvip__';
    v_vip_days := GREATEST(coalesce(nullif(v_row.vip_days, 0), nullif(v_meta_vip, 0), nullif(v_row.reward_value, 0), 3650), 365);
    v_bonus_tickets := GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0);
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSIF v_type_lower LIKE '%vip%' THEN
    v_vip_days := GREATEST(coalesce(nullif(v_row.vip_days, 0), nullif(v_meta_vip, 0), nullif(v_row.reward_value, 0), 30), 1);
    v_bonus_tickets := GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0);
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSIF v_type_lower LIKE '%ticket%' THEN
    v_vip_days := 0;
    v_bonus_tickets := GREATEST(coalesce(nullif(v_row.reward_value, 0), nullif(v_row.bonus_tickets, 0), nullif(v_meta_tickets, 0), 1), 1);
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSIF v_unlock_character_id IS NOT NULL THEN
    v_vip_days := GREATEST(coalesce(nullif(v_row.vip_days, 0), v_meta_vip, 0), 0);
    v_bonus_tickets := GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0);
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), v_meta_fish, 0), 0);
  ELSE
    v_vip_days := 0;
    v_bonus_fish := GREATEST(coalesce(nullif(v_row.bonus_fish, 0), nullif(v_row.reward_value, 0), nullif(v_meta_fish, 0), 50), 1);
    v_bonus_tickets := GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0);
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
    'unlock_character_id', v_unlock_character_id,
    'is_super_vvvvvip', v_is_super_vvvvvip,
    'server_time', pg_catalog.now()
  );
END;
$$;

DROP FUNCTION IF EXISTS public.redeem_gift_code(text, text);
REVOKE ALL ON FUNCTION public.redeem_gift_code(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_gift_code(text, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_redeem_code_server(
  p_user_id text,
  p_email text,
  p_code text,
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
  v_res jsonb;
  v_vip_days integer;
  v_bonus_tickets integer;
  v_bonus_fish integer;
  v_unlock_character_id text;
  v_is_super_vvvvvip boolean;
  v_q public.user_quota_state%ROWTYPE;
  v_new_expiry timestamptz;
  v_next_unlocked text[];
BEGIN
  IF v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  PERFORM public.ensure_user_quota_row(v_uid, v_email, v_gid);
  SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = v_uid FOR UPDATE;

  v_gid := coalesce(v_gid, nullif(pg_catalog.btrim(coalesce(v_q.google_account_id, '')), ''));
  v_res := public.redeem_gift_code(p_code, v_uid, v_gid);
  IF coalesce((v_res ->> 'ok')::boolean, false) = false THEN
    RETURN v_res;
  END IF;

  v_vip_days := GREATEST(0, coalesce((v_res ->> 'vip_days')::integer, 0));
  v_bonus_tickets := GREATEST(0, coalesce((v_res ->> 'bonus_tickets')::integer, 0));
  v_bonus_fish := GREATEST(0, coalesce((v_res ->> 'bonus_fish')::integer, 0));
  v_unlock_character_id := nullif(pg_catalog.btrim(coalesce(v_res ->> 'unlock_character_id', '')), '');
  v_is_super_vvvvvip := coalesce((v_res ->> 'is_super_vvvvvip')::boolean, false)
    OR v_unlock_character_id = '__super_vvvvvip__';

  IF v_vip_days > 0 THEN
    v_new_expiry := GREATEST(coalesce(v_q.vip_expiry, pg_catalog.now()), pg_catalog.now()) + (v_vip_days || ' days')::interval;
  END IF;

  v_next_unlocked := coalesce(v_q.unlocked_characters, '{}'::text[]);
  IF v_unlock_character_id IS NOT NULL AND NOT (v_next_unlocked @> ARRAY[v_unlock_character_id]) THEN
    v_next_unlocked := array_append(v_next_unlocked, v_unlock_character_id);
  END IF;
  IF v_is_super_vvvvvip THEN
    IF NOT (v_next_unlocked @> ARRAY['__super_vvvvvip__']) THEN
      v_next_unlocked := array_append(v_next_unlocked, '__super_vvvvvip__');
    END IF;
    IF NOT (v_next_unlocked @> ARRAY['paid-obo-owl']) THEN
      v_next_unlocked := array_append(v_next_unlocked, 'paid-obo-owl');
    END IF;
  END IF;

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + v_bonus_tickets,
    fish_count = fish_count + v_bonus_fish,
    is_vip = CASE WHEN v_vip_days > 0 OR v_is_super_vvvvvip THEN true ELSE is_vip END,
    vip_expiry = CASE WHEN v_vip_days > 0 THEN v_new_expiry ELSE vip_expiry END,
    unlocked_characters = v_next_unlocked,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN v_res || jsonb_build_object(
    'is_super_vvvvvip', v_is_super_vvvvvip,
    'state', public.ensure_user_quota_row(v_uid, v_email, coalesce(v_gid, v_q.google_account_id))
  );
END;
$$;

DROP FUNCTION IF EXISTS public.apply_redeem_code_server(text, text, text);
REVOKE ALL ON FUNCTION public.apply_redeem_code_server(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_redeem_code_server(text, text, text, text) TO service_role;

-- 16. Fix P1-25: claim_google_bind_bonus (do NOT permanently burn innocent shared-Wi-Fi user's lifetime bonus on IP rate limit)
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
  WHERE google_account_id = v_gid
    AND bonus_granted = true;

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

      -- P1-25 FIX: Do NOT burn google_bind_bonus_claims / has_claimed_google_bind_bonus on transient IP throttling!
      RETURN jsonb_build_object(
        'ok', true,
        'granted', false,
        'reason', 'ip_hourly_limit',
        'retryLater', true,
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

      RETURN jsonb_build_object(
        'ok', true,
        'granted', false,
        'reason', 'ip_daily_limit',
        'retryLater', true,
        'state', public.ensure_user_quota_row(v_uid, v_email, v_gid)
      );
    END IF;
  END IF;

  INSERT INTO public.google_bind_bonus_claims (google_account_id, first_user_id, email, claimed_ip, bonus_granted, reason)
  VALUES (v_gid, v_uid, nullif(v_email, ''), v_ip, true, 'granted')
  ON CONFLICT (google_account_id) DO UPDATE
    SET bonus_granted = true, reason = 'granted', claimed_ip = EXCLUDED.claimed_ip;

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

-- 17. Fix P0-14: Lock down storage.objects INSERT/DELETE prefixes & anonymize PII in delete_my_account()
DROP POLICY IF EXISTS "Authenticated upload character sprites" ON storage.objects;
DROP POLICY IF EXISTS "Admin or own profile delete character sprites" ON storage.objects;

CREATE POLICY "Authenticated upload character sprites"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'character-sprites'
    AND (
      lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      OR name LIKE ('profile_sprites/' || ((SELECT auth.uid())::text) || '/%')
      OR name LIKE ('pending_pool/' || ((SELECT auth.uid())::text) || '/%')
      OR name LIKE ('pool/user_' || left(((SELECT auth.uid())::text), 8) || '_%')
    )
  );

CREATE POLICY "Admin or own profile delete character sprites"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'character-sprites'
    AND (
      lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com'
      OR name LIKE ('profile_sprites/' || ((SELECT auth.uid())::text) || '/%')
      OR name LIKE ('pending_pool/' || ((SELECT auth.uid())::text) || '/%')
      OR name LIKE ('pool/user_' || left(((SELECT auth.uid())::text), 8) || '_%')
    )
  );

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_uid_text text;
  v_email text := lower(coalesce((SELECT auth.jwt()) ->> 'email', ''));
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_AUTHENTICATED');
  END IF;
  v_uid_text := v_uid::text;

  -- Anonymize PII email in retained anti-fraud ledgers while keeping immutable purchase/bind tokens
  UPDATE public.play_purchase_receipts
  SET user_email = NULL, updated_at = pg_catalog.now()
  WHERE user_id = v_uid_text;

  UPDATE public.google_bind_bonus_claims
  SET email = NULL
  WHERE first_user_id = v_uid_text;

  DELETE FROM public.user_profiles
  WHERE user_id = v_uid_text
     OR (v_email <> '' AND lower(coalesce(email, '')) = v_email);

  DELETE FROM public.user_quota_state
  WHERE user_id = v_uid_text;

  DELETE FROM auth.users
  WHERE id = v_uid;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

-- 18. Fix P3-7: Consolidate is_admin protection into protect_user_profiles_entitlement_columns & remove legacy trigger
CREATE OR REPLACE FUNCTION public.protect_user_profiles_entitlement_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.user_quota_state%ROWTYPE;
  v_jwt_is_admin boolean := (lower(coalesce((SELECT auth.jwt()) ->> 'email', '')) = 'admin@example.com');
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      SELECT * INTO v_q FROM public.user_quota_state WHERE user_id = NEW.user_id;
      NEW.is_admin := v_jwt_is_admin;
      IF FOUND THEN
        NEW.summon_tickets := v_q.summon_tickets;
        NEW.ticket_count := v_q.summon_tickets;
        NEW.fish_count := v_q.fish_count;
        NEW.fish_coins := v_q.fish_count;
        NEW.is_vip := v_q.is_vip;
        NEW.vip_expiry := CASE WHEN v_q.vip_expiry IS NOT NULL THEN (EXTRACT(EPOCH FROM v_q.vip_expiry) * 1000)::bigint::text ELSE NULL END;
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
      NEW.is_admin := v_jwt_is_admin;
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
DROP TRIGGER IF EXISTS trg_protect_user_profiles_is_admin ON public.user_profiles;
DROP FUNCTION IF EXISTS public.protect_user_profiles_is_admin();
