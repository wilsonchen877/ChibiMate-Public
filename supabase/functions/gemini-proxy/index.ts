// Supabase Edge Function: gemini-proxy (單一檔案 index.ts — 商業化與 API 成本防護完整版)
// 1. 嚴格後端預扣 (reserve -> call Gemini -> finalize confirm/refund)：
//    - generateImage：先查全站熔斷 isImageGenPaused，再預扣 1 張召喚券，成功確認並計費，失敗自動退券！
//    - chat_flash / chat_standard：強制登入 + 嚴格小魚乾計費（每則預扣 1 🐟 + 免費 20 則/日、補聊最高 +20、VIP 40 則/日，失敗退還 1 🐟 與次數）
// 2. 免費用戶對話強制鎖定 Flash-Lite 級別模型，嚴禁 fallback 至昂貴模型；History 強制截斷最多 5 輪（10 則）
// 3. 預算與故障熔斷：單次 429 退券提示「系統忙碌中，請 10 秒後再試」不直接暫停；連續失敗 3 次、帳單/額度歸零或累計預估達 US$25 才開啟 isImageGenPaused = true
// 4. 達預算 80%（US$20）自動寫入 admin_alerts 並呼叫 Resend Email 模組（未設 Key 安全跳過不報錯）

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
const UPSTREAM_MODEL_TIMEOUT_MS = 75000;
const UPSTREAM_CHAT_TIMEOUT_MS = 14000;
const UPSTREAM_AUX_TIMEOUT_MS = 25000;
const ADMIN_EMAIL = (Deno.env.get('ADMIN_EMAIL') || 'admin@example.com').trim().toLowerCase();
const MAX_GENERATE_IMAGE_BYTES = 6_500_000;
const MAX_GENERATE_CONTENT_BYTES = 2_000_000;
const MAX_PROMPT_CHARS = 15_000;
const MAX_CHAT_CONTENTS_LEN = 25;
const PAUSED_HUMOROUS_IOU_MSG =
  '🚨 開發者暫時破產啦！請稍等我一下，我先去刷卡儲值 😭 你的生成額度與召喚券已安全鎖定保留，不會消失，等我刷完卡馬上開工！';

type ProxyContentMode =
  | 'vision_flash'
  | 'dialogue_flash_lite'
  | 'chat_flash'
  | 'chat_standard'
  | 'pro';

/**
 * 最高優先級成本防護守衛：嚴禁在任何情況下呼叫昂貴的 Pro / Ultra / Imagen / Gemini 4 模型！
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
const deadContentModels = new Set<string>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function callServiceRpc<T = Record<string, unknown>>(
  supabaseUrl: string,
  serviceRoleKey: string,
  rpcName: string,
  params: Record<string, unknown> = {}
): Promise<{ ok: boolean; data: T | null }> {
  if (!supabaseUrl || !serviceRoleKey) return { ok: false, data: null };
  try {
    const res = await fetchUpstreamWithTimeout(
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/${rpcName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify(params),
      },
      6000
    );
    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: null };
  }
}

async function sendBudgetAlertEmailSafe(params: {
  subject: string;
  bodyText: string;
  contextTag: string;
}): Promise<void> {
  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  const toEmail = (Deno.env.get('ADMIN_ALERT_EMAIL') || ADMIN_EMAIL).trim();
  const fromEmail = (
    Deno.env.get('RESEND_FROM_EMAIL') || 'ChibiMate Alerts <onboarding@resend.dev>'
  ).trim();

  if (!resendApiKey) {
    console.log(
      `[gemini-proxy][email-skip] RESEND_API_KEY 未設定，安全跳過告警寄信 (${params.contextTag})`
    );
    return;
  }

  try {
    const res = await fetchUpstreamWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: params.subject,
          text: params.bodyText,
        }),
      },
      5000
    );
    if (!res.ok) {
      console.error(`[gemini-proxy][email-fail] HTTP ${res.status} (${params.contextTag})`);
    }
  } catch (err) {
    console.error(`[gemini-proxy][email-err] (${params.contextTag}):`, err);
  }
}

function estimateGeminiCostUsd(
  modelPath: string,
  action: 'image' | 'chat' | 'aux',
  promptTokens: number,
  outputTokens: number
): number {
  const lower = (modelPath || '').toLowerCase();
  const inTok = Math.max(0, promptTokens);
  const outTok = Math.max(0, outputTokens);

  if (action === 'image' || lower.includes('flash-image')) {
    // Gemini Flash Image 1K 單次生成保守估算 US$0.04（含參考圖與輸出影像 token）
    const tokenBased = (inTok * 0.3 + outTok * 30.0) / 1_000_000;
    return Number(Math.max(0.04, tokenBased).toFixed(6));
  }
  if (lower.includes('flash-lite')) {
    const tokenBased = (inTok * 0.1 + outTok * 0.4) / 1_000_000;
    return Number(Math.max(0.0001, tokenBased).toFixed(6));
  }
  // Standard Flash / Vision
  const tokenBased = (inTok * 0.3 + outTok * 2.5) / 1_000_000;
  return Number(Math.max(0.0005, tokenBased).toFixed(6));
}

function isBillingOrQuotaExhaustedError(status: number, errorText: string): boolean {
  const lower = String(errorText || '').toLowerCase();
  if (
    lower.includes('billing') ||
    lower.includes('credit') ||
    lower.includes('payment required') ||
    lower.includes('quota exceeded for quota metric') ||
    lower.includes('generaterequestsperday') ||
    lower.includes('limit: 0') ||
    lower.includes('spending cap') ||
    lower.includes('budget') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key expired')
  ) {
    return true;
  }
  if (status === 403 && (lower.includes('permission_denied') || lower.includes('disabled'))) {
    return true;
  }
  return false;
}

async function resolveServerGeminiApiKey(): Promise<string> {
  const envKey = (Deno.env.get('GEMINI_API_KEY') || '').trim();
  if (envKey) return envKey;
  if (cachedServerGeminiKey) return cachedServerGeminiKey;

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
  const serviceRoleKey = (
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  ).trim();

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

/**
 * 強制截斷對話歷史：最多只帶最近 5 輪（最多 10 則，含當次 user 訊息不超過 10 則），
 * 免費用戶取最近 6 則（3 輪）、VIP 取最近 10 則（5 輪），絕不送完整歷史！
 */
