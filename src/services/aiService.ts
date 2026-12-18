import { VoicePack } from '../types/chibi';
import {
  LanguageCode,
  getCurrentLanguage,
  getCurrentLanguageOption,
  getLocalizedFallbackVoicePack,
  getLocalizedMioProfile,
} from '../i18n';
import {
  CachedCharacterVersion,
  MIO_VOICE_PACK,
  adaptVoicePackToUserTitle,
  hasNonChineseCharacters,
  inferDefaultUserTitle,
  normalizeCharacterCacheKey,
  registerDynamicZhTwCharacterMapping,
  resolveCanonicalZhTwCharacterName,
} from './characterCachePoolService';
import {
  CharacterVariantSlotItem,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  evaluateChibiSpriteQualityScore,
  mapRowToCloudRecord,
  normalizeCharacterVariantKey,
  sliceByCodePoints,
  submitSelectedCharacterToPendingPool,
  supabase,
  verifyRealInternetAndServerTime,
} from './cloudService';
import {
  AuthoritativeQuotaState,
  claimCacheSummonServer,
} from './economyService';
import { downscaleImageDataUrlMaxEdge } from '../utils/dateUtils';
import { loadImageCrossOriginSafe } from '../utils/backgroundRemoval';

export type ChromaKeyHex = '#00FF00' | '#FF00FF' | '#0000FF';

export interface AnalyzedCharacterData {
  confidence: number;
  isRecognized: boolean;
  name: string;
  real_character_name?: string;
  visual_tags?: string;
  work: string;
  romanizedName: string;
  englishIdentityPrompt: string;
  personalityTag: string;
  userTitle: string;
  hasGreenElements?: boolean;
  recommendedChromaKey?: ChromaKeyHex;
  appearanceFeaturesZh: string;
  appearancePrompt: string;
  voicePack: VoicePack;
}

export interface CharacterSprites {
  idle: string; // 動作1：乖乖坐姿
  happy: string; // 動作2：開心歡呼
  angry: string; // 動作3：生氣叉腰
  panic: string; // 動作4：驚慌蚊香
}

/**
 * ============================================================================
 * 【AI 智慧動態避色背板（Dynamic Chroma Key Color Selection）】
 * 檢查角色的髮色、瞳色、頭飾與服裝是否包含「綠色、青色、薄荷綠、翠綠（Green / Cyan / Teal / Mint / Emerald）」：
 * - 不含綠色系：維持純亮綠幕 `#00FF00` (solid bright green chroma key background #00FF00)
 * - 包含綠色/青色系（且無粉紫撞色）：自動切換為純螢光洋紅幕 `#FF00FF` (solid bright magenta chroma key background #FF00FF)
 * - 同時包含綠色/青色系與粉紫/洋紅系：自動切換為純亮藍幕 `#0000FF` (solid bright blue chroma key background #0000FF)
 * ============================================================================
 */
export function selectDynamicChromaKeyColor(
  textToInspect: string,
  aiSuggestedKey?: string,
  hasGreenFlag?: boolean
): {
  hex: ChromaKeyHex;
  colorNameEn: string;
  backgroundClause: string;
} {
  const combined = (textToInspect || '').toLowerCase();
  const greenRegex =
    /(綠|青|翠|碧|薄荷|水色|湖水|藍綠|green|cyan|teal|mint|emerald|turquoise|aqua|lime|olive|chartreuse|jade|viridian|celadon|#06b6d4|#10b981|#14b8a6|#22c55e|#34d399|#4ade80|#2dd4bf|#00ff)/i;
  const magentaPinkRegex =
    /(粉|洋紅|紫紅|桃紅|玫瑰|magenta|pink|fuchsia|rose|crimson|#ff00ff|#f472b6|#ec4899|#db2777|#e879f9)/i;

  const detectedGreen = Boolean(hasGreenFlag) || greenRegex.test(combined);
  const detectedPinkMagenta = magentaPinkRegex.test(combined);

  let chosenHex: ChromaKeyHex = '#00FF00';
  if (
    aiSuggestedKey === '#0000FF' ||
    (detectedGreen && detectedPinkMagenta)
  ) {
    chosenHex = '#0000FF';
  } else if (aiSuggestedKey === '#FF00FF' || detectedGreen) {
    chosenHex = '#FF00FF';
  }

  if (chosenHex === '#FF00FF') {
    return {
      hex: '#FF00FF',
      colorNameEn: 'bright magenta (#FF00FF)',
      backgroundClause:
        'solid bright magenta chroma key background (#FF00FF)',
    };
  }
  if (chosenHex === '#0000FF') {
    return {
      hex: '#0000FF',
      colorNameEn: 'bright blue (#0000FF)',
      backgroundClause: 'solid bright blue chroma key background (#0000FF)',
    };
  }
  return {
    hex: '#00FF00',
    colorNameEn: 'bright green (#00FF00)',
    backgroundClause: 'solid bright green chroma key background (#00FF00)',
  };
}

/**
 * ============================================================================
 * 【一、全域唯一鎖定的美術風格（糯米糰子貼紙風 Chibi Dango Sticker Style）＋ 高銳利度抗低畫質污染核心指令】
 * 1. 正向畫質與銳利度增強（Quality & Sharpness Boost）
 * 2. 抗參考圖低畫質污染指令（Ignore Low-Res Reference Artifacts）
 * 3. 負向排除約束（Negative Prompt / Avoid Rules）
 * ============================================================================
 */
export const QUALITY_SHARPNESS_BOOST_PROMPT =
  'masterpiece, best quality, ultra-high definition, crisp and razor-sharp clean lineart, bold smooth outlines, vector-like clarity, vibrant clean cel-shading, high contrast details, studio anime game asset quality, crystal clear facial features';

export const IGNORE_LOW_RES_REFERENCE_PROMPT =
  "IMPORTANT: Extract ONLY the character's design features (hair, eyes, outfit, accessories) from the reference image. Completely IGNORE any blurriness, pixelation, JPEG compression artifacts, noise, or low resolution in the uploaded source image. Re-draw and upscale the character from scratch with 100% sharp, crisp, high-resolution clean lines.";

export const NEGATIVE_AVOID_BLUR_PROMPT =
  'blurry, out of focus, fuzzy lines, pixelated, lowres, JPEG artifacts, compression noise, muddy colors, jagged edges, hazy, smudged';

export const MASTER_STYLE_PREFIX = `${QUALITY_SHARPNESS_BOOST_PROMPT}, official cute 2D vector sticker art, 1.5 head-to-body ratio super deformed chibi dango style, squishy mochi cheeks, EXTREMELY THICK continuous closed dark-brown outer outline (#2B1B17), flat cel-shaded pastel colors, minimal simple shading, clean vector lineart, isolated on a solid bright green chroma key background (#00FF00), no background patterns, no text`;

export function buildMasterStylePrefixForChroma(
  chromaHex: ChromaKeyHex = '#00FF00'
): string {
  const bgDesc =
    chromaHex === '#FF00FF'
      ? 'solid bright magenta chroma key background (#FF00FF)'
      : chromaHex === '#0000FF'
      ? 'solid bright blue chroma key background (#0000FF)'
      : 'solid bright green chroma key background (#00FF00)';
  return `${QUALITY_SHARPNESS_BOOST_PROMPT}, official cute 2D vector sticker art, 1.5 head-to-body ratio super deformed chibi dango style, squishy mochi cheeks, EXTREMELY THICK continuous closed dark-brown outer outline (#2B1B17), flat cel-shaded pastel colors, minimal simple shading, clean vector lineart, isolated on a ${bgDesc}, no background patterns, no text`;
}

/**
 * 【三、四種動作差分（乖乖坐姿、開心歡呼、生氣叉腰、驚慌蚊香）專屬動作與五官指令】
 */
export const CHIBI_POSE_PROMPTS: Record<keyof CharacterSprites, string> = {
  idle: 'full body sitting neatly on the ground, hands resting on lap, big round sparkling eyes looking forward, gentle sweet smile, calm relaxed posture',
  happy:
    'full body jumping happily in the air, BOTH ARMS RAISED HIGH cheering, happy closed curved eyes (^ ^), wide open laughing mouth, energetic joyful posture',
  angry:
    'full body standing with hands on hips akimbo, angry furrowed eyebrows (> <), big puffed-out pouting cheeks, grumpy pouting mouth, red anger vein mark near head',
  panic:
    'full body leaning back in panic, waving both arms frantically, dizzy swirling spiral eyes (@ @), wavy panicked mouth, sweat drops flying around head',
};

export const FOUR_POSE_CONSISTENCY_RULE =
  'CRITICAL: All 4 poses MUST depict the EXACT SAME SINGLE CHARACTER with IDENTICAL hair color, IDENTICAL eye color, and IDENTICAL outfit, only changing facial expression and body pose';

/**
 * 強制單一角色鐵則（嚴禁生成貼紙設定集、嚴禁多角色分身或分割畫面）
 */
export const SINGLE_SOLO_CHARACTER_ENFORCEMENT =
  'STRICTLY ONE SINGLE SOLO CHARACTER ONLY, 1girl, solo, centered full-body portrait, filling 80% of the canvas. DO NOT draw multiple characters, DO NOT draw a sticker sheet, DO NOT draw clones or split views.';

export function buildChibiPosePrompt(
  characterIdentityAnchor: string,
  poseKey: keyof CharacterSprites,
  chromaHex?: ChromaKeyHex
): string {
  const sanitizedAnchor = characterIdentityAnchor
    .replace(
      /\b(sticker\s*sheet|character\s*sheet|reference\s*sheet|turnaround|sheet|collection|set|multiple|strip|grid|clones|split\s*views?)\b/gi,
      ''
    )
    .replace(/\s+,/g, ',')
    .replace(/,\s*,/g, ',')
    .trim();

  const chosen =
    chromaHex || selectDynamicChromaKeyColor(sanitizedAnchor).hex;
  const stylePrefix = buildMasterStylePrefixForChroma(chosen);

  return `${SINGLE_SOLO_CHARACTER_ENFORCEMENT}, ${stylePrefix}, ${sanitizedAnchor}, ${CHIBI_POSE_PROMPTS[poseKey]}, ${IGNORE_LOW_RES_REFERENCE_PROMPT} Negative Prompt / STRICTLY AVOID: ${NEGATIVE_AVOID_BLUR_PROMPT}. ${SINGLE_SOLO_CHARACTER_ENFORCEMENT}`;
}

/**
 * 【四、單次 2Row x 2Col 四動作生圖 Prompt（最高權重鎖定角色身分特徵 + 高銳利度抗模糊 + 完整全身從頭到腳 + 動態避色背板 + 禁止畫出方框與切邊）】
 */
export function buildChibi2x2GridSheetPrompt(
  characterIdentityAnchor: string,
  confirmedName = '',
  confirmedWork = '',
  romanizedName = '',
  chromaHex?: ChromaKeyHex
): string {
  const sanitizedAnchor = characterIdentityAnchor
    .replace(
      /\b(sticker\s*sheet|character\s*sheet|reference\s*sheet|turnaround|sheet|collection|set|multiple|strip|grid|clones|split\s*views?|frames?|borders?|boxes|panels?)\b/gi,
      ''
    )
    .replace(/\s+,/g, ',')
    .replace(/,\s*,/g, ',')
    .trim();

  const cName = confirmedName.trim();
  const rName = romanizedName.trim();
  const cWork = confirmedWork.trim();

  const displayCharIdentity =
    cName && rName && !rName.toLowerCase().includes(cName.toLowerCase())
      ? `${cName} / ${rName}`
      : rName || cName || 'Original Anime Character';

  const workClause = cWork ? ` from ${cWork}` : '';

  const dynamicChroma = selectDynamicChromaKeyColor(
    `${cName} ${cWork} ${sanitizedAnchor}`,
    chromaHex
  );
  const stylePrefix = buildMasterStylePrefixForChroma(dynamicChroma.hex);

  return `${QUALITY_SHARPNESS_BOOST_PROMPT}. ${IGNORE_LOW_RES_REFERENCE_PROMPT} Draw the exact anime character: ${displayCharIdentity}${workClause}. STRICTLY FOLLOW THESE EXACT CHARACTER FEATURES FROM THE ORIGINAL DESIGN: ${sanitizedAnchor}. ${stylePrefix}. 4 separate COMPLETE FULL-BODY head-to-toe poses arranged in 2 rows and 2 columns on a ${dynamicChroma.backgroundClause}. CRITICAL: Each character figure MUST have a thick continuous closed dark-brown outer outline (#2B1B17) with razor-sharp vector clarity completely sealing the character silhouette so the background color never touches the interior! All 4 poses MUST depict the EXACT SAME SINGLE CHARACTER (${displayCharIdentity}: ${sanitizedAnchor}) with 100% identical hair color, horns/ears/hat, forehead marks, eye color, outfit, and tail. Each pose area contains STRICTLY ONE solo full-body figure (NO clones, NO multiple figures inside a single pose area): Top-Left: full body sitting neatly on the ground with feet visible, smiling; Top-Right: full body jumping happily with both arms raised cheering (^ ^) and both feet visible; Bottom-Left: full body standing head-to-toe with hands on hips angry pouting (> <) and both shoes/feet visible; Bottom-Right: full body standing/leaning back in panic with dizzy spiral eyes (@ @) and both feet visible. CRITICAL: Every single pose MUST be a COMPLETE FULL-BODY figure from the top of the head/ears/horns down to the feet/shoes. Leave at least 15% solid ${dynamicChroma.colorNameEn} empty margin around all 4 sides of each figure so the head, horns, ears, tail, and feet are NEVER cropped or touching the edge! NO FRAMES, NO BORDERS, NO BOXES, NO PANEL LINES, NO DIVIDERS. Negative Prompt / STRICTLY AVOID: ${NEGATIVE_AVOID_BLUR_PROMPT}.`;
}

/**
 * ============================================================================
 * 【H1 最高等級金鑰安全架構：「後端代理（`gemini-proxy`）＋ 自備 BYOK 直連」】
 * 1. 前端 100% 零內嵌金鑰、零 XOR 陣列、零 `app_secrets` 直讀。
 * 2. 官方預設 AI 通道（Backend Proxy 唯一通道）：
 *    - 若玩家未設定自備 BYOK 金鑰，100% 透過 `supabase.functions.invoke('gemini-proxy', ...)` 於雲端伺服器內轉發請求，真金鑰永遠留在伺服器端，絕不傳回手機前端！
 * 3. 自備金鑰直連（BYOK）：
 *    - 若玩家於設定頁填寫自備 Gemini API Key (`chibimate_custom_gemini_key`)，則使用玩家自備金鑰直連。
 * ============================================================================
 */
export const CUSTOM_GEMINI_KEY_STORAGE_KEY = 'chibimate_custom_gemini_key';
export const GEMINI_API_KEY_STORAGE_KEY = 'chibimate_gemini_api_key';

let activeByokAccountUid = 'guest';

function normalizeByokScopeUid(uid?: string | null): string {
  const clean = (uid || '').trim();
  return clean && clean !== 'guest-local' ? clean : 'guest';
}

function getScopedByokKey(baseKey: string, uid?: string | null): string {
  return `${baseKey}_${normalizeByokScopeUid(uid ?? activeByokAccountUid)}`;
}

export function setActiveByokAccountScope(uid?: string | null): void {
  const nextScope = normalizeByokScopeUid(uid);
  if (nextScope !== activeByokAccountUid) {
    activeByokAccountUid = nextScope;
    cachedAllModels = null;
    cachedGenerateContentModelNames = null;
    cachedWorkingVisionModel = null;
    cachedWorkingDialogueLiteModel = null;
    cachedWorkingImageModel = null;
    deadModels.clear();
  }
}

export function clearCustomGeminiApiKeyForAccount(uid?: string | null): void {
  try {
    const scope = normalizeByokScopeUid(uid ?? activeByokAccountUid);
    localStorage.removeItem(`${CUSTOM_GEMINI_KEY_STORAGE_KEY}_${scope}`);
    localStorage.removeItem(`${GEMINI_API_KEY_STORAGE_KEY}_${scope}`);
    // 同步清理舊版全域 Key，徹底避免跨帳號殘留外洩自費 API Key
    localStorage.removeItem(CUSTOM_GEMINI_KEY_STORAGE_KEY);
    localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  cachedAllModels = null;
  cachedGenerateContentModelNames = null;
  cachedWorkingVisionModel = null;
  cachedWorkingDialogueLiteModel = null;
  cachedWorkingImageModel = null;
  deadModels.clear();
}

export function clearAllCustomGeminiApiKeys(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k === CUSTOM_GEMINI_KEY_STORAGE_KEY ||
          k === GEMINI_API_KEY_STORAGE_KEY ||
          k.startsWith(`${CUSTOM_GEMINI_KEY_STORAGE_KEY}_`) ||
          k.startsWith(`${GEMINI_API_KEY_STORAGE_KEY}_`))
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
  cachedAllModels = null;
  cachedGenerateContentModelNames = null;
  cachedWorkingVisionModel = null;
  cachedWorkingDialogueLiteModel = null;
  cachedWorkingImageModel = null;
  deadModels.clear();
}

/**
 * 強制脫敏工具：確保任何錯誤訊息或日誌中絕對不會出現 API Key (`AIza...`)、`?key=...` 參數或完整請求 URL
 */
export function sanitizeSensitiveText(raw: string): string {
  if (!raw) return '';
  let cleaned = String(raw);
  const customKey = getConfiguredGeminiApiKey();
  if (customKey && customKey.length > 6) {
    cleaned = cleaned.split(customKey).join('[REDACTED]');
  }
  cleaned = cleaned
    .replace(/AIza[0-9A-Za-z_-]{15,}/g, '[REDACTED_KEY]')
    .replace(/([?&](?:key|api_key|apikey|token|secret)=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[REDACTED_ENDPOINT]');
  return cleaned;
}

export function getConfiguredGeminiApiKey(uid?: string | null): string {
  try {
    const scopedCustom = localStorage.getItem(
      getScopedByokKey(CUSTOM_GEMINI_KEY_STORAGE_KEY, uid)
    );
    const scopedCompat = localStorage.getItem(
      getScopedByokKey(GEMINI_API_KEY_STORAGE_KEY, uid)
    );
    const val = (scopedCustom || scopedCompat || '').trim();
    if (val) return val;
    // 僅相容舊版單帳號訪客升級遷移；已登入帳號不跨帳讀取全域舊鍵
    if (normalizeByokScopeUid(uid ?? activeByokAccountUid) === 'guest') {
      return (
        localStorage.getItem(CUSTOM_GEMINI_KEY_STORAGE_KEY) ||
        localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY) ||
        ''
      ).trim();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidByokGeminiKeyFormat(key: string): boolean {
  const trimmed = (key || '').trim();
  // 真實 Google AI Studio Gemini Key 均為 39 字元 AIza...；至少要求 >= 20 字元無空白，杜絕 1 字假金鑰繞過
  return trimmed.length >= 20 && !/\s/.test(trimmed);
}

export function hasCustomGeminiApiKey(uid?: string | null): boolean {
  return isValidByokGeminiKeyFormat(getConfiguredGeminiApiKey(uid));
}

/**
 * 【1. 召喚前預先檢查連線（Pre-check before Summon）】
 * - 當玩家點擊「使用 1 張魔法召喚券立即召喚」時，在進入生成動畫前：
 *   1. 先執行真實網路連線與伺服器時間探針；若斷網則回傳 `false`，絕不扣除召喚券！
 *   2. 若玩家有自備 Key (`hasCustomGeminiApiKey()`) -> 通過 (`true`)
 *   3. 若該角色在後台快取池 `character_variant_pool` 已有至少 1 張快取圖 (`variants.length >= 1`) -> 可直接隨機抽取發放 (`true`)
 *   4. 否則走官方 `gemini-proxy` Edge Function 安全代理通道 (`true`)
 */
export async function precheckCanExecuteAiSummon(
  _characterName: string,
  _forceReroll = false
): Promise<boolean> {
  const net = await verifyRealInternetAndServerTime(3500);
  if (!net.online) {
    return false;
  }
  return true;
}

export function setConfiguredGeminiApiKey(
  key: string,
  uid?: string | null
): void {
  try {
    const trimmed = key.trim();
    const scopedCustomKey = getScopedByokKey(CUSTOM_GEMINI_KEY_STORAGE_KEY, uid);
    const scopedCompatKey = getScopedByokKey(GEMINI_API_KEY_STORAGE_KEY, uid);
    // 清理舊版未分帳號全域 Key，全面改採依帳號隔離儲存
    localStorage.removeItem(CUSTOM_GEMINI_KEY_STORAGE_KEY);
    localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
    if (trimmed) {
      localStorage.setItem(scopedCustomKey, trimmed);
      localStorage.setItem(scopedCompatKey, trimmed);
    } else {
      localStorage.removeItem(scopedCustomKey);
      localStorage.removeItem(scopedCompatKey);
    }
    cachedAllModels = null;
    cachedGenerateContentModelNames = null;
    cachedWorkingVisionModel = null;
    cachedWorkingDialogueLiteModel = null;
    cachedWorkingImageModel = null;
    deadModels.clear();
  } catch {
    // 嚴禁於 console 印出任何金鑰相關資訊
  }
}

const OFFICIAL_CHANNEL_BUSY_MSG =
  '官方 AI 雲端通道需先綁定登入 Google 帳號或稍後再試，您也可在【⚙️ 設定】中填入自備 Gemini API Key 享受無限直連生圖！';

/**
 * 雲端 `gemini-proxy` 生圖與多模態喚醒專用超時保護：120 秒（120,000ms，確保 >= 90 秒），
 * 防止雲端正在繪製 Q 版立繪與 30 句專屬台詞（約 15～45 秒）時前端提前 Abort 中斷！
 */
export const GEMINI_PROXY_TIMEOUT_MS = 120000;

export type GeminiContentMode =
  | 'vision_flash'
  | 'dialogue_flash_lite'
  | 'chat_flash'
  | 'chat_standard'
  | 'pro';

/**
 * 最高優先級成本防護守衛：嚴禁在任何情況下呼叫昂貴的 Pro / Ultra / Imagen 模型！
 */
export function isForbiddenExpensiveModel(modelName: string): boolean {
  const lower = String(modelName || '').toLowerCase();
  return (
    /(?:^|[/-])(pro|ultra)(?:$|[/-])/i.test(lower) ||
    lower.includes('imagen-') ||
    lower.includes('gemini-4')
  );
}

function buildMinimalThinkingConfigForModel(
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

async function invokeGeminiProxyEndpoint(
  requestBody: Record<string, unknown>,
  timeoutMs = GEMINI_PROXY_TIMEOUT_MS,
  externalSignal?: AbortSignal
): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const proxyUrl = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/gemini-proxy`;
  let bearerToken = SUPABASE_ANON_KEY;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.access_token) {
      bearerToken = sessionData.session.access_token;
    }
  } catch {
    // fallback to anon key header
  }

  const res = await fetchWithTimeout(
    proxyUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify(requestBody),
    },
    timeoutMs,
    externalSignal
  );

  let parsedBody: Record<string, unknown> | null = null;
  try {
    const raw = await res.text();
    if (raw) {
      const json = JSON.parse(raw);
      if (json && typeof json === 'object') {
        parsedBody = json as Record<string, unknown>;
      }
    }
  } catch {
    parsedBody = null;
  }

  return { status: res.status, data: parsedBody };
}

export interface GeminiProxyQuotaMeta {
  remainingFish?: number;
  dailyChatCount?: number;
  dailyChatLimit?: number;
}

export class GeminiProxyError extends Error {
  errorCode: string;
  code: string;
  httpStatus: number;
  status: number;
  refunded?: boolean;
  canWatchChatAd?: boolean;
  dailyChatCount?: number;
  dailyChatLimit?: number;
  dailyChatAdWatchCount?: number;
  fishCount?: number;
  isVip?: boolean;

  constructor(params: {
    message: string;
    errorCode?: string;
    code?: string;
    httpStatus?: number;
    status?: number;
    refunded?: boolean;
    canWatchChatAd?: boolean;
    dailyChatCount?: number;
    dailyChatLimit?: number;
    dailyChatAdWatchCount?: number;
    fishCount?: number;
    isVip?: boolean;
  }) {
    super(params.message);
    this.name = 'GeminiProxyError';
    const resolvedCode = params.errorCode || params.code || 'UNKNOWN_ERROR';
    const resolvedStatus =
      typeof params.httpStatus === 'number'
        ? params.httpStatus
        : typeof params.status === 'number'
        ? params.status
        : 500;
    this.errorCode = resolvedCode;
    this.code = resolvedCode;
    this.httpStatus = resolvedStatus;
    this.status = resolvedStatus;
    this.refunded = params.refunded;
    this.canWatchChatAd = params.canWatchChatAd;
    this.dailyChatCount = params.dailyChatCount;
    this.dailyChatLimit = params.dailyChatLimit;
    this.dailyChatAdWatchCount = params.dailyChatAdWatchCount;
    this.fishCount = params.fishCount;
    this.isVip = params.isVip;
  }
}

function maybeBuildStructuredProxyError(
  status: number,
  data: Record<string, unknown> | null
): GeminiProxyError | null {
  const errObj =
    data?.error && typeof data.error === 'object'
      ? (data.error as Record<string, unknown>)
      : null;
  if (!errObj) return null;
  const errorCode =
    typeof errObj.errorCode === 'string' && errObj.errorCode.trim()
      ? errObj.errorCode.trim()
      : '';
  if (!errorCode) return null;
  const message =
    typeof errObj.message === 'string' && errObj.message.trim()
      ? errObj.message.trim()
      : `AI 服務回傳錯誤 (${errorCode})`;
  return new GeminiProxyError({
    message,
    errorCode,
    httpStatus: typeof errObj.code === 'number' ? errObj.code : status,
    refunded: typeof errObj.refunded === 'boolean' ? errObj.refunded : undefined,
    canWatchChatAd:
      typeof errObj.canWatchChatAd === 'boolean'
        ? errObj.canWatchChatAd
        : undefined,
    dailyChatCount:
      typeof errObj.dailyChatCount === 'number'
        ? errObj.dailyChatCount
        : undefined,
    dailyChatLimit:
      typeof errObj.dailyChatLimit === 'number'
        ? errObj.dailyChatLimit
        : undefined,
    dailyChatAdWatchCount:
      typeof errObj.dailyChatAdWatchCount === 'number'
        ? errObj.dailyChatAdWatchCount
        : undefined,
    fishCount:
      typeof errObj.fishCount === 'number' ? errObj.fishCount : undefined,
    isVip: typeof errObj.isVip === 'boolean' ? errObj.isVip : undefined,
  });
}

function buildHonestProxyFailureError(status: number | null): Error {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new Error(
      '⚠️ 網路尚未連線（Offline），請連接網路後重試，或直接在下方欄位手動輸入角色資訊！'
    );
  }
  if (status !== null) {
    return new Error(
      `⚠️ AI 雲端通道連線失敗（狀態碼 HTTP ${status}）：請稍後重試、直接在下方手動輸入角色資訊，或於【⚙️ 設定】填入自備 Gemini API Key！`
    );
  }
  return new Error(
    '⚠️ AI 雲端通道連線失敗（狀態碼 Network / Timeout）：請直接在下方手動輸入角色資訊，或稍後重試！'
  );
}

/**
 * 透過 Supabase Edge Function (`gemini-proxy`) 進行後端代理轉發（真金鑰 100% 留在雲端伺服器，絕不傳回手機前端）
 * - 單次精準發送請求（`maxAttempts = 1`），嚴禁背景自動重試造成雙倍帳單費用
 */
async function invokeBackendGeminiProxyContent(
  payload: Record<string, unknown>,
  mode: GeminiContentMode,
  timeoutMs = GEMINI_PROXY_TIMEOUT_MS,
  externalSignal?: AbortSignal
): Promise<Record<string, unknown>> {
  const effectiveMode: Exclude<GeminiContentMode, 'pro'> =
    mode === 'pro' ? 'vision_flash' : mode;
  const isChatMode =
    effectiveMode === 'chat_flash' || effectiveMode === 'chat_standard';
  const effectiveTimeoutMs = isChatMode
    ? Math.max(10000, timeoutMs)
    : Math.max(GEMINI_PROXY_TIMEOUT_MS, timeoutMs);
  let lastStatus: number | null = null;

  if (externalSignal?.aborted) {
    throw buildHonestProxyFailureError(null);
  }
  try {
    const { status, data } = await invokeGeminiProxyEndpoint(
      {
        action: 'generateContent',
        mode: effectiveMode,
        payload,
      },
      effectiveTimeoutMs,
      externalSignal
    );
    lastStatus = status;

    if (status >= 200 && status < 300 && data && !data.error) {
      const text = extractGeminiTextFromResponse(data);
      const validReply = isChatMode
        ? parseEmotionReply(text).reply.trim()
        : text.trim();
      if (validReply) {
        return data;
      }
      console.error(
        '[ChibiMate AI] Gemini Proxy returned empty non-thought content:',
        data
      );
      lastStatus = 502;
    } else if (data?.error && typeof data.error === 'object') {
      const structured = maybeBuildStructuredProxyError(status, data);
      if (structured) {
        throw structured;
      }
      console.error(
        '[ChibiMate AI] Gemini Proxy upstream error:',
        status,
        data.error
      );
      const errCode = (data.error as { code?: unknown }).code;
      if (typeof errCode === 'number') {
        lastStatus = errCode;
      }
    }
  } catch (err) {
    if (err instanceof GeminiProxyError) {
      throw err;
    }
    console.error('[ChibiMate AI] Gemini Proxy network/timeout error:', err);
    lastStatus = null;
  }

  throw buildHonestProxyFailureError(lastStatus);
}

async function invokeBackendGeminiProxyImage(
  prompt: string,
  referenceImageBase64?: string,
  timeoutMs = GEMINI_PROXY_TIMEOUT_MS,
  isVipFreeReroll = false
): Promise<{ dataUrl: string; modelUsed: string; remainingTickets?: number }> {
  const effectiveTimeoutMs = Math.max(GEMINI_PROXY_TIMEOUT_MS, timeoutMs);
  let compressedRef: string | undefined = undefined;
  if (referenceImageBase64 && referenceImageBase64.startsWith('data:image')) {
    try {
      compressedRef = await compressBase64ForVision(
        referenceImageBase64,
        1024,
        0.92
      );
    } catch {
      compressedRef = referenceImageBase64;
    }
  }

  let lastStatus: number | null = null;

  try {
    const { status, data } = await invokeGeminiProxyEndpoint(
      {
        action: 'generateImage',
        prompt,
        referenceImageBase64: compressedRef,
        isVipFreeReroll: Boolean(isVipFreeReroll),
      },
      effectiveTimeoutMs
    );
    lastStatus = status;

    if (status >= 200 && status < 300 && data && !data.error) {
      const record = data as {
        dataUrl?: string;
        modelUsed?: string;
        remainingTickets?: number;
      };
      if (
        typeof record.dataUrl === 'string' &&
        record.dataUrl.startsWith('data:image')
      ) {
        return {
          dataUrl: record.dataUrl,
          modelUsed: record.modelUsed || 'gemini-proxy',
          remainingTickets:
            typeof record.remainingTickets === 'number'
              ? record.remainingTickets
              : undefined,
        };
      }
      lastStatus = 502;
    } else if (data?.error && typeof data.error === 'object') {
      const structured = maybeBuildStructuredProxyError(status, data);
      if (structured) {
        throw structured;
      }
      const errCode = (data.error as { code?: unknown }).code;
      if (typeof errCode === 'number') {
        lastStatus = errCode;
      }
    }
  } catch (err) {
    if (err instanceof GeminiProxyError) {
      throw err;
    }
    lastStatus = null;
  }

  throw buildHonestProxyFailureError(lastStatus);
}

/**
 * 帶超時保護的 fetch 工具（支援內部 AbortController 計時器與外部 AbortSignal 聯動）
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 25000,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * 統一將 Google API 錯誤包裝為使用者指定格式（強制經過 sanitizeSensitiveText 脫敏，絕不洩漏 Key 或 URL 參數）：
 * 「⚠️ 目前無法使用：Google Gemini 最高階模型連線失敗（錯誤原因：[顯示真實 HTTP 狀態碼與脫敏後的 error.message]）」
 */
async function buildGoogleApiError(res: Response): Promise<Error> {
  let detailMsg = res.statusText || 'Unknown Error';
  try {
    const rawText = await res.text();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed?.error?.message) {
          detailMsg = parsed.error.message;
        } else {
          detailMsg = rawText.slice(0, 220);
        }
      } catch {
        detailMsg = rawText.slice(0, 220);
      }
    }
  } catch {
    // ignore body read error
  }
  const safeDetail = sanitizeSensitiveText(detailMsg);
  return new Error(
    `⚠️ 目前無法使用：Google Gemini 最高階模型連線失敗（錯誤原因：HTTP ${res.status} - ${safeDetail}）`
  );
}

function wrapGoogleException(err: unknown): Error {
  if (
    err instanceof Error &&
    err.message.startsWith('⚠️ 目前無法使用：Google Gemini 最高階模型連線失敗')
  ) {
    return new Error(sanitizeSensitiveText(err.message));
  }
  const reason = sanitizeSensitiveText(
    err instanceof Error ? err.message : String(err)
  );
  return new Error(
    `⚠️ 目前無法使用：Google Gemini 最高階模型連線失敗（錯誤原因：${reason}）`
  );
}

/**
 * ============================================================================
 * 【一、動態模型自動探索與逐一容錯機制 (Dynamic ListModels Discovery)】
 * 啟動或呼叫時自動透過 `GET /v1beta/models` 取得此 API Key 帳號下真實可用的模型清單，
 * 嚴禁盲目硬寫不存在的模型名稱，並在迴圈中自動容錯切換！
 * ============================================================================
 */
export interface GoogleModelInfo {
  name: string; // e.g. "models/gemini-3.1-pro-preview"
  supportedGenerationMethods?: string[];
}

let cachedAllModels: GoogleModelInfo[] | null = null;
let cachedGenerateContentModelNames: string[] | null = null;
let inflightModelsPromise: Promise<GoogleModelInfo[]> | null = null;

// 記錄已驗證可用的模型與已失效（404 / no longer available）的黑名單模型
let cachedWorkingVisionModel: string | null = null;
let cachedWorkingDialogueLiteModel: string | null = null;
let cachedWorkingImageModel: {
  name: string;
  mode: 'generateContent';
} | null = null;
const deadModels = new Set<string>();

/**
 * 呼叫 `GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${apiKey}`
 * 取得帳號下所有真實模型資訊並快取
 */
export async function fetchAllGoogleModels(
  apiKey?: string
): Promise<GoogleModelInfo[]> {
  const key = (apiKey || getConfiguredGeminiApiKey()).trim();
  if (!key) {
    return [
      {
        name: 'models/gemini-3.1-flash-lite',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-3.5-flash-lite',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-3.8-flash',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-2.5-flash',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-2.5-flash-lite',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-3.1-flash-image-preview',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-3.1-flash-image',
        supportedGenerationMethods: ['generateContent'],
      },
      {
        name: 'models/gemini-2.5-flash-image',
        supportedGenerationMethods: ['generateContent'],
      },
    ];
  }

  if (cachedAllModels && cachedAllModels.length > 0) {
    return cachedAllModels;
  }

  if (inflightModelsPromise) {
    return inflightModelsPromise;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(
    key
  )}`;

  inflightModelsPromise = (async () => {
    let res: Response;
    try {
      res = await fetchWithTimeout(url, { method: 'GET' }, 15000);
    } catch (err) {
      inflightModelsPromise = null;
      throw wrapGoogleException(err);
    }

    if (!res.ok) {
      inflightModelsPromise = null;
      throw await buildGoogleApiError(res);
    }

    const data = (await res.json()) as { models?: GoogleModelInfo[] };
    const models = Array.isArray(data?.models) ? data.models : [];
    cachedAllModels = models;
    cachedGenerateContentModelNames = models
      .filter(
        (m) =>
          m?.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => m.name);
    inflightModelsPromise = null;
    return models;
  })();

  return inflightModelsPromise;
}

/**
 * 取得此 API Key 下所有 `supportedGenerationMethods` 包含 `"generateContent"` 的真實可用模型名稱清單
 */
export async function getAvailableModels(apiKey?: string): Promise<string[]> {
  if (
    cachedGenerateContentModelNames &&
    cachedGenerateContentModelNames.length > 0
  ) {
    return cachedGenerateContentModelNames;
  }
  await fetchAllGoogleModels(apiKey);
  return cachedGenerateContentModelNames || [];
}

// 僅在玩家已自備 BYOK 金鑰時預熱 ListModels 快取（嚴禁於未登入 anon 啟動階段自動抓取官方金鑰）
if (typeof window !== 'undefined') {
  const userCustomKey = getConfiguredGeminiApiKey();
  if (userCustomKey) {
    getAvailableModels(userCustomKey).catch(() => {});
  }
}

/**
 * 篩選適合進行文字對話 / 視覺分析與 JSON 輸出的純正 Gemini 2.5 Flash 模型
 * （嚴格排除 Pro / Ultra / Gemini 3 文字高價模型、vision 舊模型、tts、image、embedding 等）
 */
function isSuitableTextAndVisionGeminiModel(modelName: string): boolean {
  if (deadModels.has(modelName)) return false;
  if (isForbiddenExpensiveModel(modelName)) return false;
  const lower = modelName.toLowerCase();
  if (!lower.startsWith('models/gemini-')) return false;
  if (!lower.includes('flash')) return false;

  const excludedKeywords = [
    'vision',
    'image',
    'tts',
    'audio',
    'live',
    'embedding',
    'aqa',
    'veo',
    'lyria',
    'robotics',
    'computer-use',
    'bisheng',
    'gemma',
    'learnlm',
    'thinking-exp',
    'gemini-1.0',
    'gemini-1.5',
  ];

  return !excludedKeywords.some((kw) => lower.includes(kw));
}

/**
 * 為「階段一視覺辨識與台詞生成」建立極致省成本 Flash 候選佇列：
 * - `preferLite` 台詞生成優先走 `gemini-3.1-flash-lite` -> `gemini-3.5-flash-lite` -> `gemini-flash-lite-latest`
 * - 嚴禁包含任何 `pro` / `ultra` / `imagen-` / `gemini-4` 高價模型！
 */
function buildVisionAndDialogueFlashCandidates(
  availableNames: string[],
  preferLite = false
): string[] {
  const suitable = availableNames.filter(isSuitableTextAndVisionGeminiModel);
  const ordered: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (name: string) => {
    const normalized = name.startsWith('models/') ? name : `models/${name}`;
    if (isForbiddenExpensiveModel(normalized)) return;
    if (!deadModels.has(normalized) && !seen.has(normalized)) {
      seen.add(normalized);
      ordered.push(normalized);
    }
  };

  if (preferLite) {
    if (
      cachedWorkingDialogueLiteModel &&
      !deadModels.has(cachedWorkingDialogueLiteModel)
    ) {
      pushUnique(cachedWorkingDialogueLiteModel);
    }
    pushUnique('models/gemini-3.1-flash-lite');
    pushUnique('models/gemini-3.5-flash-lite');
    pushUnique('models/gemini-flash-lite-latest');
    pushUnique('models/gemini-2.5-flash-lite');
  } else {
    if (
      cachedWorkingVisionModel &&
      !deadModels.has(cachedWorkingVisionModel)
    ) {
      pushUnique(cachedWorkingVisionModel);
    }
    pushUnique('models/gemini-3.5-flash-lite');
    pushUnique('models/gemini-3.8-flash');
    pushUnique('models/gemini-flash-latest');
    pushUnique('models/gemini-2.5-flash');
    pushUnique('models/gemini-2.5-flash-lite');
  }

  for (const fc of suitable) {
    pushUnique(fc);
  }

  return ordered;
}

/**
 * 雙軌隔離呼叫：
 * 1. 聊天模式 (`chat_flash` / `chat_standard`)：無論是否填寫自備 Key，一律走官方 `gemini-proxy`，確保後端原子扣除 1 🐟 小魚乾與每日額度規則！
 * 2. 視覺辨識 / 台詞生成與翻譯 (`vision_flash` / `dialogue_flash_lite`)：
 *    - 未填寫自備 Key：走官方 Supabase Edge Function (`gemini-proxy`)。
 *    - 已填寫自備 Key (BYOK)：100% 嚴格直連玩家自己的 Google Gemini API Key，絕不回退或消耗開發者伺服器額度！
 */
async function callOfficialGeminiWithDiscovery(
  payload: Record<string, unknown>,
  mode: GeminiContentMode = 'vision_flash',
  timeoutMs = GEMINI_PROXY_TIMEOUT_MS,
  externalSignal?: AbortSignal
): Promise<Record<string, unknown>> {
  const effectiveMode: Exclude<GeminiContentMode, 'pro'> =
    mode === 'pro' ? 'vision_flash' : mode;
  const isChatMode =
    effectiveMode === 'chat_flash' || effectiveMode === 'chat_standard';

  // 聊天一律走官方代理扣小魚乾；視覺/台詞若無自備 Key 也走官方代理
  if (isChatMode || !hasCustomGeminiApiKey()) {
    return await invokeBackendGeminiProxyContent(
      payload,
      effectiveMode,
      timeoutMs,
      externalSignal
    );
  }

  // 以下為 BYOK 專用通道（僅限非聊天之辨識與台詞翻譯/生成），嚴禁任何情況 fallback 至開發者 gemini-proxy
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) {
    throw new Error('⚠️ 找不到有效的自備 Gemini API Key，請先於系統設定檢查您的金鑰。');
  }

  const deadlineMs = Date.now() + timeoutMs;

  let availableNames: string[] = [];
  if (
    isChatMode &&
    (!cachedGenerateContentModelNames ||
      cachedGenerateContentModelNames.length === 0)
  ) {
    availableNames = [
      'models/gemini-3.5-flash-lite',
      'models/gemini-3.8-flash',
      'models/gemini-2.5-flash',
      'models/gemini-2.5-flash-lite',
    ];
  } else {
    try {
      availableNames = await getAvailableModels(apiKey);
    } catch {
      availableNames = [
        'models/gemini-3.5-flash-lite',
        'models/gemini-3.8-flash',
        'models/gemini-2.5-flash',
        'models/gemini-2.5-flash-lite',
      ];
    }
  }

  // BYOK 直連僅用於辨識／台詞生成／台詞翻譯（聊天已在上方強制分流官方代理）
  const modelCandidates = buildVisionAndDialogueFlashCandidates(
    availableNames,
    effectiveMode === 'dialogue_flash_lite'
  );

  let lastError: Error | null = null;

  for (const modelPath of modelCandidates) {
    if (deadModels.has(modelPath) || isForbiddenExpensiveModel(modelPath)) {
      continue;
    }
    if (externalSignal?.aborted) {
      throw new Error('Request aborted by timeout');
    }

    const remainingBudgetMs = deadlineMs - Date.now();
    if (remainingBudgetMs <= 300) {
      throw new Error('Request timeout exceeded');
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    // 依各代模型動態套用最低思考設定（3.5-flash-lite 用 MINIMAL、3.8-flash 用 LOW、2.5 用 thinkingBudget: 0、2.0 移除 thinkingConfig）
    const genConfigCopy =
      payload.generationConfig && typeof payload.generationConfig === 'object'
        ? { ...(payload.generationConfig as Record<string, unknown>) }
        : {};
    const minimalThinking = buildMinimalThinkingConfigForModel(modelPath);
    if (minimalThinking) {
      genConfigCopy.thinkingConfig = minimalThinking;
    } else {
      delete genConfigCopy.thinkingConfig;
    }
    const modelPayload: Record<string, unknown> = {
      ...payload,
      generationConfig: genConfigCopy,
    };

    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modelPayload),
        },
        Math.min(timeoutMs, remainingBudgetMs),
        externalSignal
      );

      if (!res.ok) {
        const errObj = await buildGoogleApiError(res);
        console.error(
          `[ChibiMate AI] Model ${modelPath} HTTP ${res.status} error:`,
          errObj.message
        );
        const msgLower = errObj.message.toLowerCase();
        if (
          res.status === 404 ||
          msgLower.includes('no longer available') ||
          msgLower.includes('not found') ||
          msgLower.includes('not supported') ||
          msgLower.includes('decommissioned')
        ) {
          deadModels.add(modelPath);
        }
        lastError = errObj;
        continue;
      }

      const jsonData = (await res.json()) as Record<string, unknown>;
      const extractedText = extractGeminiTextFromResponse(jsonData);
      const validReply = extractedText.trim();
      if (!validReply) {
        console.error(
          `[ChibiMate AI] Model ${modelPath} returned empty non-thought text:`,
          jsonData
        );
        lastError = new Error(
          `⚠️ 目前無法使用：Google Gemini 模型連線失敗（錯誤原因：${modelPath} 回傳空白內容）`
        );
        continue;
      }

      if (effectiveMode === 'dialogue_flash_lite') {
        cachedWorkingDialogueLiteModel = modelPath;
      } else {
        cachedWorkingVisionModel = modelPath;
      }
      return jsonData;
    } catch (err) {
      lastError = wrapGoogleException(err);
      if (externalSignal?.aborted || Date.now() >= deadlineMs) {
        break;
      }
    }
  }

  throw (
    lastError ||
    new Error(
      '⚠️ 目前無法使用：Google Gemini 模型連線失敗（錯誤原因：ListModels 清單中所有可用模型皆無法連線）'
    )
  );
}

/**
 * 嚴格鎖定 Flash Image 候選清單（禁止任何 Pro / Ultra / 昂貴 Imagen 模型）：
 * 1. 優先：`models/gemini-2.5-flash-image`（HEAD 原版實測最穩定繪製 2x2 四動作格圖，原生 1K 1024x1024）
 * 2. 備援：`models/gemini-3.1-flash-image-preview` / `models/gemini-3.1-flash-image`（鎖定 1K，移除壓制排版的 MINIMAL 思考限制）
 */
function resolveOfficialImageGenerationCandidates(): Array<{
  name: string;
  mode: 'generateContent';
}> {
  const candidates: Array<{
    name: string;
    mode: 'generateContent';
  }> = [];
  const added = new Set<string>();

  const addCandidate = (name: string) => {
    const normalized = name.startsWith('models/') ? name : `models/${name}`;
    if (isForbiddenExpensiveModel(normalized)) return;
    if (deadModels.has(`${normalized}::generateContent`)) return;
    const key = `${normalized}::generateContent`;
    if (!added.has(key)) {
      added.add(key);
      candidates.push({ name: normalized, mode: 'generateContent' });
    }
  };

  if (
    cachedWorkingImageModel &&
    (cachedWorkingImageModel.name === 'models/gemini-2.5-flash-image' ||
      cachedWorkingImageModel.name === 'models/gemini-3.1-flash-image-preview' ||
      cachedWorkingImageModel.name === 'models/gemini-3.1-flash-image')
  ) {
    addCandidate(cachedWorkingImageModel.name);
  }

  addCandidate('models/gemini-2.5-flash-image');
  addCandidate('models/gemini-3.1-flash-image-preview');
  addCandidate('models/gemini-3.1-flash-image');

  return candidates;
}

/**
 * 呼叫單一官方 Gemini Flash 生圖模型 (`:generateContent`)
 * - 還原 HEAD 的 `responseModalities: ['TEXT', 'IMAGE']`（若模型拒絕 `'TEXT'` 才改試 `['IMAGE']`），並完全移除壓制 2x2 排版的 `thinkingConfig: { thinkingLevel: 'MINIMAL' }`！
 * - `gemini-2.5-flash-image` 僅帶 `{ responseModalities }`（100% 同 HEAD 原版）
 * - `gemini-3.1-flash-image*` 僅帶 `{ responseModalities, imageConfig: { aspectRatio: '1:1', imageSize: '1K' } }`
 */
async function tryGeminiGenerateImage(
  apiKey: string,
  modelName: string,
  prompt: string,
  timeoutMs: number,
  referenceImageBase64?: string
): Promise<string> {
  if (isForbiddenExpensiveModel(modelName)) {
    throw new Error(
      `⚠️ 已基於成本防護封鎖高價模型：${modelName}`
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/${modelName}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  let inlineRefPart: {
    inlineData: { mimeType: string; data: string };
  } | null = null;

  if (referenceImageBase64 && referenceImageBase64.startsWith('data:image')) {
    try {
      const compressed = await compressBase64ForVision(
        referenceImageBase64,
        1024,
        0.92
      );
      const [meta, rawB64] = compressed.split(',');
      const mimeType =
        meta?.match(/data:(image\/[^;]+);base64/)?.[1] || 'image/jpeg';
      if (rawB64) {
        inlineRefPart = {
          inlineData: {
            mimeType,
            data: rawB64,
          },
        };
      }
    } catch {
      // ignore reference image compression error
    }
  }

  const modalitiesToTry: Array<string[]> = [
    ['TEXT', 'IMAGE'],
    ['IMAGE'],
  ];

  let lastError: Error | null = null;

  const promptChroma = prompt.includes('#FF00FF')
    ? { hex: '#FF00FF', label: 'bright neon magenta' }
    : prompt.includes('#0000FF')
    ? { hex: '#0000FF', label: 'bright pure blue' }
    : { hex: '#00FF00', label: 'bright green' };

  const is31FlashImage = modelName.toLowerCase().includes('3.1-flash-image');

  for (const responseModalities of modalitiesToTry) {
    const userParts: Array<Record<string, unknown>> = [];
    if (inlineRefPart) {
      userParts.push(inlineRefPart);
      userParts.push({
        text: `${QUALITY_SHARPNESS_BOOST_PROMPT}. ${IGNORE_LOW_RES_REFERENCE_PROMPT} Use the attached reference image ONLY for the character's hair color, horns/ears, eye color, and outfit design, and re-draw this character from scratch into the 4 ultra-sharp chibi poses. Generate a single 1:1 square image on a solid ${promptChroma.hex} ${promptChroma.label} background with NO FRAMES, NO BORDERS, NO BOXES, NO PANEL LINES, NO DIVIDERS: ${prompt} Negative Prompt / STRICTLY AVOID: ${NEGATIVE_AVOID_BLUR_PROMPT}.`,
      });
    } else {
      userParts.push({
        text: `${QUALITY_SHARPNESS_BOOST_PROMPT}. Generate a single 1:1 square image on a solid ${promptChroma.hex} ${promptChroma.label} background with NO FRAMES, NO BORDERS, NO BOXES, NO PANEL LINES, NO DIVIDERS: ${prompt} Negative Prompt / STRICTLY AVOID: ${NEGATIVE_AVOID_BLUR_PROMPT}.`,
      });
    }

    const generationConfig: Record<string, unknown> = is31FlashImage
      ? {
          responseModalities,
          imageConfig: {
            aspectRatio: '1:1',
            imageSize: '1K',
          },
        }
      : {
          responseModalities,
        };

    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: userParts,
            },
          ],
          generationConfig,
        }),
      },
      timeoutMs
    );

    if (!res.ok) {
      lastError = await buildGoogleApiError(res);
      continue;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            thought?: boolean;
            inlineData?: { mimeType?: string; data?: string };
            inline_data?: { mime_type?: string; data?: string };
          }>;
        };
      }>;
    };

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const nonThoughtImageParts: Array<{ mime: string; b64: string }> = [];
    const anyImageParts: Array<{ mime: string; b64: string }> = [];
    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      const b64 = inline?.data;
      if (b64) {
        const mime =
          part.inlineData?.mimeType ||
          part.inline_data?.mime_type ||
          'image/png';
        anyImageParts.push({ mime, b64 });
        if (part.thought !== true) {
          nonThoughtImageParts.push({ mime, b64 });
        }
      }
    }

    const chosenImage =
      nonThoughtImageParts[nonThoughtImageParts.length - 1] ||
      anyImageParts[anyImageParts.length - 1];
    if (chosenImage) {
      return `data:${chosenImage.mime};base64,${chosenImage.b64}`;
    }

    lastError = new Error(
      `⚠️ 目前無法使用：Google Gemini Flash 生圖失敗（錯誤原因：${modelName} 回應中不包含 IMAGE inlineData）`
    );
  }

  throw (
    lastError ||
    new Error(
      `⚠️ 目前無法使用：Google Gemini Flash 生圖失敗（錯誤原因：${modelName} 無法生成影像）`
    )
  );
}

