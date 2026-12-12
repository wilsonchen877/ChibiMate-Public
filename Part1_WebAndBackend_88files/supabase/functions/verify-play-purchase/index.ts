// Supabase Edge Function: verify-play-purchase
// 驗證 Google Play 購買憑證 (purchaseToken)、防止消耗品重複兌換 / 跨帳號重複綁定訂閱。
// - 若環境變數 `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` 已設定：透過 Google Play Developer API v3 (RS256 OAuth2) 真實向 Google 驗單。
// - 若尚未設定服務帳號金鑰：寫入 `public.play_purchase_receipts` 執行重放防護 (Replay Protection) 並回傳 `recorded_pending_play_key`。

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const PACKAGE_NAME = 'com.wilson.chibimate';
const ALLOWED_SKUS = new Set<string>([
  'mochi_vip_monthly',
  'summon_ticket_1',
  'summon_ticket_5',
  'fish_pack_small',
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
    const res = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: apiKeyHeader,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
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

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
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
  rawPayload?: Record<string, unknown>;
  reason?: string;
}> {
  const url =
    productType === 'subs'
      ? `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/subscriptionsv2/tokens/${encodeURIComponent(
          purchaseToken
        )}`
      : `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/products/${encodeURIComponent(
          productId
        )}/tokens/${encodeURIComponent(purchaseToken)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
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
    return {
      valid: true,
      orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
      rawPayload: data,
    };
  }

  const subState = String(data.subscriptionState || '');
  const validSubStates = new Set([
    'SUBSCRIPTION_STATE_ACTIVE',
    'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
  ]);
  if (!validSubStates.has(subState)) {
    return {
      valid: false,
      rawPayload: data,
      reason: `Subscription not active (${subState})`,
    };
  }
  const lineItems = Array.isArray(data.lineItems)
    ? (data.lineItems as Array<{ expiryTime?: string }>)
    : [];
  const expiresAt =
    typeof lineItems[0]?.expiryTime === 'string'
      ? lineItems[0].expiryTime
      : undefined;

  return {
    valid: true,
    orderId:
      typeof data.latestOrderId === 'string' ? data.latestOrderId : undefined,
    expiresAt,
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
    if (!purchaseToken || purchaseToken.length > 2048) {
      return jsonResponse(
        { ok: false, status: 'rejected', message: 'Invalid purchaseToken' },
        400
      );
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim().replace(/\/$/, '');
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    const clientIp = extractClientIp(req);
    const verifiedUser = await resolveVerifiedUser(req, supabaseUrl, serviceRoleKey);

    // Rate limit per IP via RPC when available
    if (supabaseUrl && serviceRoleKey) {
      try {
        const rlRes = await fetch(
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
          }
        );
        if (rlRes.ok) {
          const rows = (await rlRes.json().catch(() => [])) as Array<{
            allowed?: boolean;
            retry_after_seconds?: number;
          }>;
          if (rows?.[0]?.allowed === false) {
            return jsonResponse(
              {
                ok: false,
                status: 'rate_limited',
                message: 'Too many verification requests',
              },
              429
            );
          }
        }
      } catch {
        // ignore if migration not applied yet
      }

      // Replay check against play_purchase_receipts
      try {
        const checkRes = await fetch(
          `${supabaseUrl}/rest/v1/play_purchase_receipts?select=purchase_token,user_id,product_type,verification_status,expires_at&purchase_token=eq.${encodeURIComponent(
            purchaseToken
          )}&limit=1`,
          {
            method: 'GET',
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
              Accept: 'application/json',
            },
          }
        );
        if (checkRes.ok) {
          const existingRows = (await checkRes.json().catch(() => [])) as Array<{
            user_id?: string | null;
            product_type?: string;
            expires_at?: string | null;
          }>;
          const existing = existingRows?.[0];
          if (existing) {
            if (productType === 'inapp') {
              return jsonResponse(
                {
                  ok: false,
                  status: 'already_claimed',
                  message: '此購買憑證已領取過，無法重複兌換',
                },
                409
              );
            }
            if (
              existing.user_id &&
              verifiedUser?.id &&
              existing.user_id !== verifiedUser.id
            ) {
              return jsonResponse(
                {
                  ok: false,
                  status: 'already_claimed',
                  message: '此訂閱憑證已綁定其他帳號',
                },
                409
              );
            }
            return jsonResponse(
              {
                ok: true,
                status: 'already_verified',
                expiresAt: existing.expires_at || undefined,
              },
              200
            );
          }
        }
      } catch {
        // ignore if receipts table not yet migrated
      }
    }

    const saJson = (Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON') || '').trim();
    let verificationStatus = 'recorded_pending_play_key';
    let orderId: string | undefined;
    let expiresAt: string | undefined;
    let rawPayload: Record<string, unknown> = {};

    if (saJson) {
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
            message: playRes.reason || 'Google Play 憑證驗證未通過',
          },
          403
        );
      }
      verificationStatus = 'verified';
      orderId = playRes.orderId;
      expiresAt = playRes.expiresAt;
      rawPayload = playRes.rawPayload || {};
    }

    if (supabaseUrl && serviceRoleKey) {
      await fetch(`${supabaseUrl}/rest/v1/play_purchase_receipts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          purchase_token: purchaseToken,
          user_id: verifiedUser?.id || null,
          user_email: verifiedUser?.email || null,
          product_id: productId,
          product_type: productType,
          verification_status: verificationStatus,
          play_order_id: orderId || null,
          expires_at: expiresAt || null,
          raw_payload: rawPayload,
          updated_at: new Date().toISOString(),
        }),
      }).catch(() => {});
    }

    return jsonResponse(
      {
        ok: true,
        status: verificationStatus,
        orderId,
        expiresAt,
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        status: 'error',
        message: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
});
