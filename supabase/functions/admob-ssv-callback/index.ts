// Supabase Edge Function: admob-ssv-callback (Google AdMob Rewarded Ad Server-Side Verification)
// 1. 取得並快取 Google 官方公開金鑰 (https://www.gstatic.com/admob/reward/verifier-keys.json)
// 2. 以 WebCrypto ECDSA P-256 SHA-256 驗證 AdMob query string 簽章（DER -> IEEE P1363）
// 3. 驗證通過後依 custom_data (energy / chat_fish) 原子入帳並以 transaction_id 防重放

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const ADMOB_VERIFIER_KEYS_URL =
  'https://www.gstatic.com/admob/reward/verifier-keys.json';

// Only Channel A Rewarded Ad unit (and Google official test Rewarded unit) may credit energy/fish via SSV.
// Channel D (5354046379 / 5354046379) is strictly isolated for character translation and MUST NOT credit energy.
const ALLOWED_SSV_AD_UNIT_SUFFIXES = new Set(
  [
    (Deno.env.get('ADMOB_REWARDED_AD_UNIT_SUFFIX') || '').trim(),
    '5224354917', // Google Test Rewarded Ad
  ].filter(Boolean)
);

function normalizeAdUnitSuffix(raw: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  const slashIdx = clean.lastIndexOf('/');
  return slashIdx >= 0 ? clean.slice(slashIdx + 1).trim() : clean;
}

interface CachedKeyEntry {
  keyId: string;
  base64: string;
}