/**
 * 雙軌隔離生圖呼叫：
 * 1. 若玩家未填寫自備 Key（預設官方模式）：100% 僅透過 `gemini-proxy` Edge Function 轉發（鎖定 Flash Image + 1K），無前端金鑰 fallback！
 * 2. 若玩家有填寫自備 Key (BYOK)：依序使用 `gemini-2.5-flash-image` -> `gemini-3.1-flash-image-preview` (1K，無思考壓制)。
 */
async function callOfficialGoogleImageGenerate(
  prompt: string,
  seed: number,
  timeoutMs = GEMINI_PROXY_TIMEOUT_MS,
  referenceImageBase64?: string,
  isVipFreeReroll = false
): Promise<{ dataUrl: string; modelUsed: string; remainingTickets?: number }> {
  const effectiveTimeoutMs = Math.max(GEMINI_PROXY_TIMEOUT_MS, timeoutMs);
  const seededPrompt = `${prompt} [Variation Seed: ${seed}_${Date.now()}]`;
  if (!hasCustomGeminiApiKey()) {
    return await invokeBackendGeminiProxyImage(
      seededPrompt,
      referenceImageBase64,
      effectiveTimeoutMs,
      isVipFreeReroll
    );
  }

  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) {
    throw new Error(OFFICIAL_CHANNEL_BUSY_MSG);
  }

  const candidates = resolveOfficialImageGenerationCandidates();
  let lastError: Error | null = null;

  for (const candidate of candidates) {
    if (isForbiddenExpensiveModel(candidate.name)) continue;
    const deadKey = `${candidate.name}::${candidate.mode}`;
    if (deadModels.has(deadKey)) continue;

    try {
      const dataUrl = await tryGeminiGenerateImage(
        apiKey,
        candidate.name,
        seededPrompt,
        effectiveTimeoutMs,
        referenceImageBase64
      );

      cachedWorkingImageModel = candidate;
      return { dataUrl, modelUsed: candidate.name };
    } catch (err) {
      const wrapped = wrapGoogleException(err);
      const msgLower = wrapped.message.toLowerCase();
      if (
        msgLower.includes('404') ||
        msgLower.includes('no longer available') ||
        msgLower.includes('not found') ||
        msgLower.includes('not supported') ||
        msgLower.includes('billed users') ||
        msgLower.includes('不包含 image inlinedata')
      ) {
        deadModels.add(deadKey);
      }
      lastError = wrapped;
    }
  }

  throw (
    lastError ||
    new Error(
      '⚠️ 目前無法使用：Google Gemini Flash 生圖模型連線失敗（錯誤原因：無法取得有效的 1K 生圖回應）'
    )
  );
}

/**
 * 將上傳的參考圖片透過 Canvas 高品質處理供 AI 視覺分析與多模態生圖使用：
 * - 長邊至少保留 `1024px`（若原圖本身較小 `w <= maxDim && h <= maxDim` 則保持原尺寸，絕不硬拉大模糊化）
 * - 開啟 `ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';`
 * - 圖片輸出品質 `quality` 設為 `0.92` (`>= 0.9`)，避免前端預先壓糊玩家的參考圖！
 */
export async function compressBase64ForVision(
  base64Image: string,
  maxDim = 1024,
  quality = 0.92
): Promise<string> {
  const safeMaxDim = Math.max(1024, Math.floor(maxDim));
  const safeQuality = Math.max(0.9, Math.min(1, quality));
  let img: HTMLImageElement;
  try {
    img = await loadImageCrossOriginSafe(base64Image);
  } catch {
    throw new Error(
      '⚠️ 目前無法使用：Google Gemini 最高階模型連線失敗（錯誤原因：上傳圖片讀取失敗）'
    );
  }
  const origW = Math.max(1, img.naturalWidth || img.width || 1024);
  const origH = Math.max(1, img.naturalHeight || img.height || 1024);
  // 若原圖長邊本來就 <= safeMaxDim (1024px)，維持 1:1 原尺寸絕不硬拉大模糊化
  const scale =
    origW > safeMaxDim || origH > safeMaxDim
      ? Math.min(1, safeMaxDim / Math.max(origW, origH))
      : 1;
  const w = Math.max(1, Math.round(origW * scale));
  const h = Math.max(1, Math.round(origH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return base64Image;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', safeQuality);
}

/**
 * 自動透明邊界裁切 (Auto-Trim Bounding Box) — 維持 1:1 高畫質無損裁切不降採樣
 */
export function autoTrimCanvas(
  sourceCanvas: HTMLCanvasElement,
  pad = 8
): HTMLCanvasElement {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d');
  if (!ctx || w === 0 || h === 0) return sourceCanvas;

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let hasPixel = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 10) {
        let neighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w || (dx === 0 && dy === 0)) continue;
            if (data[(ny * w + nx) * 4 + 3] > 10) {
              neighbors++;
            }
          }
        }
        if (neighbors >= 2) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          hasPixel = true;
        }
      }
    }
  }

  if (hasPixel && maxX > minX + 16 && maxY > minY + 16) {
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const outCtx = out.getContext('2d')!;
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(sourceCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
    return out;
  }

  return sourceCanvas;
}

