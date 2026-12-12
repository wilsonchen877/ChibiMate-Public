// Supabase Edge Function: gemini-proxy (單一檔案 index.ts — 零外部相對路徑依賴，可直接貼入 Supabase Dashboard -> Edge Functions -> Open Editor 部署)
// 1. 優先讀取伺服器環境變數 Deno.env.get('GEMINI_API_KEY')
// 2. 若未設定環境變數，自動使用內建 SUPABASE_SERVICE_ROLE_KEY 查詢已鎖死 RLS 之 public.app_secrets (key_name = 'gemini_api_key') 保底
// 3. 完整處理 CORS OPTIONS 預檢請求，並 100% 對齊前端 action: 'generateContent' 與 action: 'generateImage' JSON 格式

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version, accept',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const UPSTREAM_MODEL_TIMEOUT_MS = 95000;

type ProxyContentMode =
  | 'vision_flash'
  | 'dialogue_flash_lite'
  | 'chat_flash'
  | 'chat_standard'
  | 'pro';

/**
 * 最高優先級成本防護守衛：嚴禁在任何情況下呼叫昂貴的 Pro / Ultra / Imagen 模型！
 */
function isForbiddenExpensiveModel(modelName: string): boolean {
  const lower = String(modelName || '').toLowerCase();
  return (
    /(?:^|[/-])(pro|ultra)(?:$|[/-])/i.test(lower) ||
    lower.includes('imagen-') ||
    lower.includes('gemini-4')
  );
}

function buildMinimalThinkingConfig(
  modelPath: string
): Record<string, unknown> | undefined {
  const lower = modelPath.toLowerCase();
  if (lower.includes('gemini-2.0-') || lower.includes('2.5-flash-image')) {
    return undefined;
  }
  if (lower.includes('gemini-2.5-')) {
    return { thinkingBudget: 0 };
  }
  if (
    lower.includes('3.5-flash-lite') ||
    lower.includes('flash-lite') ||
    lower.includes('3.1-flash-image')
  ) {
    return { thinkingLevel: 'MINIMAL' };
  }
  if (
    lower.includes('3.8-flash') ||
    lower.includes('gemini-3') ||
    lower.includes('flash-latest')
  ) {
    // gemini-3.8-flash 不支援 MINIMAL（會回傳 HTTP 400），LOW 為其最低思考等級
    return { thinkingLevel: 'LOW' };
  }
  return undefined;
}

async function fetchUpstreamWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = UPSTREAM_MODEL_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

