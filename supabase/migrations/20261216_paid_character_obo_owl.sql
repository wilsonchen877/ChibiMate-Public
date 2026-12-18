-- ============================================================================
-- ChibiMate 付費限定角色永久解鎖支援：歐波鷹 (char_obo_owl / $2.99 USD -> paid-obo-owl)
-- Migration: 20261216_paid_character_obo_owl.sql
-- ============================================================================

-- 1. 在權威狀態表 public.user_quota_state 新增永久解鎖角色陣列欄位
ALTER TABLE public.user_quota_state
  ADD COLUMN IF NOT EXISTS unlocked_characters text[] NOT NULL DEFAULT '{}'::text[];

-- 2. 更新 ensure_user_quota_row：在回傳的權威狀態 JSON 中附帶 unlockedCharacters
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

-- 3. 更新 grant_verified_play_purchase：支援 char_obo_owl ($2.99 USD) 非消耗型永久解鎖與同帳號恢復購買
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
  v_unlock_char_id text := NULL;
  v_new_expiry timestamptz;
  v_month_key text := to_char(pg_catalog.now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_vip_monthly_granted boolean := false;
  v_final_unlocked text[];
BEGIN
  IF v_token = '' OR v_uid = '' THEN
    RETURN jsonb_build_object('ok', false, 'status', 'rejected', 'message', 'Missing purchaseToken or authenticated user');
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
    -- 永久解鎖型限定角色（例如 char_obo_owl）：同帳號恢復購買允許冪等補發；異帳號嚴格阻擋防盜用
    IF v_unlock_char_id IS NOT NULL THEN
      IF v_existing.user_id IS NOT NULL AND v_existing.user_id <> '' AND v_existing.user_id <> v_uid THEN
        RETURN jsonb_build_object(
          'ok', false,
          'status', 'already_claimed',
          'message', '此限定角色購買憑證已綁定其他帳號'
        );
      END IF;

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
        play_order_id = coalesce(p_play_order_id, play_order_id),
        verification_status = p_verification_status,
        raw_payload = coalesce(p_raw_payload, raw_payload),
        updated_at = pg_catalog.now()
      WHERE purchase_token = v_token;

      RETURN jsonb_build_object(
        'ok', true,
        'status', 'already_verified',
        'grantedTickets', 0,
        'grantedFish', 0,
        'unlockedCharacterId', v_unlock_char_id,
        'unlockedCharacters', to_jsonb(v_final_unlocked),
        'orderId', coalesce(p_play_order_id, v_existing.play_order_id),
        'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
      );
    END IF;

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

  -- 新憑證發放商品（保留既有 SKU、月卡規則與付費限定角色 char_obo_owl）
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
    IF v_q.last_vip_monthly_grant <> v_month_key THEN
      v_add_tickets := 2;
      v_vip_monthly_granted := true;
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
    p_verification_status, p_play_order_id, v_new_expiry, coalesce(p_raw_payload, '{}'::jsonb), pg_catalog.now()
  );

  UPDATE public.user_quota_state
  SET
    summon_tickets = summon_tickets + v_add_tickets,
    fish_count = fish_count + v_add_fish,
    is_vip = CASE WHEN v_grants_vip THEN true ELSE is_vip END,
    vip_expiry = CASE WHEN v_grants_vip THEN v_new_expiry ELSE vip_expiry END,
    last_vip_monthly_grant = CASE WHEN v_vip_monthly_granted THEN v_month_key ELSE last_vip_monthly_grant END,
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
    'orderId', p_play_order_id,
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_verified_play_purchase(text, text, text, text, text, text, text, timestamptz, jsonb) TO service_role;