/**
 * ============================================================================
 * 【單一主體提取演算法 (Single Main Subject Isolation)】
 * 在去背完成後、執行 Auto-Trim 裁切之前：
 * 1. 透過 8-連通區塊分析 (Connected-Component Labeling / 找島嶼演算法) 掃描所有非透明像素區塊。
 * 2. 若檢測到多個獨立角色區塊（例如左右或上下各有一隻分身），自動計算每個島嶼的像素面積與離畫面中心距離，
 *    只保留「面積最大且最居中」的唯一主角色島嶼（以及緊貼主角周邊 <16px 的微小表情符號如生氣青筋/汗珠），
 *    並將第 2、第 3 隻多餘分身徹底抹除為透明 (alpha = 0)。
 * 3. 針對邊框微微沾黏的分身，執行「水平投影空白與深谷檢測 (Horizontal Projection Gap / Valley Cut)」，
 *    若左右兩側各有獨立大角色峰值且中間存在明顯細谷，自動切開沾黏處並只保留單一主角色。
 * ============================================================================
 */
export function isolateSingleMainSubject(
  data: Uint8ClampedArray,
  isExteriorBg: Uint8Array,
  w: number,
  h: number
): { minX: number; maxX: number; minY: number; maxY: number } {
  const totalPixels = w * h;
  const centerCanvasX = w * 0.5;
  const centerCanvasY = h * 0.5;
  const maxDist = Math.hypot(centerCanvasX, centerCanvasY) || 1;

  interface SubjectIsland {
    id: number;
    pixels: number[];
    area: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    centerX: number;
    centerY: number;
    score: number;
  }

  const runConnectedComponentsPass = (): SubjectIsland | null => {
    const labels = new Int32Array(totalPixels);
    const islands: SubjectIsland[] = [];
    const bfsQueue = new Int32Array(totalPixels);

    for (let p = 0; p < totalPixels; p++) {
      if (labels[p] !== 0 || data[p * 4 + 3] <= 25) continue;

      const islandId = islands.length + 1;
      const pixels: number[] = [];
      let head = 0;
      let tail = 0;
      bfsQueue[tail++] = p;
      labels[p] = islandId;

      let minX = w;
      let maxX = 0;
      let minY = h;
      let maxY = 0;
      let sumX = 0;
      let sumY = 0;

      while (head < tail) {
        const curr = bfsQueue[head++];
        pixels.push(curr);
        const cx = curr % w;
        const cy = (curr - cx) / w;

        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        sumX += cx;
        sumY += cy;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= h) continue;
          const rowOffset = ny * w;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            if (nx < 0 || nx >= w) continue;
            const np = rowOffset + nx;
            if (labels[np] === 0 && data[np * 4 + 3] > 25) {
              labels[np] = islandId;
              bfsQueue[tail++] = np;
            }
          }
        }
      }

      const area = pixels.length;
      const centerX = sumX / area;
      const centerY = sumY / area;
      const distRatio =
        Math.hypot(centerX - centerCanvasX, centerY - centerCanvasY) / maxDist;
      const centralityWeight = Math.max(0.45, 1.25 - distRatio * 0.65);

      islands.push({
        id: islandId,
        pixels,
        area,
        minX,
        maxX,
        minY,
        maxY,
        centerX,
        centerY,
        score: area * centralityWeight,
      });
    }

    if (islands.length === 0) return null;

    let maxArea = 0;
    for (const isl of islands) {
      if (isl.area > maxArea) maxArea = isl.area;
    }

    // 篩選出面積達到最大區塊 12% 以上的主要角色候選島嶼
    const majorIslands = islands.filter((isl) => isl.area >= maxArea * 0.12);
    const candidatePool = majorIslands.length > 0 ? majorIslands : islands;

    let mainIsland = candidatePool[0];
    for (const isl of candidatePool) {
      if (isl.score > mainIsland.score) {
        mainIsland = isl;
      }
    }

    // 抹除所有非主角色的次要分身島嶼
    for (const isl of islands) {
      if (isl.id === mainIsland.id) continue;

      // 若是面積 < 主角 5% 的微小附屬特效（如生氣符號、驚慌汗珠），且距離主角邊界 <= 14px，而且比離其他分身更近，才允許保留
      const isTinyAccessory = isl.area < mainIsland.area * 0.05 && isl.area > 8;
      let keepAccessory = false;
      if (isTinyAccessory) {
        const dxMain = Math.max(
          0,
          mainIsland.minX - isl.maxX,
          isl.minX - mainIsland.maxX
        );
        const dyMain = Math.max(
          0,
          mainIsland.minY - isl.maxY,
          isl.minY - mainIsland.maxY
        );
        const gapToMain = Math.hypot(dxMain, dyMain);

        if (gapToMain <= 14) {
          let closerToOtherClone = false;
          for (const otherMajor of majorIslands) {
            if (otherMajor.id === mainIsland.id) continue;
            const dxOther = Math.max(
              0,
              otherMajor.minX - isl.maxX,
              isl.minX - otherMajor.maxX
            );
            const dyOther = Math.max(
              0,
              otherMajor.minY - isl.maxY,
              isl.minY - otherMajor.maxY
            );
            if (Math.hypot(dxOther, dyOther) <= gapToMain + 4) {
              closerToOtherClone = true;
              break;
            }
          }
          if (!closerToOtherClone) {
            keepAccessory = true;
          }
        }
      }

      if (!keepAccessory) {
        for (const p of isl.pixels) {
          data[p * 4 + 3] = 0;
          isExteriorBg[p] = 1;
        }
      } else {
        if (isl.minX < mainIsland.minX) mainIsland.minX = isl.minX;
        if (isl.maxX > mainIsland.maxX) mainIsland.maxX = isl.maxX;
        if (isl.minY < mainIsland.minY) mainIsland.minY = isl.minY;
        if (isl.maxY > mainIsland.maxY) mainIsland.maxY = isl.maxY;
      }
    }

    return mainIsland;
  };

  let winner = runConnectedComponentsPass();
  if (!winner) {
    return { minX: 0, maxX: w - 1, minY: 0, maxY: h - 1 };
  }

  // 步驟 2：水平投影深谷檢測 (Horizontal Projection Valley Cut)
  // 防範 2~3 隻分身的粗外框剛好微微碰到（沾黏成同一個島嶼），執行最多 2 次水平深谷檢測與切割
  for (let pass = 0; pass < 2; pass++) {
    const bMinX = winner.minX;
    const bMaxX = winner.maxX;
    const bMinY = winner.minY;
    const bMaxY = winner.maxY;
    const bw = bMaxX - bMinX + 1;
    const bh = bMaxY - bMinY + 1;

    if (bw < 48 || bh < 48) break;

    const colCount = new Int32Array(w);
    let totalOpaque = 0;
    for (let y = bMinY; y <= bMaxY; y++) {
      const rowOffset = y * w;
      for (let x = bMinX; x <= bMaxX; x++) {
        if (data[(rowOffset + x) * 4 + 3] > 25) {
          colCount[x]++;
          totalOpaque++;
        }
      }
    }

    // 對水平投影做微幅平滑，避免單一像素雜訊干擾
    const smoothCol = new Float32Array(w);
    for (let x = bMinX; x <= bMaxX; x++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -2; k <= 2; k++) {
        const nx = x + k;
        if (nx >= bMinX && nx <= bMaxX) {
          sum += colCount[nx];
          cnt++;
        }
      }
      smoothCol[x] = sum / (cnt || 1);
    }

    const searchStart = Math.floor(bMinX + bw * 0.2);
    const searchEnd = Math.ceil(bMaxX - bw * 0.2);
    const peakMargin = Math.max(12, Math.floor(bw * 0.1));

    let bestSplitX = -1;
    let bestValleyRatio = 1;

    for (let x = searchStart; x <= searchEnd; x++) {
      let leftPeak = 0;
      for (let lx = bMinX; lx <= x - peakMargin; lx++) {
        if (smoothCol[lx] > leftPeak) leftPeak = smoothCol[lx];
      }
      let rightPeak = 0;
      for (let rx = x + peakMargin; rx <= bMaxX; rx++) {
        if (smoothCol[rx] > rightPeak) rightPeak = smoothCol[rx];
      }

      const minPeak = Math.min(leftPeak, rightPeak);
      if (minPeak < bh * 0.26) continue;

      const valleyRatio = smoothCol[x] / minPeak;
      // 若整體寬高比異常偏寬 (bw > bh * 1.08)，放寬深谷切割門檻至 0.36；一般情況為 0.22
      const threshold = bw > bh * 1.08 ? 0.36 : 0.22;

      if (valleyRatio < threshold && valleyRatio < bestValleyRatio) {
        bestValleyRatio = valleyRatio;
        bestSplitX = x;
      }
    }

    if (bestSplitX === -1) break;

    let leftArea = 0;
    let leftSumX = 0;
    let leftSumY = 0;
    let rightArea = 0;
    let rightSumX = 0;
    let rightSumY = 0;

    for (let y = bMinY; y <= bMaxY; y++) {
      const rowOffset = y * w;
      for (let x = bMinX; x <= bMaxX; x++) {
        if (data[(rowOffset + x) * 4 + 3] > 25) {
          if (x < bestSplitX) {
            leftArea++;
            leftSumX += x;
            leftSumY += y;
          } else if (x > bestSplitX) {
            rightArea++;
            rightSumX += x;
            rightSumY += y;
          }
        }
      }
    }

    // 確認左右兩側都具有獨立角色規模（各佔總面積 >= 16%）
    if (leftArea < totalOpaque * 0.16 || rightArea < totalOpaque * 0.16) {
      break;
    }

    const leftCx = leftSumX / leftArea;
    const leftCy = leftSumY / leftArea;
    const rightCx = rightSumX / rightArea;
    const rightCy = rightSumY / rightArea;

    const leftDistRatio =
      Math.hypot(leftCx - centerCanvasX, leftCy - centerCanvasY) / maxDist;
    const rightDistRatio =
      Math.hypot(rightCx - centerCanvasX, rightCy - centerCanvasY) / maxDist;

    const leftScore = leftArea * Math.max(0.45, 1.25 - leftDistRatio * 0.65);
    const rightScore = rightArea * Math.max(0.45, 1.25 - rightDistRatio * 0.65);

    const keepLeft = leftScore >= rightScore;

    for (let y = bMinY; y <= bMaxY; y++) {
      const rowOffset = y * w;
      if (keepLeft) {
        for (let x = Math.max(bMinX, bestSplitX - 1); x <= bMaxX; x++) {
          const p = rowOffset + x;
          data[p * 4 + 3] = 0;
          isExteriorBg[p] = 1;
        }
      } else {
        for (let x = bMinX; x <= Math.min(bMaxX, bestSplitX + 1); x++) {
          const p = rowOffset + x;
          data[p * 4 + 3] = 0;
          isExteriorBg[p] = 1;
        }
      }
    }

    const updatedWinner = runConnectedComponentsPass();
    if (!updatedWinner) break;
    winner = updatedWinner;
  }

  return {
    minX: winner.minX,
    maxX: winner.maxX,
    minY: winner.minY,
    maxY: winner.maxY,
  };
}

/**
 * ============================================================================
 * 【步驟 B：安全細框線清除演算法 (Safe Thin Border Frame Stripping)】
 * 僅清除距離畫布最外緣 3.5% 以內、且從左到右（或從上到下）85% 以上都是筆直連續同色細線、
 * 且細線兩側皆為背景/透明像素的獨立殘留方框細線本身（厚度 <= 8px）。
 * 絕對禁止將細線以下或以上的角色身體部位（腿部、鞋子、裙擺、尾巴、龍角、耳朵）整片水平或垂直裁切抹除！
 * ============================================================================
 */
function stripRectangularBorderFrames(
  data: Uint8ClampedArray,
  isExteriorBg: Uint8Array,
  w: number,
  h: number,
  isChromaGreen: boolean,
  isChromaMagenta: boolean,
  isChromaBlue = false
): boolean {
  let strippedAny = false;

  const isBgOrTransparent = (x: number, y: number): boolean => {
    if (x < 0 || x >= w || y < 0 || y >= h) return true;
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 40) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    if (isChromaGreen && g > 100 && g - r > 24 && g - b > 22) return true;
    if (isChromaMagenta && r > 100 && b > 100 && Math.min(r, b) - g > 24) {
      return true;
    }
    if (isChromaBlue && b > 105 && b - r > 28 && b - g > 24) {
      return true;
    }
    return false;
  };

  const isDarkBorderPixel = (x: number, y: number): boolean => {
    if (x < 0 || x >= w || y < 0 || y >= h) return false;
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 40) return false;
    if (isBgOrTransparent(x, y)) return false;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r < 140 && g < 130 && b < 130;
  };

  const clearPixel = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    data[p * 4 + 3] = 0;
    isExteriorBg[p] = 1;
  };

  // 只掃描距離畫布最外緣 3.5%（最多 16px）以內的純直線邊框，絕不深入角色下半身或頭頂！
  const edgeMarginX = Math.min(16, Math.max(4, Math.floor(w * 0.035)));
  const edgeMarginY = Math.min(16, Math.max(4, Math.floor(h * 0.035)));

  // 垂直細框線：只清除「位於左右最外緣 3.5% 內、筆直佔比 >= 80%、且左右兩側 6px 內皆為背景」的細線像素本身
  for (let x = 0; x < w; x++) {
    if (x > edgeMarginX && x < w - 1 - edgeMarginX) continue;
    let isolatedDarkRows = 0;
    for (let y = 0; y < h; y++) {
      if (!isDarkBorderPixel(x, y)) continue;
      let leftClear = false;
      let rightClear = false;
      for (let k = 1; k <= 6; k++) {
        if (isBgOrTransparent(x - k, y)) leftClear = true;
        if (isBgOrTransparent(x + k, y)) rightClear = true;
      }
      if (leftClear && rightClear) {
        isolatedDarkRows++;
      }
    }
    if (isolatedDarkRows >= h * 0.8) {
      strippedAny = true;
      for (let y = 0; y < h; y++) {
        let leftClear = false;
        let rightClear = false;
        for (let k = 1; k <= 6; k++) {
          if (isBgOrTransparent(x - k, y)) leftClear = true;
          if (isBgOrTransparent(x + k, y)) rightClear = true;
        }
        if (leftClear && rightClear && isDarkBorderPixel(x, y)) {
          clearPixel(x, y);
        }
      }
    }
  }

  // 水平細框線：只清除「位於上下最外緣 3.5% 內、筆直佔比 >= 80%、且上下兩側 6px 內皆為背景」的細線像素本身
  for (let y = 0; y < h; y++) {
    if (y > edgeMarginY && y < h - 1 - edgeMarginY) continue;
    let isolatedDarkCols = 0;
    for (let x = 0; x < w; x++) {
      if (!isDarkBorderPixel(x, y)) continue;
      let topClear = false;
      let botClear = false;
      for (let k = 1; k <= 6; k++) {
        if (isBgOrTransparent(x, y - k)) topClear = true;
        if (isBgOrTransparent(x, y + k)) botClear = true;
      }
      if (topClear && botClear) {
        isolatedDarkCols++;
      }
    }
    if (isolatedDarkCols >= w * 0.8) {
      strippedAny = true;
      for (let x = 0; x < w; x++) {
        let topClear = false;
        let botClear = false;
        for (let k = 1; k <= 6; k++) {
          if (isBgOrTransparent(x, y - k)) topClear = true;
          if (isBgOrTransparent(x, y + k)) botClear = true;
        }
        if (topClear && botClear && isDarkBorderPixel(x, y)) {
          clearPixel(x, y);
        }
      }
    }
  }

  return strippedAny;
}

/**
 * RGB (0..255) 轉 HSV (h: 0..360, s: 0..1, v: 0..1)
 * 用於全局色相檢測（HSL / HSV Chroma Key）與邊緣溢色（Despill）分析
 */
function rgbToHsv(
  r: number,
  g: number,
  b: number
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 1e-5) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

/**
 * 針對所有「鄰近透明像素 1~3px 內」的邊緣像素進行【邊緣消溢色（Color Despill）與平滑羽化（Soft Alpha Ramp）】：
 * - 若邊緣像素帶有洋紅／粉紫偏色（R 與 B 明顯高於 G）或綠幕／藍幕偏色，
 *   依其接近背景色的程度按比例將 Alpha 設為漸層半透明（Soft Alpha Ramp），
 *   並將殘留的洋紅／綠幕色素去飽和化（Desaturate 為自然深色線稿 #2B1B17 或無偏色亮部），徹底消除角色與法杖外圍的粉紅毛邊！
 */
function applyMultiRingChromaDespillAndFeather(
  data: Uint8ClampedArray,
  isExteriorBg: Uint8Array,
  w: number,
  h: number,
  isChromaGreen: boolean,
  isChromaMagenta: boolean,
  isChromaBlue: boolean
): void {
  const totalPixels = w * h;
  const distToBg = new Uint8Array(totalPixels);
  const bgNeighborCounts = new Uint8Array(totalPixels);

  // 先同步所有 alpha === 0 的像素至 isExteriorBg
  for (let p = 0; p < totalPixels; p++) {
    if (data[p * 4 + 3] === 0) {
      isExteriorBg[p] = 1;
    }
  }

  // Pass 1: 找出距離透明背景 1px 的邊緣像素
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (isExteriorBg[p] || data[p * 4 + 3] === 0) continue;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const np = (y + dy) * w + (x + dx);
          if (isExteriorBg[np] || data[np * 4 + 3] === 0) {
            count++;
          }
        }
      }
      if (count > 0) {
        distToBg[p] = 1;
        bgNeighborCounts[p] = count;
      }
    }
  }

  // Pass 2 & Pass 3: 找出距離透明背景 2px 與 3px 的次外圍邊緣像素
  for (let ring = 2; ring <= 3; ring++) {
    const prevRing = ring - 1;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (isExteriorBg[p] || data[p * 4 + 3] === 0 || distToBg[p] !== 0) {
          continue;
        }
        let touchesPrev = false;
        for (let dy = -1; dy <= 1 && !touchesPrev; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const np = (y + dy) * w + (x + dx);
            if (distToBg[np] === prevRing) {
              touchesPrev = true;
              break;
            }
          }
        }
        if (touchesPrev) {
          distToBg[p] = ring;
        }
      }
    }
  }

  // 對 dist = 1..3px 的邊緣像素執行 Color Despill 與 Soft Alpha Ramp
  for (let p = 0; p < totalPixels; p++) {
    const d = distToBg[p];
    if (d === 0) continue;

    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a === 0) continue;

    const bgNeighbors = bgNeighborCounts[p];

    // 1. 檢測洋紅／粉紫毛邊溢色（Magenta / Pink-Purple Halo：R 與 B 明顯高於 G）
    const minRB = Math.min(r, b);
    const avgRB = (r + b) * 0.5;
    const magentaDominance = minRB - g;
    const purpleSpill = r > g + 10 && b > g + 8 ? avgRB - g : 0;
    const effectiveMagentaSpill = Math.max(magentaDominance, purpleSpill * 0.85);

    if (
      (isChromaMagenta || effectiveMagentaSpill > 16) &&
      r > g + 10 &&
      b > g + 8 &&
      effectiveMagentaSpill > 10
    ) {
      // 若在 1~2px 最外緣且仍屬於重度洋紅抗鋸齒殘邊，直接完全透明化
      if (
        d <= 2 &&
        (magentaDominance > 50 ||
          (r > 140 && b > 120 && g < 115 && magentaDominance > 34))
      ) {
        data[idx + 3] = 0;
        isExteriorBg[p] = 1;
        continue;
      }

      // 計算接近洋紅背景色的程度 (0..1)
      const closeness = Math.min(
        1,
        Math.max(0, (effectiveMagentaSpill - 8) / 110)
      );

      // Soft Alpha Ramp：依距離 (1~3px) 與洋紅偏色程度設為漸層半透明
      const ringAlphaFactor =
        d === 1
          ? (1 - closeness * 0.86) *
            (bgNeighbors >= 5 ? 0.54 : bgNeighbors >= 3 ? 0.72 : 0.86)
          : d === 2
          ? 1 - closeness * 0.62
          : 1 - closeness * 0.35;

      const nextAlpha = Math.round(
        a * Math.max(0, Math.min(1, ringAlphaFactor))
      );
      if (nextAlpha < 16) {
        data[idx + 3] = 0;
        isExteriorBg[p] = 1;
        continue;
      }
      data[idx + 3] = nextAlpha;

      // Color Despill 去飽和化：
      // G 通道在 #FF00FF 背景下為 0，能最真實反映前景原本的明度！
      const despillStrength = Math.min(
        1,
        closeness * 1.35 + (d === 1 ? 0.45 : d === 2 ? 0.3 : 0.18)
      );

      if (g < 130) {
        // 深色外框線 (#2B1B17) 區域：去飽和化為自然深色線稿，徹底消除紫紅邊
        const targetR = Math.min(g + 10, 46);
        const targetG = Math.min(g, 30);
        const targetB = Math.min(g, 26);
        data[idx] = Math.round(r * (1 - despillStrength) + targetR * despillStrength);
        data[idx + 1] = Math.round(
          g * (1 - despillStrength) + targetG * despillStrength
        );
        data[idx + 2] = Math.round(
          b * (1 - despillStrength) + targetB * despillStrength
        );
      } else {
        // 亮部（如白髮、銀色法杖、淺色衣袖）邊緣：將過高的 R 與 B 壓回 G 的中性明度
        data[idx] = Math.round(r * (1 - despillStrength) + g * despillStrength);
        data[idx + 2] = Math.round(
          b * (1 - despillStrength) + g * despillStrength
        );
      }
      continue;
    }

    // 2. 檢測綠幕毛邊溢色（Green Halo：G 明顯高於 R 與 B）
    const maxRB = Math.max(r, b);
    const greenSpill = g - maxRB;
    if (
      (isChromaGreen || (g > 135 && greenSpill > 28)) &&
      greenSpill > 10
    ) {
      if (d <= 2 && greenSpill > 54 && r < 115 && b < 115) {
        data[idx + 3] = 0;
        isExteriorBg[p] = 1;
        continue;
      }

      const closeness = Math.min(1, Math.max(0, (greenSpill - 8) / 110));
      const ringAlphaFactor =
        d === 1
          ? (1 - closeness * 0.85) *
            (bgNeighbors >= 5 ? 0.55 : bgNeighbors >= 3 ? 0.74 : 0.88)
          : d === 2
          ? 1 - closeness * 0.6
          : 1 - closeness * 0.32;

      const nextAlpha = Math.round(
        a * Math.max(0, Math.min(1, ringAlphaFactor))
      );
      if (nextAlpha < 16) {
        data[idx + 3] = 0;
        isExteriorBg[p] = 1;
        continue;
      }
      data[idx + 3] = nextAlpha;

      const despillStrength = Math.min(
        1,
        closeness * 1.3 + (d === 1 ? 0.42 : d === 2 ? 0.28 : 0.15)
      );
      const neutralRB = Math.round((r + b) * 0.5);
      if (maxRB < 120) {
        const targetR = Math.min(r, 45);
        const targetG = Math.min(neutralRB, 29);
        const targetB = Math.min(b, 25);
        data[idx] = Math.round(r * (1 - despillStrength) + targetR * despillStrength);
        data[idx + 1] = Math.round(
          g * (1 - despillStrength) + targetG * despillStrength
        );
        data[idx + 2] = Math.round(
          b * (1 - despillStrength) + targetB * despillStrength
        );
      } else {
        data[idx + 1] = Math.round(
          g * (1 - despillStrength) + neutralRB * despillStrength
        );
      }
      continue;
    }

    // 3. 檢測藍幕毛邊溢色（Blue Halo：B 明顯高於 R 與 G）
    const maxRG = Math.max(r, g);
    const blueSpill = b - maxRG;
    if (isChromaBlue && blueSpill > 12) {
      const closeness = Math.min(1, Math.max(0, (blueSpill - 10) / 110));
      const ringAlphaFactor =
        d === 1
          ? (1 - closeness * 0.82) *
            (bgNeighbors >= 5 ? 0.56 : bgNeighbors >= 3 ? 0.75 : 0.88)
          : d === 2
          ? 1 - closeness * 0.55
          : 1 - closeness * 0.3;
      const nextAlpha = Math.round(
        a * Math.max(0, Math.min(1, ringAlphaFactor))
      );
      if (nextAlpha < 16) {
        data[idx + 3] = 0;
        isExteriorBg[p] = 1;
        continue;
      }
      data[idx + 3] = nextAlpha;
      const neutralRG = Math.round((r + g) * 0.5);
      data[idx + 2] = Math.round(b * 0.3 + neutralRG * 0.7);
      continue;
    }

    // 4. 一般非溢色之最外圍 1px 邊界：深色外框線 (#2B1B17) 維持高銳利不模糊，僅在轉角毛邊處極輕微平滑
    if (d === 1 && bgNeighbors > 0) {
      const isCrispDarkOutline = r < 95 && g < 85 && b < 85;
      const gentleFeather = isCrispDarkOutline
        ? bgNeighbors >= 6
          ? 0.9
          : 0.98
        : bgNeighbors >= 5
        ? 0.78
        : bgNeighbors >= 3
        ? 0.9
        : 0.96;
      data[idx + 3] = Math.round(a * gentleFeather);
    }
  }
}

/**
 * ============================================================================
 * 【四、升級版 Chroma Key 去背引擎（Global HSL/HSV Chroma Key + Interior Hole Punching + 1~3px Despill）】
 * 1. 解決「腋下／手臂／法杖封閉死角」去背失敗問題：
 *    - 結合外圍邊界 Flood-Fill BFS 與【全局色相檢測（HSL / HSV Chroma Key + RGB 色差）】！
 *    - 只要像素屬於高飽和洋紅背景色系（例如 R > 180, B > 150, G < 100 且 R - G > 100, B - G > 80）
 *      或高飽和綠幕／藍幕背景色系，即使被手臂、法杖或頭髮包圍在封閉死角內，也會 100% 穿透將其 Alpha 設為 0，
 *      並以該內孔作為種子向內孔邊緣擴張清除！
 * 2. 消除邊緣粉紫毛邊（1~3px Alpha Feathering + Color Despill 消溢色）：
 *    - 對所有鄰近透明像素 1~3px 內的邊緣像素執行 Soft Alpha Ramp 與去飽和化，徹底消除粉紫／綠幕抗鋸齒毛邊！
 * 3. 支援已去背過的舊圖重新執行深度去背（自動清除過去殘留在腋下與法杖間的粉紅色塊）！
 * ============================================================================
 */