let cachedServerGeminiKey = '';
const deadImageModels = new Set<string>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function resolveServerGeminiApiKey(): Promise<string> {
  const envKey = (Deno.env.get('GEMINI_API_KEY') || '').trim();
  if (envKey) return envKey;
  if (cachedServerGeminiKey) return cachedServerGeminiKey;

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
  const serviceRoleKey = (
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  ).trim();

  // 注意：public.app_secrets 已 REVOKE anon / authenticated 權限，因此必須嚴格使用 service_role Bearer Token 讀取
  if (supabaseUrl && serviceRoleKey) {
    try {
      const restUrl = `${supabaseUrl.replace(
        /\/$/,
        ''
      )}/rest/v1/app_secrets?select=secret_value&key_name=eq.gemini_api_key&limit=1`;
      const res = await fetch(restUrl, {
        method: 'GET',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        const rows = await res.json();
        const secretVal = rows?.[0]?.secret_value;
        if (typeof secretVal === 'string' && secretVal.trim()) {
          cachedServerGeminiKey = secretVal.trim();
          return cachedServerGeminiKey;
        }
      }
    } catch {
      // ignore fallback lookup error
    }
  }
  return '';
}

function extractCleanReplyFromRawJsonOrText(raw: string): string {
  const stripped = String(raw || '')
    .replace(/```(?:json|javascript|ts|txt)?/gi, '')
    .replace(/```/g, '')
    .trim();
  if (!stripped) return '';
  try {
    const parsed = JSON.parse(stripped);
    const obj = Array.isArray(parsed) ? parsed[0] : parsed;
    if (obj && typeof obj === 'object') {
      const candidate =
        (obj as Record<string, unknown>).reply ??
        (obj as Record<string, unknown>).text ??
        (obj as Record<string, unknown>).message ??
        (obj as Record<string, unknown>).response ??
        (obj as Record<string, unknown>).content ??
        (obj as Record<string, unknown>).dialogue;
      if (typeof candidate === 'string') {
        return candidate.trim();
      }
      return '';
    }
  } catch {
    const match = stripped.match(
      /"(?:reply|text|message|response|content|dialogue)"\s*:\s*"((?:\\.|[^"\\])*)"/i
    );
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  if (/^[\s[{]/.test(stripped)) {
    return '';
  }
  return stripped;
}

function sanitizeProxyChatContents(
  rawContents: unknown[],
  maxHistoryMessages = 6
): Array<{ role: 'user' | 'model'; parts: Array<Record<string, unknown>> }> {
  if (!Array.isArray(rawContents) || rawContents.length === 0) return [];

  // 最後一筆為當次玩家發送的 user 訊息，前面為歷史對話紀錄（免費取最近 6 句，VIP 取最近 20 句）
  const lastRaw = rawContents[rawContents.length - 1];
  const historyRaw = rawContents
    .slice(0, -1)
    .slice(-Math.max(0, maxHistoryMessages));
  const combinedRaw = [...historyRaw, lastRaw];

  const validItems: Array<{
    role: 'user' | 'model';
    parts: Array<Record<string, unknown>>;
  }> = [];

  for (const item of combinedRaw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as {
      role?: unknown;
      isRandomTap?: unknown;
      source?: unknown;
      parts?: Array<Record<string, unknown>>;
    };
    if (rec.isRandomTap === true || rec.source === 'tap') continue;

    const role: 'user' | 'model' = rec.role === 'user' ? 'user' : 'model';
    const rawParts = Array.isArray(rec.parts) ? rec.parts : [];
    const cleanParts = rawParts.filter((p) => {
      if (!p || typeof p !== 'object') return false;
      if (p.thought === true) return false;
      if (typeof p.text === 'string') {
        const t = p.text.trim();
        return (
          t.length > 0 &&
          t !== '💭 思考中...' &&
          t !== '💭 ...' &&
          !t.startsWith('⚠️')
        );
      }
      return Boolean(p.inlineData || p.inline_data);
    });
    if (cleanParts.length === 0) continue;

    if (validItems.length === 0) {
      validItems.push({ role, parts: cleanParts });
    } else {
      const prev = validItems[validItems.length - 1];
      if (prev.role === role) {
        // 相鄰相同 role：保留較新的一筆，確保 user 與 model 嚴格交替
        prev.parts = cleanParts;
      } else {
        validItems.push({ role, parts: cleanParts });
      }
    }
  }

  // 強制確保第一筆必須為 role: 'user'，避免 Gemini API 回傳 400 Bad Request
  while (validItems.length > 0 && validItems[0].role !== 'user') {
    validItems.shift();
  }

  return validItems;
}

async function handleGenerateContent(
  apiKey: string,
  mode: ProxyContentMode,
  payload: Record<string, unknown>
): Promise<Response> {
  // 依任務類型分流最適 Flash 模型並套用最低思考設定：
  // - chat_flash / dialogue_flash_lite：優先使用低成本的 gemini-3.1-flash-lite（MINIMAL）
  // - chat_standard（Mochi VIP 與站長帳號）：使用更高品質的 gemini-3.5-flash-lite（MINIMAL）
  // - vision_flash（含舊版 'pro' 相容別名）：優先使用 gemini-3.5-flash-lite 維持召喚低成本
  const effectiveMode = mode === 'pro' ? 'vision_flash' : mode;
  const safePayload: Record<string, unknown> = { ...payload };
  const isChatMode =
    effectiveMode === 'chat_flash' || effectiveMode === 'chat_standard';
  const maxHistoryLimit = effectiveMode === 'chat_standard' ? 20 : 6;
  if (isChatMode && Array.isArray(safePayload.contents)) {
    safePayload.contents = sanitizeProxyChatContents(
      safePayload.contents,
      maxHistoryLimit
    );
  }

  // 依各代模型特性套用最低思考設定（3.5-flash-lite / 3.1-flash-lite 使用 MINIMAL、3.8-flash 使用 LOW、2.5 系列使用 thinkingBudget: 0）
  const rawGenConfig =
    safePayload.generationConfig &&
    typeof safePayload.generationConfig === 'object'
      ? { ...(safePayload.generationConfig as Record<string, unknown>) }
      : {};

  if (isChatMode) {
    const currentMaxTokens = Number(rawGenConfig.maxOutputTokens) || 0;
    rawGenConfig.maxOutputTokens = Math.max(
      currentMaxTokens,
      effectiveMode === 'chat_standard' ? 800 : 600
    );
    rawGenConfig.responseMimeType = 'application/json';
  }

  const candidates =
    effectiveMode === 'chat_standard'
      ? [
          'models/gemini-3.5-flash-lite',
          'models/gemini-3.1-flash-lite',
          'models/gemini-flash-latest',
          'models/gemini-2.5-flash-lite',
        ]
      : effectiveMode === 'chat_flash' ||
        effectiveMode === 'dialogue_flash_lite'
      ? [
          'models/gemini-3.1-flash-lite',
          'models/gemini-3.5-flash-lite',
          'models/gemini-flash-lite-latest',
          'models/gemini-2.5-flash-lite',
        ]
      : [
          // vision_flash（含舊版 'pro' 相容別名）：維持優先走最便宜的 3.5-flash-lite 確保召喚低成本
          'models/gemini-3.5-flash-lite',
          'models/gemini-3.8-flash',
          'models/gemini-flash-latest',
          'models/gemini-2.5-flash',
        ];

  let lastStatus = 502;
  let lastErrorText = 'All candidate Gemini Flash models failed';

  for (const modelPath of candidates) {
    if (isForbiddenExpensiveModel(modelPath)) continue;
    try {
      const perModelGenConfig: Record<string, unknown> = { ...rawGenConfig };
      const minimalThinking = buildMinimalThinkingConfig(modelPath);
      if (minimalThinking) {
        perModelGenConfig.thinkingConfig = minimalThinking;
      } else {
        delete perModelGenConfig.thinkingConfig;
      }
      const modelPayload: Record<string, unknown> = {
        ...safePayload,
        generationConfig: perModelGenConfig,
      };

      const url = `${GEMINI_API_BASE}/${modelPath}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetchUpstreamWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelPayload),
      });

      if (res.ok) {
        const data = await res.json();
        const rawParts = data?.candidates?.[0]?.content?.parts;
        if (Array.isArray(rawParts)) {
          // 嚴格過濾掉 part.thought === true 的內部推理草稿，只保留真正的回覆內容
          const nonThoughtParts = rawParts.filter(
            (p: Record<string, unknown>) => p && p.thought !== true
          );
          const combinedNonThoughtText = nonThoughtParts
            .map((p: Record<string, unknown>) =>
              typeof p.text === 'string' ? p.text.trim() : ''
            )
            .filter(Boolean)
            .join('\n');

          if (!combinedNonThoughtText) {
            console.error(
              `[gemini-proxy] ${modelPath} returned empty non-thought text:`,
              JSON.stringify(data).slice(0, 400)
            );
            lastStatus = 502;
            lastErrorText = `${modelPath} returned empty non-thought text`;
            continue;
          }

          if (
            isChatMode &&
            !extractCleanReplyFromRawJsonOrText(combinedNonThoughtText)
          ) {
            console.error(
              `[gemini-proxy] ${modelPath} returned empty reply field in JSON:`,
              combinedNonThoughtText.slice(0, 300)
            );
            lastStatus = 502;
            lastErrorText = `${modelPath} returned empty reply in JSON`;
            continue;
          }

          data.candidates[0].content.parts = nonThoughtParts;
        }
        return jsonResponse(data, 200);
      }

      lastStatus = res.status;
      lastErrorText = (await res.text()).slice(0, 500);
      console.error(
        `[gemini-proxy] ${modelPath} HTTP ${res.status} error:`,
        lastErrorText
      );
    } catch (err) {
      lastStatus = 502;
      lastErrorText = err instanceof Error ? err.message : String(err);
      console.error(`[gemini-proxy] ${modelPath} exception:`, lastErrorText);
    }
  }

  return jsonResponse(
    {
      error: {
        code: lastStatus,
        message: lastErrorText,
      },
    },
    lastStatus
  );
}

const QUALITY_SHARPNESS_BOOST_PROMPT =
  'masterpiece, best quality, ultra-high definition, crisp and razor-sharp clean lineart, bold smooth outlines, vector-like clarity, vibrant clean cel-shading, high contrast details, studio anime game asset quality, crystal clear facial features';

const IGNORE_LOW_RES_REFERENCE_PROMPT =
  "IMPORTANT: Extract ONLY the character's design features (hair, eyes, outfit, accessories) from the reference image. Completely IGNORE any blurriness, pixelation, JPEG compression artifacts, noise, or low resolution in the uploaded source image. Re-draw and upscale the character from scratch with 100% sharp, crisp, high-resolution clean lines.";

const NEGATIVE_AVOID_BLUR_PROMPT =
  'blurry, out of focus, fuzzy lines, pixelated, lowres, JPEG artifacts, compression noise, muddy colors, jagged edges, hazy, smudged';

async function handleGenerateImage(
  apiKey: string,
  prompt: string,
  referenceImageBase64?: string
): Promise<Response> {
  let lastStatus = 502;
  let lastErrorText = 'No image generation model succeeded on proxy';

  // 確保後端 Edge Function 同樣注入高銳利度、抗參考圖低畫質污染與負向排除約束（若前端已注入則不重複疊加）
  let enrichedPrompt = prompt;
  if (!enrichedPrompt.includes('crisp and razor-sharp clean lineart')) {
    enrichedPrompt = `${QUALITY_SHARPNESS_BOOST_PROMPT}. ${enrichedPrompt}`;
  }
  if (!enrichedPrompt.includes('Completely IGNORE any blurriness, pixelation')) {
    enrichedPrompt = `${enrichedPrompt}\n[ANTI-BLUR & LOW-RES REFERENCE SHIELD]: ${IGNORE_LOW_RES_REFERENCE_PROMPT}`;
  }
  if (!enrichedPrompt.includes('fuzzy lines, pixelated, lowres, JPEG artifacts')) {
    enrichedPrompt = `${enrichedPrompt}\n[NEGATIVE PROMPT / STRICTLY AVOID]: ${NEGATIVE_AVOID_BLUR_PROMPT}.`;
  }

  // 嚴格鎖定 Flash Image 順位生圖（禁止任何 Pro / Ultra / Imagen / Gemini 4 模型）：
  // 1. 優先：gemini-2.5-flash-image（HEAD 原版穩定 2x2 生圖模型 + responseModalities: ['TEXT', 'IMAGE']，原生 1K）
  // 2. 次要：gemini-3.1-flash-image-preview（1K 解析度 1024x1024 + ['TEXT', 'IMAGE']，移除壓制 2x2 排版的 thinkingConfig）
  // 3. 備援：gemini-3.1-flash-image（1K 解析度 1024x1024 + ['TEXT', 'IMAGE']，無 thinkingConfig）
  const imageModels: Array<{
    modelPath: string;
    generationConfig: Record<string, unknown>;
  }> = [
    {
      modelPath: 'models/gemini-2.5-flash-image',
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    },
    {
      modelPath: 'models/gemini-3.1-flash-image-preview',
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: {
          aspectRatio: '1:1',
          imageSize: '1K',
        },
      },
    },
    {
      modelPath: 'models/gemini-3.1-flash-image',
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: {
          aspectRatio: '1:1',
          imageSize: '1K',
        },
      },
    },
  ];

  let inlineRefPart: Record<string, unknown> | null = null;
  if (referenceImageBase64 && referenceImageBase64.startsWith('data:image')) {
    const commaIdx = referenceImageBase64.indexOf(',');
    if (commaIdx > 0) {
      const meta = referenceImageBase64.slice(0, commaIdx);
      const rawB64 = referenceImageBase64.slice(commaIdx + 1);
      const mimeType =
        meta.match(/data:(image\/[^;]+);base64/)?.[1] || 'image/jpeg';
      if (rawB64) {
        inlineRefPart = {
          inlineData: { mimeType, data: rawB64 },
        };
      }
    }
  }

  const promptChroma = prompt.includes('#FF00FF')
    ? { hex: '#FF00FF', label: 'bright neon magenta' }
    : prompt.includes('#0000FF')
    ? { hex: '#0000FF', label: 'bright pure blue' }
    : { hex: '#00FF00', label: 'bright green' };

  const refAware31Prompt = `${QUALITY_SHARPNESS_BOOST_PROMPT}. ${IGNORE_LOW_RES_REFERENCE_PROMPT} Use the attached reference image ONLY for the character's hair color, horns/ears, eye color, and outfit design, and re-draw this character from scratch into the 4 ultra-sharp chibi poses. Generate a single 1:1 square image on a solid ${promptChroma.hex} ${promptChroma.label} background with NO FRAMES, NO BORDERS, NO BOXES, NO PANEL LINES, NO DIVIDERS: ${prompt} Negative Prompt / STRICTLY AVOID: ${NEGATIVE_AVOID_BLUR_PROMPT}.`;

  for (const { modelPath, generationConfig } of imageModels) {
    if (isForbiddenExpensiveModel(modelPath)) continue;
    if (deadImageModels.has(modelPath)) continue;
    try {
      const userParts: Array<Record<string, unknown>> = [];
      if (inlineRefPart) {
        userParts.push(inlineRefPart);
      }
      const promptText =
        inlineRefPart && modelPath.includes('3.1-flash-image')
          ? refAware31Prompt
          : enrichedPrompt;
      userParts.push({ text: promptText });

      const url = `${GEMINI_API_BASE}/${modelPath}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetchUpstreamWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: userParts }],
          generationConfig,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const nonThoughtImages: Array<{ mime: string; data: string }> = [];
        const anyImages: Array<{ mime: string; data: string }> = [];
        for (const part of parts) {
          const inline = part?.inlineData || part?.inline_data;
          if (inline?.data) {
            const mime = inline.mimeType || inline.mime_type || 'image/png';
            anyImages.push({ mime, data: inline.data });
            if (part?.thought !== true) {
              nonThoughtImages.push({ mime, data: inline.data });
            }
          }
        }
        const chosenImage =
          nonThoughtImages[nonThoughtImages.length - 1] ||
          anyImages[anyImages.length - 1];
        if (chosenImage) {
          return jsonResponse(
            {
              dataUrl: `data:${chosenImage.mime};base64,${chosenImage.data}`,
              modelUsed: modelPath,
            },
            200
          );
        }
        lastStatus = 502;
        lastErrorText = `${modelPath} returned HTTP 200 without image data`;
      } else {
        lastStatus = res.status;
        lastErrorText = (await res.text()).slice(0, 400);
        const errLower = lastErrorText.toLowerCase();
        if (
          res.status === 404 ||
          errLower.includes('no longer available') ||
          errLower.includes('not found')
        ) {
          deadImageModels.add(modelPath);
        }
        console.error(
          `[gemini-proxy] ${modelPath} image HTTP ${res.status}:`,
          lastErrorText
        );
      }
    } catch (err) {
      lastStatus = 502;
      lastErrorText = err instanceof Error ? err.message : String(err);
      console.error(
        `[gemini-proxy] ${modelPath} image exception:`,
        lastErrorText
      );
    }
  }

  return jsonResponse(
    {
      error: {
        code: lastStatus,
        message: lastErrorText,
      },
    },
    lastStatus
  );
}

const ADMIN_EMAIL = (Deno.env.get('ADMIN_EMAIL') || '').trim().toLowerCase();
const MAX_GENERATE_IMAGE_BYTES = 6_500_000;
const MAX_GENERATE_CONTENT_BYTES = 2_000_000;
const MAX_PROMPT_CHARS = 15_000;
const MAX_CHAT_CONTENTS_LEN = 30;

interface RateLimitResult {
  allowed: boolean;
  currentCount: number;
  remaining: number;
  retryAfterSeconds: number;
}

const localFallbackRateLimits = new Map<string, { count: number; resetAt: number }>();

function extractClientIp(req: Request): string {
  const cfIp = (req.headers.get('cf-connecting-ip') || '').trim();
  if (cfIp) return cfIp;
  const xff = (req.headers.get('x-forwarded-for') || '').trim();
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = (req.headers.get('x-real-ip') || '').trim();
  if (realIp) return realIp;
  return 'unknown';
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
  // Anon key or malformed token has fewer/non-user JWT claims; skip /auth/v1/user if empty
  if (!token || token.split('.').length !== 3) return null;
  const headerApiKey = (req.headers.get('apikey') || '').trim();
  if (headerApiKey && token === headerApiKey) return null;

  const apiKeyHeader = headerApiKey || serviceRoleKey;
  if (!apiKeyHeader) return null;

  try {
    const res = await fetchUpstreamWithTimeout(
      `${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`,
      {
        method: 'GET',
        headers: {
          apikey: apiKeyHeader,
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
      5000
    );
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
    // ignore transient auth verify errors; treat as unauthenticated
  }
  return null;
}

async function checkUserHasActiveVip(
  userId: string,
  email: string,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<boolean> {
  if (ADMIN_EMAIL && email.trim().toLowerCase() === ADMIN_EMAIL) return true;
  if (!supabaseUrl || !serviceRoleKey || !userId) return false;
  try {
    const url = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/user_profiles?select=is_vip,vip_expiry,is_admin&user_id=eq.${encodeURIComponent(
      userId
    )}&limit=1`;
    const res = await fetchUpstreamWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Accept: 'application/json',
        },
      },
      4000
    );
    if (!res.ok) return false;
    const rows = (await res.json().catch(() => [])) as Array<{
      is_vip?: boolean;
      vip_expiry?: string | number | null;
      is_admin?: boolean;
    }>;
    const row = rows?.[0];
    if (!row) return false;
    if (row.is_admin === true) return true;
    if (row.is_vip === true && row.vip_expiry) {
      const expMs =
        typeof row.vip_expiry === 'number'
          ? row.vip_expiry
          : Date.parse(String(row.vip_expiry));
      if (Number.isFinite(expMs) && expMs > Date.now()) {
        return true;
      }
    }
  } catch {
    // ignore
  }
  return false;
}

function checkLocalFallbackRateLimit(
  bucketKey: string,
  windowSeconds: number,
  maxRequests: number
): RateLimitResult {
  const now = Date.now();
  if (localFallbackRateLimits.size > 2000) {
    for (const [k, v] of localFallbackRateLimits) {
      if (v.resetAt <= now) localFallbackRateLimits.delete(k);
    }
  }
  const existing = localFallbackRateLimits.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    localFallbackRateLimits.set(bucketKey, {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    });
    return {
      allowed: true,
      currentCount: 1,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: windowSeconds,
    };
  }
  existing.count += 1;
  return {
    allowed: existing.count <= maxRequests,
    currentCount: existing.count,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

async function enforceRateLimit(
  bucketKey: string,
  windowSeconds: number,
  maxRequests: number,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<RateLimitResult> {
  if (supabaseUrl && serviceRoleKey) {
    try {
      const rpcUrl = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/consume_api_rate_limit`;
      const res = await fetchUpstreamWithTimeout(
        rpcUrl,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({
            p_bucket_key: bucketKey,
            p_window_seconds: windowSeconds,
            p_max_requests: maxRequests,
          }),
        },
        3500
      );
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as
          | Array<{
              allowed?: boolean;
              current_count?: number;
              remaining?: number;
              retry_after_seconds?: number;
            }>
          | {
              allowed?: boolean;
              current_count?: number;
              remaining?: number;
              retry_after_seconds?: number;
            }
          | null;
        const row = Array.isArray(data) ? data[0] : data;
        if (row && typeof row.allowed === 'boolean') {
          return {
            allowed: row.allowed,
            currentCount: Number(row.current_count) || 1,
            remaining: Number(row.remaining) || 0,
            retryAfterSeconds: Math.max(1, Number(row.retry_after_seconds) || 60),
          };
        }
      }
    } catch {
      // fall back to per-isolate memory limiter if DB RPC not yet migrated or transient error
    }
  }
  return checkLocalFallbackRateLimit(bucketKey, windowSeconds, maxRequests);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    const serverApiKey = await resolveServerGeminiApiKey();
    if (!serverApiKey) {
      return jsonResponse(
        {
          error: {
            code: 503,
            message:
              'Server GEMINI_API_KEY is not configured in Edge Function Secrets or app_secrets',
          },
        },
        503
      );
    }

    const rawText = await req.text().catch(() => '');
    if (rawText.length > MAX_GENERATE_IMAGE_BYTES) {
      return jsonResponse(
        { error: { code: 413, message: 'Request payload too large' } },
        413
      );
    }

    const body = (rawText ? JSON.parse(rawText) : {}) as Record<string, unknown>;
    const action = String(body?.action || 'generateContent');
    if (
      action !== 'generateContent' &&
      action !== 'generateImage' &&
      action !== 'listFlashModels'
    ) {
      return jsonResponse(
        { error: { code: 400, message: `Unsupported action: ${action}` } },
        400
      );
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    const clientIp = extractClientIp(req);
    const verifiedUser = await resolveVerifiedUser(req, supabaseUrl, serviceRoleKey);
    const isAdmin = Boolean(
      ADMIN_EMAIL &&
        verifiedUser?.email &&
        verifiedUser.email.trim().toLowerCase() === ADMIN_EMAIL
    );

    if (action === 'listFlashModels') {
      if (!isAdmin) {
        return jsonResponse(
          { error: { code: 403, message: 'Forbidden: Admin privileges required' } },
          403
        );
      }
      const res = await fetchUpstreamWithTimeout(
        `${GEMINI_API_BASE}/models?pageSize=1000&key=${encodeURIComponent(
          serverApiKey
        )}`,
        { method: 'GET' },
        15000
      );
      if (!res.ok) {
        return jsonResponse({ error: { code: res.status } }, res.status);
      }
      const data = (await res.json()) as {
        models?: Array<{
          name?: string;
          supportedGenerationMethods?: string[];
        }>;
      };
      const flashModels = (data?.models || [])
        .filter(
          (m) =>
            m?.name &&
            m.name.toLowerCase().includes('flash') &&
            !isForbiddenExpensiveModel(m.name)
        )
        .map((m) => m.name);
      return jsonResponse({ flashModels }, 200);
    }

    if (action === 'generateImage') {
      const prompt = String(body?.prompt || '').trim();
      if (!prompt) {
        return jsonResponse(
          { error: { code: 400, message: 'Missing prompt' } },
          400
        );
      }
      if (prompt.length > MAX_PROMPT_CHARS) {
        return jsonResponse(
          { error: { code: 400, message: 'Prompt exceeds maximum allowed length' } },
          400
        );
      }

      if (!isAdmin) {
        const bucket = verifiedUser
          ? `img:u:${verifiedUser.id}`
          : `img:ip:${clientIp}`;
        const maxPerHour = verifiedUser ? 25 : 6;
        const rl = await enforceRateLimit(
          bucket,
          3600,
          maxPerHour,
          supabaseUrl,
          serviceRoleKey
        );
        if (!rl.allowed) {
          return new Response(
            JSON.stringify({
              error: {
                code: 429,
                message: 'Too many image generation requests; please try again later.',
                retryAfterSeconds: rl.retryAfterSeconds,
              },
            }),
            {
              status: 429,
              headers: {
                ...corsHeaders,
                'Content-Type': 'application/json; charset=utf-8',
                'Retry-After': String(rl.retryAfterSeconds),
              },
            }
          );
        }
      }

      const refImg =
        typeof body?.referenceImageBase64 === 'string'
          ? body.referenceImageBase64
          : undefined;
      return await handleGenerateImage(serverApiKey, prompt, refImg);
    }

    if (rawText.length > MAX_GENERATE_CONTENT_BYTES) {
      return jsonResponse(
        { error: { code: 413, message: 'Content request payload too large' } },
        413
      );
    }

    const rawMode = String(body?.mode || '');
    let mode: ProxyContentMode =
      rawMode === 'chat_flash' ||
      rawMode === 'chat_standard' ||
      rawMode === 'vision_flash' ||
      rawMode === 'dialogue_flash_lite'
        ? rawMode
        : 'vision_flash';
    const payload =
      body?.payload && typeof body.payload === 'object'
        ? (body.payload as Record<string, unknown>)
        : {};

    if (
      Array.isArray(payload.contents) &&
      payload.contents.length > MAX_CHAT_CONTENTS_LEN
    ) {
      return jsonResponse(
        { error: { code: 400, message: 'Conversation history exceeds maximum turns' } },
        400
      );
    }

    if (!isAdmin) {
      const bucket = verifiedUser
        ? `gen:u:${verifiedUser.id}`
        : `gen:ip:${clientIp}`;
      const maxPerHour = verifiedUser ? 180 : 60;
      const rl = await enforceRateLimit(
        bucket,
        3600,
        maxPerHour,
        supabaseUrl,
        serviceRoleKey
      );
      if (!rl.allowed) {
        return new Response(
          JSON.stringify({
            error: {
              code: 429,
              message: 'Too many AI dialogue requests; please slow down.',
              retryAfterSeconds: rl.retryAfterSeconds,
            },
          }),
          {
            status: 429,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json; charset=utf-8',
              'Retry-After': String(rl.retryAfterSeconds),
            },
          }
        );
      }
    }

    if (mode === 'chat_standard' && !isAdmin) {
      const hasVip = verifiedUser
        ? await checkUserHasActiveVip(
            verifiedUser.id,
            verifiedUser.email,
            supabaseUrl,
            serviceRoleKey
          )
        : false;
      if (!hasVip) {
        mode = 'chat_flash';
      }
    }

    return await handleGenerateContent(serverApiKey, mode, payload);
  } catch (err) {
    return jsonResponse(
      {
        error: {
          code: 500,
          message: err instanceof Error ? err.message : String(err),
        },
      },
      500
    );
  }
});
