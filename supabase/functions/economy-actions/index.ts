// Supabase Edge Function: economy-actions (單一檔案 index.ts — 零外部相對路徑依賴)
// 負責所有後端權威經濟與營運風控操作：
// 1. getPublicStatus / getQuotaState
// 2. claimGoogleBindBonus（終身 1 次/Google ID + 同 IP 1/hr & 2/24hr + 後台開關）
// 3. claimEnergyAd（每日 2 次 UTC + 30 秒冷卻 + 6 顆原子合成 1 張召喚券）
// 4. claimChatFishAd（小魚乾補聊：1 支廣告 = 10 條小魚乾、每日 2 次獨立計數、30 秒冷卻）
// 5. claimDailyCheckIn / claimActivityFish / redeemGiftCode
// 6. adminGetOpsDashboard / adminUpdateRuntimeConfig / adminResumeAndBroadcast（含 Resend Email 預留模組）

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const ADMIN_EMAIL = (Deno.env.get('ADMIN_EMAIL') || 'admin@example.com').trim().toLowerCase();

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version, accept',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function extractClientIp(req: Request): string {
  const cfIp = (req.headers.get('cf-connecting-ip') || '').trim();
  if (cfIp) return cfIp;
  const xff = (req.headers.get('x-forwarded-for') || '').trim();
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = (req.headers.get('x-real-ip') || '').trim();
  return realIp || 'unknown';
}

interface VerifiedAuthUser {
  id: string;
  email: string;
  googleAccountId: string;
  isAdmin: boolean;
}

async function resolveVerifiedUser(
  req: Request,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<VerifiedAuthUser | null> {
  if (!supabaseUrl) return null;
  const authHeader = (req.headers.get('authorization') || '').trim();
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.split('.').length !== 3) return null;
  const headerApiKey = (req.headers.get('apikey') || '').trim();
  if (headerApiKey && token === headerApiKey) return null;

  const apiKeyHeader = headerApiKey || serviceRoleKey;
  if (!apiKeyHeader) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKeyHeader,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      id?: string;
      email?: string;
      identities?: Array<{
        provider?: string;
        id?: string;
        provider_id?: string;
        identity_data?: Record<string, unknown>;
      }>;
      user_metadata?: Record<string, unknown>;
    } | null;
    if (!data?.id) return null;

    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const googleIdentity = Array.isArray(data.identities)
      ? data.identities.find((i) => i?.provider === 'google')
      : undefined;
    const rawGoogleSub =
      (typeof googleIdentity?.identity_data?.sub === 'string' &&
        String(googleIdentity.identity_data.sub).trim()) ||
      (typeof googleIdentity?.provider_id === 'string' && googleIdentity.provider_id.trim()) ||
      (typeof googleIdentity?.id === 'string' && googleIdentity.id.trim()) ||
      (typeof data.user_metadata?.sub === 'string' &&
        String(data.user_metadata.sub).trim()) ||
      email ||
      data.id;

    return {
      id: data.id,
      email,
      googleAccountId: rawGoogleSub,
      isAdmin: email === ADMIN_EMAIL,
    };
  } catch {
    return null;
  }
}