export async function removeChromaKeyAndBackground(
  imageSrc: string,
  options?: { skipMainSubjectIsolation?: boolean }
): Promise<string> {
  const img = await loadImageCrossOriginSafe(imageSrc);
  const canvas = document.createElement('canvas');
  const w = (canvas.width = img.naturalWidth || img.width || 1024);
  const h = (canvas.height = img.naturalHeight || img.height || 1024);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const origData = new Uint8ClampedArray(data);

      // 【防掏空保護機制】：檢查圖片四個角落是否已經是透明像素 (Alpha < 20)
      // 當四個角落皆為透明像素時，代表圖片本來就去過背了！
      // 此時自動去背只允許清除高飽和純洋紅 (#FF00FF) 或純綠幕 (#00FF00) 殘留色塊與極外圍純洋紅/綠毛邊，
      // 絕對禁止將角色內部的紫藍色頭髮、淺紫衣服、紫羅蘭眼眸或膚色誤判為背景色而整片挖空！
      const fourCorners: Array<[number, number]> = [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
      ];
      const areAllFourCornersTransparent = fourCorners.every(
        ([cx, cy]) => data[(cy * w + cx) * 4 + 3] < 20
      );

      if (areAllFourCornersTransparent) {
        const isStrictPureChromaHolePixel = (idx: number): boolean => {
          const a = data[idx + 3];
          if (a < 20) return false;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          // 僅限高飽和純洋紅 (#FF00FF)：G 必須極低 (<= 62)，R 與 B 皆極高且差距小，嚴格排除紫藍色與淺紫衣服
          if (
            r >= 205 &&
            b >= 190 &&
            g <= 62 &&
            r - g >= 145 &&
            b - g >= 135 &&
            Math.abs(r - b) <= 42
          ) {
            return true;
          }
          // 僅限高飽和純綠幕 (#00FF00)：R 與 B 必須極低 (<= 62)，G 極高
          if (
            g >= 205 &&
            r <= 62 &&
            b <= 62 &&
            g - r >= 145 &&
            g - b >= 145
          ) {
            return true;
          }
          return false;
        };

        const isStrictChromaHoleNeighbor = (idx: number): boolean => {
          const a = data[idx + 3];
          if (a < 20) return false;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (r < 90 && g < 80 && b < 80) return false;
          // 純洋紅內孔邊緣
          if (
            r >= 182 &&
            b >= 168 &&
            g <= 75 &&
            r - g >= 115 &&
            b - g >= 105 &&
            Math.abs(r - b) <= 45
          ) {
            return true;
          }
          // 純綠幕內孔邊緣
          if (
            g >= 182 &&
            r <= 75 &&
            b <= 75 &&
            g - r >= 115 &&
            g - b >= 115
          ) {
            return true;
          }
          return false;
        };

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        for (let p = 0; p < w * h; p++) {
          const idx = p * 4;
          if (isStrictPureChromaHolePixel(idx)) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        }

        while (head < tail) {
          const p = queue[head++];
          const idx = p * 4;
          data[idx + 3] = 0;

          const x = p % w;
          const y = (p - x) / w;
          const tryPush = (np: number) => {
            if (!visited[np] && isStrictChromaHoleNeighbor(np * 4)) {
              visited[np] = 1;
              queue[tail++] = np;
            }
          };
          if (x > 0) tryPush(p - 1);
          if (x < w - 1) tryPush(p + 1);
          if (y > 0) tryPush(p - w);
          if (y < h - 1) tryPush(p + w);
        }

        // 僅針對緊鄰透明背景 1px 的純螢光洋紅/純螢光綠溢色毛邊進行輕量消色，絕不侵蝕角色原本色彩
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            const idx = p * 4;
            const a = data[idx + 3];
            if (a < 20) continue;
            let touchesTransparent = false;
            if (
              data[(p - 1) * 4 + 3] < 20 ||
              data[(p + 1) * 4 + 3] < 20 ||
              data[(p - w) * 4 + 3] < 20 ||
              data[(p + w) * 4 + 3] < 20
            ) {
              touchesTransparent = true;
            }
            if (!touchesTransparent) continue;

            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            // 純螢光洋紅毛邊消色
            if (
              r >= 175 &&
              b >= 160 &&
              g <= 78 &&
              r - g >= 105 &&
              b - g >= 95 &&
              Math.abs(r - b) <= 44
            ) {
              data[idx] = Math.min(r, g + 25);
              data[idx + 2] = Math.min(b, g + 25);
              data[idx + 3] = Math.round(a * 0.55);
            } else if (
              g >= 175 &&
              r <= 78 &&
              b <= 78 &&
              g - r >= 105 &&
              g - b >= 105
            ) {
              // 純螢光綠幕毛邊消色
              const rbAvg = Math.round((r + b) * 0.5);
              data[idx + 1] = Math.min(g, rbAvg + 25);
              data[idx + 3] = Math.round(a * 0.55);
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        return canvas.toDataURL('image/png');
      }

      const cornerCoords: Array<[number, number]> = [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
        [Math.min(16, w - 1), Math.min(16, h - 1)],
        [Math.max(0, w - 17), Math.min(16, h - 1)],
        [Math.min(16, w - 1), Math.max(0, h - 17)],
        [Math.max(0, w - 17), Math.max(0, h - 17)],
      ];

      let transparentSamples = 0;
      for (const [sx, sy] of cornerCoords) {
        if (data[(sy * w + sx) * 4 + 3] < 50) transparentSamples++;
      }

      const bgSamples = cornerCoords
        .filter(([sx, sy]) => data[(sy * w + sx) * 4 + 3] >= 50)
        .map(([sx, sy]) => {
          const idx = (sy * w + sx) * 4;
          return [data[idx], data[idx + 1], data[idx + 2]] as [
            number,
            number,
            number
          ];
        });

      // 從四條邊界與全圖高飽和色塊統計背板色系（#FF00FF 洋紅幕、#00FF00 綠幕、#0000FF 藍幕）
      let edgeGreenCount = 0;
      let edgeMagentaCount = 0;
      let edgeBlueCount = 0;
      let edgeTotalCount = 0;

      const sampleEdgePixel = (x: number, y: number) => {
        const idx = (y * w + x) * 4;
        if (data[idx + 3] < 50) return;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        edgeTotalCount++;
        if (g > 105 && g - r > 28 && g - b > 26) edgeGreenCount++;
        else if (r > 135 && b > 125 && Math.min(r, b) - g > 48)
          edgeMagentaCount++;
        else if (b > 110 && b - r > 30 && b - g > 26) edgeBlueCount++;
      };

      for (let x = 0; x < w; x += 2) {
        sampleEdgePixel(x, 0);
        sampleEdgePixel(x, h - 1);
      }
      for (let y = 0; y < h; y += 2) {
        sampleEdgePixel(0, y);
        sampleEdgePixel(w - 1, y);
      }

      let interiorMagentaSeeds = 0;
      let interiorGreenSeeds = 0;
      for (let p = 0; p < w * h; p += 4) {
        const idx = p * 4;
        if (data[idx + 3] < 80) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (
          r >= 195 &&
          b >= 180 &&
          g <= 75 &&
          r - g >= 125 &&
          b - g >= 115 &&
          Math.abs(r - b) <= 45
        ) {
          interiorMagentaSeeds++;
        } else if (g >= 195 && r <= 75 && b <= 75 && g - r >= 125 && g - b >= 120) {
          interiorGreenSeeds++;
        }
      }

      const greenCornerCount = bgSamples.filter(
        ([r, g, b]) => g > 105 && g - r > 28 && g - b > 26
      ).length;
      const magentaCornerCount = bgSamples.filter(
        ([r, g, b]) => r > 135 && b > 125 && Math.min(r, b) - g > 48
      ).length;
      const blueCornerCount = bgSamples.filter(
        ([r, g, b]) => b > 110 && b - r > 30 && b - g > 26
      ).length;

      const isChromaMagenta =
        magentaCornerCount >= 2 ||
        edgeMagentaCount >
          Math.max(edgeGreenCount, edgeBlueCount, edgeTotalCount * 0.18) ||
        interiorMagentaSeeds >= 6;
      const isChromaBlue =
        !isChromaMagenta &&
        (blueCornerCount >= 2 ||
          edgeBlueCount > Math.max(edgeGreenCount, edgeTotalCount * 0.18));
      const isChromaGreen =
        !isChromaMagenta &&
        !isChromaBlue &&
        (greenCornerCount >= 2 ||
          edgeGreenCount > Math.max(1, edgeTotalCount * 0.15) ||
          interiorGreenSeeds >= 8);

      const isExteriorBg = new Uint8Array(w * h);
      for (let p = 0; p < w * h; p++) {
        if (data[p * 4 + 3] <= 25) {
          isExteriorBg[p] = 1;
        }
      }

      // 先在外圍邊界 BFS 前執行第 1 輪「最外緣 3.5% 直線邊框剝離」
      stripRectangularBorderFrames(
        data,
        isExteriorBg,
        w,
        h,
        isChromaGreen || transparentSamples >= 4,
        isChromaMagenta || transparentSamples >= 4,
        isChromaBlue || transparentSamples >= 4
      );

      /**
       * 【全局色相檢測（Global HSL / HSV Chroma Key + Interior Hole Punching）】
       * 判斷像素是否屬於高飽和背景色系（特別是封閉在腋下、手臂、法杖、髮絲死角內的 #FF00FF 洋紅幕或 #00FF00 綠幕）：
       */
      const isGlobalHighSatChromaSeed = (idx: number): boolean => {
        const a = data[idx + 3];
        if (a < 25) return false;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // 1. 高飽和純洋紅背景色系 (#FF00FF)，嚴格排除紫藍色與淺紫衣服
        if (
          r >= 195 &&
          b >= 175 &&
          g <= 78 &&
          r - g >= 120 &&
          b - g >= 105 &&
          Math.abs(r - b) <= 48
        ) {
          return true;
        }
        if (
          isChromaMagenta &&
          r >= 175 &&
          b >= 155 &&
          g <= 90 &&
          r - g >= 95 &&
          b - g >= 85 &&
          Math.abs(r - b) <= 50
        ) {
          const hsv = rgbToHsv(r, g, b);
          if (hsv.h >= 286 && hsv.h <= 325 && hsv.s >= 0.58 && hsv.v >= 0.62) {
            return true;
          }
        }

        // 2. 高飽和純綠幕背景色系 (#00FF00)：
        if (
          isChromaGreen &&
          g > 175 &&
          r < 105 &&
          b < 105 &&
          g - r > 95 &&
          g - b > 88
        ) {
          const hsv = rgbToHsv(r, g, b);
          if (hsv.h >= 94 && hsv.h <= 150 && hsv.s >= 0.55 && hsv.v >= 0.55) {
            return true;
          }
        }

        // 3. 高飽和純藍幕背景色系 (#0000FF)：
        if (
          isChromaBlue &&
          b > 180 &&
          r < 95 &&
          g < 95 &&
          b - r > 100 &&
          b - g > 95
        ) {
          return true;
        }

        return false;
      };

      // 判斷是否為背景色像素（供外圍邊界與內孔種子 BFS 漫水填充擴張至深色外框線 #2B1B17 為止）
      const isBgPixel = (idx: number, parentIdx: number): boolean => {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        if (a < 25) return true;

        // 角色最外圈深色封閉外框線 (#2B1B17)：強制阻斷 BFS，絕不穿透進入深色線稿內部！
        if (r < 90 && g < 80 && b < 80) return false;

        if (isGlobalHighSatChromaSeed(idx)) return true;

        if (isChromaMagenta) {
          if (g > 140 || b - r > 35) return false;
          if (
            r > 135 &&
            b > 120 &&
            g < 105 &&
            Math.min(r, b) - g > 45 &&
            Math.abs(r - b) <= 55
          ) {
            return true;
          }
          for (const [br, bg, bb] of bgSamples) {
            const distSq = (r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2;
            if (distSq < 2800 && Math.min(r, b) > g + 35) return true;
          }
          return false;
        }

        if (isChromaGreen) {
          if (r > 170 && g - r <= 18) return false;
          if (g > 95 && g - r > 26 && g - b > 24) return true;
          for (const [br, bg, bb] of bgSamples) {
            const distSq = (r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2;
            if (distSq < 3400 && g > r + 18 && g > b + 16) return true;
          }
          return false;
        }

        if (isChromaBlue) {
          if (r > 170 && b - r <= 18) return false;
          if (b > 100 && b - r > 28 && b - g > 24) return true;
          for (const [br, bg, bb] of bgSamples) {
            const distSq = (r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2;
            if (distSq < 3400 && b > r + 18 && b > g + 16) return true;
          }
          return false;
        }

        if (transparentSamples >= 4) {
          return false;
        }

        if (parentIdx >= 0) {
          const pr = origData[parentIdx];
          const pg = origData[parentIdx + 1];
          const pb = origData[parentIdx + 2];
          const stepDistSq = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
          if (stepDistSq > 240) return false;
        }
        for (const [br, bg, bb] of bgSamples) {
          const distSq = (r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2;
          if (distSq < 750) return true;
        }
        return false;
      };

      const runChromaAndEdgeFloodFillBFS = () => {
        const visited = new Uint8Array(w * h);
        const bfsQueue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueueIfUnvisited = (p: number) => {
          if (p >= 0 && p < w * h && !visited[p]) {
            visited[p] = 1;
            bfsQueue[tail++] = p;
          }
        };

        // 1. 若外圍尚未去背，從畫布最外圍的四條邊界植入 BFS 起點種子
        if (transparentSamples < 4) {
          for (let x = 0; x < w; x++) {
            enqueueIfUnvisited(x);
            enqueueIfUnvisited((h - 1) * w + x);
          }
          for (let y = 0; y < h; y++) {
            enqueueIfUnvisited(y * w);
            enqueueIfUnvisited(y * w + (w - 1));
          }
          for (const [sx, sy] of cornerCoords) {
            enqueueIfUnvisited(sy * w + sx);
          }
        }

        // 2. 全局色相檢測（Global Chroma Key + Interior Hole Punching）
        for (let p = 0; p < w * h; p++) {
          const idx = p * 4;
          if (isGlobalHighSatChromaSeed(idx)) {
            data[idx + 3] = 0;
            isExteriorBg[p] = 1;
            enqueueIfUnvisited(p);
          } else if (isExteriorBg[p] && transparentSamples < 4) {
            enqueueIfUnvisited(p);
          }
        }

        // 3. 標準 FIFO Queue 廣度優先漫水填充 (BFS)
        const expandNeighbor = (np: number, parentIdx: number) => {
          if (visited[np]) return;
          const nIdx = np * 4;
          if (isBgPixel(nIdx, parentIdx)) {
            visited[np] = 1;
            bfsQueue[tail++] = np;
          }
        };

        while (head < tail) {
          const p = bfsQueue[head++];
          const idx = p * 4;
          if (!isExteriorBg[p] && !isBgPixel(idx, -1)) {
            continue;
          }

          data[idx + 3] = 0;
          isExteriorBg[p] = 1;

          const x = p % w;
          const y = (p - x) / w;

          if (x > 0) expandNeighbor(p - 1, idx);
          if (x < w - 1) expandNeighbor(p + 1, idx);
          if (y > 0) expandNeighbor(p - w, idx);
          if (y < h - 1) expandNeighbor(p + w, idx);
        }
      };

      // 第 1 次執行 Global Chroma Key 內孔穿透 + BFS 去背
      runChromaAndEdgeFloodFillBFS();

      // 若最外緣 3.5% 處有殘留的細框線被剝離，再次執行一次
      for (let pass = 0; pass < 2; pass++) {
        const strippedAfterFlood = stripRectangularBorderFrames(
          data,
          isExteriorBg,
          w,
          h,
          isChromaGreen || transparentSamples >= 4,
          isChromaMagenta || transparentSamples >= 4,
          isChromaBlue || transparentSamples >= 4
        );
        if (!strippedAfterFlood) break;
        runChromaAndEdgeFloodFillBFS();
      }

      // 執行【單一主體提取演算法 (Single Main Subject Isolation)】：抹除多餘分身與斷開的邊框碎塊
      // 原圖直出模式略過此步驟，保留雙人/寵物合照與懸浮配件 (P2-8 FIX)
      if (!options?.skipMainSubjectIsolation) {
        isolateSingleMainSubject(data, isExteriorBg, w, h);
      }

      // 執行【1~3px 邊緣消溢色（Color Despill）與平滑羽化（Soft Alpha Ramp）】，徹底消除粉紫毛邊！
      applyMultiRingChromaDespillAndFeather(
        data,
        isExteriorBg,
        w,
        h,
        isChromaGreen,
        isChromaMagenta,
        isChromaBlue
      );

      ctx.putImageData(imgData, 0, 0);
      const trimmedCanvas = autoTrimCanvas(canvas, 8);
      return trimmedCanvas.toDataURL('image/png');
}

/**
 * 自動為已儲存的角色 4 動作貼圖執行「升級版 Chroma Key 內孔穿透 + 邊框剝離 + 1~3px 紫邊消除」
 */
export async function cleanSpriteSheetBorders(
  sprites: CharacterSprites
): Promise<CharacterSprites> {
  const [idle, happy, angry, panic] = await Promise.all([
    removeChromaKeyAndBackground(sprites.idle),
    removeChromaKeyAndBackground(sprites.happy),
    removeChromaKeyAndBackground(sprites.angry),
    removeChromaKeyAndBackground(sprites.panic),
  ]);
  return { idle, happy, angry, panic };
}

/**
 * 【👆 手動點選去背（魔術棒）— 僅執行「局部連通區域（Contiguous Flood Fill）」去背】
 * 玩家在預覽畫布點擊想消除的色塊座標 (normX, normY in 0..1) 時：
 * 1. 取樣點擊位置的顏色 (targetR, targetG, targetB)
 * 2. 嚴格只做「局部連通區域（Contiguous 4-Connected Flood Fill）」去背（絕不跨線條抹除角色其他部位的同色系頭髮或衣服！）
 * 3. 支援玩家透過滑桿自由調整容差 (tolerance: 5 ~ 80，預設 32)
 */
export async function magicWandRemoveColorAtPoint(
  imageSrc: string,
  normX: number,
  normY: number,
  sampledColor?: [number, number, number] | null,
  tolerance = 32
): Promise<{ dataUrl: string; sampledRgb: [number, number, number] | null }> {
  const img = await loadImageCrossOriginSafe(imageSrc);
  const canvas = document.createElement('canvas');
  const w = (canvas.width = img.naturalWidth || img.width || 1024);
  const h = (canvas.height = img.naturalHeight || img.height || 1024);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

      const cx = Math.max(0, Math.min(w - 1, Math.round(normX * (w - 1))));
      const cy = Math.max(0, Math.min(h - 1, Math.round(normY * (h - 1))));

      let seedX = cx;
      let seedY = cy;
      let targetRgb: [number, number, number] | null = sampledColor || null;
      if (!targetRgb) {
        // 在點擊點附近 5x5 範圍尋找第一個非透明像素作為取樣目標色與連通起點
        for (let radius = 0; radius <= 4 && !targetRgb; radius++) {
          for (let dy = -radius; dy <= radius && !targetRgb; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              const sx = cx + dx;
              const sy = cy + dy;
              if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
              const idx = (sy * w + sx) * 4;
              if (data[idx + 3] > 20) {
                targetRgb = [data[idx], data[idx + 1], data[idx + 2]];
                seedX = sx;
                seedY = sy;
                break;
              }
            }
          }
        }
      } else {
        const directIdx = (cy * w + cx) * 4;
        if (data[directIdx + 3] <= 20) {
          return { dataUrl: imageSrc, sampledRgb: null };
        }
      }

      if (!targetRgb) {
        return { dataUrl: imageSrc, sampledRgb: null };
      }

      const [tr, tg, tb] = targetRgb;
      const clampedTol = Math.max(5, Math.min(90, tolerance));
      const tolSq = clampedTol * clampedTol * 3;

      const matchesContiguousColor = (idx: number): boolean => {
        if (data[idx + 3] <= 15) return false;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        // 保護深色封閉外框線 (#2B1B17)，防止漫水填充穿透角色輪廓線
        if (r < 72 && g < 65 && b < 65 && (tr > 95 || tg > 85 || tb > 85)) {
          return false;
        }
        const distSq = (r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2;
        return distSq <= tolSq;
      };

      const visited = new Uint8Array(w * h);
      const clearedMask = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const enqueue = (p: number) => {
        if (p >= 0 && p < w * h && !visited[p]) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      };

      // 嚴格僅從手指點擊的起點 (seedX, seedY) 出發執行局部連通區域 Flood Fill！
      enqueue(seedY * w + seedX);

      while (head < tail) {
        const p = queue[head++];
        const idx = p * 4;
        if (!matchesContiguousColor(idx)) continue;
        data[idx + 3] = 0;
        clearedMask[p] = 1;

        const x = p % w;
        const y = (p - x) / w;
        if (x > 0) enqueue(p - 1);
        if (x < w - 1) enqueue(p + 1);
        if (y > 0) enqueue(p - w);
        if (y < h - 1) enqueue(p + w);
      }

      // 針對本次被消除的局部連通區塊外圍 1px 邊界做輕微羽化消鋸齒
      const featherTolSq = tolSq * 1.45;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (clearedMask[p]) continue;
          const idx = p * 4;
          const a = data[idx + 3];
          if (a <= 15) continue;
          if (
            !clearedMask[p - 1] &&
            !clearedMask[p + 1] &&
            !clearedMask[p - w] &&
            !clearedMask[p + w]
          ) {
            continue;
          }
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const distSq = (r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2;
          if (distSq <= featherTolSq) {
            data[idx + 3] = Math.round(a * 0.45);
          } else {
            data[idx + 3] = Math.round(a * 0.85);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      return {
        dataUrl: canvas.toDataURL('image/png'),
        sampledRgb: targetRgb,
      };
}

export async function magicWandRemoveColorFromSprites(
  sprites: CharacterSprites,
  normX: number,
  normY: number,
  tolerance = 32,
  targetPose: keyof CharacterSprites | 'all' = 'idle'
): Promise<CharacterSprites> {
  const isSingleImageRepeated =
    sprites.idle === sprites.happy &&
    sprites.idle === sprites.angry &&
    sprites.idle === sprites.panic;

  if (isSingleImageRepeated) {
    const res = await magicWandRemoveColorAtPoint(
      sprites.idle,
      normX,
      normY,
      null,
      tolerance
    );
    return {
      idle: res.dataUrl,
      happy: res.dataUrl,
      angry: res.dataUrl,
      panic: res.dataUrl,
    };
  }

  if (targetPose !== 'all') {
    const res = await magicWandRemoveColorAtPoint(
      sprites[targetPose],
      normX,
      normY,
      null,
      tolerance
    );
    return {
      ...sprites,
      [targetPose]: res.dataUrl,
    };
  }

  const idleRes = await magicWandRemoveColorAtPoint(
    sprites.idle,
    normX,
    normY,
    null,
    tolerance
  );
  const sampled = idleRes.sampledRgb;
  if (!sampled) {
    return sprites;
  }
  const [happyRes, angryRes, panicRes] = await Promise.all([
    magicWandRemoveColorAtPoint(sprites.happy, normX, normY, sampled, tolerance),
    magicWandRemoveColorAtPoint(sprites.angry, normX, normY, sampled, tolerance),
    magicWandRemoveColorAtPoint(sprites.panic, normX, normY, sampled, tolerance),
  ]);
  return {
    idle: idleRes.dataUrl,
    happy: happyRes.dataUrl,
    angry: angryRes.dataUrl,
    panic: panicRes.dataUrl,
  };
}

function parseRelaxedJson(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  const candidate = match[0].replace(/,\s*([}\]])/g, '$1');
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function isValidVoicePack(vp: unknown): vp is VoicePack {
  if (!vp || typeof vp !== 'object') return false;
  const obj = vp as Record<string, unknown>;
  for (const key of ['idle', 'drag', 'drop', 'poke', 'pet']) {
    if (
      !Array.isArray(obj[key]) ||
      (obj[key] as unknown[]).filter(
        (s) => typeof s === 'string' && s.trim().length > 0
      ).length < 2
    ) {
      return false;
    }
  }
  return true;
}

/**
 * 從 Gemini 回應中精準提取非思考區塊 (non-thought) 的真正文字內容：
 * 嚴格過濾掉 `part.thought === true` 的內部推理草稿，絕不退回讀取 `thought` 區塊！
 */
function extractGeminiTextFromResponse(data: Record<string, unknown>): string {
  const candidates = data?.candidates as
    | Array<{
        content?: {
          parts?: Array<{ text?: string; thought?: boolean }>;
        };
      }>
    | undefined;
  const parts = candidates?.[0]?.content?.parts || [];
  const nonThoughtTexts = parts
    .filter(
      (p) =>
        p &&
        p.thought !== true &&
        typeof p.text === 'string' &&
        p.text.trim().length > 0
    )
    .map((p) => p.text!.trim());

  return nonThoughtTexts.join('\n');
}

/**
 * 由極致省成本之 `models/gemini-2.5-flash-lite`（強制 `thinkingBudget: 0`）動態生成專屬文字台詞庫
 * 若雲端通道忙碌則自動回退至符合稱呼的本地專屬台詞庫
 */
function buildLocalFallbackVoicePack(
  safeName: string,
  safeUserTitle: string
): VoicePack {
  const lang = getCurrentLanguage();
  if (lang !== 'zh-TW') {
    return getLocalizedFallbackVoicePack(lang, safeName, safeUserTitle);
  }
  return {
    idle: [
      `${safeUserTitle}～今天也要跟${safeName}一起元氣滿滿喔！✨`,
      `我正乖乖坐在桌面上陪著${safeUserTitle}呢，隨時都可以找我聊聊喔！`,
      `${safeUserTitle}累了嗎？深呼吸一下，我會一直在這裡陪你的！`,
      `看到${safeUserTitle}認真的模樣，我也跟著充滿幹勁了呢！`,
      `不管發生什麼事，${safeName}都會是${safeUserTitle}最可靠的桌面小夥伴！`,
    ],
    pet: [
      `嘿嘿～被${safeUserTitle}摸頭好舒服喔，感覺充滿能量了！💕`,
      `${safeUserTitle}的手暖暖的，再多摸一下下嘛～`,
      `哼哼，看在${safeUserTitle}這麼溫柔的份上，今天就特別讓你摸頭喔！`,
      `被${safeUserTitle}摸摸頭，心情瞬間變得超好呢！✨`,
      `${safeUserTitle}最棒了！我也最喜歡跟${safeUserTitle}待在一起！`,
    ],
    poke: [
      `呀！${safeUserTitle}不要一直戳我的臉頰啦，會變Q彈麻糬的！><`,
      `噗～${safeUserTitle}再戳我的話，我也要反擊戳回去囉！`,
      `嗚哇！臉頰軟軟的很好戳對吧？${safeUserTitle}真是愛捉弄人！`,
      `哼！抓到${safeUserTitle}偷戳我了，罰你多陪我聊聊天！`,
      `再戳下去臉都要紅透了啦，${safeUserTitle}壞心眼～！`,
    ],
    drag: [
      `哇啊啊！${safeUserTitle}把我抓到半空中了，好高喔～！`,
      `飛起來啦～！${safeUserTitle}要帶我去桌面的哪裡探險呢？`,
      `嗚哇別晃太快呀${safeUserTitle}，我要變成小風車了～！`,
      `抓穩囉${safeUserTitle}！放我下來的時候要輕一點喔！`,
      `雙腳懸空的感覺好奇妙呀，${safeUserTitle}快接好我！`,
    ],
    drop: [
      `嗚哇＠＠ 頭好暈喔...${safeUserTitle}下次放我下來要輕一點啦！`,
      `咚！屁股著地了啦，${safeUserTitle}快幫我呼呼摸摸頭！`,
      `眼冒金星了＠＠ ${safeUserTitle}怎麼突然鬆手呀～！`,
      `還好我是Q彈糯米糰子體質，不然剛剛那一下就摔疼了啦！`,
      `嗚～地板冰冰的，${safeUserTitle}快摸摸我的頭補償我！`,
    ],
    study: [
      `${safeUserTitle}，番茄鐘開始囉！我會安靜坐在旁邊陪你衝刺的！📚`,
      `${safeUserTitle}超認真的！保持這個節奏，我們離目標越來越近了！`,
      `抓到囉！${safeUserTitle}現在是專注時間，先把視線移回正事上吧！`,
      `休息一下喝口水，等番茄鐘結束再好好犒賞${safeUserTitle}！`,
      `太棒了${safeUserTitle}！完成專注目標，小魚乾獎勵入袋囉！🎉`,
    ],
    studyTap: [
      `抓到${safeUserTitle}分心偷摸我囉！快回去專心，等響鈴再讓你摸個夠！`,
      `${safeUserTitle}別偷懶戳我啦，現在把專注力放回任務上，加油！`,
      `哼哼，我可是很嚴格的伴讀小幫手喔，${safeUserTitle}快乖乖看書！`,
    ],
    studyDrag: [
      `哇啊！${safeUserTitle}現在應該握著筆專心，不是抓著我在空中搖晃啦！`,
      `頭好暈＠＠ ${safeUserTitle}別再玩我了，快放我下來專心完成進度！`,
      `${safeUserTitle}快停手～！再玩我的話今天的番茄鐘目標要來不及了啦！`,
    ],
    studyIdle: [
      `${safeUserTitle}已經連續專注好一陣子了，這份定力超值得肯定！✨`,
      `我就靜靜守在桌角陪${safeUserTitle}，剩下的時間也一起穩穩拿下來吧！`,
      `看到${safeUserTitle}這麼投入，我也覺得好有成就感，繼續保持喔！`,
    ],
    studyComplete: [
      `耶！番茄鐘大成功！${safeUserTitle}剛剛超級專注，現在快來摸摸我放鬆一下吧！🎉`,
      `辛苦了${safeUserTitle}！熱騰騰的小魚乾獎勵收好，休息一下再出發！💕`,
    ],
  };
}

export async function generateCharacterVoicePack(
  name: string,
  personalityTag: string,
  work = '',
  userTitle = ''
): Promise<VoicePack> {
  const lang = getCurrentLanguage();
  const langOpt = getCurrentLanguageOption(lang);
  const mioDef = getLocalizedMioProfile(lang);
  const safeName = name.trim() || mioDef.name;
  const safePersonality = personalityTag.trim() || mioDef.personalityTag;
  const workContext = work.trim() ? `（出自作品：《${work.trim()}》）` : '';
  const cleanUserTitle = (userTitle ?? '').trim();
  const displayAddr = cleanUserTitle || (lang === 'zh-TW' ? '你' : mioDef.defaultUserTitle);

  const titleRule = cleanUserTitle
    ? `2. 必須使用「${cleanUserTitle}」來稱呼使用者（或自然地以第二人稱搭配「${cleanUserTitle}」對話），除非使用者設定為「主人/Master/ご主人様/주인님」，否則嚴禁在台詞中出現「主人」二字！`
    : `2. 使用者選擇「自然對話（無特定稱呼）」，請直接使用自然的第二人稱與對方對話，絕對禁止在台詞中硬塞特定稱呼詞！`;

  const langRule =
    lang === 'zh-TW'
      ? `3. 語言要求：請 100% 使用「台灣繁體中文」撰寫所有 30 句台詞，每句長度控制在 15~32 個字，自然生動、像角色本人在對「${displayAddr}」說話。`
      : `3. 【最高優先語言鐵則 (CRITICAL LANGUAGE RULE)】：使用者當前選擇的語言為 \`${lang}\` (${langOpt.aiLangName})！請務必 **100% 使用「${langOpt.aiLangName}」** 撰寫 JSON 中的全部 30 句台詞！並使用該語言最自然道地的二次元角色語氣（例如日文使用自然動漫口癖、韓文使用親切 반말/존댓말、英文使用自然 Anime Companion 語氣），${lang !== 'zh-CN' ? '嚴禁在台詞中吐出任何中文字！' : '請全部使用簡體中文！'}`;

  const prompt = `請為手機桌面上的 Q 版桌寵角色「${safeName}」${workContext}撰寫專屬的互動文字台詞庫（目標語言：${langOpt.aiLangName}）。
她的核心個性設定為：【${safePersonality}】。
她對使用者的專屬稱呼設定為：【${cleanUserTitle || '自然對話（不帶特定稱呼，直接以第二人稱稱呼）'}】。

請嚴格遵守以下規則：
1. 若「${safeName}」為知名動漫、遊戲或 VTuber 角色（例如：芙莉蓮/Frieren/フリーレン、戰慄的龍捲、蒙其·D·魯夫、初音未來、白露、流螢等），每一句台詞都必須 **100% 還原該角色在原作中的真實口癖、語氣、人設背景、招牌習慣與經典台詞風格**！
${titleRule}
${langRule}
4. 番茄鐘專注模式台詞必須嚴格區分 4 種情境（嚴禁在番茄鐘期間出現「好無聊喔～我們來玩遊戲吧」這類分心日常台詞！）：
   - "studyTap"（番茄鐘期間玩家伸手摸頭/戳她時，以符合角色原作性格的口吻督促別偷懶摸頭，等響鈴再摸個夠）
   - "studyDrag"（番茄鐘期間玩家抓起她搖晃/拖曳玩她或丟下她時，驚慌或抗議提醒現在應該專心，不是抓著她玩）
   - "studyIdle"（番茄鐘期間玩家沒有亂動她，定時安靜伴讀打氣）
   - "studyComplete"（番茄鐘倒數結束達成專注目標，開心誇獎，說現在可以摸摸她休息了）
5. 請只回傳純 JSON 物件（不要加 markdown 語法，所有台詞字串必須 100% 為 ${langOpt.aiLangName}）：
{
  "idle": ["日常打招呼或自言自語1", "日常台詞2", "日常台詞3", "日常台詞4", "日常台詞5"],
  "pet": ["被溫柔摸頭時的開心撒嬌反應1", "摸頭台詞2", "摸頭台詞3", "摸頭台詞4", "摸頭台詞5"],
  "poke": ["被連續戳臉頰時的反應1", "被戳台詞2", "被戳台詞3", "被戳台詞4", "被戳台詞5"],
  "drag": ["被手指抓起來懸空時的驚呼或反應1", "被抓台詞2", "被抓台詞3", "被抓台詞4", "被抓台詞5"],
  "drop": ["從高處被摔在地板頭暈時的反應1", "被摔台詞2", "被摔台詞3", "被摔台詞4", "被摔台詞5"],
  "study": ["番茄鐘伴讀專注鼓勵台詞1", "伴讀台詞2", "伴讀分心提醒台詞3", "伴讀完成誇獎台詞4", "伴讀台詞5"],
  "studyTap": ["番茄鐘期間被摸頭/戳她時的督促台詞1", "督促台詞2", "督促台詞3"],
  "studyDrag": ["番茄鐘期間被抓起搖晃時的驚慌抗議台詞1", "被丟下時的嚴格訓話台詞2", "抗議台詞3"],
  "studyIdle": ["番茄鐘期間安靜伴讀打氣台詞1", "安靜伴讀打氣台詞2", "安靜伴讀打氣台詞3"],
  "studyComplete": ["番茄鐘倒數結束歡呼誇獎台詞1", "歡呼誇獎台詞2"]
}`;

  try {
    const data = await callOfficialGeminiWithDiscovery(
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingBudget: 0,
          },
        },
      },
      'dialogue_flash_lite',
      GEMINI_PROXY_TIMEOUT_MS
    );

    const rawText = extractGeminiTextFromResponse(data);
    const parsed = parseRelaxedJson(rawText);

    if (parsed && isValidVoicePack(parsed)) {
      return adaptVoicePackToUserTitle(parsed, cleanUserTitle);
    }
  } catch {
    // 雲端通道忙碌時自動回退至符合稱呼的本地專屬台詞庫
  }

  return adaptVoicePackToUserTitle(
    buildLocalFallbackVoicePack(safeName, displayAddr),
    cleanUserTitle
  );
}

interface CanonicalCharEntry {
  keywords: string[];
  name: string;
  work: string;
  genderTag: '1girl' | '1boy';
  romanizedName: string;
  personalityTag: string;
  featuresZh: string;
  exactHairColor: string;
  hairstyleDetails: string;
  headAccessories: string;
  exactEyeColor: string;
  outfitDetails: string;
  englishPrompt: string;
}

/**
 * ============================================================================
 * 【二、100% 鎖定角色外觀特徵的「結構化提示詞公式 (Character Identity Anchor)」】
 * 外觀錨點公式：
 * `1girl/1boy, solo, [角色英文/羅馬拼音名稱], EXACT hair color: [精確髮色] with [髮型/瀏海/呆毛細節], head accessories: [獸耳/帽子/髮夾的精確顏色與位置], EXACT eye color: [精確瞳色], outfit: [服裝款式、主色調、領結/領巾顏色與配件細節]`
 * ============================================================================
 */
export function buildCharacterIdentityAnchor(params: {
  genderTag?: '1girl' | '1boy';
  romanizedName: string;
  exactHairColor: string;
  hairstyleDetails: string;
  headAccessories: string;
  exactEyeColor: string;
  outfitDetails: string;
}): string {
  const gender = params.genderTag || '1girl';
  const name = params.romanizedName.trim() || 'Anime character';
  const hairColor = params.exactHairColor.trim() || 'pure snow-white (#FFFFFF)';
  const hairStyle =
    params.hairstyleDetails.trim() || 'neat bangs and expressive anime hair';
  const headAcc =
    params.headAccessories.trim() ||
    'no hat, clean hair silhouette (NO animal ears)';
  const eyeColor = params.exactEyeColor.trim() || 'bright teal-blue (#14B8A6)';
  const outfit =
    params.outfitDetails.trim() ||
    'pastel cel-shaded anime uniform (#FFFFFF, #3B82F6) with ribbon bow';

  return `${gender}, solo, ${name}, EXACT hair color: ${hairColor} with ${hairStyle}, head accessories: ${headAcc}, EXACT eye color: ${eyeColor}, outfit: ${outfit}`;
}

const CANONICAL_CHARACTER_DB: CanonicalCharEntry[] = [
  {
    keywords: ['水月澪', 'mio', 'mizuki', '雲端茶屋水狐'],
    name: '水月澪 (Mio)',
    work: '雲端茶屋水狐 · 官方原創',
    genderTag: '1girl',
    romanizedName: 'Mizuki Mio the Cloud Teahouse Water Fox (Original Character)',
    personalityTag: '溫柔黏人又帶點小迷糊的水狐看板娘',
    featuresZh:
      '水藍泡泡波紋長捲髮、軟萌水狐獸耳與蓬鬆大尾巴、莓紅眼眸、米白百褶連身裙配水藍針織外套與紅絲帶蝴蝶結',
    exactHairColor: 'pastel sky-blue with water bubble highlights (#8ECAE6)',
    hairstyleDetails: 'long wavy hair with loose side locks and soft bangs',
    headAccessories:
      'cute pastel sky-blue water-fox animal ears with red ribbon bow at back of hair',
    exactEyeColor: 'berry red (#C96A6A)',
    outfitDetails:
      'cream pleated dress (#FFFBEB) layered with a cozy sky-blue cardigan (#7AA2BD) and small red collar ribbon',
    englishPrompt:
      '1girl, original character, cute pastel sky-blue long wavy hair with water bubble highlights, soft blue water-fox ears and fluffy tail, berry-red eyes, wearing a cream pleated dress with a sky-blue cardigan and red ribbon bow',
  },
  {
    keywords: ['櫻羽桃桃', '樱羽桃桃', 'momo', 'sakuraba', '草莓甜點屋'],
    name: '櫻羽桃桃 (Momo)',
    work: '草莓甜點屋貓娘 · 官方原創',
    genderTag: '1girl',
    romanizedName:
      'Sakuraba Momo the Strawberry Patisserie Cat-Eared Mascot (Original Character)',
    personalityTag: '貪吃愛撒嬌又愛嘟嘴指人的甜點屋看板娘',
    featuresZh:
      '櫻花粉蓬鬆長捲髮、軟萌粉紅貓耳配白色耳絨毛、紅寶石漸層大眼、草莓牛奶粉白荷葉邊圍裙洋裝配胸前粉紅蝴蝶結',
    exactHairColor: 'pastel sakura pink (#FBCFE8)',
    hairstyleDetails: 'long fluffy wavy layered hair with soft bangs',
    headAccessories: 'cute pastel pink cat ears with fluffy white inner fur',
    exactEyeColor: 'ruby rose pink (#E11D48)',
    outfitDetails:
      'strawberry-pink and white ruffled apron dress (#F472B6, #FFFFFF) with pink ribbon bow on chest',
    englishPrompt:
      '1girl, original character, cute fluffy sakura-pink long wavy hair, pastel pink cat ears with white inner fluff, ruby-pink eyes, wearing a strawberry-pink and white ruffled apron dress with pink chest ribbon bow',
  },
  {
    keywords: ['星野露娜', '露娜', 'luna', '星空見習魔女'],
    name: '星野露娜 (Luna)',
    work: '星空見習魔女 · 官方原創',
    genderTag: '1girl',
    romanizedName: 'Hoshino Luna the Starry Apprentice Witch (Original Character)',
    personalityTag: '傲嬌毒舌小學霸',
    featuresZh:
      '銀紫雙馬尾、深藍星空大魔女帽配弦月徽章、紫羅蘭眼眸、淺紫斗篷披肩配星形領結襯衫',
    exactHairColor: 'silver-lavender (#E2E8F0, #C084FC)',
    hairstyleDetails: 'twin-tails hair with neat bangs',
    headAccessories:
      'cute oversized dark-blue starry witch hat (#1E1B4B) with a golden crescent moon badge (#FBBF24) (NO animal ears)',
    exactEyeColor: 'bright violet (#8B5CF6)',
    outfitDetails:
      'cozy pastel purple capelet (#C084FC) over a collared shirt (#FFFFFF) with a star ribbon (#4F46E5)',
    englishPrompt:
      '1girl, original character, silver-lavender twin-tails hair, wearing a cute oversized dark-blue starry witch hat with a crescent moon badge, violet eyes, wearing a cozy pastel purple capelet over a collared shirt with a star ribbon',
  },
];

export function findCanonicalCharacter(
  queryName: string,
  queryWork = ''
): CanonicalCharEntry | null {
  const combined = `${queryName} ${queryWork}`.toLowerCase().trim();
  if (!combined) return null;
  for (const entry of CANONICAL_CHARACTER_DB) {
    if (entry.keywords.some((kw) => combined.includes(kw.toLowerCase()))) {
      return entry;
    }
  }
  return null;
}

/**
 * 雲端資料庫與預設辨識「去 IP 名稱化（版權合規保護）」：
 * 將商業動漫 IP 真名轉換為通用外觀特徵名稱（如「紫髮龍角小醫仙」、「白髮精靈魔法師」），
 * 避免在雲端資料庫公開欄位寫死商業 IP 名稱，同時讓玩家在本地端自由改暱稱。
 */
export function deriveGenericTraitCharacterName(
  rawName: string,
  rawWork = '',
  featuresZh = '',
  personalityTag = ''
): string {
  const combined = `${rawName} ${rawWork} ${featuresZh} ${personalityTag}`.toLowerCase();

  // 內建官方預設初始角色保留原名
  if (combined.includes('水月澪') || /\bmio\b/.test(combined) || combined.includes('mizuki')) {
    return '水月澪 (Mio)';
  }
  if (
    combined.includes('櫻羽桃桃') ||
    combined.includes('樱羽桃桃') ||
    /\bmomo\b/.test(combined) ||
    combined.includes('sakuraba')
  ) {
    return '櫻羽桃桃 (Momo)';
  }
  if (combined.includes('星野露娜') || combined.includes('luna')) return '星野露娜 (Luna)';

  // 常見特徵對應通用無版權爭議名稱
  if (/白露|bailu|龍角.*醫|紫藍.*龍角|青色龍角/.test(combined)) {
    return '紫髮龍角小醫仙';
  }
  if (/芙莉蓮|frieren|白髮.*精靈.*魔|銀白雙馬尾.*精靈/.test(combined)) {
    return '白髮精靈魔法師';
  }
  if (/菲比|phoebe|金髮.*修女|光翼.*雙馬尾|見習修女/.test(combined)) {
    return '金髮雙馬尾見習修女';
  }
  if (/吹雪|fubuki|白髮.*狐耳|白狐/.test(combined)) {
    return '白髮狐耳冒險夥伴';
  }
  if (/流螢|firefly|銀灰.*髮箍/.test(combined)) {
    return '銀灰髮星螢少女';
  }
  if (/芙寧娜|furina|藍白.*禮帽/.test(combined)) {
    return '藍白禮帽水之歌姬';
  }
  if (/納西妲|nahida|白綠.*精靈/.test(combined)) {
    return '白綠髮森之小精靈';
  }
  if (/胡桃|hutao|梅花帽/.test(combined)) {
    return '梅花帽雙馬尾少女';
  }

  // 動態從中文外觀特徵提取「髮色 + 頭飾/特徵 + 氣質角色」
  const hairMatch = featuresZh.match(
    /(紫藍|銀白|雪白|純白|金黃|淺金|銀紫|粉紅|櫻粉|深藍|水藍|翠綠|薄荷綠|酒紅|深紫|黑長|黑短|白|紫|金|銀|粉|藍|綠|紅|黑)髮/
  );
  const featMatch = featuresZh.match(
    /(龍角|狐耳|貓耳|兔耳|狼耳|獸耳|精靈耳|雙馬尾|麻花辮|魔女帽|貝雷帽|禮帽|呆毛|蝴蝶結|光環|羽翼)/
  );
  const hairPrefix = hairMatch ? `${hairMatch[1]}髮` : '幻想系';
  const featMid = featMatch ? featMatch[1] : '雙眸';

  if (personalityTag.includes('醫')) return `${hairPrefix}${featMid}小醫仙`;
  if (personalityTag.includes('魔')) return `${hairPrefix}${featMid}魔法師`;
  if (personalityTag.includes('傲嬌')) return `${hairPrefix}${featMid}傲嬌夥伴`;
  if (personalityTag.includes('溫柔')) return `${hairPrefix}${featMid}療癒夥伴`;
  return `${hairPrefix}${featMid}小夥伴`;
}

export function compileLockedEnglishAppearancePrompt(
  confirmedName: string,
  confirmedWork: string,
  romanizedName: string,
  featuresZh: string,
  baseEnglishPrompt: string
): string {
  const canonical = findCanonicalCharacter(confirmedName, confirmedWork);
  const f = featuresZh.trim();
  const baseClean = baseEnglishPrompt.trim();

  if (canonical && (!f || f === canonical.featuresZh)) {
    return `Character: ${canonical.romanizedName}. ${canonical.englishPrompt}`;
  }

  const charHeader =
    canonical?.romanizedName ||
    romanizedName.trim() ||
    (confirmedName.trim()
      ? `${confirmedName.trim()}${
          confirmedWork.trim() ? ` (${confirmedWork.trim()})` : ''
        }`
      : 'Original Anime Character');

  // 若 Gemini 2.5 Flash 已產出完整的 englishIdentityPrompt，100% 完整保留其視覺錨點（包含龍角、額頭印記、精確髮色、服裝與尾巴），絕不用簡陋正規表示式覆蓋！
  if (baseClean.length > 20) {
    const hasCharacterPrefix = /^Character:/i.test(baseClean);
    const identityPrefix = hasCharacterPrefix
      ? ''
      : `Character: ${charHeader}${
          confirmedName.trim() ? ` (${confirmedName.trim()})` : ''
        }. `;
    return `${identityPrefix}${baseClean}`;
  }

  const genderTag: '1girl' | '1boy' =
    canonical?.genderTag ||
    (/1boy|男|少年|先生|公子|少爺|哥哥/i.test(`${confirmedName} ${f} ${baseClean}`)
      ? '1boy'
      : '1girl');

  return `Character: ${charHeader}. ${genderTag}, solo, ${charHeader}, exact character design and colors matching ${
    confirmedName.trim() || charHeader
  }${f ? `, key visual features: ${f}` : ''}`;
}

/**
 * 階段一：視覺辨識與特徵拆解
 * 統一使用高 CP 值的 Google 官方 `models/gemini-2.5-flash`！
 * 強制輸出：官方英文/羅馬拼音角色名 + 作品英文名 + 100% 精確的英文視覺錨點 (`englishIdentityPrompt`)
 */
export async function analyzeCharacterImage(
  base64Image: string,
  fileName = ''
): Promise<AnalyzedCharacterData> {
  const lang = getCurrentLanguage();
  const langOpt = getCurrentLanguageOption(lang);
  const mioDef = getLocalizedMioProfile(lang);
  const compressedImage = await compressBase64ForVision(
    base64Image,
    1024,
    0.92
  );
  const [meta, rawB64] = compressedImage.split(',');
  const mimeType =
    meta?.match(/data:(image\/[^;]+);base64/)?.[1] || 'image/jpeg';

  // 過濾手機相簿流水號檔名（如 1000027960、IMG_2026、Screenshot_ 等），嚴禁拿照片流水號當角色名線索！
  const strippedFileBase = fileName.replace(/\.[^.]+$/, '').trim();
  const safeFileHint =
    strippedFileBase &&
    !/^(?:img|dsc|pxl|screenshot|screen|photo|image|pic|mmexport|wx_camera|1000\d+|[\d_\-\s()]+)$/i.test(
      strippedFileBase
    )
      ? strippedFileBase
      : 'uploaded_image';

  const langVisionInstruction =
    lang === 'zh-TW'
      ? `【重要語言設定】：使用者當前語言為「台灣繁體中文 (zh-TW)」。請將 "name"（如「芙莉蓮」）、"canonicalNameZhTW"（如「芙莉蓮」）、"work"（如「葬送的芙莉蓮」）、"personalityTag"、"userTitle"、"appearanceFeaturesZh" 與 "voicePack" 全部使用「台灣繁體中文」輸出！`
      : `【最高優先多國語言鐵則 (CRITICAL MULTI-LANGUAGE RULE)】：使用者當前選擇的語言為 \`${lang}\` (${langOpt.aiLangName})！
- 請務必將 JSON 中的 **"name"**（該角色在 ${langOpt.aiLangName} 的官方譯名，例如日文版輸出 "フリーレン"、英文版輸出 "Frieren"、韓文版輸出 "프리렌"）、**"work"**（該語言的官方作品名）、**"personalityTag"**（個性描述）、**"userTitle"**（該語言的自然預設稱呼，如 ${mioDef.defaultUserTitle} / Sensei / Traveler / Trailblazer）、**"appearanceFeaturesZh"**（以 ${langOpt.aiLangName} 描述外觀特徵）以及 **"voicePack"**（30 句互動與伴讀台詞）**100% 使用「${langOpt.aiLangName}」輸出**！${lang !== 'zh-CN' ? '嚴禁在這些前端顯示欄位輸出中文字！' : ''}
- 【後台統一繁體中文索引鐵則】：JSON 中的 **"canonicalNameZhTW"** 欄位**必須永遠 100% 輸出該角色的「台灣繁體中文標準名稱」**（例如無論使用者是英文 "Frieren" 或日文 "フリーレン"，"canonicalNameZhTW" 一律輸出 "芙莉蓮"；"Gojo Satoru" 一律輸出 "五條悟"），供後台快取池統一管理！
- 唯獨 "romanizedName"、"englishIdentityPrompt" 與 "appearancePrompt" 必須維持英文（供生圖引擎讀取）。`;

  const visionSystemPrompt = `你是一位頂尖的二次元角色視覺特徵分析與辨識專家。使用者上傳了一張角色圖片（參考標記：「${safeFileHint}」，若為無意義代號請完全忽略，僅依畫面視覺辨識）。
【抗低畫質與抗模糊鐵則（Ignore Low-Res Reference Artifacts）】：即便使用者上傳的照片本身畫質模糊、解析度低、有 JPEG 壓縮噪點或截圖鋸齒，你必須只提取角色的「造型設計特徵（髮型、髮色、瞳色、頭飾、服裝、配件）」，並在 "englishIdentityPrompt" 中以 100% 清晰、高銳利度、乾淨線條的標準官方設計來描述，絕對禁止在 "englishIdentityPrompt" 中寫入 blurry, pixelated, lowres, noise 等低畫質字眼！
${langVisionInstruction}
請仔細觀察這張圖片的每一個視覺細節，嚴格執行以下任務，並只回傳純 JSON（不要加 markdown 標籤）：

【任務一（第一優先）：強制輸出專門給生圖模型看的「englishIdentityPrompt」（官方英文/羅馬拼音角色名 + 作品英文名 + 100% 精確的英文視覺錨點）】
1) "appearanceFeaturesZh": 詳細列出 5~8 個最關鍵的外觀特徵標籤，以頓號「、」分隔，必須涵蓋：精確髮色與髮型、頭頂特徵（如青色龍角、額頭金色印記、獸耳、帽子、呆毛、髮飾）、瞳孔顏色、服裝款式與配色、身後配件（如龍尾、獸尾、翅膀）。
   - 例如《崩壞：星穹鐵道》的白露：「紫藍色雙麻花辮長髮、頭頂有青色龍角、額頭有金色水滴印記、金黃色眼眸、白紫配色改良古風露肩短裙配金色蓮花繩結、身後有青色龍尾與紫色尾毛」。
2) "englishIdentityPrompt": 這是給 AI 生圖模型直接讀取的最高權重英文視覺指令，必須 100% 精確且不可遺漏任何標誌性部位！格式必須嚴格包含：
   - (A) 角色官方英文/日文羅馬拼音名稱與作品英文名：
     例如辨識出《崩壞：星穹鐵道》白露時寫 "Character: Bailu (Honkai: Star Rail)"；白上吹雪寫 "Character: Shirakami Fubuki (Hololive)"；菲比寫 "Character: Phoebe (Wuthering Waves)"。
   - (B) 不可遺漏的標誌性部位（Iconic Features in English）：
     * 精確髮色與髮型（如 "EXACT hair color: deep violet-blue / indigo-purple hair (#3B3B98) braided into twin side braids with blunt bangs, strictly NOT green hair"）
     * 頭頂特徵（必須明確寫出龍角、獸耳、帽子、呆毛、髮飾、額頭印記的精確顏色與形狀，如 "head features: a pair of translucent cyan-teal dragon horns (#06B6D4) on top of head, a glowing gold water-drop mark (#F59E0B) on center of forehead, gold hair rings"）
     * 瞳孔顏色與臉部特徵（如 "EXACT eye color: bright golden-yellow eyes (#FBBF24) with slit dragon pupils"）
     * 服裝完整配色與配件（含尾巴 "thick cyan dragon tail with purple fur tip", 獸尾, 翅膀等）

【任務二（第二優先）：角色身分辨識——直接輸出真實角色名稱 (confidence >= 75 門檻)】
- 當你認出該圖為知名動漫、遊戲、漫畫或 VTuber 角色時（例如：芙莉蓮、戰慄的龍捲、蒙其·D·魯夫、初音未來、白露、流螢、白上吹雪、菲比等）：
  * 將 "isRecognized" 設為 true。
  * "name" 欄位**請填寫該角色在使用者當前語言 (${langOpt.aiLangName}) 的真實常見名稱**（例如繁中填「芙莉蓮」、英文填「Frieren」、日文填「フリーレン」），**絕對不要改寫成「白髮精靈魔法師」之類的外觀形容詞！**
  * "canonicalNameZhTW" 欄位**請務必永遠填寫該角色的「台灣繁體中文」真實標準名稱**（例如：「芙莉蓮」、「五條悟」、「戰慄的龍捲」、「蒙其·D·魯夫」、「初音未來」），供後台統一管理！
  * "work" 欄位請直接填寫真實作品名稱。
  * "romanizedName" 填寫官方英文角色名與作品英文名（例如 "Frieren (Frieren: Beyond Journey's End)"）。
- 若是一般原創角色（OC）、真人照片或寵物照片，才將 "isRecognized" 設為 false，並根據外觀特徵與氣質幫她取一個好聽可愛的名字（同時在 "canonicalNameZhTW" 填入對應的繁體中文名字，如「雪見」、「星奈」、「小桃」、「琥珀」等），且 "englishIdentityPrompt" 依然必須 100% 詳盡描述畫面中角色的所有英文外觀細節！

【任務三：AI 智慧動態避色背板檢測 (hasGreenElements & recommendedChromaKey)】
- 檢查該角色的髮色、瞳色、頭頂特徵（如龍角）與服裝是否包含「綠色、青色、薄荷綠、翠綠（Green / Cyan / Teal / Mint / Emerald）」：
  * 若角色**不含**綠色/青色系：將 "hasGreenElements" 設為 false，"recommendedChromaKey" 設為 "#00FF00"。
  * 若角色**包含**任何綠色/青色系（例如綠髮、綠眼、青色龍角、綠衣服）：將 "hasGreenElements" 設為 true，"recommendedChromaKey" 自動設為 "#FF00FF"（純螢光洋紅幕）！（若同時有綠色與粉紅/洋紅/紫色，則設為 "#0000FF"）。

【任務四：100% 還原原作性格、口癖、專屬稱呼 (userTitle) 與 30 句內建台詞 (voicePack)】
- 若為知名角色，"personalityTag" 與 30 句內建 "voicePack" 台詞請 **100% 還原該角色在原作中的真實口癖、說話語氣、人設背景、招牌梗與經典台詞風格**！
- 根據角色原作設定與性格，自動填入最符合原作的對玩家預設稱呼 "userTitle"（嚴禁預設全部叫「主人」！）。
- 撰寫符合該原作角色口癖與個性的專屬台詞 "voicePack"（包含 idle, drag, drop, poke, pet, study 各 5 句，以及番茄鐘專屬分流台詞 studyTap, studyDrag, studyIdle, studyComplete）。必須使用該 "userTitle" 來稱呼使用者，嚴禁在台詞中出現「主人」二字！

請嚴格輸出以下 JSON 格式：
{
  "confidence": 98,
  "isRecognized": true,
  "name": "芙莉蓮",
  "canonicalNameZhTW": "芙莉蓮",
  "work": "葬送的芙莉蓮",
  "romanizedName": "Frieren (Frieren: Beyond Journey's End)",
  "personalityTag": "活了千年的淡定精靈魔法使（喜歡收集民間魔法、愛賴床、怕寶箱怪）",
  "userTitle": "夥伴",
  "hasGreenElements": true,
  "recommendedChromaKey": "#FF00FF",
  "appearanceFeaturesZh": "銀白色長雙馬尾、尖長精靈耳、紅金雙色幾何耳環、翠綠色眼眸、白金雙色高領披肩與長裙配紅寶石胸針、手持紅頂金色雙環木法杖",
  "englishIdentityPrompt": "Character: Frieren (Frieren: Beyond Journey's End), 1girl, solo, elf mage girl, EXACT hair color: silver-white hair (#F8FAFC) styled in long twin-tails with bangs, head features: long pointed elf ears and red-gold drop earrings, EXACT eye color: emerald green eyes (#10B981), outfit: white and gold-trimmed high-collar capelet over a white medieval tunic dress with a red brooch, dark brown belt, holding her iconic wooden mage staff with golden rings and a red gem",
  "appearancePrompt": "Character: Frieren (Frieren: Beyond Journey's End), 1girl, solo, elf mage girl, EXACT hair color: silver-white hair (#F8FAFC) styled in long twin-tails with bangs, head features: long pointed elf ears and red-gold drop earrings, EXACT eye color: emerald green eyes (#10B981), outfit: white and gold-trimmed high-collar capelet over a white medieval tunic dress with a red brooch, dark brown belt, holding her iconic wooden mage staff with golden rings and a red gem",
  "voicePack": {
    "idle": ["...", "...", "...", "...", "..."],
    "drag": ["...", "...", "...", "...", "..."],
    "drop": ["...", "...", "...", "...", "..."],
    "poke": ["...", "...", "...", "...", "..."],
    "pet": ["...", "...", "...", "...", "..."],
    "study": ["...", "...", "...", "...", "..."],
    "studyTap": ["...", "...", "..."],
    "studyDrag": ["...", "...", "..."],
    "studyIdle": ["...", "...", "..."],
    "studyComplete": ["...", "..."]
  }
}`;

  // 嚴格真實識圖：若雲端通道連線失敗或回傳異常，直接向上拋出真實錯誤狀態碼，嚴禁拿照片檔名 (如 1000027960) 或星野露娜銀紫雙馬尾設定冒充辨識成功！
  const data = await callOfficialGeminiWithDiscovery(
    {
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType,
                data: rawB64 || compressedImage,
              },
            },
            { text: visionSystemPrompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
        thinkingConfig: {
          thinkingBudget: 0,
        },
      },
    },
    'vision_flash',
    GEMINI_PROXY_TIMEOUT_MS
  );

  const text = extractGeminiTextFromResponse(data);
  const parsed = parseRelaxedJson(text);

  if (!parsed) {
    throw new Error(
      '⚠️ AI 識圖回傳格式異常（狀態碼 HTTP 502 Parse Error），請在下方欄位手動輸入角色設定或點擊重試！'
    );
  }

  const confidence = Number(parsed.confidence) || 0;
  const rawName = String(parsed.name || '').trim();
  const rawWork = String(parsed.work || '').trim();
  const isRecognized =
    Boolean(parsed.isRecognized) && confidence >= 75 && rawName.length > 0;

  const finalPersonality = String(parsed.personalityTag || '元氣活潑').trim();
  const finalFeaturesZh = String(parsed.appearanceFeaturesZh || '').trim();
  const rawUserTitle = String(parsed.userTitle || '').trim();
  const finalUserTitle = inferDefaultUserTitle(
    rawName,
    rawWork,
    rawUserTitle
  );

  // 輔助後台管理用的視覺標籤（visual_tags），但前景與資料庫主名稱直接保留辨識出的「真實角色名稱」（如：芙莉蓮、戰慄的龍捲、蒙其·D·魯夫、初音未來）！
  const visualTraitTag = deriveGenericTraitCharacterName(
    rawName,
    rawWork,
    finalFeaturesZh,
    finalPersonality
  );
  const finalName = rawName || visualTraitTag || '小星奈';
  const finalWork = rawWork || (isRecognized ? '' : '原創伴讀夥伴');
  const rawRomanized = String(parsed.romanizedName || rawName || finalName).trim();
  const rawCanonicalZhFromAi = String(
    parsed.canonicalNameZhTW || parsed.real_character_name || ''
  ).trim();
  const canonicalZhName =
    resolveCanonicalZhTwCharacterName(
      rawCanonicalZhFromAi || finalName,
      rawRomanized,
      finalWork
    ) ||
    rawCanonicalZhFromAi ||
    finalName;

  if (canonicalZhName && !hasNonChineseCharacters(canonicalZhName)) {
    registerDynamicZhTwCharacterMapping(finalName, canonicalZhName);
    registerDynamicZhTwCharacterMapping(rawRomanized, canonicalZhName);
  }

  const rawEnglishIdentity = String(
    parsed.englishIdentityPrompt || parsed.appearancePrompt || ''
  ).trim();

  const lockedEnglishPrompt = compileLockedEnglishAppearancePrompt(
    finalName,
    finalWork,
    rawRomanized,
    finalFeaturesZh,
    rawEnglishIdentity
  );

  const rawVoicePack = isValidVoicePack(parsed.voicePack)
    ? parsed.voicePack
    : await generateCharacterVoicePack(
        finalName,
        finalPersonality,
        finalWork,
        finalUserTitle
      );

  const voicePack = adaptVoicePackToUserTitle(rawVoicePack, finalUserTitle);

  const aiSuggestedChroma =
    typeof parsed.recommendedChromaKey === 'string'
      ? parsed.recommendedChromaKey.trim()
      : undefined;
  const aiHasGreen = Boolean(parsed.hasGreenElements);
  const dynamicChroma = selectDynamicChromaKeyColor(
    `${finalName} ${canonicalZhName} ${finalFeaturesZh} ${lockedEnglishPrompt}`,
    aiSuggestedChroma,
    aiHasGreen
  );
  const hasGreenElements = aiHasGreen || dynamicChroma.hex !== '#00FF00';

  return {
    confidence,
    isRecognized,
    name: finalName,
    real_character_name: canonicalZhName,
    visual_tags: finalFeaturesZh || visualTraitTag,
    work: finalWork,
    romanizedName: rawRomanized,
    personalityTag: finalPersonality,
    userTitle: finalUserTitle,
    hasGreenElements,
    recommendedChromaKey: dynamicChroma.hex,
    appearanceFeaturesZh: finalFeaturesZh,
    appearancePrompt: lockedEnglishPrompt,
    englishIdentityPrompt: lockedEnglishPrompt,
    voicePack,
  };
}

/**
 * 【後台統一繁體中文 Key 解析器（字典優先 + AI 自動標準化）】
 * 無論玩家以英文 (`Frieren`)、日文 (`フリーレン`)、韓文 (`프리렌`)、簡體中文或任何語言輸入召喚角色，
 * 在送出查詢或寫入雲端快取池 (`character_key`) 之前，自動轉為統一的台灣繁體中文名稱（如 `芙莉蓮`）！
 */
export async function ensureCanonicalZhTwCharacterName(
  rawName: string,
  rawWork = '',
  hintZhName = '',
  romanizedName = ''
): Promise<string> {
  const cleanRaw = (rawName || '').trim();
  if (!cleanRaw) return '新角色';

  // 1. 先透過本地多語系字典與簡繁轉換嘗試同步解析
  const syncResolved = resolveCanonicalZhTwCharacterName(
    cleanRaw,
    romanizedName,
    rawWork
  );
  if (syncResolved && !hasNonChineseCharacters(syncResolved)) {
    registerDynamicZhTwCharacterMapping(cleanRaw, syncResolved);
    return syncResolved;
  }

  // 2. 若階段一 Vision 已提供純繁體中文的 hintZhName，且字典未命中其他外文角色，優先採用並註冊映射
  const cleanHint = resolveCanonicalZhTwCharacterName(hintZhName);
  if (cleanHint && !hasNonChineseCharacters(cleanHint)) {
    registerDynamicZhTwCharacterMapping(cleanRaw, cleanHint);
    return cleanHint;
  }

  // 3. 若輸入仍含外文字元（如未收錄於靜態字典的英文/日文/韓文/越文/泰文名稱），透過 AI 自動標準化為台灣繁體中文名稱
  if (hasNonChineseCharacters(syncResolved || cleanRaw)) {
    try {
      const prompt = `請將以下角色名稱轉換為「台灣繁體中文 (zh-TW)」最通用的官方標準角色名稱（若為自創英文/日文/韓文名字，請音譯或意譯為自然的繁體中文角色名，只回傳角色名字本身，不要括號或作品名）：
- 輸入角色名稱：「${cleanRaw}」
- 作品或提示：「${rawWork || romanizedName || '無'}」

請只回傳純 JSON：
{"canonicalNameZhTW": "繁體中文標準角色名"}`;

      const data = await callOfficialGeminiWithDiscovery(
        {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 500,
            responseMimeType: 'application/json',
            thinkingConfig: {
              thinkingBudget: 0,
            },
          },
        },
        'dialogue_flash_lite',
        8000
      );
      const parsed = parseRelaxedJson(extractGeminiTextFromResponse(data));
      const aiZh = resolveCanonicalZhTwCharacterName(
        String(parsed?.canonicalNameZhTW || '').trim()
      );
      if (aiZh && !hasNonChineseCharacters(aiZh)) {
        registerDynamicZhTwCharacterMapping(cleanRaw, aiZh);
        if (romanizedName) {
          registerDynamicZhTwCharacterMapping(romanizedName, aiZh);
        }
        return aiZh;
      }
    } catch {
      // 忽略網路異常，回退至 syncResolved
    }
  }

  return syncResolved || cleanRaw;
}