function sanitizeProxyChatContents(
  rawContents: unknown[],
  maxTotalMessages = 10
): Array<{ role: 'user' | 'model'; parts: Array<Record<string, unknown>> }> {
  if (!Array.isArray(rawContents) || rawContents.length === 0) return [];

  const cappedTotal = Math.max(1, Math.min(10, maxTotalMessages));
  const lastRaw = rawContents[rawContents.length - 1];
  const historyRaw = rawContents
    .slice(0, -1)
    .slice(-Math.max(0, cappedTotal - 1));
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
    const cleanParts: Array<Record<string, unknown>> = [];
    for (const p of rawParts) {
      if (!p || typeof p !== 'object') continue;
      if (p.thought === true) continue;
      if (typeof p.text === 'string') {
        const t = p.text.trim();
        if (
          t.length > 0 &&
          t !== '💭 思考中...' &&
          t !== '💭 ...' &&
          !t.startsWith('⚠️')
        ) {
          cleanParts.push({ text: Array.from(t).slice(0, 160).join('') });
        }
      } else if (p.inlineData || p.inline_data) {
        cleanParts.push(p);
      }
    }
    if (cleanParts.length === 0) continue;

    if (validItems.length === 0) {
      validItems.push({ role, parts: cleanParts });
    } else {
      const prev = validItems[validItems.length - 1];
      if (prev.role === role) {
        prev.parts = cleanParts;
      } else {
        validItems.push({ role, parts: cleanParts });
      }
    }
  }

  while (validItems.length > 0 && validItems[0].role !== 'user') {
    validItems.shift();
  }

  return validItems.slice(-cappedTotal);
}

interface ContentCallOutcome {
  ok: boolean;
  status: number;
  data?: Record<string, unknown>;
  errorText?: string;
  modelUsed?: string;
  promptTokens: number;
  outputTokens: number;
}

