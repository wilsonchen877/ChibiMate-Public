// Supabase Edge Function: verify-play-purchase (嚴格 Fail-Closed 正式版)
// 1. 強制要求已驗證的 Supabase Auth 用戶 JWT，無登入或無 purchaseToken 一律拒絕
// 2. 強制使用 GOOGLE_PLAY_SERVICE_ACCOUNT_JSON 向 Google Play Developer API v3 真實驗單；未設定金鑰一律 Fail-Closed 回 503，絕不放行假單
// 3. 驗證通過後直接呼叫原子 RPC `grant_verified_play_purchase`，以 purchase_token 唯一鍵防重放並於後端入帳（單次內購 $0.99 發 1 次自訂生圖/召喚券、月卡 $4.99 保留既有規則）

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const PACKAGE_NAME = 'com.wilson.chibimate';
const ALLOWED_SKUS = new Set<string>([
  'mochi_vip_monthly',
  'char_obo_owl',
  'summon_ticket_1',
  'single_summon_ticket',
  'summon_ticket_5',
  'fish_pack_small',
  'fish_pack_150',
  'fish_pack_large',
]);

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version, accept',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function resolveVerifiedUser(
  req: Request,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<{ id: string; email: string } | null> {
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
    const res = await fetchWithTimeout(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKeyHeader,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    }, 6000);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as
      | { id?: string; email?: string }
      | null;
    if (data && typeof data.id === 'string' && data.id) {
      return {
        id: data.id,
        email: typeof data.email === 'string' ? data.email : '',
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlEncodeJson(obj: unknown): string {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(obj)));
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGooglePlayAccessToken(
  serviceAccountJson: string
): Promise<string> {
  const sa = JSON.parse(serviceAccountJson) as {
    client_email?: string;
    private_key?: string;
  };
  if (!sa.client_email || !sa.private_key) {
    throw new Error('Invalid GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT' });
  const claimB64 = base64UrlEncodeJson({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    exp: nowSec + 3600,
    iat: nowSec,
  });
  const signingInput = `${headerB64}.${claimB64}`;

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const assertion = `${signingInput}.${base64UrlEncodeBytes(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetchWithTimeout('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  }, 10000);
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth2 failed (${tokenRes.status})`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Missing Google access_token');
  }
  return tokenJson.access_token;
}