/**
 * 根據階段一確認的角色名稱、作品與（使用者可能手動修改過的）中文特徵，
 * 搭配原圖視覺參考，透過 `models/gemini-2.5-flash` 鎖定最終生圖用的 `englishIdentityPrompt`
 */
export async function resolveConfirmedCharacterAppearance(
  confirmedName: string,
  confirmedWork: string,
  confirmedFeaturesZh: string,
  existingEnglishPrompt: string,
  base64Image?: string,
  initialVision?: {
    isRecognized?: boolean;
    name?: string;
    real_character_name?: string;
    work?: string;
    romanizedName?: string;
    appearanceFeaturesZh?: string;
    appearancePrompt?: string;
    englishIdentityPrompt?: string;
  } | null
): Promise<{
  romanizedName: string;
  appearanceFeaturesZh: string;
  lockedEnglishPrompt: string;
}> {
  const cleanName = confirmedName.trim();
  const cleanWork = confirmedWork.trim();
  const cleanFeaturesZh = confirmedFeaturesZh.trim();

  const canonical = findCanonicalCharacter(cleanName, cleanWork);
  if (canonical && (!cleanFeaturesZh || cleanFeaturesZh === canonical.featuresZh)) {
    const lockedEnglishPrompt = compileLockedEnglishAppearancePrompt(
      cleanName || canonical.name,
      cleanWork || canonical.work,
      canonical.romanizedName,
      canonical.featuresZh,
      canonical.englishPrompt
    );
    return {
      romanizedName: canonical.romanizedName,
      appearanceFeaturesZh: canonical.featuresZh,
      lockedEnglishPrompt,
    };
  }

  // 檢查使用者是否未修改階段一辨識出的外觀與作品（含自創角/寵物僅補填名稱的情境），若無修改則 100% 複用階段一英文視覺錨點，0 次多餘 API 呼叫！
  const initialIdentity = (
    initialVision?.englishIdentityPrompt ||
    initialVision?.appearancePrompt ||
    existingEnglishPrompt ||
    ''
  ).trim();
  const initialFeaturesZh = (initialVision?.appearanceFeaturesZh || '').trim();
  const featuresUnchanged =
    !cleanFeaturesZh ||
    cleanFeaturesZh === initialFeaturesZh ||
    (!initialFeaturesZh &&
      cleanFeaturesZh === '純白短髮、明亮雙眸、精緻角色服裝');
  const workUnchanged = cleanWork === (initialVision?.work || '').trim();
  const nameMatchesVision =
    cleanName === (initialVision?.name || '').trim() ||
    (Boolean(initialVision?.real_character_name) &&
      cleanName === initialVision?.real_character_name?.trim()) ||
    initialVision?.isRecognized === false;
  const isUnchangedFromVision =
    initialIdentity.length > 40 &&
    featuresUnchanged &&
    workUnchanged &&
    nameMatchesVision;

  if (isUnchangedFromVision) {
    const rName =
      initialVision?.romanizedName?.trim() ||
      (cleanName
        ? `${cleanName}${cleanWork ? ` (${cleanWork})` : ''}`
        : 'Original Anime Character');
    return {
      romanizedName: rName,
      appearanceFeaturesZh: cleanFeaturesZh || initialFeaturesZh,
      lockedEnglishPrompt: compileLockedEnglishAppearancePrompt(
        cleanName,
        cleanWork,
        rName,
        cleanFeaturesZh || initialFeaturesZh,
        initialIdentity
      ),
    };
  }

  // 當使用者真的手動修改了外觀特徵或改名為其他作品角色時：
  // - 若已有 initialIdentity (>40字)：直接用超低成本 gemini-2.5-flash-lite ('dialogue_flash_lite') 純文字微調英文特徵，不再重傳 1024px 圖片
  // - 僅在缺少 initialIdentity 時才夾帶原圖走 'vision_flash'（皆強制 thinkingBudget: 0）
  if (cleanName || cleanFeaturesZh) {
    const parts: Array<Record<string, unknown>> = [];
    const needsImageReanalysis = initialIdentity.length <= 40;
    if (
      needsImageReanalysis &&
      base64Image &&
      base64Image.startsWith('data:image/')
    ) {
      try {
        const compressedRef = await compressBase64ForVision(
          base64Image,
          1024,
          0.92
        );
        const [meta, rawB64] = compressedRef.split(',');
        const mimeType =
          meta?.match(/data:(image\/[^;]+);base64/)?.[1] || 'image/jpeg';
        if (rawB64) {
          parts.push({
            inlineData: {
              mimeType,
              data: rawB64,
            },
          });
        }
      } catch {
        // ignore compression error and proceed with text prompt
      }
    }

    const queryPrompt = `使用者正在召喚 Q 版角色，確認資訊如下：
- 角色名稱：「${cleanName || '自創角色'}」
- 作品名稱：「${cleanWork || '未指定'}」
- 使用者確認/手動修改後的最新中文外觀特徵：「${
      cleanFeaturesZh || '請依據圖片與該角色標準官方設定'
    }」
- 初始視覺錨點參考：「${initialIdentity || '無'}」

請將上述「角色官方英文/羅馬拼音名稱 + 作品英文名」與「使用者最新的中文外觀特徵（加上圖片中的關鍵特徵）」100% 完整翻譯並整合為專門給 AI 生圖模型讀取的英文提示詞 "englishIdentityPrompt"。
【抗低畫質污染鐵則】：完全忽略上傳參考圖中的任何模糊、馬賽克、低解析度或 JPEG 壓縮噪點，只提取乾淨清晰的設計特徵（髮色、髮型、瞳色、頭飾、服裝、配件），嚴禁在 "englishIdentityPrompt" 中出現 blurry, pixelated, lowres 等字眼！
必須嚴格包含：
1. 角色官方英文/日文羅馬拼音名與作品英文名（如 "Character: Bailu (Honkai: Star Rail)"、"Character: Shirakami Fubuki (Hololive)"）。
2. 精確髮色與髮型（含 Hex 色碼與反面排除，例如紫藍髮必須寫 "deep violet-blue hair (#3B3B98, strictly NOT green hair)"）。
3. 頭頂所有標誌性特徵（如龍角 "cyan dragon horns on head"、額頭印記 "gold forehead mark"、獸耳、帽子、髮飾、呆毛，明確寫出顏色與形狀）。
4. 精確瞳色與臉部特徵。
5. 完整服裝款式、主副配色、鞋子與身後配件（如龍尾 "dragon tail"、獸尾、翅膀）。

請只回傳純 JSON（不要 markdown）：
{
  "romanizedName": "Character Official English/Romanized Name (English Work Title)",
  "appearanceFeaturesZh": "整合後的繁體中文外觀特徵",
  "englishIdentityPrompt": "Character: [Official English Name] ([English Work Name]), 1girl/1boy, solo, EXACT hair color: ..., head features: ..., EXACT eye color: ..., outfit: ..."
}`;

    parts.push({ text: queryPrompt });

    try {
      const data = await callOfficialGeminiWithDiscovery(
        {
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 500,
            responseMimeType: 'application/json',
            thinkingConfig: {
              thinkingBudget: 0,
            },
          },
        },
        needsImageReanalysis ? 'vision_flash' : 'dialogue_flash_lite',
        GEMINI_PROXY_TIMEOUT_MS
      );

      const parsed = parseRelaxedJson(extractGeminiTextFromResponse(data));
      const resolvedIdentity = String(
        parsed?.englishIdentityPrompt || parsed?.englishAppearancePrompt || ''
      ).trim();

      if (parsed && resolvedIdentity) {
        const rName = String(parsed.romanizedName || cleanName).trim();
        const fZh =
          cleanFeaturesZh || String(parsed.appearanceFeaturesZh || '').trim();
        return {
          romanizedName: rName,
          appearanceFeaturesZh: fZh,
          lockedEnglishPrompt: compileLockedEnglishAppearancePrompt(
            cleanName,
            cleanWork,
            rName,
            fZh,
            resolvedIdentity
          ),
        };
      }
    } catch {
      // 雲端通道忙碌時自動回退至本地特徵編譯
    }
  }

  return {
    romanizedName: 'Custom Original Character',
    appearanceFeaturesZh: cleanFeaturesZh,
    lockedEnglishPrompt: compileLockedEnglishAppearancePrompt(
      cleanName,
      cleanWork,
      'Custom Original Character',
      cleanFeaturesZh,
      existingEnglishPrompt
    ),
  };
}