async function executeGenerateContentUpstream(
  apiKey: string,
  mode: ProxyContentMode,
  payload: Record<string, unknown>
): Promise<ContentCallOutcome> {
  const effectiveMode = mode === 'pro' ? 'vision_flash' : mode;
  const safePayload: Record<string, unknown> = { ...payload };
  const isChatMode =
    effectiveMode === 'chat_flash' || effectiveMode === 'chat_standard';

  // 嚴格 History 截斷：全站最高 5 輪（10 則），免費 6 則（3 輪）、VIP 10 則（5 輪）
  const maxTotalMessages = effectiveMode === 'chat_standard' ? 10 : 6;
  if (isChatMode && Array.isArray(safePayload.contents)) {
    safePayload.contents = sanitizeProxyChatContents(
      safePayload.contents,
      maxTotalMessages
    );
  }

  // 精簡 System Prompt 保護（聊天模式上限 2000 字元）
  if (
    isChatMode &&
    safePayload.systemInstruction &&
    typeof safePayload.systemInstruction === 'object'
  ) {
    const si = safePayload.systemInstruction as {
      parts?: Array<{ text?: unknown }>;
    };
    if (Array.isArray(si.parts) && typeof si.parts[0]?.text === 'string') {
      safePayload.systemInstruction = {
        parts: [{ text: Array.from(si.parts[0].text).slice(0, 2000).join('') }],
      };
    }
  }

  // P0-3 FIX: Strictly sanitize & cap dialogue_flash_lite / vision_flash payloads so they cannot be abused as an unmetered general-purpose Gemini proxy
  if (!isChatMode) {
    if (
      safePayload.systemInstruction &&
      typeof safePayload.systemInstruction === 'object'
    ) {
      const si = safePayload.systemInstruction as {
        parts?: Array<{ text?: unknown }>;
      };
      if (Array.isArray(si.parts) && typeof si.parts[0]?.text === 'string') {
        safePayload.systemInstruction = {
          parts: [{ text: Array.from(si.parts[0].text).slice(0, 2000).join('') }],
        };
      }
    }
    if (Array.isArray(safePayload.contents)) {
      const maxTurns = effectiveMode === 'vision_flash' ? 2 : 4;
      const maxCharsPerText = effectiveMode === 'vision_flash' ? 4000 : 8000;
      const allowInlineImage = effectiveMode === 'vision_flash';
      const cleanedContents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
      for (const item of safePayload.contents.slice(-maxTurns)) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as { role?: unknown; parts?: unknown[] };
        const role = rec.role === 'model' ? 'model' : 'user';
        const parts: Array<Record<string, unknown>> = [];
        for (const p of Array.isArray(rec.parts) ? rec.parts.slice(0, 4) : []) {
          if (!p || typeof p !== 'object') continue;
          const partObj = p as Record<string, unknown>;
          if (typeof partObj.text === 'string') {
            parts.push({ text: Array.from(partObj.text).slice(0, maxCharsPerText).join('') });
          } else if (allowInlineImage && (partObj.inlineData || partObj.inline_data)) {
            parts.push(partObj);
          }
        }
        if (parts.length > 0) cleanedContents.push({ role, parts });
      }
      safePayload.contents = cleanedContents;
    }
  }

  const rawGenConfig =
    safePayload.generationConfig &&
    typeof safePayload.generationConfig === 'object'
      ? { ...(safePayload.generationConfig as Record<string, unknown>) }
      : {};

  if (isChatMode) {
    rawGenConfig.maxOutputTokens = effectiveMode === 'chat_standard' ? 420 : 280;
    rawGenConfig.responseMimeType = 'application/json';
  } else {
    const reqMax = Number(rawGenConfig.maxOutputTokens) || 0;
    const cap = effectiveMode === 'vision_flash' ? 1200 : 2600;
    rawGenConfig.maxOutputTokens = reqMax > 0 ? Math.min(cap, reqMax) : cap;
  }

  // Live 2026 production Gemini 3.x Flash / Flash-Lite models (models/gemini-2.5-flash & 2.5-flash-lite
  // are retired and return HTTP 404; gemini-3.5-flash-lite & flash-lite-latest are fast, multimodal & active).
  const candidates =
    effectiveMode === 'chat_standard'
      ? [
          'models/gemini-3.8-flash',
          'models/gemini-3.5-flash-lite',
          'models/gemini-flash-latest',
          'models/gemini-flash-lite-latest',
        ]
      : effectiveMode === 'chat_flash' ||
        effectiveMode === 'dialogue_flash_lite'
      ? [
          'models/gemini-3.5-flash-lite',
          'models/gemini-flash-lite-latest',
        ]
      : [
          'models/gemini-3.5-flash-lite',
          'models/gemini-flash-lite-latest',
          'models/gemini-3.8-flash',
          'models/gemini-flash-latest',
        ];

  let lastStatus = 502;
  let lastErrorText = 'All candidate Gemini Flash models failed';
  let lastModel = candidates[0];
  const upstreamTimeout = isChatMode ? UPSTREAM_CHAT_TIMEOUT_MS : UPSTREAM_AUX_TIMEOUT_MS;

  for (const modelPath of candidates) {
    if (isForbiddenExpensiveModel(modelPath)) continue;
    if (deadContentModels.has(modelPath)) continue;
    // 免費用戶雙重防護：絕對禁止任何非 flash-lite 模型
    if (
      effectiveMode === 'chat_flash' &&
      !modelPath.toLowerCase().includes('flash-lite')
    ) {
      continue;
    }
    lastModel = modelPath;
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
      const res = await fetchUpstreamWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modelPayload),
        },
        upstreamTimeout
      );

      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        const usage = (data?.usageMetadata || {}) as {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
          thoughtsTokenCount?: number;
        };
        const promptTokens = Number(usage.promptTokenCount) || 0;
        const outputTokens =
          (Number(usage.candidatesTokenCount) || 0) +
          (Number(usage.thoughtsTokenCount) || 0);

        const candidatesArr = Array.isArray(data?.candidates)
          ? (data.candidates as Array<{
              finishReason?: string;
              content?: { parts?: Array<Record<string, unknown>> };
            }>)
          : [];
        const rawParts = candidatesArr?.[0]?.content?.parts;
        // P1-6 FIX: If Gemini returns HTTP 200 with SAFETY/PROHIBITED block (missing or empty content.parts),
        // reject so finalize_chat_message refunds the user's 1 fish instead of charging for an empty reply!
        if (!Array.isArray(rawParts) || rawParts.length === 0) {
          lastStatus = 502;
          lastErrorText = `${modelPath} returned empty parts (${String(
            candidatesArr?.[0]?.finishReason || 'NO_PARTS'
          )})`;
          continue;
        }
        const nonThoughtParts = rawParts.filter(
          (p) => p && p.thought !== true
        );
        const combinedNonThoughtText = nonThoughtParts
          .map((p) => (typeof p.text === 'string' ? p.text.trim() : ''))
          .filter(Boolean)
          .join('\n');

        if (!combinedNonThoughtText) {
          lastStatus = 502;
          lastErrorText = `${modelPath} returned empty non-thought text`;
          continue;
        }
        if (
          isChatMode &&
          !extractCleanReplyFromRawJsonOrText(combinedNonThoughtText)
        ) {
          lastStatus = 502;
          lastErrorText = `${modelPath} returned empty reply in JSON`;
          continue;
        }
        candidatesArr[0].content!.parts = nonThoughtParts;
        return {
          ok: true,
          status: 200,
          data,
          modelUsed: modelPath,
          promptTokens,
          outputTokens,
        };
      }

      lastStatus = res.status;
      lastErrorText = (await res.text()).slice(0, 500);
      const errLower = lastErrorText.toLowerCase();
      if (
        res.status === 404 ||
        errLower.includes('no longer available') ||
        errLower.includes('not found')
      ) {
        deadContentModels.add(modelPath);
      }
      console.error(
        `[gemini-proxy] ${modelPath} HTTP ${res.status} error:`,
        lastErrorText
      );
      if (isBillingOrQuotaExhaustedError(res.status, lastErrorText)) {
        break;
      }
    } catch (err) {
      lastStatus = 502;
      lastErrorText = err instanceof Error ? err.message : String(err);
      console.error(`[gemini-proxy] ${modelPath} exception:`, lastErrorText);
    }
  }

  return {
    ok: false,
    status: lastStatus,
    errorText: lastErrorText,
    modelUsed: lastModel,
    promptTokens: 0,
    outputTokens: 0,
  };
}

