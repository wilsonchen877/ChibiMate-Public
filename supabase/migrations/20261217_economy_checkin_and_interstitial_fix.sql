-- ============================================================================
-- ChibiMate v3.2.2 Economy, Check-in & 5s Interstitial Fish Refill Fix (2026-12-17)
-- 1. Fix claim_daily_check_in_server: ONLY active VIP (or admin) receives +1 Summon Ticket on Day 10/20/30 milestones.
--    Free players receive +50 fish on milestone days and NEVER receive a Summon Ticket from check-in.
-- 2. Update claim_rewarded_ad_chat_fish: Allow 5-second Interstitial ad refill (unit 1033173712 / test 1033173712)
--    via authenticated client_rpc even if global ssv_required = true (Interstitial format does not support AdMob SSV).
--    Still enforces authenticated user, UTC daily max 2 claims, 30-second cooldown, and tx_id deduplication.
-- ============================================================================

-- 1. Fix 10-day milestone ticket rule (VIP-only ticket; free users = fish only)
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
  -- CRITICAL RULE: Free users NEVER receive summon tickets from check-in milestones; ONLY active VIP gets +1 ticket.
  v_milestone_tickets := CASE WHEN v_is_milestone AND v_is_vip_active THEN 1 ELSE 0 END;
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

-- 2. Allow 5-second Interstitial ad for chat fish refill without being blocked by ssv_required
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

  -- Note: Chat fish refill uses the 5-second Interstitial ad unit (1033173712),
  -- which does not support AdMob SSV callbacks. Abuse is strictly prevented by
  -- authenticated user requirement, UTC daily cap (2/day), 30s server cooldown, and tx_id dedup.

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