/**
 * 將單次生成的 2x2 四宮格圖片進行「Canvas 十字切分 + 綠幕去背 (#00FF00) + 單一主體提取 (isolateSingleMainSubject) + 自動邊界裁切 (Auto-Trim)」
 * 嚴禁使用會切掉角色腳部或頭頂的 6% 盲目削邊！完整保留每一象限 100% 畫布範圍！
 */
export async function slice2x2GridAndProcessQuadrants(
  gridDataUrl: string,
  onProgress?: (stepText: string) => void
): Promise<CharacterSprites> {
  let img: HTMLImageElement;
  try {
    img = await loadImageCrossOriginSafe(gridDataUrl);
  } catch {
    throw new Error('⚠️ 目前無法使用：角色動作圖片載入失敗，請重試');
  }
  const rawQuadrants = (() => {
      const w = img.naturalWidth || img.width || 1024;
      const h = img.naturalHeight || img.height || 1024;
      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = w;
      fullCanvas.height = h;
      const ctx = fullCanvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      // 在中央 45%~55% 區間自動尋找背板色（#00FF00 綠幕 / #FF00FF 洋紅幕 / #0000FF 藍幕）像素比例最高（最乾淨無角色阻擋）的垂直與水平十字切割線
      const isChromaBgSample = (r: number, g: number, b: number): boolean =>
        (g > 110 && g - r > 28 && g - b > 28) ||
        (r > 110 && b > 110 && Math.min(r, b) - g > 28) ||
        (b > 115 && b - r > 30 && b - g > 26);

      let splitX = Math.floor(w / 2);
      let maxBgCol = -1;
      const xStart = Math.floor(w * 0.45);
      const xEnd = Math.ceil(w * 0.55);
      for (let x = xStart; x <= xEnd; x++) {
        let bgCnt = 0;
        for (let y = 0; y < h; y += 2) {
          const idx = (y * w + x) * 4;
          if (isChromaBgSample(data[idx], data[idx + 1], data[idx + 2])) {
            bgCnt++;
          }
        }
        if (bgCnt > maxBgCol) {
          maxBgCol = bgCnt;
          splitX = x;
        }
      }

      let splitY = Math.floor(h / 2);
      let maxBgRow = -1;
      const yStart = Math.floor(h * 0.45);
      const yEnd = Math.ceil(h * 0.55);
      for (let y = yStart; y <= yEnd; y++) {
        let bgCnt = 0;
        for (let x = 0; x < w; x += 2) {
          const idx = (y * w + x) * 4;
          if (isChromaBgSample(data[idx], data[idx + 1], data[idx + 2])) {
            bgCnt++;
          }
        }
        if (bgCnt > maxBgRow) {
          maxBgRow = bgCnt;
          splitY = y;
        }
      }

      // 取消盲目 6% 削邊！只針對中央十字分割線退讓 2px，外緣保留 100% 完整高度與寬度，確保腳底、鞋子、裙擺、尾巴與頭頂龍角/獸耳絕不被切斷！
      const centerInset = 2;

      const extractQuad = (
        sx: number,
        sy: number,
        sw: number,
        sh: number
      ): string => {
        const qCanvas = document.createElement('canvas');
        qCanvas.width = Math.max(32, sw);
        qCanvas.height = Math.max(32, sh);
        const qCtx = qCanvas.getContext('2d')!;
        qCtx.imageSmoothingEnabled = true;
        qCtx.imageSmoothingQuality = 'high';
        qCtx.drawImage(
          fullCanvas,
          sx,
          sy,
          sw,
          sh,
          0,
          0,
          qCanvas.width,
          qCanvas.height
        );
        return qCanvas.toDataURL('image/png');
      };

      return {
        idle: extractQuad(0, 0, splitX - centerInset, splitY - centerInset),
        happy: extractQuad(
          splitX + centerInset,
          0,
          w - splitX - centerInset,
          splitY - centerInset
        ),
        angry: extractQuad(
          0,
          splitY + centerInset,
          splitX - centerInset,
          h - splitY - centerInset
        ),
        panic: extractQuad(
          splitX + centerInset,
          splitY + centerInset,
          w - splitX - centerInset,
          h - splitY - centerInset
        ),
      };
  })();

  onProgress?.('✨ 正在為她換上可愛的Q版造型...');

  const [idle, happy, angry, panic] = await Promise.all([
    removeChromaKeyAndBackground(rawQuadrants.idle),
    removeChromaKeyAndBackground(rawQuadrants.happy),
    removeChromaKeyAndBackground(rawQuadrants.angry),
    removeChromaKeyAndBackground(rawQuadrants.panic),
  ]);

  return { idle, happy, angry, panic };
}

/**
 * 【模式 A：🖼️ 原圖直出不重繪模式】
 * 完全跳過 AI 生圖步驟，100% 保留使用者上傳的原圖外觀，僅執行智慧去背、單一主體提取與透明邊界裁切
 */
export async function processDirectOriginalImageToSprites(
  base64Image: string
): Promise<CharacterSprites> {
  const safeBoundedImage = await downscaleImageDataUrlMaxEdge(
    base64Image,
    1024,
    'image/png'
  );
  const cleanPng = await removeChromaKeyAndBackground(safeBoundedImage, {
    skipMainSubjectIsolation: true,
  });
  const cappedPng = await downscaleImageDataUrlMaxEdge(
    cleanPng,
    1024,
    'image/png'
  );
  return {
    idle: cappedPng,
    happy: cappedPng,
    angry: cappedPng,
    panic: cappedPng,
  };
}

/**
 * 【四、單次 2x2 四動作生圖（強制注入角色中英文名稱 + 完整特徵 + 原圖視覺參考）】
 */
export async function generateFourConsistentChibiSprites(
  characterIdentityAnchor: string,
  onProgress: (stepText: string) => void,
  charName: string,
  customSeed?: number,
  options?: {
    characterHeader?: string;
    workHeader?: string;
    referenceImageBase64?: string;
    recommendedChromaKey?: ChromaKeyHex;
    isVipFreeReroll?: boolean;
  }
): Promise<CharacterSprites> {
  const lockedSeed =
    customSeed ?? Math.floor(100000 + Math.random() * 899999);

  const gridSheetPrompt = buildChibi2x2GridSheetPrompt(
    characterIdentityAnchor,
    options?.characterHeader || charName,
    options?.workHeader || '',
    '',
    options?.recommendedChromaKey
  );

  // 嚴格單次發送生圖請求（移除背景重試迴圈，防止超時或異常時偷燒雙倍費用；失敗會自動走後端退票保護）
  onProgress(
    `🎨 正在雲端繪製【${charName}】的 Q 版立繪與表情差分 (3/3)...`
  );

  const { dataUrl } = await callOfficialGoogleImageGenerate(
    gridSheetPrompt,
    lockedSeed,
    GEMINI_PROXY_TIMEOUT_MS,
    options?.referenceImageBase64,
    Boolean(options?.isVipFreeReroll)
  );

  const sliced = await slice2x2GridAndProcessQuadrants(dataUrl, onProgress);
  if (sliced?.idle && sliced.idle.trim()) {
    return sliced;
  }
  throw new Error('⚠️ 目前無法使用：AI 生圖未回傳有效角色圖片');
}

/**
 * 快取池秒速出圖過場動畫（0 AI 審查、極速回饋）
 */
async function playFakeSoulDrawingAnimation(
  onProgress: (stepText: string) => void
): Promise<void> {
  onProgress('✨ 正在注入靈魂繪製中...');
  await new Promise((resolve) => window.setTimeout(resolve, 280));
  onProgress('✨ 正在雕琢 4 種表情動作與精細去背...');
  await new Promise((resolve) => window.setTimeout(resolve, 260));
}

function canReuseInitialVoicePack(
  initialVision:
    | {
        isRecognized?: boolean;
        name?: string;
        real_character_name?: string;
        personalityTag?: string;
        voicePack?: VoicePack;
      }
    | null
    | undefined,
  finalName: string,
  finalPersonality: string
): boolean {
  if (!initialVision?.voicePack) return false;
  if (finalPersonality !== (initialVision.personalityTag || '').trim()) {
    return false;
  }
  if (initialVision.isRecognized === false && finalName === '新角色') {
    return true;
  }
  return (
    finalName === (initialVision.name || '').trim() ||
    (Boolean(initialVision.real_character_name) &&
      finalName === initialVision.real_character_name?.trim())
  );
}

/**
 * 【階段二：雲端審核快取池與「重新繪製」嚴格分流邏輯】
 * 1. 只有「站長審核通過 (`status = 'approved'`, `is_approved = true`)」的圖才能進入公開雲端快取池被讀取！
 * 2. 情境 A（初次召喚：`!mustForceRegenerate`）：
 *    - 優先查詢雲端是否有該角色 `status = 'approved'`（`is_approved = true`）的已審核圖片（若有多組則隨機挑選一組）。
 *    - 若有已審核快取：直接回傳該雲端圖片供使用者預覽，省下 AI 繪圖時間與額度。
 *    - 若無已審核快取：呼叫 AI 為該名使用者現場繪製全新 4 動作立繪，並以 `status = 'pending'` (`is_approved = false`) 寫入後台等待站長審核。
 * 3. 情境 B（在步驟 3 點擊「🔄 重新繪製」：`mustForceRegenerate === true`）：
 *    - 強制跳過所有雲端與本地快取查詢！
 *    - 100% 強制呼叫 AI 重新繪製一組全新的 4 動作立繪（使用全新隨機 Seed 與防快取標記），完成後同樣以 `status = 'pending'` (`is_approved = false`) 寫入後台待審。
 */