const QUALITY_SHARPNESS_BOOST_PROMPT =
  'masterpiece, best quality, ultra-high definition, crisp and razor-sharp clean lineart, bold smooth outlines, vector-like clarity, vibrant clean cel-shading, high contrast details, studio anime game asset quality, crystal clear facial features';

const IGNORE_LOW_RES_REFERENCE_PROMPT =
  "IMPORTANT: Extract ONLY the character's design features (hair, eyes, outfit, accessories) from the reference image. Completely IGNORE any blurriness, pixelation, JPEG compression artifacts, noise, or low resolution in the uploaded source image. Re-draw and upscale the character from scratch with 100% sharp, crisp, high-resolution clean lines.";

const NEGATIVE_AVOID_BLUR_PROMPT =
  'blurry, out of focus, fuzzy lines, pixelated, lowres, JPEG artifacts, compression noise, muddy colors, jagged edges, hazy, smudged';

interface ImageCallOutcome {
  ok: boolean;
  status: number;
  dataUrl?: string;
  modelUsed?: string;
  errorText?: string;
  promptTokens: number;
  outputTokens: number;
  isBillingExhausted: boolean;
  isTransient429: boolean;
  isClientOrSafetyError: boolean;
}

async function executeGenerateImageUpstream(
  apiKey: string,
  prompt: string,
  referenceImageBase64?: string
): Promise<ImageCallOutcome> {
  let lastStatus = 502;
  let lastErrorText = 'No image generation model succeeded on proxy';
  let lastModel = 'models/gemini-2.5-flash-image';
  let billingExhausted = false;
  let clientOrSafetyError = false;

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

  const imageModels: Array<{
    modelPath: string;
    generationConfig: Record<string, unknown>;
  }> = [
    {
      modelPath: 'models/gemini-2.5-flash-image',
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
    },
    {
      modelPath: 'models/gemini-3.1-flash-image-preview',
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: { aspectRatio: '1:1', imageSize: '1K' },
      },
    },
    {
      modelPath: 'models/gemini-3.1-flash-image',
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: { aspectRatio: '1:1', imageSize: '1K' },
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
        inlineRefPart = { inlineData: { mimeType, data: rawB64 } };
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
    lastModel = modelPath;
    try {
      const userParts: Array<Record<string, unknown>> = [];
      if (inlineRefPart) userParts.push(inlineRefPart);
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
        const usage = (data?.usageMetadata || {}) as {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
        };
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
          return {
            ok: true,
            status: 200,
            dataUrl: `data:${chosenImage.mime};base64,${chosenImage.data}`,
            modelUsed: modelPath,
            promptTokens: Number(usage.promptTokenCount) || 500,
            outputTokens: Number(usage.candidatesTokenCount) || 1290,
            isBillingExhausted: false,
            isTransient429: false,
            isClientOrSafetyError: false,
          };
        }
        const blockReason = String(
          data?.promptFeedback?.blockReason ||
            data?.candidates?.[0]?.finishReason ||
            ''
        ).toUpperCase();
        // P0-3 DoS FIX: HTTP 200 without image data (safety filter, text-only refusal, etc.) is NOT an upstream server outage
        clientOrSafetyError = true;
        lastStatus = 422;
        lastErrorText = `${modelPath} returned HTTP 200 without image data${
          blockReason ? ` (${blockReason})` : ''
        }`;
      } else {
        lastStatus = res.status;
        lastErrorText = (await res.text()).slice(0, 400);
        const errLower = lastErrorText.toLowerCase();
        if (
          res.status === 400 ||
          errLower.includes('safety') ||
          errLower.includes('prohibited') ||
          errLower.includes('invalid_argument')
        ) {
          clientOrSafetyError = true;
        }
        if (
          res.status === 404 ||
          errLower.includes('no longer available') ||
          errLower.includes('not found')
        ) {
          deadImageModels.add(modelPath);
        }
        if (isBillingOrQuotaExhaustedError(res.status, lastErrorText)) {
          billingExhausted = true;
          clientOrSafetyError = false;
          break;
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

  return {
    ok: false,
    status: lastStatus,
    modelUsed: lastModel,
    errorText: lastErrorText,
    promptTokens: 0,
    outputTokens: 0,
    isBillingExhausted: billingExhausted,
    isTransient429: lastStatus === 429 && !billingExhausted,
    isClientOrSafetyError: clientOrSafetyError && !billingExhausted,
  };
}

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
    // ignore
  }
  return null;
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
      // fallback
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
            errorCode: 'MISSING_GEMINI_KEY',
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
        models?: Array<{ name?: string }>;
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

    // =========================================================================
    // 動作 1：generateImage（後端強制檢查熔斷 + 預扣 1 張召喚券 + 失敗退券 + 成本監控）
    // =========================================================================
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

      if (!verifiedUser) {
        return jsonResponse(
          {
            error: {
              code: 401,
              errorCode: 'AUTH_REQUIRED',
              message: '請先綁定並登入 Google 帳號後再召喚專屬桌寵！',
            },
          },
          401
        );
      }

      // 防連點限流（非站長每 15 秒最多 1 次生圖呼叫）
      if (!isAdmin) {
        const burstRl = await enforceRateLimit(
          `img_burst:u:${verifiedUser.id}`,
          15,
          1,
          supabaseUrl,
          serviceRoleKey
        );
        if (!burstRl.allowed) {
          return jsonResponse(
            {
              error: {
                code: 429,
                errorCode: 'TRANSIENT_429',
                message: '系統忙碌中，請 10 秒後再試',
                retryAfterSeconds: burstRl.retryAfterSeconds,
              },
            },
            429
          );
        }
      }

      // P0-2 FIX: VIP 專屬免費重繪不再盲信前端布林！改由 reserve_image_generation 於資料庫原子驗證
      // active VIP + 伺服器核發之單次 vip_free_reroll_credits >= 1（必須先消耗 1 張召喚券成功才核發 1 枚）。
      const requestVipFreeReroll = body.isVipFreeReroll === true && !isAdmin;

      // 步驟 1：API 呼叫前先檢查全站暫停狀態並原子預扣 1 張召喚券（或 1 枚伺服器核發 VIP 重繪額度）
      const reserveRes = await callServiceRpc<{
        ok?: boolean;
        error?: string;
        reservationId?: string;
        deductedTickets?: number;
        usedVipRerollCredit?: boolean;
        remainingTickets?: number;
        remainingVipRerollCredits?: number;
      }>(supabaseUrl, serviceRoleKey, 'reserve_image_generation', {
        p_user_id: verifiedUser.id,
        p_is_admin: isAdmin,
        p_skip_ticket: requestVipFreeReroll,
      });

      if (!reserveRes.ok || !reserveRes.data) {
        return jsonResponse(
          {
            error: {
              code: 503,
              errorCode: 'RESERVE_UNAVAILABLE',
              message: '額度驗證服務暫時忙碌，尚未扣除您的召喚券，請稍後再試。',
            },
          },
          503
        );
      }

      if (reserveRes.data.ok !== true) {
        const errCode = reserveRes.data.error || 'RESERVE_REJECTED';
        if (errCode === 'IMAGE_GEN_PAUSED') {
          return jsonResponse(
            {
              error: {
                code: 503,
                errorCode: 'IMAGE_GEN_PAUSED',
                message: PAUSED_HUMOROUS_IOU_MSG,
              },
            },
            503
          );
        }
        if (errCode === 'INSUFFICIENT_TICKETS' || errCode === 'NO_VIP_REROLL_CREDIT') {
          return jsonResponse(
            {
              error: {
                code: 402,
                errorCode: errCode,
                message:
                  errCode === 'NO_VIP_REROLL_CREDIT'
                    ? '本次召喚的 VIP 免費重繪額度已用完，再次重繪需消耗 1 張召喚券！'
                    : '自訂生圖額度（召喚券）不足，請先集滿 6 顆能量合成或前往商城購買！',
              },
            },
            402
          );
        }
        return jsonResponse(
          { error: { code: 403, errorCode: errCode, message: errCode } },
          403
        );
      }

      const reservationId = reserveRes.data.reservationId!;
      const refImg =
        typeof body?.referenceImageBase64 === 'string'
          ? body.referenceImageBase64
          : undefined;

      // 步驟 2：呼叫 Gemini Flash Image
      const imgOutcome = await executeGenerateImageUpstream(
        serverApiKey,
        prompt,
        refImg
      );

      const estimatedCost = imgOutcome.ok
        ? estimateGeminiCostUsd(
            imgOutcome.modelUsed || 'models/gemini-2.5-flash-image',
            'image',
            imgOutcome.promptTokens,
            imgOutcome.outputTokens
          )
        : 0;

      // 步驟 3：結算（成功確認 + 計費；失敗原子退券 + 判斷連續失敗 3 次／帳單歸零／$25 預算上限）
      const finalizeRes = await callServiceRpc<{
        ok?: boolean;
        refunded?: boolean;
        budgetSpentUsd?: number;
        budgetLimitUsd?: number;
        isImageGenPaused?: boolean;
        justPaused?: boolean;
        pauseReason?: string;
        trigger80Alert?: boolean;
      }>(supabaseUrl, serviceRoleKey, 'finalize_image_generation', {
        p_reservation_id: reservationId,
        p_success: imgOutcome.ok,
        p_model_used: imgOutcome.modelUsed || null,
        p_prompt_tokens: imgOutcome.promptTokens,
        p_output_tokens: imgOutcome.outputTokens,
        p_cost_usd: estimatedCost,
        p_http_status: imgOutcome.status,
        p_error_code: imgOutcome.ok ? null : (imgOutcome.errorText || '').slice(0, 120),
        p_is_billing_exhausted: imgOutcome.isBillingExhausted,
        p_is_transient_429: imgOutcome.isTransient429,
        p_is_client_or_safety_error: imgOutcome.isClientOrSafetyError,
      });

      if (finalizeRes.data?.trigger80Alert) {
        await sendBudgetAlertEmailSafe({
          contextTag: 'budget_80_pct_image',
          subject: '[ChibiMate 告警] ⚠️ Gemini API 累計預估花費已達預算 80%',
          bodyText: `目前累計預估花費 US$${finalizeRes.data.budgetSpentUsd} / 上限 US$${finalizeRes.data.budgetLimitUsd}。\n請前往管理後台檢視用量並準備儲值。`,
        });
      }
      if (finalizeRes.data?.justPaused) {
        await sendBudgetAlertEmailSafe({
          contextTag: 'image_gen_auto_paused',
          subject: '[ChibiMate 緊急] 🚨 全站生圖已自動暫停（破產欠條啟動）',
          bodyText: `原因：${finalizeRes.data.pauseReason}\n累計預估花費：US$${finalizeRes.data.budgetSpentUsd} / US$${finalizeRes.data.budgetLimitUsd}\n所有用戶召喚券與能量已安全鎖定保留，請儲值後至管理後台解除並發送恢復廣播。`,
        });
      }

      if (imgOutcome.ok && imgOutcome.dataUrl) {
        return jsonResponse(
          {
            dataUrl: imgOutcome.dataUrl,
            modelUsed: imgOutcome.modelUsed,
            remainingTickets: reserveRes.data.remainingTickets,
          },
          200
        );
      }

      if (finalizeRes.data?.justPaused || finalizeRes.data?.isImageGenPaused) {
        return jsonResponse(
          {
            error: {
              code: 503,
              errorCode: 'IMAGE_GEN_PAUSED',
              refunded: Boolean(finalizeRes.data?.refunded),
              message: PAUSED_HUMOROUS_IOU_MSG,
            },
          },
          503
        );
      }

      if (imgOutcome.isTransient429) {
        return jsonResponse(
          {
            error: {
              code: 429,
              errorCode: 'TRANSIENT_429',
              refunded: Boolean(finalizeRes.data?.refunded),
              message: '系統忙碌中，請 10 秒後再試',
            },
          },
          429
        );
      }

      return jsonResponse(
        {
          error: {
            code: imgOutcome.status,
            errorCode: 'IMAGE_GEN_FAILED',
            refunded: Boolean(finalizeRes.data?.refunded),
            message: imgOutcome.errorText || '生圖失敗，已自動退還召喚券',
          },
        },
        imgOutcome.status >= 400 ? imgOutcome.status : 502
      );
    }

    // =========================================================================
    // 動作 2：generateContent（文字聊天預扣 1 🐟 + 每日上限 / 視覺辨識限流計費）
    // =========================================================================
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
      payload.contents = payload.contents.slice(-10);
    }

    const isChatMode = mode === 'chat_flash' || mode === 'chat_standard';

    if (isChatMode) {
      if (!verifiedUser) {
        return jsonResponse(
          {
            error: {
              code: 401,
              errorCode: 'AUTH_REQUIRED',
              message: '請先登入 Google 帳號後再與桌寵聊天（小魚乾與每日額度存於雲端）！',
            },
          },
          401
        );
      }

      // 防連點：每 2 秒最多 1 次聊天，且預算打滿時強制停機防破產
      if (!isAdmin) {
        const pubStatus = await callServiceRpc<{ isImageGenPaused?: boolean }>(
          supabaseUrl,
          serviceRoleKey,
          'get_public_runtime_status'
        );
        if (pubStatus.data?.isImageGenPaused) {
          return jsonResponse(
            {
              error: {
                code: 503,
                errorCode: 'IMAGE_GEN_PAUSED',
                message: PAUSED_HUMOROUS_IOU_MSG,
              },
            },
            503
          );
        }

        const chatRl = await enforceRateLimit(
          `chat_burst:u:${verifiedUser.id}`,
          2,
          1,
          supabaseUrl,
          serviceRoleKey
        );
        if (!chatRl.allowed) {
          return jsonResponse(
            {
              error: {
                code: 429,
                errorCode: 'TRANSIENT_429',
                message: '訊息送太快囉，請稍等 2 秒再試！',
              },
            },
            429
          );
        }
      }

      // 後端原子檢查並預扣 1 🐟 + 每日聊天上限（免費 20 則 / 補聊最高 +20 / VIP 40 則）
      const chatReserve = await callServiceRpc<{
        ok?: boolean;
        error?: string;
        reservationId?: string;
        isVip?: boolean;
        remainingFish?: number;
        dailyChatCount?: number;
        dailyChatLimit?: number;
        dailyChatAdWatchCount?: number;
        canWatchChatAd?: boolean;
        fishCount?: number;
      }>(supabaseUrl, serviceRoleKey, 'reserve_chat_message', {
        p_user_id: verifiedUser.id,
        p_is_admin: isAdmin,
      });

      if (!chatReserve.ok || !chatReserve.data) {
        return jsonResponse(
          {
            error: {
              code: 503,
              errorCode: 'CHAT_RESERVE_UNAVAILABLE',
              message: '聊天額度服務暫時忙碌，尚未扣除小魚乾，請稍後再試。',
            },
          },
          503
        );
      }

      if (chatReserve.data.ok !== true) {
        const errCode = chatReserve.data.error || 'DAILY_CHAT_LIMIT_REACHED';
        const httpStatus = errCode === 'INSUFFICIENT_FISH' ? 402 : 429;
        return jsonResponse(
          {
            error: {
              code: httpStatus,
              errorCode: errCode,
              isVip: Boolean(chatReserve.data.isVip),
              dailyChatCount: chatReserve.data.dailyChatCount ?? 0,
              dailyChatLimit: chatReserve.data.dailyChatLimit ?? 20,
              dailyChatAdWatchCount: chatReserve.data.dailyChatAdWatchCount ?? 0,
              canWatchChatAd: Boolean(chatReserve.data.canWatchChatAd),
              fishCount: chatReserve.data.fishCount ?? 0,
              message:
                chatReserve.data.canWatchChatAd
                  ? '今天聊滿啦，看一支小廣告換 10 條小魚乾繼續聊，或升級月卡每天 40 則'
                  : errCode === 'INSUFFICIENT_FISH'
                  ? '小魚乾不足囉！每日簽到、商城補給或明日再領小魚乾繼續聊吧！'
                  : '今天聊天額度已達上限，明日（UTC 00:00）重置，或升級月卡每天 40 則！',
            },
          },
          httpStatus
        );
      }

      // 依後端權威 VIP 狀態強制決定模型（免費用戶鎖定 chat_flash Flash-Lite，不可 fallback 貴模型）
      const authoritativeChatMode: ProxyContentMode = chatReserve.data.isVip
        ? 'chat_standard'
        : 'chat_flash';

      const chatOutcome = await executeGenerateContentUpstream(
        serverApiKey,
        authoritativeChatMode,
        payload
      );

      const chatCost = chatOutcome.ok
        ? estimateGeminiCostUsd(
            chatOutcome.modelUsed || 'models/gemini-3.5-flash-lite',
            'chat',
            chatOutcome.promptTokens,
            chatOutcome.outputTokens
          )
        : 0;

      const chatFinalize = await callServiceRpc<{
        ok?: boolean;
        refunded?: boolean;
        budgetSpentUsd?: number;
        budgetLimitUsd?: number;
        trigger80Alert?: boolean;
        justPaused?: boolean;
      }>(supabaseUrl, serviceRoleKey, 'finalize_chat_message', {
        p_reservation_id: chatReserve.data.reservationId!,
        p_success: chatOutcome.ok,
        p_model_used: chatOutcome.modelUsed || null,
        p_prompt_tokens: chatOutcome.promptTokens,
        p_output_tokens: chatOutcome.outputTokens,
        p_cost_usd: chatCost,
        p_http_status: chatOutcome.status,
        p_error_code: chatOutcome.ok ? null : (chatOutcome.errorText || '').slice(0, 120),
      });

      if (chatFinalize.data?.trigger80Alert) {
        await sendBudgetAlertEmailSafe({
          contextTag: 'budget_80_pct_chat',
          subject: '[ChibiMate 告警] ⚠️ Gemini API 累計預估花費已達預算 80%',
          bodyText: `目前累計預估花費 US$${chatFinalize.data.budgetSpentUsd} / 上限 US$${chatFinalize.data.budgetLimitUsd}。`,
        });
      }
      if (chatFinalize.data?.justPaused) {
        await sendBudgetAlertEmailSafe({
          contextTag: 'chat_auto_paused',
          subject: '[ChibiMate 緊急] 🚨 API 累計花費達預算上限，已自動熔斷',
          bodyText: `累計預估花費已達 US$${chatFinalize.data.budgetSpentUsd} / US$${chatFinalize.data.budgetLimitUsd}，服務已自動暫停防止超支。`,
        });
      }

      if (chatOutcome.ok && chatOutcome.data) {
        return jsonResponse(
          {
            ...chatOutcome.data,
            _quotaMeta: {
              remainingFish: chatReserve.data.remainingFish,
              dailyChatCount: chatReserve.data.dailyChatCount,
              dailyChatLimit: chatReserve.data.dailyChatLimit,
            },
          },
          200
        );
      }

      return jsonResponse(
        {
          error: {
            code: chatOutcome.status,
            errorCode: chatOutcome.status === 429 ? 'TRANSIENT_429' : 'CHAT_FAILED',
            refunded: Boolean(chatFinalize.data?.refunded),
            message:
              chatOutcome.status === 429
                ? '系統忙碌中，請 10 秒後再試'
                : chatOutcome.errorText || 'AI 對話失敗，已自動退還小魚乾',
          },
        },
        chatOutcome.status >= 400 ? chatOutcome.status : 502
      );
    }

    // 輔助呼叫（vision_flash / dialogue_flash_lite）：要求登入 + 限流 + 全站暫停檢查 + 預算記帳
    if (!verifiedUser) {
      return jsonResponse(
        {
          error: {
            code: 401,
            errorCode: 'AUTH_REQUIRED',
            message: '請先登入 Google 帳號後再使用 AI 辨識功能！',
          },
        },
        401
      );
    }

    if (!isAdmin) {
      // P0-3 FIX: Enforce isImageGenPaused for BOTH vision_flash AND dialogue_flash_lite
      const pubStatus = await callServiceRpc<{ isImageGenPaused?: boolean }>(
        supabaseUrl,
        serviceRoleKey,
        'get_public_runtime_status'
      );
      if (pubStatus.data?.isImageGenPaused) {
        return jsonResponse(
          {
            error: {
              code: 503,
              errorCode: 'IMAGE_GEN_PAUSED',
              message: PAUSED_HUMOROUS_IOU_MSG,
            },
          },
          503
        );
      }

      // P0-3 FIX: Pure user-bound hourly (20/h) & daily (60/24h) rate limits — immune to IP spoofing
      const [auxHourRl, auxDayRl] = await Promise.all([
        enforceRateLimit(`aux:u:${verifiedUser.id}`, 3600, 20, supabaseUrl, serviceRoleKey),
        enforceRateLimit(`aux_day:u:${verifiedUser.id}`, 86400, 60, supabaseUrl, serviceRoleKey),
      ]);
      if (!auxHourRl.allowed || !auxDayRl.allowed) {
        return jsonResponse(
          {
            error: {
              code: 429,
              errorCode: 'TRANSIENT_429',
              message: '系統忙碌中，請稍後再試',
              retryAfterSeconds: !auxHourRl.allowed
                ? auxHourRl.retryAfterSeconds
                : auxDayRl.retryAfterSeconds,
            },
          },
          429
        );
      }
    }

    const auxOutcome = await executeGenerateContentUpstream(
      serverApiKey,
      mode,
      payload
    );

    const auxCost = auxOutcome.ok
      ? estimateGeminiCostUsd(
          auxOutcome.modelUsed || 'models/gemini-3.5-flash-lite',
          'aux',
          auxOutcome.promptTokens,
          auxOutcome.outputTokens
        )
      : 0;

    const auxRecord = await callServiceRpc<{
      budgetSpentUsd?: number;
      budgetLimitUsd?: number;
      trigger80Alert?: boolean;
      justPaused?: boolean;
    }>(supabaseUrl, serviceRoleKey, 'record_aux_api_cost', {
      p_user_id: verifiedUser.id,
      p_action: mode,
      p_model_used: auxOutcome.modelUsed || null,
      p_prompt_tokens: auxOutcome.promptTokens,
      p_output_tokens: auxOutcome.outputTokens,
      p_cost_usd: auxCost,
      p_http_status: auxOutcome.status,
    });

    if (auxRecord.data?.trigger80Alert) {
      await sendBudgetAlertEmailSafe({
        contextTag: 'budget_80_pct_aux',
        subject: '[ChibiMate 告警] ⚠️ Gemini API 累計預估花費已達預算 80%',
        bodyText: `目前累計預估花費 US$${auxRecord.data.budgetSpentUsd} / 上限 US$${auxRecord.data.budgetLimitUsd}。`,
      });
    }
    if (auxRecord.data?.justPaused) {
      await sendBudgetAlertEmailSafe({
        contextTag: 'aux_auto_paused',
        subject: '[ChibiMate 緊急] 🚨 API 累計花費達預算上限，已自動熔斷',
        bodyText: `累計預估花費已達 US$${auxRecord.data.budgetSpentUsd} / US$${auxRecord.data.budgetLimitUsd}，服務已自動暫停防止超支。`,
      });
    }

    if (auxOutcome.ok && auxOutcome.data) {
      return jsonResponse(auxOutcome.data, 200);
    }

    return jsonResponse(
      {
        error: {
          code: auxOutcome.status,
          message: auxOutcome.errorText || 'Upstream Gemini call failed',
        },
      },
      auxOutcome.status >= 400 ? auxOutcome.status : 502
    );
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