let cachedKeys: CachedKeyEntry[] = [];
let cachedKeysAtMs = 0;

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const padded = b64url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function derEcdsaToP1363(der: Uint8Array, partLen = 32): Uint8Array {
  if (der.length === partLen * 2) return der;
  if (der.length < 8 || der[0] !== 0x30) {
    throw new Error('Invalid DER ECDSA sequence');
  }
  let offset = 2;
  if (der[1] & 0x80) {
    offset = 2 + (der[1] & 0x7f);
  }
  if (der[offset] !== 0x02) throw new Error('Invalid DER r marker');
  const rLen = der[offset + 1];
  const rRaw = der.slice(offset + 2, offset + 2 + rLen);
  offset = offset + 2 + rLen;

  if (der[offset] !== 0x02) throw new Error('Invalid DER s marker');
  const sLen = der[offset + 1];
  const sRaw = der.slice(offset + 2, offset + 2 + sLen);

  const normalize = (buf: Uint8Array): Uint8Array => {
    let start = 0;
    while (start < buf.length - 1 && buf[start] === 0x00) start++;
    const trimmed = buf.slice(start);
    if (trimmed.length > partLen) {
      throw new Error('ECDSA coordinate exceeds curve size');
    }
    const out = new Uint8Array(partLen);
    out.set(trimmed, partLen - trimmed.length);
    return out;
  };

  const out = new Uint8Array(partLen * 2);
  out.set(normalize(rRaw), 0);
  out.set(normalize(sRaw), partLen);
  return out;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getGoogleVerifierKeyBase64(keyId: string): Promise<string | null> {
  const now = Date.now();
  const findKey = () =>
    cachedKeys.find((k) => k.keyId === keyId)?.base64 || null;

  if (cachedKeys.length > 0 && now - cachedKeysAtMs <= 6 * 60 * 60 * 1000) {
    const hit = findKey();
    if (hit) return hit;
  }

  const res = await fetch(ADMOB_VERIFIER_KEYS_URL);
  if (res.ok) {
    const json = (await res.json()) as {
      keys?: Array<{ keyId?: number | string; base64?: string }>;
    };
    if (Array.isArray(json?.keys)) {
      cachedKeys = json.keys
        .filter((k) => k?.keyId !== undefined && typeof k?.base64 === 'string')
        .map((k) => ({ keyId: String(k.keyId), base64: String(k.base64) }));
      cachedKeysAtMs = now;
    }
  }
  return findKey();
}

async function verifyAdMobSignature(
  rawQuery: string,
  signatureB64Url: string,
  keyId: string
): Promise<boolean> {
  try {
    const sigMarker = '&signature=';
    const sigIdx = rawQuery.indexOf(sigMarker);
    if (sigIdx <= 0) return false;
    const rawMessage = rawQuery.slice(0, sigIdx);

    const spkiB64 = await getGoogleVerifierKeyBase64(keyId);
    if (!spkiB64) return false;

    const spkiBytes = base64UrlToUint8Array(spkiB64);
    const cryptoKey = await crypto.subtle.importKey(
      'spki',
      spkiBytes,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );

    const derSig = base64UrlToUint8Array(signatureB64Url);
    const rawSig = derEcdsaToP1363(derSig, 32);

    // Google Tink's RewardedAdsVerifier uses Java URI.getQuery() which percent-decodes values.
    // Verify decoded form first and fall back to raw query bytes (both cryptographically bound to Google's P-256 key).
    const candidateMessages = new Set<string>();
    try {
      candidateMessages.add(decodeURIComponent(rawMessage));
    } catch {
      // ignore malformed escape
    }
    try {
      candidateMessages.add(decodeURIComponent(rawMessage.replace(/\+/g, ' ')));
    } catch {
      // ignore malformed escape
    }
    candidateMessages.add(rawMessage);

    const encoder = new TextEncoder();
    for (const msg of candidateMessages) {
      const ok = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        cryptoKey,
        rawSig,
        encoder.encode(msg)
      );
      if (ok) return true;
    }
    return false;
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200 });
  }

  try {
    const url = new URL(req.url);
    const rawQuery = url.search.startsWith('?') ? url.search.slice(1) : url.search;
    const params = url.searchParams;

    const signature = (params.get('signature') || '').trim();
    const keyId = (params.get('key_id') || '').trim();
    const transactionId = (params.get('transaction_id') || '').trim();
    const userId = (params.get('user_id') || '').trim();
    const adUnit = (params.get('ad_unit') || '').trim();
    const rawCustomData = (params.get('custom_data') || '').trim();

    if (!signature || !keyId) {
      return new Response(
        JSON.stringify({ ok: false, error: 'MISSING_SIGNATURE_OR_KEY_ID' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const isValidSig = await verifyAdMobSignature(rawQuery, signature, keyId);
    if (!isValidSig) {
      return new Response(
        JSON.stringify({ ok: false, error: 'INVALID_SSV_SIGNATURE' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // AdMob Console「驗證網址」測試請求通常不帶 user_id 或帶非 UUID 測試字串；
    // 只要 Google 官方 ECDSA 簽章驗證通過，即回傳 HTTP 200 完成網址驗證（不寫入假入帳）。
    if (!userId || !UUID_REGEX.test(userId) || !transactionId) {
      return new Response(
        JSON.stringify({
          ok: true,
          verified: true,
          mode: 'admob_verification_ping',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // P0-7 / P2-4 FIX: Validate ad_unit against Channel A Rewarded allowlist so Channel D / unknown units never leak rewards
    const unitSuffix = normalizeAdUnitSuffix(adUnit);
    if (unitSuffix && !ALLOWED_SSV_AD_UNIT_SUFFIXES.has(unitSuffix)) {
      return new Response(
        JSON.stringify({
          ok: true,
          ignored: true,
          reason: 'AD_UNIT_NOT_ELIGIBLE_FOR_ECONOMY_SSV',
          adUnit: unitSuffix,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    let rewardKind: 'energy' | 'chat_fish' | 'ignored' = 'energy';
    let clientNonce = '';
    if (rawCustomData) {
      try {
        const parsed = JSON.parse(rawCustomData) as {
          kind?: string;
          rewardKind?: string;
          clientNonce?: string;
          nonce?: string;
          txId?: string;
        };
        const kind = (parsed.rewardKind || parsed.kind || '').trim().toLowerCase();
        if (
          kind === 'chat_fish' ||
          kind === 'store_fish_rewarded' ||
          kind === 'chat_fish_rewarded'
        ) {
          rewardKind = 'chat_fish';
        } else if (kind === 'energy' || kind === 'ai_summon_rewarded' || kind === '') {
          rewardKind = 'energy';
        } else {
          rewardKind = 'ignored';
        }
        const rawNonce = String(
          parsed.clientNonce || parsed.nonce || parsed.txId || ''
        ).trim();
        if (rawNonce && rawNonce.length <= 160) {
          clientNonce = rawNonce;
        }
      } catch {
        const lower = rawCustomData.toLowerCase();
        if (lower.includes('chat_fish') || lower.includes('store_fish')) {
          rewardKind = 'chat_fish';
        } else if (lower.includes('translate')) {
          rewardKind = 'ignored';
        }
      }
    }

    if (rewardKind === 'ignored') {
      return new Response(
        JSON.stringify({ ok: true, ignored: true, reason: 'NON_ECONOMY_REWARD_KIND' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim().replace(/\/$/, '');
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'SERVER_MISCONFIGURED' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const rpcName =
      rewardKind === 'chat_fish'
        ? 'claim_rewarded_ad_chat_fish'
        : 'claim_rewarded_ad_energy';

    const effectiveTxId = clientNonce || transactionId;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        p_user_id: userId,
        p_source: 'ssv',
        p_tx_id: effectiveTxId,
        p_ad_unit_id: adUnit || null,
        p_raw_query: rawQuery.slice(0, 1500),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = await rpcRes.json().catch(() => ({}));
    return new Response(JSON.stringify({ ok: rpcRes.ok, rewardKind, result: data }), {
      status: rpcRes.ok ? 200 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