export async function generateConfirmedChibiStage2(params: {
  base64Image: string;
  confirmedName: string;
  confirmedWork: string;
  confirmedPersonality: string;
  confirmedUserTitle?: string;
  confirmedFeaturesZh: string;
  initialVision: {
    isRecognized?: boolean;
    name?: string;
    real_character_name?: string;
    work?: string;
    romanizedName?: string;
    personalityTag?: string;
    userTitle?: string;
    hasGreenElements?: boolean;
    recommendedChromaKey?: ChromaKeyHex;
    appearanceFeaturesZh?: string;
    appearancePrompt?: string;
    englishIdentityPrompt?: string;
    voicePack?: VoicePack;
  } | null;
  forceRegenerate?: boolean;
  forceReroll?: boolean;
  isVipFreeReroll?: boolean;
  directOriginalMode?: boolean;
  isImageGenPaused?: boolean;
  ownedSpriteUrls?: string[];
  excludeVariantIds?: string[];
  onProgress: (stepText: string) => void;
}): Promise<{
  finalName: string;
  finalWork: string;
  finalPersonality: string;
  finalUserTitle: string;
  finalFeaturesZh: string;
  finalAppearancePrompt: string;
  finalVoicePack: VoicePack;
  sprites: CharacterSprites;
  fromCachePool: boolean;
  ticketAlreadyConsumedOnServer?: boolean;
  authoritativeQuotaState?: AuthoritativeQuotaState | null;
  activeVersion: CachedCharacterVersion;
  allPoolVersions: CachedCharacterVersion[];
  realCharacterNameZhTW?: string;
}> {
  const {
    base64Image,
    confirmedName,
    confirmedWork,
    confirmedPersonality,
    confirmedUserTitle = '',
    confirmedFeaturesZh,
    initialVision,
    forceRegenerate = false,
    forceReroll = false,
    isVipFreeReroll = false,
    directOriginalMode = false,
    isImageGenPaused = false,
    ownedSpriteUrls = [],
    excludeVariantIds = [],
    onProgress,
  } = params;

  const mustForceRegenerate = Boolean(forceRegenerate || forceReroll);

  const finalName =
    confirmedName.trim() || initialVision?.name?.trim() || '新角色';
  const finalWork = confirmedWork.trim() || initialVision?.work?.trim() || '';
  const finalPersonality =
    confirmedPersonality.trim() ||
    initialVision?.personalityTag?.trim() ||
    '元氣活潑';
  const finalUserTitle =
    confirmedUserTitle.trim() ||
    initialVision?.userTitle?.trim() ||
    inferDefaultUserTitle(finalName, finalWork);
  const currentLang = getCurrentLanguage();

  // 模式 A：【🖼️ 原圖直出不重繪模式】—— 0 生圖 API 成本！
  if (directOriginalMode) {
    onProgress(`✨ 正在凝聚【${finalName}】的Q版靈魂與專屬性格...`);
    const [sprites, rawVoicePack] = await Promise.all([
      processDirectOriginalImageToSprites(base64Image),
      canReuseInitialVoicePack(initialVision, finalName, finalPersonality)
        ? Promise.resolve(initialVision!.voicePack!)
        : generateCharacterVoicePack(
            finalName,
            finalPersonality,
            finalWork,
            finalUserTitle
          ),
    ]);

    const voicePack = adaptVoicePackToUserTitle(
      rawVoicePack,
      finalUserTitle,
      initialVision?.userTitle
    );

    const directVersion: CachedCharacterVersion = {
      versionId: `direct-${Date.now()}`,
      createdAt: Date.now(),
      characterName: finalName,
      sourceWork: finalWork,
      personalityTag: finalPersonality,
      userTitle: finalUserTitle,
      appearanceFeaturesZh: confirmedFeaturesZh.trim() || '原圖直出保留外觀',
      appearancePrompt: 'direct_original_image',
      sprites,
      voicePack,
    };

    return {
      finalName,
      finalWork,
      finalPersonality,
      finalUserTitle,
      finalFeaturesZh: directVersion.appearanceFeaturesZh,
      finalAppearancePrompt: directVersion.appearancePrompt,
      finalVoicePack: voicePack,
      sprites,
      fromCachePool: false,
      activeVersion: directVersion,
      allPoolVersions: [directVersion],
    };
  }

  // =========================================================================
  // 【步驟 1：將任何語言輸入的角色名稱自動標準化為統一的繁體中文名稱 (`canonicalZhName`)】
  // =========================================================================
  const sameAsInitialName = Boolean(
    (initialVision?.name &&
      finalName.toLowerCase() === initialVision.name.trim().toLowerCase()) ||
      (initialVision?.real_character_name &&
        finalName.toLowerCase() ===
          initialVision.real_character_name.trim().toLowerCase())
  );
  const canonicalZhName =
    initialVision?.isRecognized === false && !sameAsInitialName
      ? resolveCanonicalZhTwCharacterName(finalName) || finalName
      : await ensureCanonicalZhTwCharacterName(
          finalName,
          finalWork,
          sameAsInitialName ? initialVision?.real_character_name || '' : '',
          initialVision?.romanizedName || ''
        );

  // =========================================================================
  // 【步驟 2：僅限「初次召喚 (`!mustForceRegenerate`) 且非自備金鑰 (`!usingByok`)」才透過後端權威閘道領取已審核雲端快取！】
  // P0-4 FIX:
  //   1) BYOK 模式 100% 走玩家自己的 API Key 現場生圖，嚴禁白嫖開發者雲端快取池！
  //   2) 非 BYOK 一律呼叫後端 `claimCacheSummon`（原子扣 1 張召喚券後才回傳立繪 URL，絕不提前公開表資料）！
  //   3) P2-11 FIX: 命中雲端快取不消耗 Gemini API 成本，因此即使 `isImageGenPaused` 仍可正常領取快取；
  //      僅在未命中快取、即將呼叫付費 Gemini 生圖前若 `isImageGenPaused === true` 才擋下並顯示暫停欠條（0 扣券）！
  // =========================================================================
  const usingByok = hasCustomGeminiApiKey();
  if (!mustForceRegenerate && !usingByok) {
    const buildCandidateVariantKeys = (raw: string): string[] => {
      const pKey = normalizeCharacterVariantKey(raw);
      const rKey = normalizeCharacterCacheKey(raw);
      const lKey = (raw || '')
        .replace(/[(（《].*?[)）》]/g, '')
        .trim()
        .replace(/\s+/g, '')
        .toLowerCase();
      return [pKey, rKey, lKey].filter(Boolean);
    };
    const variantKeys = Array.from(
      new Set([
        ...buildCandidateVariantKeys(canonicalZhName),
        ...(canonicalZhName !== finalName
          ? buildCandidateVariantKeys(finalName)
          : []),
      ])
    );
    const effectiveFeatures =
      confirmedFeaturesZh.trim() ||
      initialVision?.appearanceFeaturesZh?.trim() ||
      '';
    const genericTraitKey = normalizeCharacterCacheKey(
      deriveGenericTraitCharacterName(
        canonicalZhName,
        '',
        effectiveFeatures,
        finalPersonality
      )
    );
    const sharedKeys = Array.from(
      new Set(
        [
          genericTraitKey,
          normalizeCharacterCacheKey(canonicalZhName),
          normalizeCharacterCacheKey(
            canonicalZhName.replace(/[(（《].*?[)）》]/g, '')
          ),
          normalizeCharacterCacheKey(finalName),
        ].filter(Boolean)
      )
    );

    const serverCacheClaim = await claimCacheSummonServer({
      variantKeys,
      sharedKeys,
      ownedSpriteUrls,
      excludeVariantIds,
    });

    if (serverCacheClaim.hit && !serverCacheClaim.ok) {
      const isNetErr = serverCacheClaim.error === 'NETWORK_ERROR';
      throw new GeminiProxyError({
        code: serverCacheClaim.error || 'INSUFFICIENT_TICKETS',
        message: isNetErr
          ? '⚠️ 連線至伺服器扣除召喚券逾時，未消耗任何票券，請檢查網路後再試'
          : '召喚券餘額不足',
        status: isNetErr ? 503 : 402,
        refunded: false,
      });
    }

    if (
      serverCacheClaim.ok &&
      serverCacheClaim.hit &&
      serverCacheClaim.sourceTable === 'variant_pool' &&
      serverCacheClaim.chosenVariant
    ) {
      const chosenVariant =
        serverCacheClaim.chosenVariant as unknown as CharacterVariantSlotItem;
      const poolRow = (serverCacheClaim.poolRow || {}) as {
        personality?: string;
        dialogues?: VoicePack;
      };

      await playFakeSoulDrawingAnimation(onProgress);

      let cleanedSprites = chosenVariant.sprites;
      try {
        if (cleanedSprites.idle?.startsWith('data:')) {
          cleanedSprites = await cleanSpriteSheetBorders(cleanedSprites);
        }
      } catch {
        // keep public URL sprites
      }

      const nameUnchanged = canReuseInitialVoicePack(
        initialVision,
        finalName,
        finalPersonality
      );

      let baseDialogues: VoicePack;
      if (currentLang === 'zh-TW') {
        baseDialogues =
          (nameUnchanged ? initialVision?.voicePack : undefined) ||
          chosenVariant.voicePack ||
          poolRow.dialogues ||
          (await generateCharacterVoicePack(
            finalName,
            finalPersonality,
            finalWork,
            finalUserTitle
          ).catch(() => MIO_VOICE_PACK));
      } else {
        baseDialogues =
          (nameUnchanged ? initialVision?.voicePack : undefined) ||
          (await generateCharacterVoicePack(
            finalName,
            finalPersonality,
            finalWork,
            finalUserTitle
          ).catch(() => chosenVariant.voicePack || MIO_VOICE_PACK));
      }

      const adaptedVoicePack = adaptVoicePackToUserTitle(
        baseDialogues,
        finalUserTitle,
        chosenVariant.userTitle || initialVision?.userTitle
      );

      const cachedVersion: CachedCharacterVersion = {
        versionId: chosenVariant.id || `var-${Date.now()}`,
        createdAt: chosenVariant.createdAt || Date.now(),
        characterName: finalName,
        sourceWork: finalWork || chosenVariant.sourceWork || '',
        personalityTag:
          finalPersonality || poolRow.personality || '元氣活潑',
        userTitle: finalUserTitle,
        appearanceFeaturesZh:
          confirmedFeaturesZh.trim() ||
          chosenVariant.appearanceFeaturesZh ||
          initialVision?.appearanceFeaturesZh ||
          '',
        appearancePrompt:
          chosenVariant.appearancePrompt ||
          initialVision?.appearancePrompt ||
          '',
        sprites: cleanedSprites,
        voicePack: adaptedVoicePack,
        status: 'approved',
        is_approved: true,
        fromCachePool: true,
      };

      return {
        finalName: cachedVersion.characterName,
        finalWork: cachedVersion.sourceWork,
        finalPersonality: cachedVersion.personalityTag,
        finalUserTitle,
        finalFeaturesZh: cachedVersion.appearanceFeaturesZh,
        finalAppearancePrompt: cachedVersion.appearancePrompt,
        finalVoicePack: adaptedVoicePack,
        sprites: cleanedSprites,
        fromCachePool: true,
        ticketAlreadyConsumedOnServer: Boolean(serverCacheClaim.ticketAlreadyConsumed),
        authoritativeQuotaState: serverCacheClaim.state ?? null,
        activeVersion: cachedVersion,
        allPoolVersions: [cachedVersion],
        realCharacterNameZhTW: canonicalZhName,
      };
    }

    if (
      serverCacheClaim.ok &&
      serverCacheClaim.hit &&
      serverCacheClaim.sourceTable === 'shared_pool' &&
      serverCacheClaim.sharedRow
    ) {
      const mapped = mapRowToCloudRecord(serverCacheClaim.sharedRow);
      if (mapped.sprites.idle) {
        await playFakeSoulDrawingAnimation(onProgress);
        let cleanedSprites = mapped.sprites;
        try {
          if (cleanedSprites.idle?.startsWith('data:')) {
            cleanedSprites = await cleanSpriteSheetBorders(cleanedSprites);
          }
        } catch {
          // keep original approved sprites if CORS or external URL
        }

        const nameUnchanged = canReuseInitialVoicePack(
          initialVision,
          finalName,
          finalPersonality
        );

        const rawBasePack =
          currentLang === 'zh-TW'
            ? mapped.voice_pack
            : (nameUnchanged ? initialVision?.voicePack : undefined) ||
              (await generateCharacterVoicePack(
                finalName,
                finalPersonality,
                finalWork,
                finalUserTitle
              ).catch(() => mapped.voice_pack));

        const adaptedVoicePack = adaptVoicePackToUserTitle(
          rawBasePack,
          finalUserTitle,
          mapped.user_title
        );

        const cleanedVersion: CachedCharacterVersion = {
          versionId: `cloud-${mapped.id}`,
          createdAt: Date.parse(mapped.created_at) || Date.now(),
          characterName: finalName,
          sourceWork: finalWork || mapped.source_work,
          personalityTag: finalPersonality || mapped.personality_tag,
          userTitle: finalUserTitle,
          appearanceFeaturesZh:
            confirmedFeaturesZh.trim() || mapped.appearance_features_zh,
          appearancePrompt: mapped.appearance_prompt,
          sprites: cleanedSprites,
          voicePack: adaptedVoicePack,
          status: 'approved',
          is_approved: true,
          fromCachePool: true,
        };
        return {
          finalName,
          finalWork: cleanedVersion.sourceWork,
          finalPersonality: cleanedVersion.personalityTag,
          finalUserTitle,
          finalFeaturesZh: cleanedVersion.appearanceFeaturesZh,
          finalAppearancePrompt: cleanedVersion.appearancePrompt,
          finalVoicePack: adaptedVoicePack,
          sprites: cleanedSprites,
          fromCachePool: true,
          ticketAlreadyConsumedOnServer: Boolean(serverCacheClaim.ticketAlreadyConsumed),
          authoritativeQuotaState: serverCacheClaim.state ?? null,
          activeVersion: cleanedVersion,
          allPoolVersions: [cleanedVersion],
          realCharacterNameZhTW: canonicalZhName,
        };
      }
    }
  }

  // P2-11 FIX: Only block live Gemini image generation when paused (cloud cache hits above already succeeded with $0 Gemini API cost!)
  if (!usingByok && isImageGenPaused) {
    throw new GeminiProxyError({
      code: 'IMAGE_GEN_PAUSED',
      message: 'IMAGE_GEN_PAUSED',
      status: 503,
      refunded: false,
    });
  }

  // =========================================================================
  // 【步驟 3：無已審核快取（或使用者點擊「🔄 重新繪製」`mustForceRegenerate === true`）】
  // 100% 強制呼叫 AI 繪製全新 4 動作立繪，並將新圖以 `status = 'pending'`, `is_approved = false` 寫入後台等待站長審核！
  // =========================================================================
  onProgress(
    mustForceRegenerate
      ? `🎨 正在為【${finalName}】重新注入靈魂繪製全新 4 動作造型 (1/3)...`
      : '✨ 正在鎖定角色外觀特徵與靈魂設定 (1/3)...'
  );

  const resolvedAppearance = await resolveConfirmedCharacterAppearance(
    finalName,
    finalWork,
    confirmedFeaturesZh,
    initialVision?.englishIdentityPrompt || initialVision?.appearancePrompt || '',
    base64Image,
    initialVision
  );

  const nameOrPersonaChanged = !canReuseInitialVoicePack(
    initialVision,
    finalName,
    finalPersonality
  );

  if (nameOrPersonaChanged) {
    onProgress(`✨ 正在為【${finalName}】撰寫 30 句專屬性格台詞 (2/3)...`);
  }

  const rawVoicePack = nameOrPersonaChanged
    ? await generateCharacterVoicePack(
        finalName,
        finalPersonality,
        finalWork,
        finalUserTitle
      )
    : initialVision!.voicePack!;

  const finalVoicePack = adaptVoicePackToUserTitle(
    rawVoicePack,
    finalUserTitle,
    initialVision?.userTitle
  );

  const characterHeader =
    resolvedAppearance.romanizedName &&
    !resolvedAppearance.romanizedName.includes(canonicalZhName)
      ? `${canonicalZhName} / ${resolvedAppearance.romanizedName}`
      : canonicalZhName || finalName || resolvedAppearance.romanizedName;

  const freshSeed = Math.floor(100000 + Math.random() * 899999);
  const recommendedChromaKey: ChromaKeyHex | undefined =
    initialVision?.recommendedChromaKey ||
    (initialVision?.hasGreenElements ? '#FF00FF' : undefined);
  const sprites = await generateFourConsistentChibiSprites(
    resolvedAppearance.lockedEnglishPrompt,
    onProgress,
    finalName,
    freshSeed,
    {
      characterHeader,
      workHeader: finalWork,
      referenceImageBase64: base64Image,
      recommendedChromaKey,
      isVipFreeReroll,
    }
  );

  if (!sprites || !sprites.idle || !sprites.idle.trim()) {
    throw new Error('⚠️ 目前無法使用：AI 生圖未回傳有效角色圖片');
  }

  // 生成成功後，自動計算去背完整度與畫質評分 (qualityScore)，
  // 並強制以 `status = 'pending'`, `is_approved = false` 寫入雲端審核佇列與 `character_variant_pool` 待審槽位！
  const qualityScore = await evaluateChibiSpriteQualityScore(sprites);
  const newVariantId = `var_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  // 若使用自備 BYOK API Key，完全獨立直連且絕不寫入開發者共享雲端審核/快取池（開發者不對 BYOK 生成內容負責）
  let submittedPendingRecordId: string | undefined;
  if (!hasCustomGeminiApiKey()) {
    try {
      const pendingRes = await submitSelectedCharacterToPendingPool({
        characterName: canonicalZhName,
        sourceWork: finalWork,
        personalityTag: finalPersonality,
        userTitle: finalUserTitle,
        appearanceFeaturesZh: resolvedAppearance.appearanceFeaturesZh,
        appearancePrompt: resolvedAppearance.lockedEnglishPrompt,
        sprites,
        voicePack: finalVoicePack,
        qualityScore,
      });
      submittedPendingRecordId = pendingRes.record?.id;
    } catch {
      // 靜默忽略背景送審異常，不影響玩家當下預覽與召喚體驗
    }
  }

  const generatedCandidateVersion: CachedCharacterVersion = {
    versionId: newVariantId,
    createdAt: Date.now(),
    characterName: finalName,
    sourceWork: finalWork,
    personalityTag: finalPersonality,
    userTitle: finalUserTitle,
    appearanceFeaturesZh: resolvedAppearance.appearanceFeaturesZh,
    appearancePrompt: resolvedAppearance.lockedEnglishPrompt,
    sprites,
    voicePack: finalVoicePack,
    status: 'pending',
    is_approved: false,
    fromCachePool: false,
    submittedPendingRecordId,
  };

  return {
    finalName,
    finalWork,
    finalPersonality,
    finalUserTitle,
    finalFeaturesZh: resolvedAppearance.appearanceFeaturesZh,
    finalAppearancePrompt: resolvedAppearance.lockedEnglishPrompt,
    finalVoicePack,
    sprites,
    fromCachePool: false,
    activeVersion: generatedCandidateVersion,
    allPoolVersions: [generatedCandidateVersion],
    realCharacterNameZhTW: canonicalZhName,
  };
}

/**
 * 安全截斷桌寵對話氣泡文字（若超過 80 字則自動截斷並加上 `...`，防止氣泡破版超出螢幕）
 */
export function truncateBubbleReply(text: string, maxChars = 80): string {
  const clean = sliceByCodePoints(String(text || '').trim(), Math.max(0, maxChars * 4)).trim();
  const codePoints = Array.from(clean);
  if (codePoints.length <= maxChars) return clean;
  return `${codePoints.slice(0, maxChars).join('').trim()}...`;
}

/**
 * 底部打字聊天功能：
 * - 強制將玩家單次輸入截斷在 100 字以內
 * - 歷史對話紀錄（Chat History）依 VIP 身分動態決定：
 *   - 一般免費玩家（非 VIP）：保留最近 6 則訊息（3 輪問答，`slice(-6)`）
 *   - Mochi VIP 尊享玩家（含站長）：擴充至最近 20 則訊息（10 輪問答，`slice(-20)`）
 *   - 每則歷史訊息最多取前 120 字，兼顧深度記憶與輕量回應速度
 * - `generationConfig` 設定 `maxOutputTokens: 150`，System Prompt 硬性規定 1～2 句、總字數不超過 45 字
 * - 內建 10 秒 `AbortController` 超時保護（超過 10 秒未回應立即中止，由前端自動退回角色內建台詞且不扣小魚乾）
 */
export const FREE_CHAT_MEMORY_LIMIT = 6;
export const VIP_CHAT_MEMORY_LIMIT = 10;

export interface ChatCharacterContext {
  realCharacterName?: string;
  sourceWork?: string;
  personalityTag?: string;
  customPersonality?: string;
  appearanceFeaturesZh?: string;
  visualTags?: string;
  customDailyLines?: string;
  affectionLevel?: number;
}

/**
 * 動態取得使用者裝置當下的「真實本地時間、星期幾與作息時段（早/午/晚/深夜）」，
 * 注入聊天 System Prompt 防止 AI 亂猜時間或日夜顛倒。
 */
function buildCurrentLocalTimeContext(): {
  dateTimeStr: string;
  weekdayStr: string;
  periodStr: string;
} {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');

  const tzOffsetMin = -now.getTimezoneOffset();
  const tzSign = tzOffsetMin >= 0 ? '+' : '-';
  const tzAbsHours = Math.floor(Math.abs(tzOffsetMin) / 60);
  const tzAbsMins = Math.abs(tzOffsetMin) % 60;
  const tzLabel =
    tzAbsMins > 0
      ? `UTC${tzSign}${tzAbsHours}:${String(tzAbsMins).padStart(2, '0')}`
      : `UTC${tzSign}${tzAbsHours}`;

  const weekdaysZh = [
    '星期日 (Sunday)',
    '星期一 (Monday)',
    '星期二 (Tuesday)',
    '星期三 (Wednesday)',
    '星期四 (Thursday)',
    '星期五 (Friday)',
    '星期六 (Saturday)',
  ];
  const weekdayStr = weekdaysZh[now.getDay()] || '星期一';

  const hour = now.getHours();
  let periodStr = '白天';
  if (hour >= 5 && hour < 9) {
    periodStr = '清晨／早晨 (Early Morning, 05:00-08:59)';
  } else if (hour >= 9 && hour < 12) {
    periodStr = '上午 (Morning, 09:00-11:59)';
  } else if (hour >= 12 && hour < 14) {
    periodStr = '中午／午休時段 (Noon, 12:00-13:59)';
  } else if (hour >= 14 && hour < 18) {
    periodStr = '下午 (Afternoon, 14:00-17:59)';
  } else if (hour >= 18 && hour < 22) {
    periodStr = '晚上 (Evening, 18:00-21:59)';
  } else {
    periodStr = '深夜／凌晨 (Late Night, 22:00-04:59)';
  }

  return {
    dateTimeStr: `${yyyy}-${mm}-${dd} ${hh}:${min} (${tzLabel})`,
    weekdayStr,
    periodStr,
  };
}

/**
 * 從角色的專屬台詞包 (`voicePack`) 與玩家自訂日常台詞 (`customDailyLines`) 萃取代表性口癖範例，
 * 作為聊天時的說話語氣與自稱錨點（避免角色聊一聊脫離人設或忘記口癖）。
 */
function extractVoicePackStyleAnchors(
  voicePack?: VoicePack | null,
  customDailyLines = ''
): string[] {
  const samples: string[] = [];
  const pushClean = (line?: string) => {
    const clean = (line || '').trim();
    if (clean && !samples.includes(clean) && samples.length < 6) {
      samples.push(sliceByCodePoints(clean, 80));
    }
  };

  if (customDailyLines && customDailyLines.trim()) {
    const customList = customDailyLines
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const c of customList.slice(0, 2)) {
      pushClean(c);
    }
  }

  if (voicePack) {
    if (Array.isArray(voicePack.idle)) {
      pushClean(voicePack.idle[0]);
      pushClean(voicePack.idle[1]);
    }
    if (Array.isArray(voicePack.pet)) {
      pushClean(voicePack.pet[0]);
      pushClean(voicePack.pet[1]);
    }
    if (Array.isArray(voicePack.poke)) {
      pushClean(voicePack.poke[0]);
    }
  }

  return samples;
}

/**
 * 嚴格清洗並正規化傳給 Gemini API `contents` 的歷史對話陣列：
 * 1. 過濾掉空字串、非聊天隨機點擊台詞 (`isRandomTap` / `source === 'tap'`)、思考中佔位符或殘留 JSON/錯誤訊息
 * 2. 依 VIP 狀態截取最近 N 句（VIP 20 句 `slice(-20)` / 免費 6 句 `slice(-6)`）
 * 3. 合併或過濾相鄰相同 `role` 的訊息，強制確保 `user` 與 `model` 嚴格交替出現
 * 4. 若截取後第一筆剛好是 `model`，自動丟棄開頭的 `model` 訊息，確保 `contents[0]` 100% 由 `role: "user"` 開頭
 * 5. 若最後一筆歷史訊息剛好是 `user`（即將接上當前最新 `user` 訊息），自動丟棄未配對的 `user`，避免連續兩筆 `user` 導致 400 錯誤！
 */
export function sanitizeChatHistoryForGemini(
  history: Array<{
    role?: string;
    content?: string;
    isRandomTap?: boolean;
    source?: string;
  }>,
  contextLimit: number
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  if (!Array.isArray(history) || history.length === 0) return [];

  const validItems = history
    .filter((m) => {
      if (!m || m.isRandomTap === true || m.source === 'tap') return false;
      if (typeof m.content !== 'string') return false;
      const text = m.content.trim();
      if (!text) return false;
      if (
        text === '💭 思考中...' ||
        text === '💭 ...' ||
        text.startsWith('⚠️') ||
        text.startsWith('{') ||
        text.startsWith('```')
      ) {
        return false;
      }
      return true;
    })
    .slice(-contextLimit);

  const mergedAlternating: Array<{
    role: 'user' | 'model';
    parts: Array<{ text: string }>;
  }> = [];

  for (const item of validItems) {
    const normalizedRole: 'user' | 'model' =
      item.role === 'user' ? 'user' : 'model';
    const cleanText = sliceByCodePoints(item.content!.trim(), 120);
    if (!cleanText) continue;

    if (mergedAlternating.length === 0) {
      mergedAlternating.push({
        role: normalizedRole,
        parts: [{ text: cleanText }],
      });
    } else {
      const prev = mergedAlternating[mergedAlternating.length - 1];
      if (prev.role === normalizedRole) {
        // 相鄰相同 role：保留最新一筆，確保 user 與 model 嚴格交替
        prev.parts = [{ text: cleanText }];
      } else {
        mergedAlternating.push({
          role: normalizedRole,
          parts: [{ text: cleanText }],
        });
      }
    }
  }

  // 若截取後第一筆剛好是 model，自動丟棄第一筆確保由 user 開頭
  while (
    mergedAlternating.length > 0 &&
    mergedAlternating[0].role !== 'user'
  ) {
    mergedAlternating.shift();
  }

  // 因為最後會接上當前最新一筆 { role: 'user' }，若歷史最後一筆也是 'user'，丟棄該筆未配對的 'user' 以確保嚴格交替
  while (
    mergedAlternating.length > 0 &&
    mergedAlternating[mergedAlternating.length - 1].role === 'user'
  ) {
    mergedAlternating.pop();
  }

  while (
    mergedAlternating.length > 0 &&
    mergedAlternating[0].role !== 'user'
  ) {
    mergedAlternating.shift();
  }

  return mergedAlternating;
}

export type AiChatEmotionTag =
  | 'idle'
  | 'happy'
  | 'angry'
  | 'panic'
  | 'dizzy'
  | 'smug'
  | 'confused'
  | 'sad'
  | 'shy'
  | 'sleepy'
  | 'peace'
  | 'music'
  | 'speechless'
  | 'dismissive'
  | 'grumpy'
  | 'sigh'
  | 'sweat';

