-- Support unlocking paid characters (such as 'paid-obo-owl') via admin redeem codes (`public.redeem_codes`).

ALTER TABLE public.redeem_codes
  ADD COLUMN IF NOT EXISTS unlock_character_id text;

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
  v_char_meta text[];
  v_meta_vip integer := 0;
  v_meta_tickets integer := 0;
  v_meta_fish integer := 0;
  v_meta_char text := NULL;
  v_vip_days integer := 0;
  v_bonus_tickets integer := 0;
  v_bonus_fish integer := 0;
  v_unlock_character_id text := NULL;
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
      WHEN v_type_lower = 'char_obo_owl' OR v_type_lower LIKE '%obo%' THEN 'paid-obo-owl'
      ELSE NULL
    END
  );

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
  ELSIF v_unlock_character_id IS NOT NULL THEN
    v_vip_days := GREATEST(coalesce(nullif(v_row.vip_days, 0), v_meta_vip, 0), 0);
    v_bonus_tickets := CASE
      WHEN v_meta IS NOT NULL THEN GREATEST(coalesce(nullif(v_row.bonus_tickets, 0), v_meta_tickets, 0), 0)
      ELSE 0
    END;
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
    'unlock_character_id', v_unlock_character_id,
    'server_time', pg_catalog.now()
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.apply_redeem_code_server(p_user_id text, p_email text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_email text := lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_res jsonb;
  v_vip_days integer;
  v_bonus_tickets integer;
  v_bonus_fish integer;
  v_unlock_character_id text;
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
  v_unlock_character_id := nullif(pg_catalog.btrim(coalesce(v_res ->> 'unlock_character_id', '')), '');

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
    unlocked_characters = CASE
      WHEN v_unlock_character_id IS NOT NULL
           AND NOT (coalesce(unlocked_characters, '{}'::text[]) @> ARRAY[v_unlock_character_id])
      THEN array_append(coalesce(unlocked_characters, '{}'::text[]), v_unlock_character_id)
      ELSE coalesce(unlocked_characters, '{}'::text[])
    END,
    updated_at = pg_catalog.now()
  WHERE user_id = v_uid;

  PERFORM public._sync_quota_mirror_to_profile(v_uid);

  RETURN v_res || jsonb_build_object(
    'state', public.ensure_user_quota_row(v_uid, v_email, v_q.google_account_id)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.apply_redeem_code_server(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_redeem_code_server(text, text, text) TO service_role;
