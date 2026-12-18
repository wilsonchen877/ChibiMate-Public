-- ============================================================================
-- ChibiMate Google Play purchaseToken 嚴格單帳號永久綁定防盜用遷移 (2026-12-17)
-- 1. 確保 public.play_purchase_receipts.user_id 為 NOT NULL 且不可為空字串
-- 2. 新增 BEFORE UPDATE 觸發器禁止任何程式篡改既有 purchase_token 的綁定 user_id
-- 3. 強化 public.grant_verified_play_purchase：
--    - 任何既有 purchase_token 若已綁定第一個領取的 user_id，其他帳號再提交一律拒絕回傳
--      `status = 'already_claimed'`（HTTP 409）且絕不發放任何角色/VIP/商品權益
--    - 同帳號恢復 char_obo_owl 冪等回傳 `already_verified` 並同步 mirror
--    - 核對 SKU 一致性，防止拿其他商品 token 冒充領取
-- 4. 清理先前因前端快取洩漏誤寫入未授權帳號 user_profiles.characters 的 paid-obo-owl
-- ============================================================================

-- 1. 防呆：若有極早期殘留 NULL/空 user_id 憑證先標記為不可領取的 sentinel，避免被其他帳號撿走
UPDATE public.play_purchase_receipts
SET user_id = '__legacy_unclaimed__'
WHERE user_id IS NULL OR pg_catalog.btrim(user_id) = '';

ALTER TABLE public.play_purchase_receipts
  ALTER COLUMN user_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'play_purchase_receipts_user_id_nonempty'
      AND conrelid = 'public.play_purchase_receipts'::regclass
  ) THEN
    ALTER TABLE public.play_purchase_receipts
      ADD CONSTRAINT play_purchase_receipts_user_id_nonempty
      CHECK (pg_catalog.btrim(user_id) <> '');
  END IF;
END;
$$;

-- 2. 資料庫層不可變鎖：禁止任何 UPDATE 變更 play_purchase_receipts.user_id 或 purchase_token
CREATE OR REPLACE FUNCTION public.prevent_play_receipt_rebind()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.purchase_token IS DISTINCT FROM OLD.purchase_token THEN
    RAISE EXCEPTION 'play_purchase_receipts.purchase_token is immutable';
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'play_purchase_receipts.user_id is permanently bound to the first claimer and cannot be reassigned';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_play_receipt_rebind() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_prevent_play_receipt_rebind ON public.play_purchase_receipts;
CREATE TRIGGER trg_prevent_play_receipt_rebind
  BEFORE UPDATE ON public.play_purchase_receipts
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_play_receipt_rebind();

-- 3. 強化原子核發 RPC：purchase_token 唯一永久綁定第一個領取的 user_id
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

  -- 同一個 purchase_token 串行鎖，防止兩支手機／兩帳號併發搶單
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('play_receipt:' || v_token));
  PERFORM public.ensure_user_quota_row(v_uid, v_email, NULL);

  SELECT * INTO v_existing
  FROM public.play_purchase_receipts
  WHERE purchase_token = v_token
  FOR UPDATE;

  IF FOUND THEN
    -- 🔒 鐵則 1：purchase_token 唯一永久綁定第一個領取的 user_id；任何其他帳號一律回 already_claimed 並拒絕發放
    IF v_existing.user_id IS DISTINCT FROM v_uid THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'boundToOtherAccount', true,
        'message', '此購買憑證已綁定其他帳號，無法於此帳號恢復或重複領取'
      );
    END IF;

    -- 🔒 鐵則 2：SKU 必須一致，防止混用其他商品的 token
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

    -- 永久解鎖型限定角色（例如 char_obo_owl）：僅原購買帳號可冪等恢復購買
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
        play_order_id = coalesce(p_play_order_id, play_order_id),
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
        'orderId', coalesce(p_play_order_id, v_existing.play_order_id),
        'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
      );
    END IF;

    -- 消耗型商品（召喚券／小魚乾）：不可重複領取
    IF v_type = 'inapp' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 'already_claimed',
        'boundToOtherAccount', false,
        'message', '此購買憑證已領取過，無法重複兌換'
      );
    END IF;

    -- 同帳號訂閱恢復或續訂檢查：僅更新到期日，月卡贈券依月份防重不重複發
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

  -- 新憑證發放商品（首個成功領取的 user_id 永久綁定此 purchase_token）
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

-- 4. 一次性清理：從未授權帳號（user_quota_state.unlocked_characters 不含 paid-obo-owl 且不含 __super_vvvvvip__，且非站長）的 user_profiles.characters / save_data 移除先前因前端快取洩漏誤存的 paid-obo-owl
UPDATE public.user_profiles up
SET
  characters = coalesce(
    (
      SELECT jsonb_agg(elem)
      FROM jsonb_array_elements(coalesce(up.characters, '[]'::jsonb)) AS elem
      WHERE coalesce(elem->>'id', '') <> 'paid-obo-owl'
    ),
    '[]'::jsonb
  ),
  save_data = CASE
    WHEN up.save_data IS NULL THEN NULL
    ELSE jsonb_set(
      CASE
        WHEN coalesce(up.save_data->>'activeCharacterId', '') = 'paid-obo-owl'
          THEN jsonb_set(up.save_data, '{activeCharacterId}', '"oc-mio"'::jsonb, true)
        ELSE up.save_data
      END,
      '{unlockedCharacters}',
      coalesce(
        (
          SELECT jsonb_agg(u)
          FROM jsonb_array_elements_text(coalesce(up.save_data->'unlockedCharacters', '[]'::jsonb)) AS u
          WHERE u <> 'paid-obo-owl'
        ),
        '[]'::jsonb
      ),
      true
    )
  END,
  updated_at = pg_catalog.now()
WHERE (
    EXISTS (
      SELECT 1
      FROM jsonb_array_elements(coalesce(up.characters, '[]'::jsonb)) AS elem
      WHERE coalesce(elem->>'id', '') = 'paid-obo-owl'
    )
    OR coalesce(up.save_data->>'activeCharacterId', '') = 'paid-obo-owl'
    OR coalesce(up.save_data->'unlockedCharacters', '[]'::jsonb) ? 'paid-obo-owl'
  )
  AND lower(coalesce(up.email, '')) <> 'admin@example.com'
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_quota_state uqs
    WHERE uqs.user_id = up.user_id
      AND (
        coalesce(uqs.unlocked_characters, '{}'::text[]) @> ARRAY['paid-obo-owl']::text[]
        OR coalesce(uqs.unlocked_characters, '{}'::text[]) @> ARRAY['__super_vvvvvip__']::text[]
      )
  );