async function verifyWithGooglePlayApi(
  accessToken: string,
  productId: string,
  productType: 'inapp' | 'subs',
  purchaseToken: string
): Promise<{
  valid: boolean;
  orderId?: string;
  expiresAt?: string;
  obfuscatedAccountId?: string;
  rawPayload?: Record<string, unknown>;
  reason?: string;
}> {
  const canonicalProductId =
    productId === 'single_summon_ticket'
      ? 'summon_ticket_1'
      : productId === 'fish_pack_150'
      ? 'fish_pack_small'
      : productId;

  const url =
    productType === 'subs'
      ? `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/subscriptionsv2/tokens/${encodeURIComponent(
          purchaseToken
        )}`
      : `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/products/${encodeURIComponent(
          canonicalProductId
        )}/tokens/${encodeURIComponent(purchaseToken)}`;

  const res = await fetchWithTimeout(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  }, 12000);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    return {
      valid: false,
      rawPayload: data,
      reason: `Google Play Developer API rejected token (${res.status})`,
    };
  }

  if (productType === 'inapp') {
    if (data.purchaseState !== 0) {
      return {
        valid: false,
        rawPayload: data,
        reason: `Invalid in-app purchaseState (${String(data.purchaseState)})`,
      };
    }
    const obfuscatedAccountId =
      typeof data.obfuscatedExternalAccountId === 'string'
        ? data.obfuscatedExternalAccountId.trim()
        : '';
    return {
      valid: true,
      orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
      obfuscatedAccountId: obfuscatedAccountId || undefined,
      rawPayload: data,
    };
  }

  // P0-5 FIX: Allow SUBSCRIPTION_STATE_CANCELED while expiryTime is still strictly in the future
  // (paid users who turned off auto-renewal remain entitled until the end of their paid cycle).
  const subState = String(data.subscriptionState || '');
  const validSubStates = new Set([
    'SUBSCRIPTION_STATE_ACTIVE',
    'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
    'SUBSCRIPTION_STATE_CANCELED',
  ]);
  if (!validSubStates.has(subState)) {
    return {
      valid: false,
      rawPayload: data,
      reason: `Subscription not active (${subState})`,
    };
  }
  const lineItems = Array.isArray(data.lineItems)
    ? (data.lineItems as Array<{ productId?: string; expiryTime?: string }>)
    : [];
  const matchingItem = lineItems.find(
    (item) => item?.productId === canonicalProductId
  );
  if (!matchingItem) {
    return {
      valid: false,
      rawPayload: data,
      reason: `Subscription product mismatch (${lineItems[0]?.productId || 'empty_line_items'})`,
    };
  }
  const expiresAt =
    typeof matchingItem.expiryTime === 'string'
      ? matchingItem.expiryTime
      : undefined;
  const expiryMs = expiresAt ? Date.parse(expiresAt) : NaN;
  if (!Number.isFinite(expiryMs) || expiryMs <= Date.now()) {
    return {
      valid: false,
      rawPayload: data,
      reason: `Subscription expired (${subState}, expiry=${expiresAt || 'missing'})`,
    };
  }

  const extAccount = data.externalAccountIdentifiers as
    | { obfuscatedExternalAccountId?: unknown }
    | undefined;
  const subObfuscatedAccountId =
    typeof extAccount?.obfuscatedExternalAccountId === 'string'
      ? extAccount.obfuscatedExternalAccountId.trim()
      : '';

  return {
    valid: true,
    orderId:
      typeof data.latestOrderId === 'string' ? data.latestOrderId : undefined,
    expiresAt,
    obfuscatedAccountId: subObfuscatedAccountId || undefined,
    rawPayload: data,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      productId?: unknown;
      productType?: unknown;
      purchaseToken?: unknown;
    };

    const productId = String(body.productId || '').trim();
    const productType = body.productType === 'subs' ? 'subs' : 'inapp';
    const purchaseToken = String(body.purchaseToken || '').trim();

    if (!ALLOWED_SKUS.has(productId)) {
      return jsonResponse(
        { ok: false, status: 'rejected', message: `Unsupported SKU: ${productId}` },
        400
      );
    }
    if (!purchaseToken || purchaseToken.length < 8 || purchaseToken.length > 2048) {
      return jsonResponse(
        { ok: false, status: 'rejected', message: '無效或缺失的 purchaseToken，一律拒絕驗證' },
        400
      );
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim().replace(/\/$/, '');
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(
        { ok: false, status: 'verify_unavailable', message: '驗證伺服器設定不完整，已阻擋發放' },
        503
      );
    }

    const clientIp = extractClientIp(req);
    const verifiedUser = await resolveVerifiedUser(req, supabaseUrl, serviceRoleKey);
    if (!verifiedUser) {
      return jsonResponse(
        {
          ok: false,
          status: 'rejected',
          message: '請先登入 Google 帳號後再進行 Google Play 訂單驗證與發貨',
        },
        401
      );
    }

    // IP Rate Limit
    const rlRes = await fetchWithTimeout(
      `${supabaseUrl}/rest/v1/rpc/consume_api_rate_limit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          p_bucket_key: `play:ip:${clientIp}`,
          p_window_seconds: 3600,
          p_max_requests: 30,
        }),
      },
      5000
    ).catch(() => null);
    if (rlRes?.ok) {
      const rows = (await rlRes.json().catch(() => [])) as Array<{ allowed?: boolean }>;
      if (rows?.[0]?.allowed === false) {
        return jsonResponse(
          { ok: false, status: 'rate_limited', message: '驗證請求過於頻繁，請稍後再試' },
          429
        );
      }
    }

    // 🔒 第一層防盜用預檢：查詢 play_purchase_receipts 是否已由其他 user_id 永久綁定此 purchase_token
    // 若已綁定其他帳號，直接回傳 409 already_claimed 並拒絕發放，不浪費 Google Play API 配額且杜絕任何跨帳號恢復漏洞
    const precheckRes = await fetchWithTimeout(
      `${supabaseUrl}/rest/v1/play_purchase_receipts?select=purchase_token,user_id,product_id&purchase_token=eq.${encodeURIComponent(
        purchaseToken
      )}&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Accept: 'application/json',
        },
      },
      6000
    ).catch(() => null);
    if (precheckRes?.ok) {
      const existingRows = (await precheckRes.json().catch(() => [])) as Array<{
        purchase_token?: string;
        user_id?: string | null;
        product_id?: string | null;
      }>;
      const existingRow = existingRows?.[0];
      if (existingRow) {
        const ownerId = String(existingRow.user_id || '').trim();
        if (!ownerId || ownerId !== verifiedUser.id) {
          return jsonResponse(
            {
              ok: false,
              status: 'already_claimed',
              boundToOtherAccount: true,
              message: '此購買憑證已綁定其他帳號，無法於此帳號恢復或重複領取',
            },
            409
          );
        }
      }
    }

    // 嚴格 Fail-Closed：未設定 GOOGLE_PLAY_SERVICE_ACCOUNT_JSON 一律拒絕放行，絕不發放權益
    const saJson = (Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON') || '').trim();
    if (!saJson) {
      return jsonResponse(
        {
          ok: false,
          status: 'verify_unavailable',
          message:
            '伺服器尚未設定 Google Play 驗單金鑰 (GOOGLE_PLAY_SERVICE_ACCOUNT_JSON)，依安全原則暫不發放權益，請稍後使用「恢復購買」重試。',
        },
        503
      );
    }

    const accessToken = await getGooglePlayAccessToken(saJson);
    const playRes = await verifyWithGooglePlayApi(
      accessToken,
      productId,
      productType,
      purchaseToken
    );

    if (!playRes.valid) {
      return jsonResponse(
        {
          ok: false,
          status: 'rejected',
          message: playRes.reason || 'Google Play 憑證驗證未通過，不發放權益',
        },
        403
      );
    }

    // 🔒 第二層跨帳號防盜用：Google Play 官方回傳的 obfuscatedExternalAccountId 若存在且與目前登入帳號不符，
    // 即使該憑證尚未寫入 play_purchase_receipts（例如主帳號付款瞬間斷網、小帳隨後按恢復購買），也嚴格拒絕綁給小帳！
    if (
      playRes.obfuscatedAccountId &&
      playRes.obfuscatedAccountId !== verifiedUser.id
    ) {
      return jsonResponse(
        {
          ok: false,
          status: 'already_claimed',
          boundToOtherAccount: true,
          message: '此 Google Play 購買憑證已綁定其他帳號，無法於此帳號領取或恢復',
        },
        409
      );
    }

    // 通過 Google Play 真實驗單 → 呼叫後端原子 RPC 以 purchase_token 防重放並入帳
    const grantRes = await fetchWithTimeout(
      `${supabaseUrl}/rest/v1/rpc/grant_verified_play_purchase`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          p_purchase_token: purchaseToken,
          p_user_id: verifiedUser.id,
          p_user_email: verifiedUser.email,
          p_product_id: productId,
          p_product_type: productType,
          p_verification_status: 'verified',
          p_play_order_id: playRes.orderId || null,
          p_expires_at: playRes.expiresAt || null,
          p_raw_payload: playRes.rawPayload || {},
        }),
      },
      10000
    );

    const grantData = (await grantRes.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!grantRes.ok || !grantData) {
      return jsonResponse(
        {
          ok: false,
          status: 'verify_unavailable',
          message: '後端入帳暫時失敗，憑證已保留，請稍後點擊「恢復購買」補發',
        },
        500
      );
    }

    if (grantData.ok !== true) {
      const statusStr = String(grantData.status || 'rejected');
      const httpStatus = statusStr === 'already_claimed' ? 409 : 403;
      return jsonResponse(grantData, httpStatus);
    }

    return jsonResponse(grantData, 200);
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        status: 'verify_unavailable',
        message: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
});