async function callServiceRpc<T = Record<string, unknown>>(
  supabaseUrl: string,
  serviceRoleKey: string,
  rpcName: string,
  params: Record<string, unknown> = {}
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed: T | null = null;
    try {
      parsed = text ? (JSON.parse(text) as T) : null;
    } catch {
      parsed = null;
    }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error: text.slice(0, 300),
      };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function queryPostgrestService<T = unknown[]>(
  supabaseUrl: string,
  serviceRoleKey: string,
  pathWithQuery: string,
  timeoutMs = 7000
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed: T | null = null;
    try {
      parsed = text ? (JSON.parse(text) as T) : null;
    } catch {
      parsed = null;
    }
    if (!res.ok) {
      return { ok: false, status: res.status, data: parsed, error: text.slice(0, 300) };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function listStorageObjectsService(
  supabaseUrl: string,
  serviceRoleKey: string,
  bucket: string,
  prefix: string,
  search?: string
): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const bodyObj: Record<string, unknown> = {
      prefix,
      limit: 500,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    };
    if (search) bodyObj.search = search;
    const res = await fetch(`${supabaseUrl}/storage/v1/object/list/${bucket}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify(bodyObj),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const items = (await res.json().catch(() => [])) as Array<{ name?: string; id?: string | null }>;
    if (!Array.isArray(items)) return [];
    const cleanPrefix = prefix.replace(/\/+$/, '');
    const out: string[] = [];
    for (const item of items) {
      const name = typeof item?.name === 'string' ? item.name.trim() : '';
      if (!name || name === '.emptyFolderPlaceholder') continue;
      // If item.id is null/undefined, it's a nested folder; recurse 1 level
      if (!item.id && !name.includes('.')) {
        const subPrefix = cleanPrefix ? `${cleanPrefix}/${name}` : name;
        const subFiles = await listStorageObjectsService(supabaseUrl, serviceRoleKey, bucket, subPrefix);
        out.push(...subFiles);
      } else {
        out.push(cleanPrefix ? `${cleanPrefix}/${name}` : name);
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function removeStorageObjectsService(
  supabaseUrl: string,
  serviceRoleKey: string,
  bucket: string,
  paths: string[]
): Promise<number> {
  const uniquePaths = Array.from(new Set(paths.map((p) => p.trim()).filter(Boolean)));
  if (uniquePaths.length === 0) return 0;
  let removed = 0;
  for (let i = 0; i < uniquePaths.length; i += 100) {
    const chunk = uniquePaths.slice(i, i + 100);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({ prefixes: chunk }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) removed += chunk.length;
    } catch {
      // continue best-effort
    }
  }
  return removed;
}

function extractSpriteBucketPathsFromUnknown(val: unknown, out: Set<string>, depth = 0): void {
  if (depth > 8 || val == null) return;
  if (typeof val === 'string') {
    const idx = val.indexOf('/storage/v1/object/public/character-sprites/');
    if (idx >= 0) {
      const rawPath = val.slice(idx + '/storage/v1/object/public/character-sprites/'.length).split('?')[0];
      if (rawPath) out.add(decodeURIComponent(rawPath));
    }
    return;
  }
  if (Array.isArray(val)) {
    for (const item of val) extractSpriteBucketPathsFromUnknown(item, out, depth + 1);
    return;
  }
  if (typeof val === 'object') {
    for (const v of Object.values(val as Record<string, unknown>)) {
      extractSpriteBucketPathsFromUnknown(v, out, depth + 1);
    }
  }
}

function encodePostgrestInList(values: string[]): string {
  const safe = values
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((v) => `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  return `(${safe.join(',')})`;
}

async function checkRateLimitRpc(
  supabaseUrl: string,
  serviceRoleKey: string,
  bucketKey: string,
  windowSeconds: number,
  maxRequests: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const rpcRes = await callServiceRpc<
    Array<{ allowed?: boolean; retry_after_seconds?: number }> | { allowed?: boolean; retry_after_seconds?: number }
  >(supabaseUrl, serviceRoleKey, 'consume_api_rate_limit', {
    p_bucket_key: bucketKey,
    p_window_seconds: windowSeconds,
    p_max_requests: maxRequests,
  });
  if (!rpcRes.ok || !rpcRes.data) {
    return { allowed: true, retryAfterSeconds: 60 };
  }
  const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
  return {
    allowed: row?.allowed !== false,
    retryAfterSeconds: Math.max(1, Number(row?.retry_after_seconds) || 60),
  };
}

/**
 * 預留 Email 通知模組（支援 Resend）：
 * - 讀取環境變數 RESEND_API_KEY（可選 RESEND_FROM_EMAIL、ADMIN_ALERT_EMAIL）
 * - 若尚未設定 RESEND_API_KEY，僅安全跳過寄信並記錄 Log，絕不拋出錯誤影響主流程
 */
async function sendEmailNotificationSafe(params: {
  supabaseUrl: string;
  serviceRoleKey: string;
  subject: string;
  textBody: string;
  htmlBody?: string;
  contextTag: string;
}): Promise<{ sent: boolean; skipped: boolean; reason?: string }> {
  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  const toEmail = (Deno.env.get('ADMIN_ALERT_EMAIL') || ADMIN_EMAIL).trim();
  const fromEmail = (
    Deno.env.get('RESEND_FROM_EMAIL') || 'ChibiMate Alerts <onboarding@resend.dev>'
  ).trim();

  if (!resendApiKey) {
    console.log(
      `[economy-actions][email-skip] RESEND_API_KEY 未設定，安全跳過寄信 (${params.contextTag}) -> to=${toEmail}, subject="${params.subject}"`
    );
    return { sent: false, skipped: true, reason: 'RESEND_API_KEY_NOT_CONFIGURED' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: params.subject,
        text: params.textBody,
        html: params.htmlBody || `<p>${params.textBody.replace(/\n/g, '<br/>')}</p>`,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errText = (await res.text().catch(() => '')).slice(0, 300);
      console.error(
        `[economy-actions][email-fail] Resend HTTP ${res.status} (${params.contextTag}):`,
        errText
      );
      return { sent: false, skipped: false, reason: `HTTP_${res.status}` };
    }
    console.log(
      `[economy-actions][email-sent] Resend 寄信成功 (${params.contextTag}) -> to=${toEmail}`
    );
    return { sent: true, skipped: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[economy-actions][email-error] (${params.contextTag}):`, msg);
    return { sent: false, skipped: false, reason: msg };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim().replace(/\/$/, '');
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, error: 'SERVER_MISCONFIGURED', message: 'Missing Supabase server credentials' },
      503
    );
  }

  try {
    const body =
      req.method === 'GET'
        ? { action: 'getPublicStatus' }
        : ((await req.json().catch(() => ({}))) as Record<string, unknown>);
    const action = String(body.action || '').trim();

    if (action === 'getPublicStatus') {
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'get_public_runtime_status');
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, error: 'STATUS_UNAVAILABLE' }, 503);
      }
      return jsonResponse({ ok: true, status: rpcRes.data }, 200);
    }

    const user = await resolveVerifiedUser(req, supabaseUrl, serviceRoleKey);
    if (!user) {
      return jsonResponse(
        { ok: false, error: 'AUTH_REQUIRED', message: '請先登入 Google 帳號後再操作' },
        401
      );
    }

    const clientIp = extractClientIp(req);

    if (action === 'getQuotaState') {
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'ensure_user_quota_row', {
        p_user_id: user.id,
        p_email: user.email,
        p_google_account_id: user.googleAccountId,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'QUOTA_FETCH_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'claimGoogleBindBonus') {
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'claim_google_bind_bonus', {
        p_user_id: user.id,
        p_email: user.email,
        p_google_account_id: user.googleAccountId,
        p_client_ip: clientIp,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'BIND_BONUS_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'claimEnergyAd') {
      const txId = typeof body.txId === 'string' && body.txId.trim() ? body.txId.trim().slice(0, 160) : null;
      const adUnitId =
        typeof body.adUnitId === 'string' && body.adUnitId.trim()
          ? body.adUnitId.trim().slice(0, 120)
          : null;
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'claim_rewarded_ad_energy', {
        p_user_id: user.id,
        p_source: 'client_rpc',
        p_tx_id: txId,
        p_ad_unit_id: adUnitId,
        p_raw_query: null,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'ENERGY_CLAIM_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'claimChatFishAd') {
      const txId = typeof body.txId === 'string' && body.txId.trim() ? body.txId.trim().slice(0, 160) : null;
      const adUnitId =
        typeof body.adUnitId === 'string' && body.adUnitId.trim()
          ? body.adUnitId.trim().slice(0, 120)
          : null;
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'claim_rewarded_ad_chat_fish', {
        p_user_id: user.id,
        p_source: 'client_rpc',
        p_tx_id: txId,
        p_ad_unit_id: adUnitId,
        p_raw_query: null,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'CHAT_FISH_CLAIM_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'claimDailyCheckIn') {
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'claim_daily_check_in_server', {
        p_user_id: user.id,
        p_email: user.email,
        p_banner_boost: Boolean(body.bannerBoost),
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'CHECKIN_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'claimActivityFish') {
      if (!user.isAdmin) {
        const actRl = await checkRateLimitRpc(
          supabaseUrl,
          serviceRoleKey,
          `act_fish:u:${user.id}`,
          60,
          10
        );
        if (!actRl.allowed) {
          return jsonResponse(
            { ok: false, error: 'RATE_LIMITED', retryAfterSeconds: actRl.retryAfterSeconds },
            429
          );
        }
      }
      const kind = String(body.kind || 'activity').slice(0, 40);
      const amount = Math.max(1, Math.min(20, Math.floor(Number(body.amount) || 1)));
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'claim_activity_fish_reward', {
        p_user_id: user.id,
        p_kind: kind,
        p_amount: amount,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'ACTIVITY_FISH_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    if (action === 'consumeCacheSummonTicket') {
      const rpcRes = await callServiceRpc(
        supabaseUrl,
        serviceRoleKey,
        'consume_ticket_for_cache_summon',
        {
          p_user_id: user.id,
          p_is_admin: user.isAdmin,
          p_use_super_vip: Boolean(body.useSuperVip),
        }
      );
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'CACHE_TICKET_CONSUME_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    // P0-4 FIX: Server-gated cloud cache summon — sprites are ONLY returned AFTER atomic ticket deduction succeeds!
    if (action === 'claimCacheSummon') {
      const rawVariantKeys = Array.isArray(body.variantKeys) ? body.variantKeys : [];
      const rawSharedKeys = Array.isArray(body.sharedKeys) ? body.sharedKeys : [];
      const variantKeys = Array.from(
        new Set(rawVariantKeys.map((k) => String(k || '').trim()).filter(Boolean))
      ).slice(0, 8);
      const sharedKeys = Array.from(
        new Set(rawSharedKeys.map((k) => String(k || '').trim()).filter(Boolean))
      ).slice(0, 8);
      const ownedSet = new Set(
        (Array.isArray(body.ownedSpriteUrls) ? body.ownedSpriteUrls : [])
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      );
      const excludeIdSet = new Set(
        (Array.isArray(body.excludeVariantIds) ? body.excludeVariantIds : [])
          .map((id) => String(id || '').trim())
          .filter(Boolean)
      );

      let matchedVariantRow: Record<string, unknown> | null = null;
      let chosenVariant: Record<string, unknown> | null = null;
      let matchedSharedRow: Record<string, unknown> | null = null;

      if (variantKeys.length > 0) {
        const inExpr = encodeURIComponent(encodePostgrestInList(variantKeys));
        const vpRes = await queryPostgrestService<Array<Record<string, unknown>>>(
          supabaseUrl,
          serviceRoleKey,
          `character_variant_pool?select=*&character_key=in.${inExpr}&limit=5`
        );
        if (vpRes.ok && Array.isArray(vpRes.data)) {
          for (const row of vpRes.data) {
            const rawVariants = Array.isArray(row?.variants)
              ? (row.variants as Array<Record<string, unknown>>)
              : [];
            const approved = rawVariants.filter((v) => {
              const sprites = v?.sprites as Record<string, unknown> | undefined;
              return (
                v?.status === 'approved' &&
                v?.is_approved !== false &&
                typeof sprites?.idle === 'string' &&
                sprites.idle.trim().length > 0
              );
            });
            if (approved.length > 0) {
              matchedVariantRow = row;
              const unowned = approved.filter((v) => {
                const vId = String(v?.id || '').trim();
                const idleUrl = String((v?.sprites as Record<string, unknown>)?.idle || '').trim();
                return !excludeIdSet.has(vId) && !ownedSet.has(idleUrl);
              });
              const poolToPick = unowned.length > 0 ? unowned : approved;
              chosenVariant = poolToPick[Math.floor(Math.random() * poolToPick.length)];
              break;
            }
          }
        }
      }

      if (!chosenVariant && sharedKeys.length > 0) {
        const inExpr = encodeURIComponent(encodePostgrestInList(sharedKeys));
        const spRes = await queryPostgrestService<Array<Record<string, unknown>>>(
          supabaseUrl,
          serviceRoleKey,
          `shared_character_pool?select=*&status=eq.approved&normalized_name=in.${inExpr}&order=created_at.desc&limit=5`
        );
        if (spRes.ok && Array.isArray(spRes.data) && spRes.data.length > 0) {
          const validRows = spRes.data.filter((r) => {
            const sj = r?.sprites_json as Record<string, unknown> | undefined;
            const idle = String(r?.idle_url || r?.sit_url || sj?.idle || '').trim();
            return idle.length > 0;
          });
          if (validRows.length > 0) {
            matchedSharedRow = validRows[Math.floor(Math.random() * validRows.length)];
          }
        }
      }

      if (!chosenVariant && !matchedSharedRow) {
        return jsonResponse({ ok: true, hit: false }, 200);
      }

      const deductRes = await callServiceRpc<Record<string, unknown>>(
        supabaseUrl,
        serviceRoleKey,
        'consume_ticket_for_cache_summon',
        {
          p_user_id: user.id,
          p_is_admin: user.isAdmin,
          p_use_super_vip: false,
        }
      );
      if (!deductRes.ok || !deductRes.data || deductRes.data.ok !== true) {
        return jsonResponse(
          {
            ok: false,
            hit: true,
            error: String(deductRes.data?.error || 'INSUFFICIENT_TICKETS'),
            state: deductRes.data?.state || null,
          },
          200
        );
      }

      if (chosenVariant && matchedVariantRow) {
        return jsonResponse(
          {
            ok: true,
            hit: true,
            ticketAlreadyConsumed: true,
            sourceTable: 'variant_pool',
            poolRow: {
              character_key: matchedVariantRow.character_key,
              display_name: matchedVariantRow.display_name,
              personality: matchedVariantRow.personality,
              dialogues: matchedVariantRow.dialogues,
              updated_at: matchedVariantRow.updated_at,
            },
            chosenVariant,
            state: deductRes.data.state || null,
          },
          200
        );
      }

      return jsonResponse(
        {
          ok: true,
          hit: true,
          ticketAlreadyConsumed: true,
          sourceTable: 'shared_pool',
          sharedRow: matchedSharedRow,
          state: deductRes.data.state || null,
        },
        200
      );
    }

    // P0-4 & P0-15 FIX: Server-verified Super VVVVVIP / Admin cloud pool browser
    if (action === 'browseSuperVipPool') {
      let authorized = user.isAdmin;
      if (!authorized) {
        const quotaRes = await queryPostgrestService<Array<{ unlocked_characters?: unknown }>>(
          supabaseUrl,
          serviceRoleKey,
          `user_quota_state?user_id=eq.${encodeURIComponent(user.id)}&select=unlocked_characters&limit=1`
        );
        const unlocked =
          quotaRes.ok && Array.isArray(quotaRes.data) && quotaRes.data[0]?.unlocked_characters;
        if (Array.isArray(unlocked) && unlocked.includes('__super_vvvvvip__')) {
          authorized = true;
        }
      }
      if (!authorized) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_SUPER_VIP_ONLY' }, 403);
      }

      const poolRes = await queryPostgrestService<Array<Record<string, unknown>>>(
        supabaseUrl,
        serviceRoleKey,
        'character_variant_pool?select=*'
      );
      if (!poolRes.ok || !Array.isArray(poolRes.data)) {
        return jsonResponse({ ok: false, error: 'POOL_FETCH_FAILED' }, 500);
      }
      return jsonResponse({ ok: true, rows: poolRes.data }, 200);
    }

    // P0-14 FIX: Server-side cleanup of user personal sprites (including historical legacy `pool/` personal uploads)
    if (action === 'cleanupLegacyUserStorage') {
      const uid8 = user.id.slice(0, 8);
      const toDelete = new Set<string>();

      const [profileFiles, pendingFiles, legacyPrefixFiles, userProfRes, vpRes, spRes] =
        await Promise.all([
          listStorageObjectsService(supabaseUrl, serviceRoleKey, 'character-sprites', `profile_sprites/${user.id}`),
          listStorageObjectsService(supabaseUrl, serviceRoleKey, 'character-sprites', `pending_pool/${user.id}`),
          listStorageObjectsService(supabaseUrl, serviceRoleKey, 'character-sprites', 'pool', `user_${uid8}_`),
          queryPostgrestService<Array<Record<string, unknown>>>(
            supabaseUrl,
            serviceRoleKey,
            `user_profiles?user_id=eq.${encodeURIComponent(user.id)}&select=*&limit=1`
          ),
          queryPostgrestService<Array<Record<string, unknown>>>(
            supabaseUrl,
            serviceRoleKey,
            'character_variant_pool?select=variants'
          ),
          queryPostgrestService<Array<Record<string, unknown>>>(
            supabaseUrl,
            serviceRoleKey,
            'shared_character_pool?select=sprites_json,idle_url,sit_url,happy_url,angry_url,panic_url'
          ),
        ]);

      for (const p of profileFiles) toDelete.add(p);
      for (const p of pendingFiles) toDelete.add(p);

      // Build set of paths referenced by shared community pools so we NEVER delete shared community art
      const sharedPaths = new Set<string>();
      if (vpRes.ok && vpRes.data) extractSpriteBucketPathsFromUnknown(vpRes.data, sharedPaths);
      if (spRes.ok && spRes.data) extractSpriteBucketPathsFromUnknown(spRes.data, sharedPaths);

      for (const p of legacyPrefixFiles) {
        if (!sharedPaths.has(p)) toDelete.add(p);
      }

      if (userProfRes.ok && userProfRes.data) {
        const userReferenced = new Set<string>();
        extractSpriteBucketPathsFromUnknown(userProfRes.data, userReferenced);
        for (const p of userReferenced) {
          if (
            (p.startsWith(`profile_sprites/${user.id}/`) ||
              p.startsWith(`pending_pool/${user.id}/`) ||
              p.startsWith('pool/')) &&
            !sharedPaths.has(p)
          ) {
            toDelete.add(p);
          }
        }
      }

      const deletedCount = await removeStorageObjectsService(
        supabaseUrl,
        serviceRoleKey,
        'character-sprites',
        Array.from(toDelete)
      );
      return jsonResponse({ ok: true, deletedCount }, 200);
    }

    if (action === 'redeemGiftCode') {
      // P0-9 FIX: Strict per-user & per-IP rate limiting against brute-force promo code guessing
      if (!user.isAdmin) {
        const [userRl, ipRl] = await Promise.all([
          checkRateLimitRpc(supabaseUrl, serviceRoleKey, `redeem:u:${user.id}`, 600, 5),
          checkRateLimitRpc(supabaseUrl, serviceRoleKey, `redeem:ip:${clientIp}`, 3600, 15),
        ]);
        if (!userRl.allowed || !ipRl.allowed) {
          return jsonResponse(
            {
              ok: false,
              error: 'RATE_LIMITED',
              retryAfterSeconds: !userRl.allowed ? userRl.retryAfterSeconds : ipRl.retryAfterSeconds,
            },
            429
          );
        }
      }
      const code = String(body.code || '').trim().slice(0, 64);
      const rpcRes = await callServiceRpc(supabaseUrl, serviceRoleKey, 'apply_redeem_code_server', {
        p_user_id: user.id,
        p_email: user.email,
        p_code: code,
        p_google_account_id: user.googleAccountId,
      });
      if (!rpcRes.ok || !rpcRes.data) {
        return jsonResponse({ ok: false, error: 'REDEEM_FAILED' }, 500);
      }
      return jsonResponse(rpcRes.data, 200);
    }

    // =========================================================================
    // 以下僅限站長管理後台呼叫（後端強制驗證 Admin Email）
    // =========================================================================
    if (
      action === 'adminGetOpsDashboard' ||
      action === 'adminUpdateRuntimeConfig' ||
      action === 'adminResumeAndBroadcast' ||
      action === 'adminTestEmailAlert'
    ) {
      if (!user.isAdmin) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_ADMIN_ONLY' }, 403);
      }

      const emailConfigured = Boolean((Deno.env.get('RESEND_API_KEY') || '').trim());

      if (action === 'adminGetOpsDashboard') {
        const rpcRes = await callServiceRpc<Record<string, unknown>>(
          supabaseUrl,
          serviceRoleKey,
          'admin_get_ops_dashboard'
        );
        if (!rpcRes.ok || !rpcRes.data) {
          return jsonResponse({ ok: false, error: 'OPS_DASHBOARD_FAILED' }, 500);
        }
        return jsonResponse({ ...rpcRes.data, emailConfigured }, 200);
      }

      if (action === 'adminUpdateRuntimeConfig') {
        const rpcRes = await callServiceRpc<Record<string, unknown>>(
          supabaseUrl,
          serviceRoleKey,
          'admin_update_runtime_config',
          {
            p_enable_google_bind_bonus:
              typeof body.enableGoogleBindBonus === 'boolean'
                ? body.enableGoogleBindBonus
                : null,
            p_is_image_gen_paused:
              typeof body.isImageGenPaused === 'boolean' ? body.isImageGenPaused : null,
            p_pause_reason:
              typeof body.pauseReason === 'string' ? body.pauseReason.slice(0, 120) : null,
            p_budget_limit_usd:
              typeof body.budgetLimitUsd === 'number' && body.budgetLimitUsd > 0
                ? body.budgetLimitUsd
                : null,
            p_reset_budget_spend: Boolean(body.resetBudgetSpend),
            p_ssv_required:
              typeof body.ssvRequired === 'boolean' ? body.ssvRequired : null,
          }
        );
        if (!rpcRes.ok || !rpcRes.data) {
          return jsonResponse({ ok: false, error: 'OPS_UPDATE_FAILED' }, 500);
        }
        return jsonResponse({ ...rpcRes.data, emailConfigured }, 200);
      }

      if (action === 'adminResumeAndBroadcast') {
        const broadcastMessage =
          typeof body.broadcastMessage === 'string' && body.broadcastMessage.trim()
            ? body.broadcastMessage.trim().slice(0, 500)
            : '💳 刷卡成功！開發者原地復活，API 額度已補滿，快回來召喚你的 Q 版桌寵吧！';
        const resetBudgetSpend = body.resetBudgetSpend !== false;
        const addBudgetUsd =
          typeof body.addBudgetUsd === 'number' && body.addBudgetUsd > 0
            ? body.addBudgetUsd
            : 0;

        const rpcRes = await callServiceRpc<Record<string, unknown>>(
          supabaseUrl,
          serviceRoleKey,
          'admin_resume_and_broadcast',
          {
            p_broadcast_message: broadcastMessage,
            p_reset_budget_spend: resetBudgetSpend,
            p_add_budget_usd: addBudgetUsd,
          }
        );
        if (!rpcRes.ok || !rpcRes.data) {
          return jsonResponse({ ok: false, error: 'BROADCAST_FAILED' }, 500);
        }

        const emailStatus = await sendEmailNotificationSafe({
          supabaseUrl,
          serviceRoleKey,
          contextTag: 'admin_resume_broadcast',
          subject: '[ChibiMate] 💳 已解除生圖暫停並發送全體恢復廣播',
          textBody: `ChibiMate 生圖服務已恢復！\n\n廣播 ID：${String(
            rpcRes.data.broadcastId || ''
          )}\n廣播文案：${broadcastMessage}\n時間（UTC）：${new Date().toISOString()}`,
        });

        return jsonResponse(
          { ...rpcRes.data, emailConfigured, emailStatus },
          200
        );
      }

      if (action === 'adminTestEmailAlert') {
        const emailStatus = await sendEmailNotificationSafe({
          supabaseUrl,
          serviceRoleKey,
          contextTag: 'admin_test_email',
          subject: '[ChibiMate] 測試營運告警通知信',
          textBody: `這是一封來自 ChibiMate 管理後台的測試通知信（UTC ${new Date().toISOString()}）。`,
        });
        return jsonResponse({ ok: true, emailConfigured, emailStatus }, 200);
      }
    }

    return jsonResponse({ ok: false, error: `UNSUPPORTED_ACTION: ${action}` }, 400);
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
});