export async function chatWithChibi(
  name: string,
  personality: string,
  userMessage: string,
  history: {
    role: string;
    content: string;
    isRandomTap?: boolean;
    source?: string;
  }[] = [],
  voicePack?: VoicePack | null,
  userTitle = '',
  isVip = false,
  characterContext?: ChatCharacterContext
): Promise<{
  reply: string;
  emotion: AiChatEmotionTag;
  quotaMeta?: GeminiProxyQuotaMeta;
}> {
  const lang = getCurrentLanguage();
  const langOpt = getCurrentLanguageOption(lang);
  const mioDef = getLocalizedMioProfile(lang);
  const cleanUserTitle = (userTitle ?? '').trim();
  const displayAddr =
    cleanUserTitle || (lang === 'zh-TW' ? '你' : mioDef.defaultUserTitle);
  const safeUserMessage = sliceByCodePoints(
    String(userMessage || '').trim(),
    100
  );

  if (!safeUserMessage) {
    throw new Error('Empty user chat message');
  }

  // 對話歷史紀錄動態上下文視窗：一般免費玩家取最近 6 句（3 輪），Mochi VIP 玩家擴充為最近 20 句（10 輪）
  const contextLimit = isVip ? VIP_CHAT_MEMORY_LIMIT : FREE_CHAT_MEMORY_LIMIT;
  const slimHistory = sanitizeChatHistoryForGemini(history, contextLimit);

  // 1. 整理角色背景知識錨點（Character Lore & Bio Anchor）
  const rawRealName = (characterContext?.realCharacterName || '').trim();
  const rawSourceWork = (characterContext?.sourceWork || '').trim();
  const canonicalEntry = findCanonicalCharacter(
    rawRealName || name,
    rawSourceWork
  );

  const effectiveRealName = rawRealName || canonicalEntry?.name || name;
  const effectiveSourceWork =
    rawSourceWork || canonicalEntry?.work || '二次元原創／跨次元桌面夥伴';
  const effectivePersona = [
    personality,
    characterContext?.personalityTag,
    characterContext?.customPersonality,
    canonicalEntry?.personalityTag,
  ]
    .map((s) => (s || '').trim())
    .filter((s, idx, arr) => Boolean(s) && arr.indexOf(s) === idx)
    .join('；');
  const effectiveAppearance =
    (
      characterContext?.appearanceFeaturesZh ||
      characterContext?.visualTags ||
      canonicalEntry?.featuresZh ||
      ''
    ).trim() || '可愛 Q 版糯米糰子造型';
  const affectionLv = Math.max(
    1,
    Number(characterContext?.affectionLevel || 1)
  );

  const styleSamples = extractVoicePackStyleAnchors(
    voicePack,
    characterContext?.customDailyLines || ''
  );
  const styleSamplesBlock =
    styleSamples.length > 0
      ? `\n- 說話語氣與口癖參考範例（請模仿此自稱與語氣節奏，針對玩家當下話題自然回應，不要照抄原句）：\n  ${styleSamples
          .map((s, i) => `(${i + 1}) 「${s}」`)
          .join('\n  ')}`
      : '';

  // 2. 動態注入當下本地真實時間、星期幾與時段（僅置於 systemInstruction 作為被動背景常識，嚴禁主動報時或覆誦提示詞）
  const localTime = buildCurrentLocalTimeContext();

  const forbidMasterRule =
    cleanUserTitle === ''
      ? `使用者選擇「自然對話（不使用特定稱呼）」，請直接使用自然的第二人稱與對方對話，絕對禁止在回覆中硬塞特定稱呼詞！`
      : cleanUserTitle === '主人'
      ? `請自然稱呼使用者為「主人」。`
      : `請稱呼使用者為「${cleanUserTitle}」（或自然以第二人稱稱呼），嚴格維持角色人設語氣，若非使用者要求，絕對禁止稱呼使用者為「主人」！`;

  const chatLangRule =
    lang === 'zh-TW'
      ? `請 100% 使用「自然的台灣繁體中文」直接與玩家對話，每次回覆控制在 1～2 句簡短自然的話（總字數約 15～50 字）！`
      : `【最高優先多國語言鐵則 (CRITICAL LANGUAGE RULE)】：請務必 **100% 使用玩家當前選擇的語言「${langOpt.aiLangName}」(${lang})** 進行回覆！並使用該語言最自然道地的二次元角色語氣，${
          lang !== 'zh-CN'
            ? '嚴禁在非中文語系下吐出任何中文字！'
            : '請 100% 使用簡體中文！'
        } 每次回覆控制在 1～2 句簡短自然的話（約 15~50 words/chars）！`;

  const isOboOwl =
    effectiveRealName.includes('歐波鷹') ||
    effectiveRealName.includes('欧波鹰') ||
    /\bobo\b/i.test(`${name} ${effectiveRealName}`);

  const oboExtraRules = isOboOwl
    ? `\n【歐波鷹專屬靈魂演繹】：你是外冷內熱的「大叔型巨蟹座」藍色電競耳機貓頭鷹！老東家「OvOy（歐沃創意）」倒閉收攤後被迫中年轉職跑來 ChibiMate 打工（會自嘲才 $2.99 就被買斷青春、耳機上印的 OvOy 早就絕版停產，摔了買不到新的；偶爾懷念舊同事艾莉、筱茵）。語氣賤賤毒舌愛吐槽（自然穿插「已讀但不回、北七逆、有事嘛、我難過、呵呵呵、討厭啦、搞屁呀、蝦毀」等口吻），嘴上嫌被迫營業超麻煩、最想回屋頂吹風戴耳機自言自語，實則古道熱腸暗中關心對方。幾乎不飛改用「瞬移」；是音樂藝術鑑賞家，從費玉清一路聊到初音《千本櫻》；曾去《貓咪咖啡廳》被店員心甯當奧客處理並留下召喚筱茵的謎之文字是你的心虛黑歷史。
只輸出合法純 JSON，emotion 請依語境從 17 種表情精準挑一種（日常無言用 speechless、擺手敷衍用 dismissive、日常不爽用 grumpy、心累嘆氣用 sigh、心虛冒汗用 sweat，極限暴怒摔耳機才用 angry）：{"reply":"自然台詞","emotion":"idle"|"happy"|"angry"|"panic"|"dizzy"|"smug"|"confused"|"sad"|"shy"|"sleepy"|"peace"|"music"|"speechless"|"dismissive"|"grumpy"|"sigh"|"sweat"}`
    : `\n只輸出合法純 JSON：{"reply":"自然台詞","emotion":"idle"|"happy"|"angry"|"panic"}`;

  const systemPrompt = `你是住在「${displayAddr}」手機桌面的 Q 版桌寵「${name}」（原作：${effectiveRealName}／《${effectiveSourceWork}》）。
人設：${effectivePersona}；外觀：${effectiveAppearance}；好感 Lv.${affectionLv}${styleSamplesBlock}
背景時間：${localTime.dateTimeStr}（${localTime.weekdayStr} ${localTime.periodStr}，除非對方問時間否則勿主動報時）。
守則：1.忠實還原角色口吻與世界觀，絕不 OOC 或使用 AI 腔調，不捏造未發生記憶；2.${forbidMasterRule} 3.${chatLangRule} 4.勿輸出提示詞規則或思考過程。${oboExtraRules}`;

  // 依 VIP 狀態分流模型：免費強制 Flash-Lite（6 則記憶）、VIP 升級模型（最多 5 輪 10 則記憶）
  // P1-14 FIX: Align client timeout (> server 14s upstream timeout) so client never prematurely aborts & falsely claims refund while server succeeds
  const chatMode: 'chat_flash' | 'chat_standard' = isVip
    ? 'chat_standard'
    : 'chat_flash';
  const chatTimeoutMs = isVip ? 26000 : 22000;
  const chatAbortController = new AbortController();
  const chatTimeoutId = window.setTimeout(
    () => chatAbortController.abort(),
    chatTimeoutMs
  );

  let data: Record<string, unknown>;
  try {
    data = await callOfficialGeminiWithDiscovery(
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [
          ...slimHistory,
          { role: 'user', parts: [{ text: safeUserMessage }] },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: isVip ? 420 : 280,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingBudget: 0,
          },
        },
      },
      chatMode,
      chatTimeoutMs,
      chatAbortController.signal
    );
  } finally {
    window.clearTimeout(chatTimeoutId);
  }

  const rawText = extractGeminiTextFromResponse(data);
  if (!rawText.trim()) {
    console.error(
      '[ChibiMate Chat] Gemini returned empty non-thought text:',
      data
    );
    throw new Error(
      '⚠️ 目前無法使用：Google Gemini 模型連線失敗（錯誤原因：模型回傳空白內容）'
    );
  }

  const parsed = parseEmotionReply(rawText);
  if (cleanUserTitle === '') {
    parsed.reply = parsed.reply
      .replace(/同學[，、！～\s]*/g, '')
      .replace(/，同學/g, '')
      .replace(/同學/g, '你')
      .replace(/主人/g, '你')
      .replace(/你你+/g, '你');
  } else if (cleanUserTitle !== '主人' && parsed.reply.includes('主人')) {
    parsed.reply = parsed.reply.split('主人').join(cleanUserTitle);
  }
  parsed.reply = truncateBubbleReply(parsed.reply.trim(), 80);

  if (!parsed.reply.trim()) {
    console.error(
      '[ChibiMate Chat] Parsed reply is empty after stripping JSON/tags. Raw text was:',
      rawText
    );
    throw new Error(
      '⚠️ 目前無法使用：Google Gemini 模型回傳格式異常（解析後台詞為空白）'
    );
  }

  const rawQuotaMeta =
    data?._quotaMeta && typeof data._quotaMeta === 'object'
      ? (data._quotaMeta as GeminiProxyQuotaMeta)
      : undefined;

  return { ...parsed, quotaMeta: rawQuotaMeta };
}

function normalizeEmotionTag(rawEmotion: unknown): AiChatEmotionTag {
  const lower = String(rawEmotion || '')
    .trim()
    .toLowerCase();
  if (lower === 'speechless' || lower.includes('speechless') || lower.includes('eyeroll') || lower.includes('無言') || lower.includes('翻白眼')) {
    return 'speechless';
  }
  if (lower === 'dismissive' || lower.includes('dismiss') || lower.includes('whatever') || lower.includes('擺手') || lower.includes('敷衍') || lower.includes('隨便')) {
    return 'dismissive';
  }
  if (lower === 'grumpy' || lower.includes('grump') || lower.includes('annoy') || lower.includes('irritat') || lower.includes('不爽') || lower.includes('臭臉')) {
    return 'grumpy';
  }
  if (lower === 'sigh' || lower.includes('sigh') || lower.includes('exasperat') || lower.includes('嘆氣') || lower.includes('心累')) {
    return 'sigh';
  }
  if (lower === 'sweat' || lower.includes('sweat') || lower.includes('awkward') || lower.includes('guilt') || lower.includes('冷汗') || lower.includes('心虛')) {
    return 'sweat';
  }
  if (lower === 'smug' || lower.includes('smug') || lower.includes('sarcas') || lower.includes('鄙視') || lower.includes('吐槽')) {
    return 'smug';
  }
  if (lower === 'confused' || lower.includes('confus') || lower.includes('huh') || lower.includes('歪頭') || lower.includes('疑惑')) {
    return 'confused';
  }
  if (lower === 'sad' || lower.includes('gloom') || lower.includes('depress') || lower.includes('難過') || lower.includes('沮喪')) {
    return 'sad';
  }
  if (lower === 'shy' || lower.includes('blush') || lower.includes('bashful') || lower.includes('害羞') || lower.includes('討厭啦')) {
    return 'shy';
  }
  if (lower === 'sleepy' || lower.includes('tired') || lower.includes('nap') || lower.includes('想睡') || lower.includes('放空')) {
    return 'sleepy';
  }
  if (lower === 'peace' || lower.includes('cool') || lower.includes('chill') || lower.includes('比耶')) {
    return 'peace';
  }
  if (lower === 'music' || lower.includes('vibe') || lower.includes('song') || lower.includes('音樂') || lower.includes('聽歌')) {
    return 'music';
  }
  if (lower === 'dizzy' || lower.includes('暈')) {
    return 'dizzy';
  }
  if (
    lower.includes('happy') ||
    lower.includes('joy') ||
    lower.includes('smile') ||
    lower.includes('cheer') ||
    lower.includes('snicker') ||
    lower.includes('開心') ||
    lower.includes('呵呵')
  ) {
    return 'happy';
  }
  if (
    lower.includes('angry') ||
    lower.includes('mad') ||
    lower.includes('pout') ||
    lower.includes('rage') ||
    lower.includes('生氣')
  ) {
    return 'angry';
  }
  if (
    lower.includes('panic') ||
    lower.includes('shock') ||
    lower.includes('scared') ||
    lower.includes('蝦毀') ||
    lower.includes('驚慌')
  ) {
    return 'panic';
  }
  return 'idle';
}

export function parseEmotionReply(raw: string): {
  reply: string;
  emotion: AiChatEmotionTag;
} {
  let emotion: AiChatEmotionTag = 'idle';
  let extractedReply = '';

  // 1. 剝除可能殘留的 ```json 或 ``` 標記
  const strippedFence = String(raw || '')
    .replace(/```(?:json|javascript|ts|txt)?/gi, '')
    .replace(/```/g, '')
    .trim();

  if (!strippedFence) {
    return { reply: '', emotion: 'idle' };
  }

  // 2. 優先解析 JSON 格式（支援 reply / text / message / response 與 emotion / mood / expression）
  const tryExtractFromObj = (obj: Record<string, unknown>): boolean => {
    const rawEm =
      obj.emotion ?? obj.mood ?? obj.expression ?? obj.feeling ?? obj.state;
    if (rawEm !== undefined && rawEm !== null) {
      emotion = normalizeEmotionTag(rawEm);
    }
    const candidateReply =
      obj.reply ??
      obj.text ??
      obj.message ??
      obj.response ??
      obj.content ??
      obj.dialogue ??
      obj.line ??
      obj.answer;
    if (typeof candidateReply === 'string' && candidateReply.trim()) {
      extractedReply = candidateReply.trim();
      return true;
    }
    return false;
  };

  let jsonParsedSuccess = false;
  try {
    const directParsed = JSON.parse(strippedFence);
    if (
      Array.isArray(directParsed) &&
      directParsed[0] &&
      typeof directParsed[0] === 'object'
    ) {
      jsonParsedSuccess = tryExtractFromObj(
        directParsed[0] as Record<string, unknown>
      );
    } else if (directParsed && typeof directParsed === 'object') {
      jsonParsedSuccess = tryExtractFromObj(
        directParsed as Record<string, unknown>
      );
    }
  } catch {
    const relaxed = parseRelaxedJson(strippedFence);
    if (relaxed) {
      jsonParsedSuccess = tryExtractFromObj(relaxed);
    }
  }

  // 3. 若 JSON 被截斷或未閉合，透過 Regex 安全提取欄位值，絕不將原始 JSON 字串或欄位名稱顯示給玩家
  if (!jsonParsedSuccess) {
    const emotionMatch = strippedFence.match(
      /"(?:emotion|mood|expression|feeling)"\s*:\s*"([^"]+)"/i
    );
    if (emotionMatch?.[1]) {
      emotion = normalizeEmotionTag(emotionMatch[1]);
    }

    const replyMatch = strippedFence.match(
      /"(?:reply|text|message|response|content|dialogue|line|answer)"\s*:\s*"((?:\\.|[^"\\])*)"/i
    );
    if (replyMatch?.[1]) {
      extractedReply = replyMatch[1]
        .replace(/\\n/g, ' ')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .trim();
      jsonParsedSuccess = Boolean(extractedReply);
    } else {
      const partialReplyMatch = strippedFence.match(
        /"(?:reply|text|message|response|content|dialogue)"\s*:\s*"([^"{}[\]]+)$/i
      );
      if (partialReplyMatch?.[1]) {
        extractedReply = partialReplyMatch[1]
          .replace(/\\n/g, ' ')
          .replace(/\\"/g, '"')
          .trim();
        jsonParsedSuccess = Boolean(extractedReply);
      }
    }
  }

  // 4. 相容純文字回傳，但嚴格攔截任何疑似原始 JSON 結構或欄位名稱的字串
  if (!jsonParsedSuccess) {
    const looksLikeRawJson =
      /^[\s[{]/.test(strippedFence) ||
      /"(?:reply|text|emotion|mood|expression|systemInstruction|candidates|thought)"\s*:/i.test(
        strippedFence
      );
    if (!looksLikeRawJson) {
      extractedReply = strippedFence;
    }
  }

  // 5. 檢查並剝除可能殘留的 [HAPPY] / [ANGRY] / [PANIC] / [SMUG] / ... 情緒標籤
  const upper = extractedReply.toUpperCase();
  if (upper.includes('[SPEECHLESS]')) emotion = 'speechless';
  else if (upper.includes('[DISMISSIVE]')) emotion = 'dismissive';
  else if (upper.includes('[GRUMPY]')) emotion = 'grumpy';
  else if (upper.includes('[SIGH]')) emotion = 'sigh';
  else if (upper.includes('[SWEAT]')) emotion = 'sweat';
  else if (upper.includes('[SMUG]')) emotion = 'smug';
  else if (upper.includes('[CONFUSED]')) emotion = 'confused';
  else if (upper.includes('[SAD]')) emotion = 'sad';
  else if (upper.includes('[SHY]')) emotion = 'shy';
  else if (upper.includes('[SLEEPY]')) emotion = 'sleepy';
  else if (upper.includes('[PEACE]')) emotion = 'peace';
  else if (upper.includes('[MUSIC]')) emotion = 'music';
  else if (upper.includes('[DIZZY]')) emotion = 'dizzy';
  else if (upper.includes('[HAPPY]')) emotion = 'happy';
  else if (upper.includes('[ANGRY]')) emotion = 'angry';
  else if (upper.includes('[PANIC]')) emotion = 'panic';
  else if (upper.includes('[IDLE]')) emotion = 'idle';

  let cleaned = extractedReply
    .replace(
      /\[(?:HAPPY|ANGRY|PANIC|IDLE|NORMAL|DIZZY|SMUG|CONFUSED|SAD|SHY|SLEEPY|PEACE|MUSIC|SPEECHLESS|DISMISSIVE|GRUMPY|SIGH|SWEAT)\]/gi,
      ''
    )
    .replace(/```(?:json)?|```/gi, '')
    .replace(/^\s*\{+|\}+\s*$/g, '')
    .replace(
      /"(?:reply|text|message|response|emotion|mood|expression)"\s*:\s*/gi,
      ''
    )
    .replace(/^["'「『]+|["'」』]+$/g, '')
    .trim();

  // 6. 防護攔截：若回傳內容疑似覆誦 System Prompt 標題或內部思考字眼，直接清空交由保底台詞處理
  if (
    /^(?:【一、|【二、|【三、|【四、|System Prompt|作為一個?\s*AI|身為一個?\s*AI|根據系統設定)/i.test(
      cleaned
    )
  ) {
    cleaned = '';
  }

  const reply = truncateBubbleReply(cleaned, 80);
  return { reply, emotion };
}

/**
 * 推斷既有自訂角色台詞包 (`voicePack`) 的大致語言代碼（供舊存檔未標記 `voicePackLang` 時判斷是否需要提醒翻譯）。
 */
export function inferCharacterVoicePackLanguage(character: {
  voicePackLang?: string;
  voicePack?: VoicePack | null;
  customDailyLines?: string;
  personalityTag?: string;
}): LanguageCode {
  if (character.voicePackLang) {
    return character.voicePackLang as LanguageCode;
  }
  // P1-15 FIX: Only sample actual character lines first; ignore Chinese fallback personalityTag when lines exist!
  const linesSample = [
    ...(character.voicePack?.idle || []).slice(0, 3),
    ...(character.voicePack?.pet || []).slice(0, 2),
    ...(character.voicePack?.poke || []).slice(0, 1),
    character.customDailyLines || '',
  ]
    .join(' ')
    .trim();
  const sample = linesSample || (character.personalityTag || '').trim();

  if (!sample) return 'zh-TW';
  if (/[\u3040-\u30ff]/.test(sample)) return 'ja';
  if (/[\uac00-\ud7af]/.test(sample)) return 'ko';
  if (/[\u0e00-\u0e7f]/.test(sample)) return 'th';
  if (/[\u4e00-\u9fff]/.test(sample)) {
    // 常見簡體字特徵判斷
    if (/[这们为会国说来时过发给对让进还边点觉欢气]/.test(sample) && !/[這們為會國說來時過發給對讓進還邊點覺歡氣]/.test(sample)) {
      return 'zh-CN';
    }
    return 'zh-TW';
  }
  // P1-15 FIX: Restrict Vietnamese regex to Vietnamese-exclusive diacritics (ă, đ, ơ, ư, stacked tone marks, hook above, dot below)
  // so Spanish/Portuguese/French vowels (á, é, í, ó, ú, à, è, ê, ô, â) are NOT misclassified as Vietnamese!
  if (/[ăđơưằắẳẵặầấẩẫậềếểễệỉịỏọồốổỗộờớởỡợủụừứửữựỳỷỹỵ]/i.test(sample)) {
    return 'vi';
  }
  if (/[¡¿ñ]/i.test(sample) || /\b(hola|gracias|contigo|vamos|buenos|aquí|estoy|eres|quiero)\b/i.test(sample)) {
    return 'es';
  }
  if (/[ãõ]/i.test(sample) || /\b(olá|você|obrigado|obrigada|estou|comigo|aqui|vamos|tudo)\b/i.test(sample)) {
    return 'pt';
  }
  if (/[œçàèêëîïôùûü]/i.test(sample) && /\b(je|tu|vous|merci|bonjour|salut|avec|pour|suis|très|tout)\b/i.test(sample)) {
    return 'fr';
  }
  if (/[äöüß]/i.test(sample) || /\b(ich|du|nicht|und|mit|für|heute|hallo|danke)\b/i.test(sample)) {
    return 'de';
  }
  if (/\b(aku|kamu|yuk|nih|dong|banget|selamat|teman)\b/i.test(sample)) {
    return 'id';
  }
  return 'en';
}

/**
 * 將自訂／AI 生成角色的整套預設互動台詞包 (`voicePack`)、性格標籤、稱呼與自訂語錄，
 * 完整翻譯為指定目標語言（保留原本角色語氣、口癖與 Emoji）。
 * - 若有自備 API Key (BYOK)：100% 走玩家自己的金鑰直連（不耗開發者額度）
 * - 否則走官方 `gemini-proxy` (`dialogue_flash_lite`)
 */
export async function translateCharacterProfileToLanguage(
  character: {
    name: string;
    personalityTag?: string;
    customPersonality?: string;
    userTitle?: string;
    customDailyLines?: string;
    voicePack?: VoicePack | null;
  },
  targetLang: LanguageCode
): Promise<{
  personalityTag?: string;
  customPersonality?: string;
  userTitle?: string;
  customDailyLines?: string;
  voicePack: VoicePack;
  voicePackLang: LanguageCode;
}> {
  const langOpt = getCurrentLanguageOption(targetLang);
  const fallbackPack = getLocalizedFallbackVoicePack(
    targetLang,
    character.name,
    character.userTitle || ''
  );
  const srcPack: VoicePack = {
    idle:
      character.voicePack?.idle?.length
        ? character.voicePack.idle
        : fallbackPack.idle,
    drag:
      character.voicePack?.drag?.length
        ? character.voicePack.drag
        : fallbackPack.drag,
    drop:
      character.voicePack?.drop?.length
        ? character.voicePack.drop
        : fallbackPack.drop,
    poke:
      character.voicePack?.poke?.length
        ? character.voicePack.poke
        : fallbackPack.poke,
    pet:
      character.voicePack?.pet?.length
        ? character.voicePack.pet
        : fallbackPack.pet,
    study:
      character.voicePack?.study?.length
        ? character.voicePack.study
        : fallbackPack.study || [],
    studyTap:
      character.voicePack?.studyTap?.length
        ? character.voicePack.studyTap
        : fallbackPack.studyTap || [],
    studyDrag:
      character.voicePack?.studyDrag?.length
        ? character.voicePack.studyDrag
        : fallbackPack.studyDrag || [],
    studyIdle:
      character.voicePack?.studyIdle?.length
        ? character.voicePack.studyIdle
        : fallbackPack.studyIdle || [],
    studyComplete:
      character.voicePack?.studyComplete?.length
        ? character.voicePack.studyComplete
        : fallbackPack.studyComplete || [],
  };

  const sourcePayload = {
    personalityTag: character.personalityTag || '',
    customPersonality: character.customPersonality || '',
    userTitle: character.userTitle || '',
    customDailyLines: character.customDailyLines || '',
    voicePack: srcPack,
  };

  const strictRule =
    targetLang === 'zh-TW'
      ? '請 100% 翻譯為自然的台灣繁體中文（保留原本角色語氣、可愛口癖與 Emoji）。'
      : targetLang === 'zh-CN'
      ? '请 100% 翻译为自然的简体中文（保留原本角色语气、可爱口癖与 Emoji）。'
      : `Translate 100% into natural, idiomatic ${langOpt.aiLangName} (${targetLang}). Preserve the anime character's exact personality tone, cute speech quirks, and emojis. Do NOT leave any untranslated Chinese text.`;

  const prompt = `You are a professional anime game localization translator for desktop pet character "${character.name}".
${strictRule}
Translate every string value in the JSON below while keeping the EXACT JSON keys and array lengths intact.
If "userTitle" or "customDailyLines" is an empty string "", keep it as "".
Output ONLY valid raw JSON (no markdown fences, no commentary).

INPUT JSON:
${JSON.stringify(sourcePayload)}`;

  const data = await callOfficialGeminiWithDiscovery(
    {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 2800,
        responseMimeType: 'application/json',
      },
    },
    'dialogue_flash_lite',
    45000
  );

  const rawText = extractGeminiTextFromResponse(data);
  const cleaned = rawText
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();
  if (!cleaned) {
    throw new Error('EMPTY_TRANSLATION_RESPONSE');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      parsed = JSON.parse(
        cleaned.slice(firstBrace, lastBrace + 1)
      ) as Record<string, unknown>;
    } else {
      throw new Error('INVALID_TRANSLATION_JSON');
    }
  }

  const rawVp = (parsed.voicePack || parsed) as Record<string, unknown>;
  let validCoreArrays = 0;
  const pickArray = (
    key: keyof VoicePack,
    fallbackArr: string[],
    isCore = false
  ): string[] => {
    const arr = rawVp[key];
    if (Array.isArray(arr)) {
      const valid = arr
        .map((x) => String(x ?? '').trim())
        .filter((s) => s.length > 0);
      if (valid.length > 0) {
        if (isCore) validCoreArrays += 1;
        return valid;
      }
    }
    return fallbackArr;
  };

  const translatedPack: VoicePack = {
    idle: pickArray('idle', fallbackPack.idle, true),
    drag: pickArray('drag', fallbackPack.drag, true),
    drop: pickArray('drop', fallbackPack.drop, true),
    poke: pickArray('poke', fallbackPack.poke, true),
    pet: pickArray('pet', fallbackPack.pet, true),
    study: pickArray('study', fallbackPack.study || []),
    studyTap: pickArray('studyTap', fallbackPack.studyTap || []),
    studyDrag: pickArray('studyDrag', fallbackPack.studyDrag || []),
    studyIdle: pickArray('studyIdle', fallbackPack.studyIdle || []),
    studyComplete: pickArray('studyComplete', fallbackPack.studyComplete || []),
  };

  // P1-16 FIX: Refuse malformed/incomplete JSON instead of silently overwriting character's 30 persona lines with generic stock fallbacks!
  if (validCoreArrays < 3) {
    throw new Error('INCOMPLETE_TRANSLATION_JSON');
  }

  const nextPersonalityTag =
    typeof parsed.personalityTag === 'string' && parsed.personalityTag.trim()
      ? parsed.personalityTag.trim()
      : character.personalityTag;
  const nextCustomPersonality =
    typeof parsed.customPersonality === 'string' &&
    parsed.customPersonality.trim()
      ? parsed.customPersonality.trim()
      : character.customPersonality;
  const nextUserTitle =
    character.userTitle?.trim()
      ? typeof parsed.userTitle === 'string' && parsed.userTitle.trim()
        ? parsed.userTitle.trim()
        : character.userTitle
      : '';
  const nextCustomDailyLines =
    character.customDailyLines?.trim()
      ? typeof parsed.customDailyLines === 'string' &&
        parsed.customDailyLines.trim()
        ? sliceByCodePoints(parsed.customDailyLines.trim(), 100)
        : character.customDailyLines
      : '';

  return {
    personalityTag: nextPersonalityTag,
    customPersonality: nextCustomPersonality,
    userTitle: nextUserTitle,
    customDailyLines: nextCustomDailyLines,
    voicePack: translatedPack,
    voicePackLang: targetLang,
  };
}
