import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  CharacterProfile,
  CharacterSprites,
  MochiBackupPayload,
  UserCloudAccount,
  VoicePack,
} from '../types/chibi';
import { DEFAULT_WALLPAPERS } from '../components/WallpaperBackground';
import {
  buildOfficialOriginalCharacters,
  CachedCharacterVersion,
  deriveGenericTraitCharacterName,
  LUNA_DEFAULT_SPRITES,
  LUNA_VOICE_PACK,
  MIO_AVATAR_URL,
  MIO_DEFAULT_SPRITES,
  MOMO_AVATAR_URL,
  MOMO_DEFAULT_SPRITES,
  OBO_OWL_AVATAR_URL,
  OBO_OWL_CHARACTER_ID,
  OBO_OWL_DEFAULT_SPRITES,
  OBO_OWL_UNLOCK_SKU,
  normalizeCharacterCacheKey,
  OFFICIAL_ORIGINAL_CHARACTERS,
  resolveCanonicalZhTwCharacterName,
} from './characterCachePoolService';
import {
  isDefaultLunaName,
  isDefaultMioName,
  isDefaultMomoName,
} from '../i18n';
import {
  getLocalMonthKey,
  getLocalTimestampString,
  normalizeReadVipGrantMonth,
  recordTrustedServerTimestamp,
  safeLocalStorageSetItem,
} from '../utils/dateUtils';
import { loadImageCrossOriginSafe } from '../utils/backgroundRemoval';
import { getAffectionInfo } from '../utils/affectionUtils';

export const GOOGLE_WEB_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || ''
).trim();

export const ANDROID_OAUTH_REDIRECT_URI = 'chibimate://auth-callback';

/**
 * ============================================================================
 * 【Supabase 全服雲端共享角色池 (`shared_character_pool`) ＆ 跨裝置雲端同步 (`user_profiles`)】
 * 內建人工審核制 (Moderation Queue: status = 'pending' | 'approved') 與站長專屬審核中心 API
 * ============================================================================
 */

export const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || ''
).trim();

export const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
).trim();

export const CHARACTER_SPRITES_BUCKET = 'character-sprites';
export const SHARED_POOL_TABLE = 'shared_character_pool';
export const CHARACTER_VARIANT_POOL_TABLE = 'character_variant_pool';
export const MAX_VARIANTS_PER_CHARACTER = 3;
export const USER_PROFILES_TABLE = 'user_profiles';

/**
 * 👑 站長專屬單一信箱常數 (`WEBMASTER_ADMIN_EMAIL`) 與唯一集中比對入口 (`isAdminEmail`)
 * 僅限此單一常數經 `isAdminEmail`（`.trim().toLowerCase()`）比對，全站禁止使用信箱陣列或散落字面值比對。
 */
export const WEBMASTER_ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL || 'admin@example.com'
)
  .trim()
  .toLowerCase();

export const ADMIN_PERMANENT_VIP_EXPIRES_AT = 4102444800000; // 2099-12-31 永久 VIP

export function isAdminEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  return email.trim().toLowerCase() === WEBMASTER_ADMIN_EMAIL;
}

/**
 * 清除字串中的孤立 UTF-16 Surrogate Pair（例如 .slice() 截斷 Emoji 產生的半個代理字元）與 NUL 字元，
 * 確保任何序列化送往 PostgREST 的 JSON 100% 合法、不會觸發 `PGRST102: Empty or invalid json`。
 */
export function sanitizeStringForJson(str: string): string {
  if (typeof str !== 'string' || !str) return '';
  const withWellFormed =
    typeof (str as string & { toWellFormed?: () => string }).toWellFormed ===
    'function'
      ? (str as string & { toWellFormed: () => string }).toWellFormed()
      : str;
  return withWellFormed
    .replace(/\u0000/g, '')
    .replace(
      /([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uD800-\uDFFF]/g,
      (_match, validPair?: string) => validPair || ''
    );
}

/**
 * 以 Unicode Code Point（字元完整個數）安全截斷字串，絕不將雙 UTF-16 Emoji 從中間劈開。
 */
export function sliceByCodePoints(str: string, maxChars: number): string {
  const clean = sanitizeStringForJson(
    typeof str === 'string' ? str : String(str ?? '')
  );
  if (maxChars <= 0) return '';
  return Array.from(clean).slice(0, maxChars).join('');
}

/**
 * 遞迴清洗送往 Supabase PostgREST 的 JSON 物件（移除 undefined / function / 孤立代理字元 / NaN）。
 */
export function sanitizePayloadForPostgrest<T>(val: T): T {
  if (typeof val === 'string') {
    return sanitizeStringForJson(val) as unknown as T;
  }
  if (typeof val === 'number') {
    return (Number.isFinite(val) ? val : 0) as unknown as T;
  }
  if (val === null || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    const out: unknown[] = [];
    for (let i = 0; i < val.length; i++) {
      const item = val[i];
      if (
        item === undefined ||
        typeof item === 'function' ||
        typeof item === 'symbol'
      ) {
        continue;
      }
      out.push(sanitizePayloadForPostgrest(item));
    }
    return out as unknown as T;
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') {
        continue;
      }
      out[sanitizeStringForJson(k)] = sanitizePayloadForPostgrest(v);
    }
    return out as T;
  }
  return null as unknown as T;
}

const DELETED_CHARACTER_IDS_KEY_PREFIX = 'chibimate_deleted_char_ids_v1_';
const MAX_DELETED_CHARACTER_TOMBSTONES = 200;

export function isOfficialStarterCharacterId(id?: string | null): boolean {
  return id === 'oc-mio' || id === 'oc-momo' || id === 'oc-luna';
}

export function isProtectedNonDeletableCharacterId(id?: string | null): boolean {
  return isOfficialStarterCharacterId(id) || id === 'paid-obo-owl';
}

function getDeletedTombstoneStorageKey(uid?: string | null): string {
  const scope =
    uid && uid.trim() && uid !== 'guest-local' ? uid.trim() : 'guest';
  return `${DELETED_CHARACTER_IDS_KEY_PREFIX}${scope}`;
}

export function loadDeletedCharacterIds(uid?: string | null): string[] {
  try {
    const raw = localStorage.getItem(getDeletedTombstoneStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const clean = sanitizeStringForJson(item).trim();
      if (!clean || isProtectedNonDeletableCharacterId(clean) || seen.has(clean)) {
        continue;
      }
      seen.add(clean);
      out.push(clean);
    }
    return out.slice(-MAX_DELETED_CHARACTER_TOMBSTONES);
  } catch {
    return [];
  }
}

export function saveDeletedCharacterIds(
  uid?: string | null,
  ids: string[] = []
): string[] {
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const item of ids) {
    if (typeof item !== 'string') continue;
    const clean = sanitizeStringForJson(item).trim();
    if (!clean || isProtectedNonDeletableCharacterId(clean) || seen.has(clean)) {
      continue;
    }
    seen.add(clean);
    cleaned.push(clean);
  }
  const trimmed = cleaned.slice(-MAX_DELETED_CHARACTER_TOMBSTONES);
  try {
    safeLocalStorageSetItem(
      getDeletedTombstoneStorageKey(uid),
      JSON.stringify(trimmed)
    );
  } catch {
    // ignore
  }
  return trimmed;
}

export function clearDeletedCharacterIds(uid?: string | null): void {
  try {
    localStorage.removeItem(getDeletedTombstoneStorageKey(uid));
  } catch {
    // ignore
  }
}

/**
 * 🛡️ 真實網路連線與權威伺服器時間校驗（防飛航模式斷網白嫖 ＋ 防系統時間快轉作弊）
 * 1. 先檢查 `navigator.onLine` 與 Android 原生 `ConnectivityManager.isNetworkConnected()`
 * 2. 若在 Android 原生環境，同時透過原生 `HttpURLConnection.getDate()` 取得不受 CORS 限制的 Google/雲端權威 UTC 時間戳
 * 3. 對 Supabase 發送輕量 `no-store` 連線探針，確認真實連網且記錄單調遞增 `lastTrustedServerMs`
 */
export async function verifyRealInternetAndServerTime(
  timeoutMs = 3800
): Promise<{
  online: boolean;
  serverTimeMs: number | null;
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { online: false, serverTimeMs: null };
  }

  const nativeBridge =
    typeof window !== 'undefined'
      ? (
          window as unknown as {
            DesktopPetNative?: {
              isNetworkConnected?: () => boolean;
              getCachedServerTimeMillis?: () => number;
              requestServerTimeSync?: (cbId: string) => boolean;
            };
          }
        ).DesktopPetNative
      : undefined;

  try {
    if (
      nativeBridge &&
      typeof nativeBridge.isNetworkConnected === 'function' &&
      !nativeBridge.isNetworkConnected()
    ) {
      return { online: false, serverTimeMs: null };
    }
  } catch {
    // ignore
  }

  // 通道 1：Android 原生 HttpURLConnection 權威時間與真實連網檢測
  if (
    nativeBridge &&
    typeof nativeBridge.requestServerTimeSync === 'function' &&
    typeof window !== 'undefined'
  ) {
    const nativeRes = await new Promise<{
      online: boolean;
      serverTimeMs: number | null;
    } | null>((resolve) => {
      const cbId = `st_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let done = false;
      const cleanup = () => {
        window.removeEventListener('chibimate-server-time', onEvent);
        window.clearTimeout(timer);
      };
      const onEvent = (ev: Event) => {
        const detail = (
          ev as CustomEvent<{
            callbackId?: string;
            online?: boolean;
            serverTimeMs?: number;
          }>
        ).detail;
        if (!detail || detail.callbackId !== cbId || done) return;
        done = true;
        cleanup();
        const ts =
          typeof detail.serverTimeMs === 'number' &&
          detail.serverTimeMs > 1700000000000
            ? detail.serverTimeMs
            : null;
        if (ts) {
          recordTrustedServerTimestamp(ts);
        }
        resolve({ online: Boolean(detail.online), serverTimeMs: ts });
      };
      const timer = window.setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        resolve(null);
      }, timeoutMs);
      window.addEventListener('chibimate-server-time', onEvent);
      try {
        const ok = nativeBridge.requestServerTimeSync!(cbId);
        if (!ok && !done) {
          done = true;
          cleanup();
          resolve(null);
        }
      } catch {
        if (!done) {
          done = true;
          cleanup();
          resolve(null);
        }
      }
    });

    if (nativeRes) {
      if (!nativeRes.online) {
        return { online: false, serverTimeMs: null };
      }
      if (nativeRes.serverTimeMs) {
        return { online: true, serverTimeMs: nativeRes.serverTimeMs };
      }
    }
  }

  // 通道 2：Supabase REST 輕量真實連網探針（搭配 AbortController 超時保護）
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_ANON_KEY,
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    let parsedServerMs: number | null = null;
    const dateHdr = res.headers.get('date');
    if (dateHdr) {
      const parsed = Date.parse(dateHdr);
      if (Number.isFinite(parsed) && parsed > 1700000000000) {
        parsedServerMs = recordTrustedServerTimestamp(parsed);
      }
    }
    if (!parsedServerMs && nativeBridge?.getCachedServerTimeMillis) {
      try {
        const cached = Number(nativeBridge.getCachedServerTimeMillis());
        if (Number.isFinite(cached) && cached > 1700000000000) {
          parsedServerMs = recordTrustedServerTimestamp(cached);
        }
      } catch {
        // ignore
      }
    }

    return {
      online: res.status > 0,
      serverTimeMs: parsedServerMs,
    };
  } catch {
    clearTimeout(timer);
    return { online: false, serverTimeMs: null };
  }
}

/**
 * 檢測是否為站長專屬的 `2099/12/31` (`4102444800000`) 永久 VIP 時間戳
 */
export function isAdminVipTimestamp(exp: unknown): boolean {
  if (exp === null || exp === undefined || exp === '') return false;
  if (exp === ADMIN_PERMANENT_VIP_EXPIRES_AT) return true;
  const str = String(exp).trim();
  if (str === '4102444800000' || str.includes('2099')) return true;
  const num = Number(exp);
  if (!Number.isNaN(num) && num >= 3786912000000) {
    // >= 2090-01-01
    return true;
  }
  const parsedDate = new Date(str);
  if (!Number.isNaN(parsedDate.getTime()) && parsedDate.getFullYear() >= 2090) {
    return true;
  }
  return false;
}

/**
 * 建立 100% 乾淨的全新初始存檔（包含官方初始角色陣營「水月澪 (Mio)」與「星野露娜 (Luna)」，並以水月澪為預設初始角色）
 */
export function createCleanInitialBackupPayload(options?: {
  isAdmin?: boolean;
  summonTickets?: number;
  hasClaimedGoogleBindReward?: boolean;
  fishCount?: number;
}): MochiBackupPayload {
  const starterChars = buildOfficialOriginalCharacters();
  const defaultMio = starterChars[0] || OFFICIAL_ORIGINAL_CHARACTERS[0];
  const isAdmin = Boolean(options?.isAdmin);
  const fish =
    typeof options?.fishCount === 'number'
      ? Math.max(0, Math.floor(options.fishCount))
      : 20;
  const tickets =
    typeof options?.summonTickets === 'number'
      ? Math.max(0, Math.floor(options.summonTickets))
      : 0;

  return {
    format: 'CHIBIMATE_MOCHI_BACKUP_V1',
    exportedAt: Date.now(),
    appId: 'com.wilson.chibimate',
    fishCount: fish,
    fishCoins: fish,
    isVip: isAdmin ? true : false,
    vipExpiresAt: isAdmin ? ADMIN_PERMANENT_VIP_EXPIRES_AT : null,
    summonTickets: tickets,
    hasClaimedGoogleBindReward: Boolean(options?.hasClaimedGoogleBindReward),
    lastCheckInDate: '',
    totalCheckInDays: 0,
    lastVipMonthlyGrantMonth: isAdmin ? getLocalMonthKey() : '',
    activeCharacterId: defaultMio.id,
    collection: starterChars.map((c) => ({ ...c })),
    customWallpapers: [],
    currentWallpaper: DEFAULT_WALLPAPERS[0],
    chibiScale: 1.0,
  };
}

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

export type ModerationStatus = 'pending' | 'approved';

export interface CloudSharedCharacterRecord {
  id: string;
  normalized_name: string;
  character_name: string;
  real_character_name?: string;
  visual_tags?: string;
  source_work: string;
  personality_tag: string;
  user_title: string;
  appearance_features_zh: string;
  appearance_prompt: string;
  sprites: CharacterSprites;
  storage_paths: string[];
  voice_pack: VoicePack;
  status: ModerationStatus;
  is_approved?: boolean;
  created_at: string;
  isLocalMirror?: boolean;
}

const LOCAL_MODERATION_QUEUE_KEY = 'chibimate_cloud_moderation_mirror_v1';
let memoryModerationMirror: CloudSharedCharacterRecord[] = [];

try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LOCAL_MODERATION_QUEUE_KEY);
  }
} catch {
  // ignore
}

function loadLocalModerationMirror(): CloudSharedCharacterRecord[] {
  return memoryModerationMirror;
}

function saveLocalModerationMirror(records: CloudSharedCharacterRecord[]): void {
  memoryModerationMirror = records.slice(0, 30);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOCAL_MODERATION_QUEUE_KEY);
    }
  } catch {
    // ignore
  }
}

/**
 * 將 Base64 DataURL 圖片轉換為高畫質去背 WebP Blob（若裝置 WebView 不支援 WebP 編碼則自動退回 PNG Blob，避免上傳直接失敗）
 */
export async function dataUrlToWebpBlob(
  dataUrl: string,
  quality = 0.95
): Promise<Blob> {
  if (!dataUrl.startsWith('data:')) {
    const res = await fetch(dataUrl);
    return await res.blob();
  }

  const img = await loadImageCrossOriginSafe(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width || 512;
  canvas.height = img.naturalHeight || img.height || 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  const encodeCanvas = (mime: 'image/webp' | 'image/png', q?: number) =>
    new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob), mime, q);
      } catch {
        resolve(null);
      }
    });

  const webpBlob = await encodeCanvas(
    'image/webp',
    Math.max(0.9, Math.min(1, quality))
  );
  if (webpBlob && webpBlob.size > 0) {
    return webpBlob;
  }

  const pngBlob = await encodeCanvas('image/png');
  if (pngBlob && pngBlob.size > 0) {
    return pngBlob;
  }

  throw new Error('Failed to encode WebP/PNG blob');
}

/**
 * 從公開 URL 中提取在 `character-sprites` Bucket 內的相對檔案路徑（用於刪除垃圾圖）
 */
export function extractStoragePathsFromSprites(
  sprites: CharacterSprites,
  explicitPaths?: string[]
): string[] {
  const paths = new Set<string>();
  if (Array.isArray(explicitPaths)) {
    for (const p of explicitPaths) {
      if (typeof p === 'string' && p.trim()) paths.add(p.trim());
    }
  }

  const marker = `/storage/v1/object/public/${CHARACTER_SPRITES_BUCKET}/`;
  for (const url of [
    sprites.idle,
    sprites.happy,
    sprites.angry,
    sprites.panic,
  ]) {
    if (!url || typeof url !== 'string') continue;
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const relPath = decodeURIComponent(
        url.slice(idx + marker.length).split('?')[0]
      );
      if (relPath) paths.add(relPath);
    }
  }
  return Array.from(paths);
}

/**
 * 將 4 張去背動作圖轉為 WebP（或降級 PNG）並上傳至 Supabase Storage `character-sprites` Bucket
 * - 內建 3 次自動重試與 JWT 過期自動續期，且採 `upsert: false`（檔名含唯一 batchId，無需 Storage UPDATE 權限）
 */
export async function uploadCharacterSpritesToStorage(
  normalizedName: string,
  sprites: CharacterSprites,
  options?: { scope?: 'profile' | 'pending' | 'pool'; ownerUid?: string }
): Promise<{
  publicSprites: CharacterSprites;
  storagePaths: string[];
  failedPoses: Array<keyof CharacterSprites>;
}> {
  const safeSlug =
    encodeURIComponent(normalizedName)
      .replace(/%/g, '')
      .slice(0, 32)
      .toLowerCase() || 'chibi';
  const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  let folderPrefix = 'pool';
  const requestedScope = options?.scope || 'pool';
  let resolvedOwnerUid = (options?.ownerUid || '').trim();
  if (
    (requestedScope === 'profile' || requestedScope === 'pending') &&
    (!resolvedOwnerUid || resolvedOwnerUid === 'guest-local')
  ) {
    try {
      const { data } = await supabase.auth.getSession();
      resolvedOwnerUid = (data?.session?.user?.id || '').trim();
    } catch {
      resolvedOwnerUid = '';
    }
  }
  if (requestedScope === 'profile' && resolvedOwnerUid) {
    folderPrefix = `profile_sprites/${resolvedOwnerUid}`;
  } else if (requestedScope === 'pending' && resolvedOwnerUid) {
    folderPrefix = `pending_pool/${resolvedOwnerUid}`;
  }

  const poseEntries: Array<[keyof CharacterSprites, string]> = [
    ['idle', sprites.idle],
    ['happy', sprites.happy],
    ['angry', sprites.angry],
    ['panic', sprites.panic],
  ];

  const uploadedUrls: Partial<CharacterSprites> = {};
  const storagePaths: string[] = [];
  const failedPoses: Array<keyof CharacterSprites> = [];

  for (const [poseKey, srcDataUrl] of poseEntries) {
    if (!srcDataUrl) {
      uploadedUrls[poseKey] = '';
      continue;
    }
    if (!srcDataUrl.startsWith('data:')) {
      uploadedUrls[poseKey] = srcDataUrl;
      continue;
    }

    let uploadedUrl = '';
    let encodedBlob: Blob | null = null;
    try {
      encodedBlob = await dataUrlToWebpBlob(srcDataUrl, 0.95);
    } catch (e) {
      console.warn('[Storage Upload] Failed to encode sprite:', poseKey, e);
    }

    if (encodedBlob) {
      const isPng = encodedBlob.type === 'image/png';
      const ext = isPng ? 'png' : 'webp';
      const contentType = isPng ? 'image/png' : 'image/webp';

      for (let attempt = 0; attempt < 3; attempt++) {
        const suffix = attempt === 0 ? '' : `_r${attempt}`;
        const filePath = `${folderPrefix}/${safeSlug}_${batchId}_${poseKey}${suffix}.${ext}`;
        try {
          const { error: uploadErr } = await supabase.storage
            .from(CHARACTER_SPRITES_BUCKET)
            .upload(filePath, encodedBlob, {
              contentType,
              upsert: false,
            });

          if (!uploadErr) {
            const { data: pubData } = supabase.storage
              .from(CHARACTER_SPRITES_BUCKET)
              .getPublicUrl(filePath);
            if (pubData?.publicUrl) {
              uploadedUrl = pubData.publicUrl;
              storagePaths.push(filePath);
              break;
            }
          } else {
            console.warn(
              `[Storage Upload] Attempt ${attempt + 1} failed for sprite:`,
              poseKey,
              uploadErr.message
            );
            if (
              attempt === 0 &&
              /(jwt|token|auth|unauthorized|row-level security|403|401)/i.test(
                uploadErr.message || ''
              )
            ) {
              await supabase.auth.refreshSession().catch(() => {});
            }
          }
        } catch (e) {
          console.warn(
            `[Storage Upload] Attempt ${attempt + 1} exception for sprite:`,
            poseKey,
            e
          );
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, attempt === 0 ? 350 : 950));
        }
      }
    }

    if (uploadedUrl) {
      uploadedUrls[poseKey] = uploadedUrl;
    } else {
      // 嚴禁將原始數百 KB 的 Base64 直接賦值回 publicSprites[pose] 塞進資料庫，維持空字串並記錄失敗姿勢
      uploadedUrls[poseKey] = '';
      failedPoses.push(poseKey);
    }
  }

  return {
    publicSprites: {
      idle: uploadedUrls.idle || '',
      happy: uploadedUrls.happy || '',
      angry: uploadedUrls.angry || '',
      panic: uploadedUrls.panic || '',
    },
    storagePaths,
    failedPoses,
  };
}

/**
 * 智慧型自適應資料表寫入：若目標資料表缺少某個選填欄位（PGRST204），自動移除該未知欄位並重試
 */
async function adaptiveSupabaseInsert(
  table: string,
  initialPayload: Record<string, unknown>
): Promise<{ data: Record<string, unknown> | null; error: Error | null }> {
  const payload = { ...initialPayload };
  for (let attempt = 0; attempt < 10; attempt++) {
    const { data, error } = await supabase
      .from(table)
      .insert(payload)
      .select()
      .single();

    if (!error) {
      return { data: data as Record<string, unknown>, error: null };
    }

    const msg = error.message || '';
    const missingColMatch = msg.match(
      /Could not find the '([^']+)' column of '[^']+' in the schema cache/i
    );
    if (missingColMatch && missingColMatch[1] in payload) {
      const colToRemove = missingColMatch[1];
      console.warn('[Supabase Adaptive] Column dropped:', colToRemove);
      delete payload[colToRemove];
      continue;
    }

    return {
      data: null,
      error: new Error(`${error.code || 'SUPABASE_ERR'}: ${error.message}`),
    };
  }

  return { data: null, error: new Error('Exceeded adaptive insert retries') };
}

/**
 * 智慧型自適應資料表更新：若目標資料表缺少某個選填欄位（PGRST204），自動移除該未知欄位並重試
 */
async function adaptiveSupabaseUpdate(
  table: string,
  rowId: string,
  initialPayload: Record<string, unknown>
): Promise<{ error: Error | null }> {
  const payload = { ...initialPayload };
  for (let attempt = 0; attempt < 12; attempt++) {
    if (Object.keys(payload).length === 0) {
      return { error: null };
    }
    const { error } = await supabase
      .from(table)
      .update(payload)
      .eq('id', rowId);

    if (!error) {
      return { error: null };
    }

    const msg = error.message || '';
    const missingColMatch = msg.match(
      /Could not find the '([^']+)' column of '[^']+' in the schema cache/i
    );
    if (missingColMatch && missingColMatch[1] in payload) {
      const colToRemove = missingColMatch[1];
      console.warn('[Supabase Adaptive Update] Column dropped:', colToRemove);
      delete payload[colToRemove];
      continue;
    }

    return {
      error: new Error(`${error.code || 'SUPABASE_ERR'}: ${error.message}`),
    };
  }

  return { error: new Error('Exceeded adaptive update retries') };
}

/**
 * 將資料庫原始列轉換為統一的 `CloudSharedCharacterRecord`
 */
export function mapRowToCloudRecord(
  row: Record<string, unknown>
): CloudSharedCharacterRecord {
  const rawSprites = (row.sprites ||
    row.sprites_json ||
    row.sprite_urls ||
    row.sprite_sheet ||
    {}) as Record<string, unknown>;

  const sprites: CharacterSprites = {
    idle: String(
      rawSprites.idle ||
        row.sit_url ||
        row.idle_url ||
        row.sprite_idle ||
        ''
    ),
    happy: String(
      rawSprites.happy ||
        row.happy_url ||
        row.sprite_happy ||
        ''
    ),
    angry: String(
      rawSprites.angry ||
        row.angry_url ||
        row.sprite_angry ||
        ''
    ),
    panic: String(
      rawSprites.panic ||
        row.panic_url ||
        row.sprite_panic ||
        ''
    ),
  };

  const rawVoicePack = (row.voice_pack ||
    row.dialogues_json ||
    row.voicePack ||
    row.lines ||
    rawSprites.voice_pack ||
    LUNA_VOICE_PACK) as VoicePack;

  const rawMeta = (rawSprites.meta || {}) as Record<string, unknown>;

  const normalizedName = String(
    row.normalized_name ||
      row.normalized_key ||
      normalizeCharacterCacheKey(
        String(row.character_name || row.display_name || row.name || '')
      )
  );

  const characterName = String(
    row.real_character_name ||
      row.character_name ||
      row.display_name ||
      row.name ||
      rawMeta.real_character_name ||
      rawMeta.character_name ||
      normalizedName
  );

  const realCharacterName = String(
    row.real_character_name ||
      rawMeta.real_character_name ||
      characterName
  );

  const visualTags = String(
    row.visual_tags ||
      rawMeta.visual_tags ||
      row.appearance_features_zh ||
      rawMeta.appearance_features_zh ||
      ''
  );

  const sourceWork = String(
    row.source_work || row.work || rawMeta.source_work || ''
  );

  const personalityTag = String(
    row.personality_tag ||
      row.personality ||
      rawMeta.personality_tag ||
      '元氣活潑'
  );

  const userTitle = String(
    row.user_title || rawMeta.user_title || '夥伴'
  );

  const appearanceFeaturesZh = String(
    row.appearance_features_zh ||
      row.appearance_features ||
      rawMeta.appearance_features_zh ||
      ''
  );

  const appearancePrompt = String(
    row.appearance_prompt || rawMeta.appearance_prompt || ''
  );

  const explicitPaths = Array.isArray(row.storage_paths)
    ? (row.storage_paths as string[])
    : Array.isArray(rawMeta.storage_paths)
    ? (rawMeta.storage_paths as string[])
    : [];

  const isApproved =
    row.status === 'approved' && row.is_approved !== false;

  return {
    id: String(row.id || `cloud-${Date.now()}`),
    normalized_name: normalizedName,
    character_name: characterName,
    real_character_name: realCharacterName,
    visual_tags: visualTags,
    source_work: sourceWork,
    personality_tag: personalityTag,
    user_title: userTitle,
    appearance_features_zh: appearanceFeaturesZh,
    appearance_prompt: appearancePrompt,
    sprites,
    storage_paths: extractStoragePathsFromSprites(sprites, explicitPaths),
    voice_pack: rawVoicePack,
    status: isApproved ? 'approved' : 'pending',
    is_approved: isApproved,
    created_at: String(row.created_at || getLocalTimestampString()),
  };
}

/**
 * 【一-1. 所有透過 AI 新繪製的角色立繪（包含初次召喚未命中快取而畫的、或按「重新繪製」畫出來的）】
 * 寫入雲端資料表 (`shared_character_pool` 與 `character_variant_pool`) 時，
 * 狀態一律強制設為 `status = 'pending'`、`is_approved = false`！
 * 絕對禁止未經站長審核的圖片直接進入公開快取池被其他使用者讀取！
 */
export async function submitSelectedCharacterToPendingPool(params: {
  characterName: string;
  sourceWork: string;
  personalityTag: string;
  userTitle: string;
  appearanceFeaturesZh: string;
  appearancePrompt: string;
  sprites: CharacterSprites;
  voicePack: VoicePack;
  qualityScore?: number;
}): Promise<{
  record: CloudSharedCharacterRecord;
  cloudSynced: boolean;
  cloudError?: string;
}> {
  // 直接以統一標準化後的「繁體中文真實角色名稱」（例如：芙莉蓮、五條悟、戰慄的龍捲、蒙其·D·魯夫、初音未來）儲存，確保後台審核中心與資料庫 100% 統一以繁體中文管理！
  const visualTraitTag = deriveGenericTraitCharacterName(
    params.characterName,
    params.sourceWork,
    params.appearanceFeaturesZh,
    params.personalityTag
  );
  const canonicalZhName = resolveCanonicalZhTwCharacterName(
    params.characterName,
    '',
    params.sourceWork
  );
  const cleanName =
    canonicalZhName || params.characterName.trim() || visualTraitTag || '小星奈';
  const safeSourceWork = params.sourceWork.trim() || '原創伴讀夥伴';
  const visualTags = params.appearanceFeaturesZh.trim() || visualTraitTag;
  const normalizedName = normalizeCharacterCacheKey(
    cleanName.replace(/[(（《].*?[)）》]/g, '') || cleanName
  );

  // 1. 將 4 張去背圖轉為 WebP 並上傳至 `character-sprites` Bucket（一般玩家上傳至 pending_pool/<uid>/ 以符合 Storage RLS）
  const { publicSprites, storagePaths } =
    await uploadCharacterSpritesToStorage(normalizedName, params.sprites, {
      scope: 'pending',
    });

  const nowIso = getLocalTimestampString();

  // 【L6 上傳保護】若 Supabase Storage 上傳失敗導致退回肥大 Base64 (data:...) 或空字串，
  // 嚴禁將原始 Base64 直接塞進資料庫表格欄位，僅保留於本地鏡像佇列！
  const hasInvalidCloudSprites =
    !publicSprites.idle ||
    [
      publicSprites.idle,
      publicSprites.happy,
      publicSprites.angry,
      publicSprites.panic,
    ].some((u) => typeof u === 'string' && u.startsWith('data:'));

  if (hasInvalidCloudSprites) {
    const fallbackRecord: CloudSharedCharacterRecord = {
      id: `local-pending-${Date.now()}`,
      normalized_name: normalizedName,
      character_name: cleanName,
      real_character_name: cleanName,
      visual_tags: visualTags,
      source_work: safeSourceWork,
      personality_tag: params.personalityTag.trim(),
      user_title: params.userTitle.trim() || '夥伴',
      appearance_features_zh: params.appearanceFeaturesZh.trim(),
      appearance_prompt: params.appearancePrompt.trim(),
      sprites: publicSprites.idle ? publicSprites : params.sprites,
      storage_paths: storagePaths,
      voice_pack: params.voicePack,
      status: 'pending',
      is_approved: false,
      created_at: nowIso,
      isLocalMirror: true,
    };
    const localQueue = loadLocalModerationMirror();
    saveLocalModerationMirror([
      fallbackRecord,
      ...localQueue.filter((r) => r.id !== fallbackRecord.id),
    ]);
    return {
      record: fallbackRecord,
      cloudSynced: false,
      cloudError: 'Supabase Storage 圖片上傳未完成，已阻擋原始 Base64 寫入雲端資料表',
    };
  }

  // 將附加欄位同時內嵌於 sprites JSON 物件的輔助屬性與頂層欄位，確保任何資料表結構皆 100% 不掉資料
  const spritesJsonWithMeta = {
    ...publicSprites,
    meta: {
      character_name: cleanName,
      real_character_name: cleanName,
      visual_tags: visualTags,
      source_work: safeSourceWork,
      personality_tag: params.personalityTag.trim(),
      user_title: params.userTitle.trim() || '夥伴',
      appearance_features_zh: params.appearanceFeaturesZh.trim(),
      appearance_prompt: params.appearancePrompt.trim(),
      storage_paths: storagePaths,
      status: 'pending',
      is_approved: false,
    },
  };

  const insertPayload: Record<string, unknown> = {
    normalized_name: normalizedName,
    character_name: cleanName,
    display_name: cleanName,
    real_character_name: cleanName,
    visual_tags: visualTags,
    source_work: safeSourceWork,
    work_title: safeSourceWork,
    personality_tag: params.personalityTag.trim(),
    personality: params.personalityTag.trim(),
    user_title: params.userTitle.trim() || '夥伴',
    appearance_features_zh: params.appearanceFeaturesZh.trim(),
    feature_tags: params.appearanceFeaturesZh.trim(),
    appearance_prompt: params.appearancePrompt.trim(),
    sprites: spritesJsonWithMeta,
    sprites_json: spritesJsonWithMeta,
    sit_url: publicSprites.idle,
    idle_url: publicSprites.idle,
    happy_url: publicSprites.happy,
    angry_url: publicSprites.angry,
    panic_url: publicSprites.panic,
    storage_paths: storagePaths,
    voice_pack: params.voicePack,
    dialogues_json: params.voicePack,
    status: 'pending',
    is_approved: false,
    created_at: nowIso,
  };

  const { data, error } = await adaptiveSupabaseInsert(
    SHARED_POOL_TABLE,
    insertPayload
  );

  // P2-11 FIX: Only admin has RLS INSERT/UPDATE permission on `character_variant_pool`; regular users already write pending submissions into `shared_character_pool` above!
  let callerIsAdmin = false;
  try {
    const { data: sessData } = await supabase.auth.getSession();
    callerIsAdmin = isAdminEmail(sessData?.session?.user?.email);
  } catch {
    callerIsAdmin = false;
  }
  if (callerIsAdmin) {
    await saveVariantToCharacterVariantPool({
      characterName: cleanName,
      sourceWork: safeSourceWork,
      personality: params.personalityTag.trim(),
      userTitle: params.userTitle.trim() || '夥伴',
      appearanceFeaturesZh: params.appearanceFeaturesZh.trim(),
      appearancePrompt: params.appearancePrompt.trim(),
      sprites: publicSprites,
      dialogues: params.voicePack,
      qualityScore: params.qualityScore,
      status: 'pending',
      isApproved: false,
      preUploadedSprites: publicSprites,
      preUploadedStoragePaths: storagePaths,
    }).catch(() => {});
  }

  const fallbackRecord: CloudSharedCharacterRecord = {
    id: data?.id ? String(data.id) : `local-pending-${Date.now()}`,
    normalized_name: normalizedName,
    character_name: cleanName,
    real_character_name: cleanName,
    visual_tags: visualTags,
    source_work: safeSourceWork,
    personality_tag: params.personalityTag.trim(),
    user_title: params.userTitle.trim() || '夥伴',
    appearance_features_zh: params.appearanceFeaturesZh.trim(),
    appearance_prompt: params.appearancePrompt.trim(),
    sprites: publicSprites,
    storage_paths: storagePaths,
    voice_pack: params.voicePack,
    status: 'pending',
    is_approved: false,
    created_at: nowIso,
    isLocalMirror: Boolean(error),
  };

  // 同步寫入本地鏡像佇列，確保站長審核中心在任何網路/RLS狀態下都能立即看到並審核
  const localQueue = loadLocalModerationMirror();
  saveLocalModerationMirror([
    fallbackRecord,
    ...localQueue.filter((r) => r.id !== fallbackRecord.id),
  ]);

  return {
    record: data ? mapRowToCloudRecord(data) : fallbackRecord,
    cloudSynced: !error,
    cloudError: error?.message,
  };
}

/**
 * 【一-2. 後台隱形快取 (Invisible Cache)：嚴格只讀取 `status = 'approved'` 且 `is_approved = true` 的已審核角色】
 * 只有站長在「站長雲端審核中心」手動點擊「審核通過」的角色才可作為公開快取回傳！
 */
export async function fetchApprovedCharactersFromCloudPool(
  characterName: string,
  appearanceFeaturesZh = '',
  personalityTag = ''
): Promise<CachedCharacterVersion[]> {
  const genericTraitKey = normalizeCharacterCacheKey(
    deriveGenericTraitCharacterName(
      characterName,
      '',
      appearanceFeaturesZh,
      personalityTag
    )
  );
  const primaryKey = normalizeCharacterCacheKey(characterName);
  const baseKey = normalizeCharacterCacheKey(
    characterName.replace(/[(（《].*?[)）》]/g, '')
  );
  const targetKeys = Array.from(
    new Set([genericTraitKey, primaryKey, baseKey].filter(Boolean))
  );
  if (targetKeys.length === 0) return [];

  const results: CachedCharacterVersion[] = [];

  try {
    let { data, error } = await supabase
      .from(SHARED_POOL_TABLE)
      .select('*')
      .eq('status', 'approved')
      .eq('is_approved', true)
      .in('normalized_name', targetKeys)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error && /is_approved/i.test(error.message || '')) {
      const retry = await supabase
        .from(SHARED_POOL_TABLE)
        .select('*')
        .eq('status', 'approved')
        .in('normalized_name', targetKeys)
        .order('created_at', { ascending: false })
        .limit(5);
      data = retry.data;
      error = retry.error;
    }

    if (!error && Array.isArray(data) && data.length > 0) {
      for (const row of data) {
        const mapped = mapRowToCloudRecord(row as Record<string, unknown>);
        if (mapped.status !== 'approved' || mapped.is_approved === false) {
          continue;
        }
        if (!mapped.sprites.idle) continue;
        results.push({
          versionId: `cloud-${mapped.id}`,
          createdAt: Date.parse(mapped.created_at) || Date.now(),
          characterName: mapped.character_name,
          sourceWork: mapped.source_work,
          personalityTag: mapped.personality_tag,
          userTitle: mapped.user_title,
          appearanceFeaturesZh: mapped.appearance_features_zh,
          appearancePrompt: mapped.appearance_prompt,
          sprites: mapped.sprites,
          voicePack: mapped.voice_pack,
          status: 'approved',
          fromCachePool: true,
        });
      }
    }
  } catch (e) {
    console.warn('[Supabase Pool] Query approved characters fallback:', e);
  }

  // 同時檢查本地已由站長審核通過 (`status === 'approved' && is_approved !== false`) 的鏡像紀錄
  const localApproved = loadLocalModerationMirror().filter(
    (r) =>
      r.status === 'approved' &&
      r.is_approved !== false &&
      (targetKeys.includes(r.normalized_name) ||
        targetKeys.includes(normalizeCharacterCacheKey(r.character_name)))
  );

  for (const mapped of localApproved) {
    if (!results.some((v) => v.versionId === `cloud-${mapped.id}`)) {
      results.push({
        versionId: `cloud-${mapped.id}`,
        createdAt: Date.parse(mapped.created_at) || Date.now(),
        characterName: mapped.character_name,
        sourceWork: mapped.source_work,
        personalityTag: mapped.personality_tag,
        userTitle: mapped.user_title,
        appearanceFeaturesZh: mapped.appearance_features_zh,
        appearancePrompt: mapped.appearance_prompt,
        sprites: mapped.sprites,
        voicePack: mapped.voice_pack,
        status: 'approved',
        fromCachePool: true,
      });
    }
  }

  return results;
}

/**
 * 【二-1. 站長審核中心：撈出所有 `status = 'pending'`（或 `is_approved = false`）的待審核角色卡片（依時間由新到舊排列）】
 * 同時整合 `shared_character_pool` 與 `character_variant_pool` 內所有待審核 (`pending`) 造型，確保站長 100% 一覽無遺！
 */
export async function fetchPendingCharactersForAdmin(): Promise<{
  items: CloudSharedCharacterRecord[];
  supabaseError: string | null;
}> {
  let supabaseError: string | null = null;
  const mergedMap = new Map<string, CloudSharedCharacterRecord>();
  const seenIdleUrls = new Set<string>();

  try {
    const { data, error } = await supabase
      .from(SHARED_POOL_TABLE)
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      supabaseError = `${error.code || 'ERR'}: ${error.message}`;
    } else if (Array.isArray(data)) {
      for (const row of data) {
        const rec = mapRowToCloudRecord(row as Record<string, unknown>);
        if (rec.status === 'pending' && rec.sprites.idle) {
          mergedMap.set(rec.id, rec);
          seenIdleUrls.add(rec.sprites.idle);
        }
      }
    }
  } catch (err) {
    supabaseError =
      err instanceof Error ? err.message : '無法連線至 Supabase 雲端資料表';
  }

  // 同時掃描 `character_variant_pool` 中所有 `status === 'pending'`（或 `is_approved === false`）的待審核槽位，避免任何新圖遺漏
  try {
    const { data: vPoolData } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('*');
    if (Array.isArray(vPoolData)) {
      for (const rawRow of vPoolData) {
        const poolRow = mapRowToCharacterVariantPoolRow(
          rawRow as Record<string, unknown>
        );
        for (const slot of poolRow.variants) {
          const isSlotPending =
            slot.status !== 'approved' || slot.is_approved === false;
          if (
            isSlotPending &&
            slot.sprites.idle &&
            !seenIdleUrls.has(slot.sprites.idle)
          ) {
            seenIdleUrls.add(slot.sprites.idle);
            const synId = `vpool-pending::${poolRow.character_key}::${slot.id}`;
            mergedMap.set(synId, {
              id: synId,
              normalized_name: poolRow.character_key,
              character_name: poolRow.display_name,
              real_character_name: poolRow.display_name,
              source_work: slot.sourceWork || '',
              personality_tag: poolRow.personality,
              user_title: slot.userTitle || '夥伴',
              appearance_features_zh: slot.appearanceFeaturesZh || '',
              appearance_prompt: slot.appearancePrompt || '',
              sprites: slot.sprites,
              storage_paths: extractStoragePathsFromSprites(
                slot.sprites,
                slot.storagePaths
              ),
              voice_pack: slot.voicePack || poolRow.dialogues,
              status: 'pending',
              is_approved: false,
              created_at: getLocalTimestampString(
                new Date(slot.createdAt || Date.now())
              ),
            });
          }
        }
      }
    }
  } catch {
    // ignore secondary scan error
  }

  // 合併本地待審核鏡像紀錄
  for (const localRec of loadLocalModerationMirror()) {
    if (
      localRec.status === 'pending' &&
      !mergedMap.has(localRec.id) &&
      (!localRec.sprites.idle || !seenIdleUrls.has(localRec.sprites.idle))
    ) {
      mergedMap.set(localRec.id, localRec);
      if (localRec.sprites.idle) {
        seenIdleUrls.add(localRec.sprites.idle);
      }
    }
  }

  const sorted = Array.from(mergedMap.values()).sort(
    (a, b) =>
      (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0)
  );

  return {
    items: sorted,
    supabaseError,
  };
}

/**
 * 【二-2A. 站長一鍵「✅ 審核通過（轉為 approved 並開放全服快取）」】
 * 支援在通過前直接微調修正 `normalized_name` 與顯示名稱，並同步將 `shared_character_pool` 與 `character_variant_pool` 的 `status` 更新為 `'approved'`、`is_approved = true`！
 */
export async function approvePendingCharacterInCloudPool(
  record: CloudSharedCharacterRecord,
  updatedNormalizedName: string,
  updatedCharacterName?: string
): Promise<{ success: boolean; error?: string }> {
  const cleanNormalized =
    normalizeCharacterCacheKey(updatedNormalizedName) ||
    record.normalized_name;
  const cleanDisplayName =
    (updatedCharacterName || updatedNormalizedName || record.character_name).trim();

  let cloudErr: string | undefined;

  if (
    !record.id.startsWith('local-pending-') &&
    !record.id.startsWith('vpool-pending::')
  ) {
    try {
      const { error } = await supabase
        .from(SHARED_POOL_TABLE)
        .update({
          status: 'approved',
          is_approved: true,
          normalized_name: cleanNormalized,
          character_name: cleanDisplayName,
          display_name: cleanDisplayName,
        })
        .eq('id', record.id);

      if (error) {
        // 若資料表無 display_name / is_approved 欄位，降級更新 status 與 normalized_name
        const { error: retryErr } = await supabase
          .from(SHARED_POOL_TABLE)
          .update({
            status: 'approved',
            normalized_name: cleanNormalized,
          })
          .eq('id', record.id);

        if (retryErr) {
          cloudErr = retryErr.message;
        }
      }
    } catch (e) {
      cloudErr = e instanceof Error ? e.message : String(e);
    }
  }

  // 若另有相同圖片網址的 pending 紀錄在 shared_character_pool，一併標記為 approved
  if (record.sprites.idle) {
    try {
      await supabase
        .from(SHARED_POOL_TABLE)
        .update({
          status: 'approved',
          is_approved: true,
          normalized_name: cleanNormalized,
        })
        .eq('idle_url', record.sprites.idle);
    } catch {
      // ignore
    }
  }

  // 同步將此組已審核圖片寫入/升格至 `character_variant_pool`（狀態設為 `status: 'approved', isApproved: true`）
  await saveVariantToCharacterVariantPool({
    characterName: cleanDisplayName,
    sourceWork: record.source_work,
    personality: record.personality_tag,
    userTitle: record.user_title,
    appearanceFeaturesZh: record.appearance_features_zh,
    appearancePrompt: record.appearance_prompt,
    sprites: record.sprites,
    dialogues: record.voice_pack,
    status: 'approved',
    isApproved: true,
    preUploadedSprites: record.sprites,
    preUploadedStoragePaths: record.storage_paths,
  }).catch(() => {});

  // 同步更新本地鏡像為 approved
  const localQueue = loadLocalModerationMirror().map((item) =>
    item.id === record.id ||
    (record.sprites.idle && item.sprites.idle === record.sprites.idle)
      ? {
          ...item,
          status: 'approved' as const,
          is_approved: true,
          normalized_name: cleanNormalized,
          character_name: cleanDisplayName,
        }
      : item
  );
  saveLocalModerationMirror(localQueue);

  return {
    success: !cloudErr,
    error: cloudErr,
  };
}

/**
 * 【二-2B. 站長一鍵「🗑️ 退回並徹底刪除（清除垃圾圖）」】
 * 直接從 `shared_character_pool` 與 `character_variant_pool` 刪除該筆待審核紀錄，
 * 並同步呼叫 `supabase.storage.from('character-sprites').remove([...])` 把那 4 張圖片檔案從雲端硬碟徹底刪掉！
 */
export async function rejectAndDeleteCharacterFromCloudPool(
  record: CloudSharedCharacterRecord
): Promise<{
  success: boolean;
  deletedFilesCount: number;
  error?: string;
}> {
  const pathsToRemove = extractStoragePathsFromSprites(
    record.sprites,
    record.storage_paths
  );

  let deletedFilesCount = 0;
  let cloudErr: string | undefined;

  // 1. 先從 Supabase Storage `character-sprites` 徹底刪除該角色的 4 張圖片檔案
  if (pathsToRemove.length > 0) {
    try {
      const { data: removedFiles, error: storageErr } = await supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .remove(pathsToRemove);

      if (storageErr) {
        console.warn('[Supabase Storage] Remove error:', storageErr.message);
      } else {
        deletedFilesCount = Array.isArray(removedFiles)
          ? removedFiles.length
          : pathsToRemove.length;
      }
    } catch (e) {
      console.warn('[Supabase Storage] Remove exception:', e);
    }
  }

  // 2. 從 `shared_character_pool` 資料表刪除該筆紀錄
  if (
    !record.id.startsWith('local-pending-') &&
    !record.id.startsWith('vpool-pending::')
  ) {
    try {
      const { error: dbErr } = await supabase
        .from(SHARED_POOL_TABLE)
        .delete()
        .eq('id', record.id);

      if (dbErr) {
        cloudErr = dbErr.message;
      }
    } catch (e) {
      cloudErr = e instanceof Error ? e.message : String(e);
    }
  }

  if (record.sprites.idle) {
    try {
      await supabase
        .from(SHARED_POOL_TABLE)
        .delete()
        .eq('idle_url', record.sprites.idle);
    } catch {
      // ignore
    }
  }

  // 3. 同步從 `character_variant_pool` 移除該筆未通過審核的槽位（若該角色已無任何剩餘槽位則一併刪除空列）
  try {
    const candidateKey = normalizeCharacterVariantKey(
      record.character_name || record.normalized_name
    );
    const { data: vRows } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('*')
      .eq('character_key', candidateKey)
      .limit(1);

    if (Array.isArray(vRows) && vRows.length > 0) {
      const mappedRow = mapRowToCharacterVariantPoolRow(
        vRows[0] as Record<string, unknown>
      );
      const remainingVariants = mappedRow.variants.filter(
        (v) =>
          v.sprites.idle !== record.sprites.idle &&
          !record.id.endsWith(`::${v.id}`)
      );
      if (remainingVariants.length === 0) {
        await supabase
          .from(CHARACTER_VARIANT_POOL_TABLE)
          .delete()
          .eq('character_key', mappedRow.character_key);
        saveLocalVariantPoolMirror(
          loadLocalVariantPoolMirror().filter(
            (r) => r.character_key !== mappedRow.character_key
          )
        );
      } else if (remainingVariants.length !== mappedRow.variants.length) {
        await persistCharacterVariantPoolRowToSupabase({
          ...mappedRow,
          variants: remainingVariants,
          updated_at: getLocalTimestampString(),
        });
      }
    }
  } catch {
    // ignore
  }

  // 4. 從本地鏡像佇列中徹底移除
  const remaining = loadLocalModerationMirror().filter(
    (item) =>
      item.id !== record.id &&
      (!record.sprites.idle || item.sprites.idle !== record.sprites.idle)
  );
  saveLocalModerationMirror(remaining);

  return {
    success: !cloudErr,
    deletedFilesCount: deletedFilesCount || pathsToRemove.length,
    error: cloudErr,
  };
}

/**
 * ============================================================================
 * 【三、後台隱形 3 圖快取機制 (Silent 3-Variant Backend Cache — `character_variant_pool`)】
 * 資料表：`public.character_variant_pool`
 * 欄位：`character_key`, `display_name`, `personality`, `dialogues`, `variants`, `status`, `is_approved`
 * - 嚴格遵守：新繪製圖片寫入時一律 `status = 'pending'`, `is_approved = false`！
 * - 只有站長 (`admin@example.com`) 在【🛡️ 站長雲端審核中心】手動點擊「審核通過」後，才會轉為 `status = 'approved'`, `is_approved = true` 並對一般玩家開放快取讀取！
 * ============================================================================
 */

export interface CharacterVariantSlotItem {
  id: string;
  sprites: CharacterSprites;
  storagePaths?: string[];
  qualityScore: number;
  pinned?: boolean;
  status?: ModerationStatus;
  is_approved?: boolean;
  createdAt: number;
  sourceWork?: string;
  userTitle?: string;
  appearanceFeaturesZh?: string;
  appearancePrompt?: string;
  voicePack?: VoicePack;
}

export interface CharacterVariantPoolRow {
  character_key: string;
  display_name: string;
  personality: string;
  dialogues: VoicePack;
  variants: CharacterVariantSlotItem[];
  status?: ModerationStatus;
  is_approved?: boolean;
  updated_at?: string;
  isLocalMirror?: boolean;
}

const LOCAL_VARIANT_POOL_MIRROR_KEY = 'chibimate_variant_pool_mirror_v1';
let memoryVariantPoolMirror: CharacterVariantPoolRow[] = [];

try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LOCAL_VARIANT_POOL_MIRROR_KEY);
  }
} catch {
  // ignore
}

/**
 * 將任意語系的角色名稱（如 `Frieren`, `フリーレン`, `프리렌`, `芙莉莲`）自動標準化為統一的繁體中文 `character_key`（如 `芙莉蓮`）
 */
export function normalizeCharacterVariantKey(rawName: string): string {
  const withoutParens = (rawName || '')
    .replace(/[(（《].*?[)）》]/g, '')
    .trim();
  const canonicalZh = resolveCanonicalZhTwCharacterName(
    withoutParens || rawName || ''
  );
  return (canonicalZh || withoutParens || rawName || '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

function loadLocalVariantPoolMirror(): CharacterVariantPoolRow[] {
  return memoryVariantPoolMirror;
}

function saveLocalVariantPoolMirror(rows: CharacterVariantPoolRow[]): void {
  memoryVariantPoolMirror = rows.slice(0, 40);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOCAL_VARIANT_POOL_MIRROR_KEY);
    }
  } catch {
    // ignore
  }
}

function upsertRowInLocalVariantPoolMirror(row: CharacterVariantPoolRow): void {
  const existing = loadLocalVariantPoolMirror();
  const next = [
    row,
    ...existing.filter((r) => r.character_key !== row.character_key),
  ];
  saveLocalVariantPoolMirror(next);
}

/**
 * 自動計算去背角色圖的「去背完整度與畫質評分 (`qualityScore`: 60 ~ 99)」
 * 檢測項目：
 * 1. 主體非透明像素佔比是否適中（避免過小碎片或整塊未去背方塊）
 * 2. 邊緣與內部是否殘留 `#FF00FF` 洋紅或 `#00FF00` 綠幕色溢（Chroma Halo）
 * 3. 四周邊界留白完整度（避免切頭或切腳）
 * 4. 4 動作貼圖完整性 (`idle`, `happy`, `angry`, `panic`)
 */
export async function evaluateChibiSpriteQualityScore(
  sprites: CharacterSprites
): Promise<number> {
  if (!sprites?.idle) return 60;

  try {
    const img = await loadImageCrossOriginSafe(sprites.idle);
    const w = Math.min(256, img.naturalWidth || img.width || 256);
    const h = Math.min(256, img.naturalHeight || img.height || 256);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 85;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const totalPixels = w * h;

    let opaqueCount = 0;
    let semiTransparentCount = 0;
    let chromaResidueCount = 0;
    let borderTouchCount = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        if (a > 24) {
          opaqueCount++;
          if (a < 220) semiTransparentCount++;

          // 檢測是否殘留高飽和洋紅 (#FF00FF) 或綠幕 (#00FF00) 像素
          const isMagentaResidue =
            r > 195 && b > 195 && g < 95 && r + b - 2 * g > 220;
          const isGreenResidue =
            g > 195 && r < 95 && b < 95 && 2 * g - (r + b) > 220;
          if (isMagentaResidue || isGreenResidue) {
            chromaResidueCount++;
          }

          if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
            borderTouchCount++;
          }
        }
      }
    }

    const coverage = opaqueCount / Math.max(1, totalPixels);
    const residueRatio = chromaResidueCount / Math.max(1, opaqueCount);
    const borderRatio = borderTouchCount / Math.max(1, 2 * (w + h));

    let score = 92;

    // 1. 理想主體佔比約為 18% ~ 74%
    if (coverage < 0.1) score -= 22;
    else if (coverage < 0.18) score -= 10;
    else if (coverage > 0.88) score -= 25; // 疑似未去背完整方塊
    else if (coverage > 0.76) score -= 8;
    else score += 4; // 理想構圖加分

    // 2. 殘留洋紅/綠幕像素扣分
    if (residueRatio > 0.03) score -= 20;
    else if (residueRatio > 0.01) score -= 10;
    else if (residueRatio > 0.002) score -= 4;
    else score += 2; // 極度乾淨無溢色

    // 3. 邊界裁切完整度（避免嚴重切頭切腳）
    if (borderRatio > 0.22) score -= 10;
    else if (borderRatio > 0.12) score -= 4;

    // 4. 抗鋸齒平滑度與四動作齊全度
    const hasAllFourPoses = Boolean(
      sprites.idle && sprites.happy && sprites.angry && sprites.panic
    );
    if (!hasAllFourPoses) score -= 10;
    if (semiTransparentCount > 0 && residueRatio < 0.003) score += 1;

    return Math.max(60, Math.min(99, Math.round(score)));
  } catch {
    return 82;
  }
}

function normalizeVariantSlotArray(
  rawVariants: unknown,
  rowLevelApproved = false
): CharacterVariantSlotItem[] {
  let list: unknown[] = [];
  if (Array.isArray(rawVariants)) {
    list = rawVariants;
  } else if (typeof rawVariants === 'string' && rawVariants.trim()) {
    try {
      const parsed = JSON.parse(rawVariants);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }

  const normalized: CharacterVariantSlotItem[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;

    const rawSprites =
      item.sprites && typeof item.sprites === 'object'
        ? (item.sprites as Record<string, unknown>)
        : item;

    const idle = String(rawSprites.idle || item.idle_url || '').trim();
    if (!idle) continue;
    const happy = String(rawSprites.happy || item.happy_url || idle).trim();
    const angry = String(rawSprites.angry || item.angry_url || idle).trim();
    const panic = String(rawSprites.panic || item.panic_url || idle).trim();

    const sprites: CharacterSprites = { idle, happy, angry, panic };
    const explicitPaths = Array.isArray(item.storagePaths)
      ? (item.storagePaths as string[])
      : Array.isArray(item.storage_paths)
      ? (item.storage_paths as string[])
      : [];

    const rawScore = Number(item.qualityScore ?? item.quality_score ?? 86);
    const qualityScore = Number.isFinite(rawScore)
      ? Math.max(1, Math.min(100, Math.round(rawScore)))
      : 86;

    const hasExplicitStatus =
      item.status === 'approved' ||
      item.status === 'pending' ||
      typeof item.is_approved === 'boolean';
    const isSlotApproved = hasExplicitStatus
      ? item.status === 'approved' && item.is_approved !== false
      : rowLevelApproved;

    normalized.push({
      id: String(item.id || `var-${Date.now()}-${i}`),
      sprites,
      storagePaths: extractStoragePathsFromSprites(sprites, explicitPaths),
      qualityScore,
      pinned: Boolean(item.pinned),
      status: isSlotApproved ? 'approved' : 'pending',
      is_approved: isSlotApproved,
      createdAt: Number(item.createdAt || item.created_at || Date.now()),
      sourceWork: item.sourceWork ? String(item.sourceWork) : undefined,
      userTitle: item.userTitle ? String(item.userTitle) : undefined,
      appearanceFeaturesZh: item.appearanceFeaturesZh
        ? String(item.appearanceFeaturesZh)
        : undefined,
      appearancePrompt: item.appearancePrompt
        ? String(item.appearancePrompt)
        : undefined,
      voicePack:
        item.voicePack && typeof item.voicePack === 'object'
          ? (item.voicePack as VoicePack)
          : undefined,
    });
  }

  return normalized;
}

function mapRowToCharacterVariantPoolRow(
  row: Record<string, unknown>
): CharacterVariantPoolRow {
  const rawNameStr = String(
    row.display_name ||
      row.character_name ||
      row.character_key ||
      row.normalized_name ||
      ''
  ).trim();
  const canonicalZhDisplay =
    resolveCanonicalZhTwCharacterName(rawNameStr) || rawNameStr || '未命名角色';
  const characterKey = normalizeCharacterVariantKey(
    String(
      row.character_key ||
        row.normalized_name ||
        canonicalZhDisplay
    )
  );
  const displayName = canonicalZhDisplay;
  const personality = String(
    row.personality || row.personality_tag || '元氣活潑'
  ).trim();

  let dialogues: VoicePack = LUNA_VOICE_PACK;
  const rawDialogues = row.dialogues || row.voice_pack;
  if (rawDialogues && typeof rawDialogues === 'object') {
    dialogues = rawDialogues as VoicePack;
  } else if (typeof rawDialogues === 'string' && rawDialogues.trim()) {
    try {
      const parsed = JSON.parse(rawDialogues);
      if (parsed && typeof parsed === 'object') {
        dialogues = parsed as VoicePack;
      }
    } catch {
      // keep fallback
    }
  }

  const rowLevelApproved =
    row.status === 'approved' && row.is_approved !== false;

  const variants = normalizeVariantSlotArray(row.variants, rowLevelApproved);
  const hasAnyApprovedSlot = variants.some(
    (v) => v.status === 'approved' && v.is_approved !== false
  );
  const effectiveApproved = rowLevelApproved && hasAnyApprovedSlot;

  return {
    character_key: characterKey,
    display_name: displayName,
    personality,
    dialogues,
    variants,
    status: effectiveApproved ? 'approved' : 'pending',
    is_approved: effectiveApproved,
    updated_at: String(
      row.updated_at || row.created_at || getLocalTimestampString()
    ),
  };
}

/**
 * 合併新造型至 `variants` 陣列：
 * - 嚴格保護 `status === 'approved'` 的已審核槽位：新進的 `pending` 未審核造型絕對不會擠掉任何已審核 (`approved`) 槽位！
 * - 已審核 (`approved`) 槽位最多保留 3 張最佳去背圖 (`MAX_VARIANTS_PER_CHARACTER = 3`)，優先保留釘選 (`pinned: true`) 圖片，再依 `qualityScore` 由高到低排序。
 * - 待審核 (`pending`) 槽位暫存於陣列後段供站長審核，通過後才升格進入前 3 張公開槽位。
 */
function mergeAndCapTop3Variants(
  existingVariants: CharacterVariantSlotItem[],
  newVariant: CharacterVariantSlotItem
): {
  keptVariants: CharacterVariantSlotItem[];
  evictedVariants: CharacterVariantSlotItem[];
} {
  const deduped = existingVariants.filter(
    (v) => v.id !== newVariant.id && v.sprites.idle !== newVariant.sprites.idle
  );

  const sortSlotFn = (
    a: CharacterVariantSlotItem,
    b: CharacterVariantSlotItem
  ) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    if (b.qualityScore !== a.qualityScore) {
      return b.qualityScore - a.qualityScore;
    }
    return b.createdAt - a.createdAt;
  };

  const existingApproved = deduped.filter(
    (v) => v.status === 'approved' && v.is_approved !== false
  );
  const existingPending = deduped.filter(
    (v) => v.status !== 'approved' || v.is_approved === false
  );

  const isNewApproved =
    newVariant.status === 'approved' && newVariant.is_approved !== false;

  if (isNewApproved) {
    const combinedApproved = [...existingApproved, newVariant].sort(sortSlotFn);
    const keptApproved = combinedApproved.slice(0, MAX_VARIANTS_PER_CHARACTER);
    const evictedApproved = combinedApproved.slice(MAX_VARIANTS_PER_CHARACTER);
    return {
      keptVariants: [...keptApproved, ...existingPending.slice(0, 5)],
      evictedVariants: evictedApproved,
    };
  }

  // 新造型為 `pending` 待審核狀態：100% 保留現有已審核槽位不變，絕不淘汰任何 approved 圖片！
  const combinedPending = [newVariant, ...existingPending].sort(
    (a, b) => b.createdAt - a.createdAt
  );
  const keptPending = combinedPending.slice(0, 5);
  const evictedPending = combinedPending.slice(5);

  return {
    keptVariants: [...existingApproved, ...keptPending],
    evictedVariants: evictedPending,
  };
}

/**
 * 靜默寫入或更新整筆 `character_variant_pool` 紀錄（自動根據是否含有已審核槽位設定 `status` 與 `is_approved`）
 */
async function persistCharacterVariantPoolRowToSupabase(
  row: CharacterVariantPoolRow,
  forceStatus?: ModerationStatus
): Promise<{ synced: boolean; error?: string }> {
  const hasApprovedVariant = row.variants.some(
    (v) => v.status === 'approved' && v.is_approved !== false
  );
  const resolvedStatus: ModerationStatus =
    forceStatus || (hasApprovedVariant ? 'approved' : 'pending');
  const resolvedIsApproved = resolvedStatus === 'approved';

  const normalizedRow: CharacterVariantPoolRow = {
    ...row,
    status: resolvedStatus,
    is_approved: resolvedIsApproved,
  };

  const payload: Record<string, unknown> = {
    character_key: normalizedRow.character_key,
    display_name: normalizedRow.display_name,
    personality: normalizedRow.personality,
    dialogues: normalizedRow.dialogues,
    variants: normalizedRow.variants.slice(0, MAX_VARIANTS_PER_CHARACTER + 5),
    status: resolvedStatus,
    is_approved: resolvedIsApproved,
    updated_at: getLocalTimestampString(),
  };

  let lastError: string | undefined;

  // 1. 優先嘗試以 `character_key` 為衝突鍵執行 Upsert
  let workingPayload = { ...payload };
  for (let attempt = 0; attempt < 6; attempt++) {
    const { error } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .upsert(workingPayload, { onConflict: 'character_key' });

    if (!error) {
      upsertRowInLocalVariantPoolMirror(normalizedRow);
      return { synced: true };
    }

    lastError = error.message;
    const missingColMatch =
      error.message.match(/Could not find the '([^']+)' column/i) ||
      error.message.match(/column "([^"]+)" of relation .* does not exist/i);
    if (missingColMatch && missingColMatch[1]) {
      const col = missingColMatch[1];
      if (col in workingPayload && col !== 'character_key' && col !== 'variants') {
        console.warn('[Supabase Adaptive] Column dropped:', col);
        delete workingPayload[col];
        continue;
      }
    }
    break;
  }

  // 2. 若資料表未將 `character_key` 設為 UNIQUE 約束導致 `onConflict` 失敗，改用先查再 Update/Insert
  try {
    const { data: existingData } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('character_key')
      .eq('character_key', normalizedRow.character_key)
      .limit(1);

    if (Array.isArray(existingData) && existingData.length > 0) {
      const { error: updErr } = await supabase
        .from(CHARACTER_VARIANT_POOL_TABLE)
        .update(workingPayload)
        .eq('character_key', normalizedRow.character_key);
      if (!updErr) {
        upsertRowInLocalVariantPoolMirror(normalizedRow);
        return { synced: true };
      }
      lastError = updErr.message;
    } else {
      const { error: insErr } = await adaptiveSupabaseInsert(
        CHARACTER_VARIANT_POOL_TABLE,
        workingPayload
      );
      if (!insErr) {
        upsertRowInLocalVariantPoolMirror(normalizedRow);
        return { synced: true };
      }
      lastError = insErr.message;
    }
  } catch (e) {
    lastError = e instanceof Error ? e.message : String(e);
  }

  // 即使網路或 RLS 暫時受限，仍同步保存於本地鏡像，確保站長審核中心可立即檢視
  upsertRowInLocalVariantPoolMirror({ ...normalizedRow, isLocalMirror: true });
  return { synced: false, error: lastError };
}

/**
 * 【1. 後台靜默查詢 `character_variant_pool` 公開快取（僅供「初次召喚」查詢，嚴格只回傳 `status = 'approved'` 且 `is_approved = true` 的已審核造型！）】
 * 絕對禁止未經站長審核通過 (`pending`) 的圖片被當作公開快取讀取！
 */
export async function fetchCharacterVariantPoolFromSupabase(
  characterName: string
): Promise<CharacterVariantPoolRow | null> {
  const primaryKey = normalizeCharacterVariantKey(characterName);
  const rawKey = normalizeCharacterCacheKey(characterName);
  const literalKey = (characterName || '')
    .replace(/[(（《].*?[)）》]/g, '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
  const candidateKeys = Array.from(
    new Set([primaryKey, rawKey, literalKey].filter(Boolean))
  );
  if (candidateKeys.length === 0) return null;

  try {
    let { data, error } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('*')
      .in('character_key', candidateKeys)
      .eq('status', 'approved')
      .eq('is_approved', true)
      .limit(3);

    // 相容資料庫尚未執行 SQL 新增 status / is_approved 欄位前的過渡查詢，但後續仍強制在前端過濾 `v.status === 'approved' && v.is_approved === true`
    if (error && /(status|is_approved)/i.test(error.message || '')) {
      const retry = await supabase
        .from(CHARACTER_VARIANT_POOL_TABLE)
        .select('*')
        .in('character_key', candidateKeys)
        .limit(3);
      data = retry.data;
      error = retry.error;
    }

    if (!error && Array.isArray(data) && data.length > 0) {
      for (const rawRow of data) {
        const mapped = mapRowToCharacterVariantPoolRow(
          rawRow as Record<string, unknown>
        );
        // 嚴格過濾：只保留站長審核通過 (`status === 'approved' && is_approved !== false`) 的槽位！
        const approvedVariants = mapped.variants.filter(
          (v) =>
            v.status === 'approved' &&
            v.is_approved !== false &&
            Boolean(v.sprites?.idle && v.sprites.idle.trim())
        );
        if (approvedVariants.length > 0) {
          upsertRowInLocalVariantPoolMirror(mapped);
          return {
            ...mapped,
            status: 'approved',
            is_approved: true,
            variants: approvedVariants.slice(0, MAX_VARIANTS_PER_CHARACTER),
          };
        }
      }
    }
  } catch (e) {
    console.warn('[VariantPool] Silent query fallback:', e);
  }

  // 檢查本地鏡像快取（同樣嚴格限制只允許回傳 `status === 'approved' && is_approved !== false` 的已審核槽位）
  const localMatch = loadLocalVariantPoolMirror().find((r) =>
    candidateKeys.includes(r.character_key)
  );
  if (localMatch) {
    const approvedLocalVariants = localMatch.variants.filter(
      (v) =>
        v.status === 'approved' &&
        v.is_approved !== false &&
        Boolean(v.sprites?.idle && v.sprites.idle.trim())
    );
    if (approvedLocalVariants.length > 0) {
      return {
        ...localMatch,
        status: 'approved',
        is_approved: true,
        variants: approvedLocalVariants.slice(0, MAX_VARIANTS_PER_CHARACTER),
      };
    }
  }

  return null;
}

/**
 * 內部輔助：讀取指定 `character_key` 在 `character_variant_pool` 的完整資料列（包含 `pending` 與 `approved` 槽位，供合併與站長管理使用）
 */
async function fetchRawCharacterVariantPoolRowAnyStatus(
  characterName: string
): Promise<CharacterVariantPoolRow | null> {
  const primaryKey = normalizeCharacterVariantKey(characterName);
  if (!primaryKey) return null;

  try {
    const { data, error } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('*')
      .eq('character_key', primaryKey)
      .limit(1);

    if (!error && Array.isArray(data) && data.length > 0) {
      return mapRowToCharacterVariantPoolRow(
        data[0] as Record<string, unknown>
      );
    }
  } catch {
    // ignore
  }

  return (
    loadLocalVariantPoolMirror().find((r) => r.character_key === primaryKey) ||
    null
  );
}

/**
 * 【2. 後台儲存角色圖至 `character_variant_pool`】
 * - 任何透過 AI 新繪製出來的角色立繪，預設狀態一律強制為 `status = 'pending'`, `is_approved = false`！
 * - 只有當站長在「站長雲端審核中心」點擊「審核通過」時，才會傳入 `status: 'approved', isApproved: true` 正式開放為公開雲端快取！
 */
export async function saveVariantToCharacterVariantPool(params: {
  characterName: string;
  sourceWork?: string;
  personality: string;
  userTitle?: string;
  appearanceFeaturesZh?: string;
  appearancePrompt?: string;
  sprites: CharacterSprites;
  dialogues: VoicePack;
  qualityScore?: number;
  pinned?: boolean;
  status?: ModerationStatus;
  isApproved?: boolean;
  preUploadedSprites?: CharacterSprites;
  preUploadedStoragePaths?: string[];
}): Promise<{
  poolRow: CharacterVariantPoolRow;
  addedVariant: CharacterVariantSlotItem;
  synced: boolean;
  error?: string;
}> {
  const canonicalZhName = resolveCanonicalZhTwCharacterName(
    params.characterName,
    '',
    params.sourceWork || ''
  );
  const cleanDisplayName =
    canonicalZhName || params.characterName.trim() || '未命名角色';
  const characterKey =
    normalizeCharacterVariantKey(cleanDisplayName) || 'unknown_chibi';
  const cleanPersonality = params.personality.trim() || '元氣活潑';

  // 預設一律為 `status = 'pending'`, `is_approved = false`（除非站長審核明確指定 approved）
  const resolvedStatus: ModerationStatus =
    params.status === 'approved' && params.isApproved !== false
      ? 'approved'
      : 'pending';
  const resolvedIsApproved = resolvedStatus === 'approved';

  // 1. 自動計算去背完整度與畫質評分 (qualityScore)
  const computedScore =
    typeof params.qualityScore === 'number'
      ? Math.max(1, Math.min(100, Math.round(params.qualityScore)))
      : await evaluateChibiSpriteQualityScore(params.sprites);

  // 2. 將 4 張去背圖轉為 WebP 並上傳至 Supabase Storage `character-sprites`（若已預先上傳則直接複用，避免重複上傳）
  const { publicSprites, storagePaths } =
    params.preUploadedSprites && params.preUploadedSprites.idle
      ? {
          publicSprites: params.preUploadedSprites,
          storagePaths:
            params.preUploadedStoragePaths ||
            extractStoragePathsFromSprites(params.preUploadedSprites),
        }
      : await uploadCharacterSpritesToStorage(characterKey, params.sprites, {
          scope: resolvedStatus === 'approved' ? 'pool' : 'pending',
        });

  const newVariant: CharacterVariantSlotItem = {
    id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sprites: publicSprites,
    storagePaths,
    qualityScore: computedScore,
    pinned: Boolean(params.pinned),
    status: resolvedStatus,
    is_approved: resolvedIsApproved,
    createdAt: Date.now(),
    sourceWork: (params.sourceWork || '').trim() || undefined,
    userTitle: (params.userTitle || '').trim() || '夥伴',
    appearanceFeaturesZh:
      (params.appearanceFeaturesZh || '').trim() || undefined,
    appearancePrompt: (params.appearancePrompt || '').trim() || undefined,
    voicePack: params.dialogues,
  };

  // 3. 讀取現有 `character_variant_pool` 紀錄（包含 pending 與 approved）並合併
  const existingRow = await fetchRawCharacterVariantPoolRowAnyStatus(
    cleanDisplayName
  );
  const existingVariants = existingRow?.variants || [];

  const { keptVariants, evictedVariants } = mergeAndCapTop3Variants(
    existingVariants,
    newVariant
  );

  // 4. 若超過上限而淘汰了舊圖，自動從 Storage 移除被淘汰的圖檔以節省雲端硬碟空間
  for (const evicted of evictedVariants) {
    const paths = extractStoragePathsFromSprites(
      evicted.sprites,
      evicted.storagePaths
    );
    if (paths.length > 0) {
      supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .remove(paths)
        .catch(() => {});
    }
  }

  const hasAnyApproved = keptVariants.some(
    (v) => v.status === 'approved' && v.is_approved !== false
  );

  const updatedRow: CharacterVariantPoolRow = {
    character_key: characterKey,
    display_name: existingRow?.display_name || cleanDisplayName,
    personality: cleanPersonality || existingRow?.personality || '元氣活潑',
    dialogues: params.dialogues || existingRow?.dialogues || LUNA_VOICE_PACK,
    variants: keptVariants,
    status: hasAnyApproved ? 'approved' : 'pending',
    is_approved: hasAnyApproved,
    updated_at: getLocalTimestampString(),
  };

  // 【L6 上傳保護】若 Supabase Storage 上傳失敗導致退回肥大 Base64 (data:...) 或空字串，
  // 嚴禁將原始 Base64 直接塞進 character_variant_pool 資料表欄位！
  const hasRawBase64Variant =
    !publicSprites.idle ||
    [
      publicSprites.idle,
      publicSprites.happy,
      publicSprites.angry,
      publicSprites.panic,
    ].some((u) => typeof u === 'string' && u.startsWith('data:'));

  if (hasRawBase64Variant) {
    upsertRowInLocalVariantPoolMirror(updatedRow);
    return {
      poolRow: updatedRow,
      addedVariant: newVariant,
      synced: false,
      error: 'Supabase Storage 圖片上傳未完成，已阻擋原始 Base64 寫入雲端資料表',
    };
  }

  const { synced, error } =
    await persistCharacterVariantPoolRowToSupabase(updatedRow);

  return {
    poolRow: updatedRow,
    addedVariant: newVariant,
    synced,
    error,
  };
}

export const SUPER_VVVVVIP_UNLOCK_FLAG = '__super_vvvvvip__';

export function hasSuperVvvvvipPass(
  unlockedCharacters?: string[] | null,
  isAdmin?: boolean
): boolean {
  if (isAdmin) return true;
  return (
    Array.isArray(unlockedCharacters) &&
    unlockedCharacters.includes(SUPER_VVVVVIP_UNLOCK_FLAG)
  );
}

/**
 * 【3-A0. 👑 超級 VVVVVIP 專屬：經後端驗證權限後撈取 `character_variant_pool` 全部雲端角色，供 VVVVVIP 零消耗任選召喚！】
 * P0-4 / P0-15 FIX: `character_variant_pool` RLS 已鎖定為 Admin 專屬，非站長 VVVVVIP 一律經 `economy-actions` (`browseSuperVipPool`) 後端驗證授權後才回傳資料！
 */
export async function fetchAllSupabaseCharactersForSuperVip(): Promise<{
  items: CharacterVariantPoolRow[];
  error: string | null;
}> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      return { items: [], error: 'AUTH_REQUIRED: 請先登入帳號' };
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? globalThis.setTimeout(() => controller.abort(), 10000) : null;
    let data: unknown[] | null = null;
    try {
      const res = await fetch(
        `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/economy-actions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ action: 'browseSuperVipPool' }),
          signal: controller?.signal,
        }
      );
      const parsed = (await res.json().catch(() => null)) as {
        ok?: boolean;
        rows?: unknown[];
        error?: string;
      } | null;
      if (!res.ok || !parsed?.ok || !Array.isArray(parsed.rows)) {
        return {
          items: [],
          error: parsed?.error || `HTTP_${res.status}`,
        };
      }
      data = parsed.rows;
    } finally {
      if (timer !== null) globalThis.clearTimeout(timer);
    }

    const mappedList: CharacterVariantPoolRow[] = [];
    if (Array.isArray(data)) {
      for (const rawRow of data) {
        const mapped = mapRowToCharacterVariantPoolRow(
          rawRow as Record<string, unknown>
        );
        const validVariants = (mapped.variants || [])
          .filter((v) => Boolean(v?.sprites?.idle))
          .sort((a, b) => {
            if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
            const aApp = a.status === 'approved' || a.is_approved === true;
            const bApp = b.status === 'approved' || b.is_approved === true;
            if (aApp !== bApp) return aApp ? -1 : 1;
            return (b.qualityScore || 0) - (a.qualityScore || 0);
          });
        if (mapped.character_key && validVariants.length > 0) {
          mappedList.push({
            ...mapped,
            variants: validVariants,
          });
        }
      }
    }

    mappedList.sort((a, b) => {
      const latestA = Math.max(
        0,
        ...a.variants.map((v) => v.createdAt || 0),
        Date.parse(a.updated_at || '') || 0
      );
      const latestB = Math.max(
        0,
        ...b.variants.map((v) => v.createdAt || 0),
        Date.parse(b.updated_at || '') || 0
      );
      return latestB - latestA;
    });

    return { items: mappedList, error: null };
  } catch (err) {
    return {
      items: [],
      error:
        err instanceof Error
          ? err.message
          : '無法連線至 Supabase 角色資料庫',
    };
  }
}

/**
 * 將 Supabase `character_variant_pool` 任一角色與指定立繪版本轉換為可直接上場互動的 `CharacterProfile`
 */
export function buildCharacterProfileFromCloudVariant(
  row: CharacterVariantPoolRow,
  variantIndex = 0
): CharacterProfile | null {
  const validVariants = (row.variants || []).filter((v) => Boolean(v?.sprites?.idle));
  if (validVariants.length === 0) return null;
  const safeIdx = Math.max(0, Math.min(validVariants.length - 1, variantIndex));
  const slot = validVariants[safeIdx];
  const idleUrl = slot.sprites.idle;
  const normalizedSprites: CharacterSprites = {
    idle: idleUrl,
    happy: slot.sprites.happy || idleUrl,
    angry: slot.sprites.angry || idleUrl,
    panic: slot.sprites.panic || idleUrl,
    ...(slot.sprites.dizzy ? { dizzy: slot.sprites.dizzy } : {}),
  };

  const baseName = (row.display_name || row.character_key || '雲端角色').trim();
  const slotShortId = (slot.id || `v${safeIdx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  const stableId = `cloud-vvip-${row.character_key}-${slotShortId || safeIdx}`;
  const rawPack = slot.voicePack || row.dialogues;
  const fallbackIdle = [`嗨，我是${baseName}，今天也一起加油吧✨`];
  const safeVoicePack: VoicePack = {
    idle: Array.isArray(rawPack?.idle) && rawPack.idle.length > 0 ? [...rawPack.idle] : fallbackIdle,
    drag: Array.isArray(rawPack?.drag) && rawPack.drag.length > 0 ? [...rawPack.drag] : [`哇啊！不要突然拎起${baseName}啦！`],
    drop: Array.isArray(rawPack?.drop) && rawPack.drop.length > 0 ? [...rawPack.drop] : ['痛痛痛～降落溫柔一點啦！'],
    poke: Array.isArray(rawPack?.poke) && rawPack.poke.length > 0 ? [...rawPack.poke] : ['別一直戳啦，很癢耶！'],
    pet: Array.isArray(rawPack?.pet) && rawPack.pet.length > 0 ? [...rawPack.pet] : ['嘿嘿，被摸頭好開心✨'],
    ...(Array.isArray(rawPack?.study) && rawPack.study.length > 0 ? { study: [...rawPack.study] } : {}),
    ...(Array.isArray(rawPack?.studyTap) && rawPack.studyTap.length > 0 ? { studyTap: [...rawPack.studyTap] } : {}),
    ...(Array.isArray(rawPack?.studyDrag) && rawPack.studyDrag.length > 0 ? { studyDrag: [...rawPack.studyDrag] } : {}),
    ...(Array.isArray(rawPack?.studyIdle) && rawPack.studyIdle.length > 0 ? { studyIdle: [...rawPack.studyIdle] } : {}),
    ...(Array.isArray(rawPack?.studyComplete) && rawPack.studyComplete.length > 0 ? { studyComplete: [...rawPack.studyComplete] } : {}),
  };

  const persona = (row.personality || '可愛療癒的跨次元桌面夥伴').trim();

  return {
    id: stableId,
    name: baseName,
    real_character_name: baseName,
    sourceWork: (slot.sourceWork || 'Supabase 雲端全角色庫').trim(),
    personality: 'custom',
    personalityTag: persona,
    customPersonality: persona,
    userTitle: (slot.userTitle || '').trim(),
    defaultUserTitle: (slot.userTitle || '').trim(),
    appearanceFeaturesZh: (slot.appearanceFeaturesZh || '').trim(),
    visualPrompt: (slot.appearancePrompt || '').trim(),
    voicePack: safeVoicePack,
    voicePackLang: 'zh-TW',
    avatarDataUrl: idleUrl,
    spriteSheet: normalizedSprites,
    originalImage: idleUrl,
    originalSpriteSheet: { ...normalizedSprites },
    undoStack: [],
    originalThumbUrl: idleUrl,
    hairColor: '#a78bfa',
    outfitColor: '#312e81',
    eyeColor: '#38bdf8',
    createdAt: slot.createdAt || Date.now(),
  };
}

/**
 * 【3-A. 站長審核中心專屬：撈出 `character_variant_pool` 所有角色的槽位（包含 `pending` 待審核與 `approved` 已審核）】
 */
export async function fetchAllCharacterVariantPoolsForAdmin(): Promise<{
  items: CharacterVariantPoolRow[];
  supabaseError: string | null;
}> {
  let supabaseError: string | null = null;
  const mergedMap = new Map<string, CharacterVariantPoolRow>();

  try {
    const { data, error } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .select('*');

    if (error) {
      supabaseError = `${error.code || 'ERR'}: ${error.message}`;
    } else if (Array.isArray(data)) {
      for (const rawRow of data) {
        const mapped = mapRowToCharacterVariantPoolRow(
          rawRow as Record<string, unknown>
        );
        if (mapped.character_key) {
          mergedMap.set(mapped.character_key, mapped);
        }
      }
    }
  } catch (err) {
    supabaseError =
      err instanceof Error
        ? err.message
        : '無法連線至 Supabase character_variant_pool 資料表';
  }

  // 合併本地鏡像紀錄
  for (const localRow of loadLocalVariantPoolMirror()) {
    if (localRow.character_key && !mergedMap.has(localRow.character_key)) {
      mergedMap.set(localRow.character_key, localRow);
    }
  }

  const sorted = Array.from(mergedMap.values()).sort((a, b) => {
    const latestA = Math.max(
      0,
      ...a.variants.map((v) => v.createdAt || 0),
      Date.parse(a.updated_at || '') || 0
    );
    const latestB = Math.max(
      0,
      ...b.variants.map((v) => v.createdAt || 0),
      Date.parse(b.updated_at || '') || 0
    );
    return latestB - latestA;
  });

  return {
    items: sorted,
    supabaseError,
  };
}

/**
 * 【3-A2. 站長審核中心專屬：在 `character_variant_pool` 槽位卡片上一鍵將 `pending` 槽位審核通過 (`status = 'approved'`, `is_approved = true`)】
 */
export async function approveVariantSlotInPoolForAdmin(
  row: CharacterVariantPoolRow,
  variantId: string
): Promise<{
  updatedRow: CharacterVariantPoolRow;
  error?: string;
}> {
  const targetSlot = row.variants.find((v) => v.id === variantId);
  const nextVariants = row.variants.map((v) =>
    v.id === variantId
      ? { ...v, status: 'approved' as const, is_approved: true }
      : v
  );

  // 同步將 shared_character_pool 中相同圖片的待審核紀錄標記為 approved
  if (targetSlot?.sprites?.idle) {
    try {
      await supabase
        .from(SHARED_POOL_TABLE)
        .update({ status: 'approved', is_approved: true })
        .eq('idle_url', targetSlot.sprites.idle);
    } catch {
      // ignore
    }
    const localQueue = loadLocalModerationMirror().map((item) =>
      item.sprites.idle === targetSlot.sprites.idle
        ? { ...item, status: 'approved' as const, is_approved: true }
        : item
    );
    saveLocalModerationMirror(localQueue);
  }

  const updatedRow: CharacterVariantPoolRow = {
    ...row,
    variants: nextVariants,
    status: 'approved',
    is_approved: true,
    updated_at: getLocalTimestampString(),
  };

  const { error } = await persistCharacterVariantPoolRowToSupabase(
    updatedRow,
    'approved'
  );
  return { updatedRow, error };
}

/**
 * 【3-B. 站長審核中心專屬：手動剔除單一槽位 (Slot 1 / Slot 2 / Slot 3) 畫壞或拒絕的去背圖】
 * 連同 Supabase Storage 圖檔與 `shared_character_pool` 對應紀錄一併徹底清除！
 */
export async function deleteVariantSlotFromPoolForAdmin(
  row: CharacterVariantPoolRow,
  variantId: string
): Promise<{
  updatedRow: CharacterVariantPoolRow | null;
  deletedFilesCount: number;
  error?: string;
}> {
  const targetSlot = row.variants.find((v) => v.id === variantId);
  let deletedFilesCount = 0;

  if (targetSlot) {
    const pathsToRemove = extractStoragePathsFromSprites(
      targetSlot.sprites,
      targetSlot.storagePaths
    );
    if (pathsToRemove.length > 0) {
      try {
        const { data: removed } = await supabase.storage
          .from(CHARACTER_SPRITES_BUCKET)
          .remove(pathsToRemove);
        deletedFilesCount = Array.isArray(removed)
          ? removed.length
          : pathsToRemove.length;
      } catch {
        // ignore storage cleanup errors
      }
    }

    if (targetSlot.sprites?.idle) {
      try {
        await supabase
          .from(SHARED_POOL_TABLE)
          .delete()
          .eq('idle_url', targetSlot.sprites.idle);
      } catch {
        // ignore
      }
      saveLocalModerationMirror(
        loadLocalModerationMirror().filter(
          (item) => item.sprites.idle !== targetSlot.sprites.idle
        )
      );
    }
  }

  const remainingVariants = row.variants.filter((v) => v.id !== variantId);
  const hasAnyApproved = remainingVariants.some(
    (v) => v.status === 'approved' && v.is_approved !== false
  );

  const updatedRow: CharacterVariantPoolRow = {
    ...row,
    variants: remainingVariants,
    status: hasAnyApproved ? 'approved' : 'pending',
    is_approved: hasAnyApproved,
    updated_at: getLocalTimestampString(),
  };

  const { error } = await persistCharacterVariantPoolRowToSupabase(updatedRow);
  return {
    updatedRow,
    deletedFilesCount,
    error,
  };
}

/**
 * 【3-C. 站長審核中心專屬：釘選/取消釘選某個槽位 (`pinned: true`)，保護優質神圖不被自動替換】
 */
export async function togglePinVariantSlotForAdmin(
  row: CharacterVariantPoolRow,
  variantId: string
): Promise<{
  updatedRow: CharacterVariantPoolRow;
  error?: string;
}> {
  const nextVariants = row.variants.map((v) =>
    v.id === variantId ? { ...v, pinned: !v.pinned } : v
  );
  const updatedRow: CharacterVariantPoolRow = {
    ...row,
    variants: nextVariants,
    updated_at: getLocalTimestampString(),
  };
  const { error } = await persistCharacterVariantPoolRowToSupabase(updatedRow);
  return { updatedRow, error };
}

/**
 * 【3-D. 站長審核中心專屬：手動上傳/替換指定槽位 (Slot 1 / Slot 2 / Slot 3) 的去背圖】
 * 站長本人親自上傳之槽位直接標記為 `status: 'approved'`, `is_approved: true`
 */
export async function replaceVariantSlotInPoolForAdmin(params: {
  row: CharacterVariantPoolRow;
  slotIndex: number; // 0, 1, or 2
  newSprites: CharacterSprites;
  qualityScore?: number;
}): Promise<{
  updatedRow: CharacterVariantPoolRow;
  error?: string;
}> {
  const { row, slotIndex, newSprites, qualityScore = 99 } = params;

  // 若該槽位原本有舊圖，先清除舊圖的 Storage 檔案
  const oldVariant = row.variants[slotIndex];
  if (oldVariant) {
    const oldPaths = extractStoragePathsFromSprites(
      oldVariant.sprites,
      oldVariant.storagePaths
    );
    if (oldPaths.length > 0) {
      supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .remove(oldPaths)
        .catch(() => {});
    }
  }

  const { publicSprites, storagePaths } =
    await uploadCharacterSpritesToStorage(row.character_key, newSprites);

  const replacementSlot: CharacterVariantSlotItem = {
    id: `admin_slot_${slotIndex + 1}_${Date.now()}`,
    sprites: publicSprites,
    storagePaths,
    qualityScore,
    pinned: true,
    status: 'approved',
    is_approved: true,
    createdAt: Date.now(),
    sourceWork: oldVariant?.sourceWork,
    userTitle: oldVariant?.userTitle || '夥伴',
    appearanceFeaturesZh:
      oldVariant?.appearanceFeaturesZh || '站長精選去背造型',
    voicePack: oldVariant?.voicePack || row.dialogues,
  };

  const nextVariants = [...row.variants];
  if (slotIndex >= 0 && slotIndex < nextVariants.length) {
    nextVariants[slotIndex] = replacementSlot;
  } else if (nextVariants.length < MAX_VARIANTS_PER_CHARACTER) {
    nextVariants.push(replacementSlot);
  } else {
    nextVariants[MAX_VARIANTS_PER_CHARACTER - 1] = replacementSlot;
  }

  const updatedRow: CharacterVariantPoolRow = {
    ...row,
    variants: nextVariants,
    status: 'approved',
    is_approved: true,
    updated_at: getLocalTimestampString(),
  };

  const { error } = await persistCharacterVariantPoolRowToSupabase(
    updatedRow,
    'approved'
  );
  return { updatedRow, error };
}

/**
 * 【3-E. 站長審核中心專屬：修改角色顯示名稱與個性描述】
 */
export async function updateCharacterVariantPoolMetaForAdmin(
  row: CharacterVariantPoolRow,
  newDisplayName: string,
  newPersonality: string
): Promise<{
  updatedRow: CharacterVariantPoolRow;
  error?: string;
}> {
  const updatedRow: CharacterVariantPoolRow = {
    ...row,
    display_name: newDisplayName.trim() || row.display_name,
    personality: newPersonality.trim() || row.personality,
    updated_at: getLocalTimestampString(),
  };
  const { error } = await persistCharacterVariantPoolRowToSupabase(updatedRow);
  return { updatedRow, error };
}

/**
 * 【3-F. 站長審核中心專屬：刪除整隻角色的 `character_variant_pool` 快取紀錄與所有圖檔】
 */
export async function deleteEntireCharacterFromVariantPoolForAdmin(
  row: CharacterVariantPoolRow
): Promise<{
  success: boolean;
  deletedFilesCount: number;
  error?: string;
}> {
  const allPaths: string[] = [];
  for (const v of row.variants) {
    const paths = extractStoragePathsFromSprites(v.sprites, v.storagePaths);
    allPaths.push(...paths);
  }

  let deletedFilesCount = 0;
  if (allPaths.length > 0) {
    try {
      const { data: removed } = await supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .remove(Array.from(new Set(allPaths)));
      deletedFilesCount = Array.isArray(removed)
        ? removed.length
        : allPaths.length;
    } catch {
      // ignore
    }
  }

  let cloudErr: string | undefined;
  try {
    const { error } = await supabase
      .from(CHARACTER_VARIANT_POOL_TABLE)
      .delete()
      .eq('character_key', row.character_key);
    if (error) cloudErr = error.message;
  } catch (e) {
    cloudErr = e instanceof Error ? e.message : String(e);
  }

  const remainingMirror = loadLocalVariantPoolMirror().filter(
    (r) => r.character_key !== row.character_key
  );
  saveLocalVariantPoolMirror(remainingMirror);

  return {
    success: !cloudErr,
    deletedFilesCount,
    error: cloudErr,
  };
}

export type AdminSpritePoseKey = 'idle' | 'happy' | 'angry' | 'panic';

/**
 * 【3-G. 站長雲端審核中心專屬：精修單張動作 PNG 並覆蓋回雲端（Storage + DB + 防快取時間戳記 `?v=Date.now()`）】
 */
export async function updateSingleCharacterSpriteForAdmin(params: {
  source: 'variant_pool' | 'pending_queue';
  poseKey: AdminSpritePoseKey;
  pngBlob: Blob;
  fallbackDataUrl?: string;
  variantRow?: CharacterVariantPoolRow;
  slotIndex?: number;
  pendingRecord?: CloudSharedCharacterRecord;
}): Promise<{
  updatedUrl: string;
  updatedSprites: CharacterSprites;
  updatedQualityScore: number;
  updatedVariantRow?: CharacterVariantPoolRow;
  updatedPendingRecord?: CloudSharedCharacterRecord;
  storageSynced: boolean;
  dbSynced: boolean;
  error?: string;
}> {
  const {
    source,
    poseKey,
    pngBlob,
    fallbackDataUrl,
    variantRow,
    slotIndex = 0,
    pendingRecord,
  } = params;

  const baseSprites: CharacterSprites =
    source === 'variant_pool'
      ? variantRow?.variants?.[slotIndex]?.sprites || {
          idle: '',
          happy: '',
          angry: '',
          panic: '',
        }
      : pendingRecord?.sprites || {
          idle: '',
          happy: '',
          angry: '',
          panic: '',
        };

  const oldUrl = baseSprites[poseKey] || '';
  const extractedOldPath = extractStoragePathsFromSprites({
    idle: oldUrl,
    happy: '',
    angry: '',
    panic: '',
  })[0];

  const charSlugSource =
    variantRow?.character_key ||
    pendingRecord?.normalized_name ||
    pendingRecord?.character_name ||
    'chibi';
  const safeSlug =
    encodeURIComponent(charSlugSource)
      .replace(/%/g, '')
      .slice(0, 32)
      .toLowerCase() || 'chibi';

  const preferredPngPath = extractedOldPath
    ? extractedOldPath.replace(/\.(webp|png|jpg|jpeg)$/i, '') + '.png'
    : `pool/admin_${safeSlug}_${Date.now()}_${poseKey}.png`;

  let uploadedPath = preferredPngPath;
  let versionedPublicUrl = '';
  let storageSynced = false;
  let storageError: string | undefined;

  try {
    const firstAttempt = await supabase.storage
      .from(CHARACTER_SPRITES_BUCKET)
      .upload(preferredPngPath, pngBlob, {
        contentType: 'image/png',
        upsert: true,
        cacheControl: '0',
      });

    if (firstAttempt.error) {
      const uniqueFallbackPath = `pool/admin_${safeSlug}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}_${poseKey}.png`;
      const secondAttempt = await supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .upload(uniqueFallbackPath, pngBlob, {
          contentType: 'image/png',
          upsert: false,
          cacheControl: '0',
        });

      if (secondAttempt.error) {
        storageError = secondAttempt.error.message;
      } else {
        uploadedPath = uniqueFallbackPath;
        storageSynced = true;
      }
    } else {
      storageSynced = true;
    }

    if (storageSynced) {
      const { data: pubData } = supabase.storage
        .from(CHARACTER_SPRITES_BUCKET)
        .getPublicUrl(uploadedPath);
      if (pubData?.publicUrl) {
        const cleanBase = pubData.publicUrl.split('?')[0];
        versionedPublicUrl = `${cleanBase}?v=${Date.now()}`;
      } else {
        storageSynced = false;
        storageError = '無法取得更新後的公開圖檔網址';
      }

      if (extractedOldPath && extractedOldPath !== uploadedPath) {
        await supabase.storage
          .from(CHARACTER_SPRITES_BUCKET)
          .remove([extractedOldPath])
          .catch(() => {});
      }
    }
  } catch (e) {
    storageError = e instanceof Error ? e.message : String(e);
  }

  const finalPoseUrl = versionedPublicUrl || fallbackDataUrl || oldUrl;
  const updatedSprites: CharacterSprites = {
    ...baseSprites,
    [poseKey]: finalPoseUrl,
  };
  const updatedQualityScore = await evaluateChibiSpriteQualityScore(
    updatedSprites
  );

  let dbSynced = false;
  let dbError: string | undefined = storageError;
  let updatedVariantRow: CharacterVariantPoolRow | undefined;
  let updatedPendingRecord: CloudSharedCharacterRecord | undefined;

  const stripPathDiffs = (paths: string[]): string[] => {
    const nextSet = new Set(paths.filter(Boolean));
    if (extractedOldPath && extractedOldPath !== uploadedPath) {
      nextSet.delete(extractedOldPath);
    }
    if (storageSynced && uploadedPath) {
      nextSet.add(uploadedPath);
    }
    return Array.from(nextSet);
  };

  if (source === 'variant_pool' && variantRow) {
    const targetVariant = variantRow.variants[slotIndex];
    if (targetVariant) {
      const nextVariants = [...variantRow.variants];
      nextVariants[slotIndex] = {
        ...targetVariant,
        sprites: updatedSprites,
        storagePaths: stripPathDiffs(
          extractStoragePathsFromSprites(
            updatedSprites,
            targetVariant.storagePaths
          )
        ),
        qualityScore: updatedQualityScore,
      };
      updatedVariantRow = {
        ...variantRow,
        variants: nextVariants,
        updated_at: getLocalTimestampString(),
      };
      const persistRes = await persistCharacterVariantPoolRowToSupabase(
        updatedVariantRow,
        updatedVariantRow.status
      );
      dbSynced = persistRes.synced;
      if (!persistRes.synced && persistRes.error) {
        dbError = dbError || persistRes.error;
      }

      // 同步最佳化更新 `shared_character_pool` 內對應欄位
      if (storageSynced && versionedPublicUrl) {
        const sharedUpdatePayload: Record<string, unknown> = {
          sprites_json: updatedSprites,
          [`${poseKey}_url`]: versionedPublicUrl,
        };
        if (poseKey === 'idle') {
          sharedUpdatePayload.sit_url = versionedPublicUrl;
        }
        try {
          if (oldUrl) {
            const cleanOldUrl = oldUrl.split('?')[0];
            await supabase
              .from(SHARED_POOL_TABLE)
              .update(sharedUpdatePayload)
              .or(
                `sit_url.eq.${oldUrl},sit_url.eq.${cleanOldUrl},idle_url.eq.${oldUrl},idle_url.eq.${cleanOldUrl}`
              );
          }
        } catch {
          // best-effort sync
        }
      }
    }
  } else if (source === 'pending_queue' && pendingRecord) {
    updatedPendingRecord = {
      ...pendingRecord,
      sprites: updatedSprites,
      storage_paths: stripPathDiffs(
        extractStoragePathsFromSprites(
          updatedSprites,
          pendingRecord.storage_paths
        )
      ),
    };

    // 同步更新本地鏡像
    const nextMirror = loadLocalModerationMirror().map((rec) =>
      rec.id === pendingRecord.id ? updatedPendingRecord! : rec
    );
    saveLocalModerationMirror(nextMirror);

    if (pendingRecord.id.startsWith('vpool-pending::')) {
      const parts = pendingRecord.id.split('::');
      const targetCharKey = parts[1] || '';
      const targetVariantId = parts[2] || '';
      const rawRow = await fetchRawCharacterVariantPoolRowAnyStatus(
        targetCharKey || pendingRecord.character_name
      );
      if (rawRow) {
        const nextVariants = rawRow.variants.map((v) =>
          v.id === targetVariantId
            ? {
                ...v,
                sprites: updatedSprites,
                storagePaths: updatedPendingRecord!.storage_paths,
                qualityScore: updatedQualityScore,
              }
            : v
        );
        updatedVariantRow = {
          ...rawRow,
          variants: nextVariants,
          updated_at: getLocalTimestampString(),
        };
        const persistRes = await persistCharacterVariantPoolRowToSupabase(
          updatedVariantRow,
          updatedVariantRow.status
        );
        dbSynced = persistRes.synced;
        if (!persistRes.synced && persistRes.error) {
          dbError = dbError || persistRes.error;
        }
      }
    } else if (!pendingRecord.id.startsWith('local-pending-')) {
      const poseColumnName = `${poseKey}_url`;
      const updatePayload: Record<string, unknown> = {
        sprites: {
          ...updatedSprites,
          meta: {
            character_name: pendingRecord.character_name,
            real_character_name:
              pendingRecord.real_character_name || pendingRecord.character_name,
            visual_tags: pendingRecord.visual_tags || '',
            source_work: pendingRecord.source_work,
            personality_tag: pendingRecord.personality_tag,
            user_title: pendingRecord.user_title,
            appearance_features_zh: pendingRecord.appearance_features_zh,
            appearance_prompt: pendingRecord.appearance_prompt,
            storage_paths: updatedPendingRecord.storage_paths,
            status: pendingRecord.status,
            is_approved: Boolean(pendingRecord.is_approved),
          },
        },
        sprites_json: updatedSprites,
        [poseColumnName]: finalPoseUrl,
        storage_paths: updatedPendingRecord.storage_paths,
      };
      if (poseKey === 'idle') {
        updatePayload.sit_url = finalPoseUrl;
      }

      const updRes = await adaptiveSupabaseUpdate(
        SHARED_POOL_TABLE,
        pendingRecord.id,
        updatePayload
      );
      if (updRes.error) {
        dbError = dbError || updRes.error.message;
      } else {
        dbSynced = true;
      }

      // 同時嘗試同步 character_variant_pool 裡帶有舊圖的待審核槽位
      const rawRow = await fetchRawCharacterVariantPoolRowAnyStatus(
        pendingRecord.normalized_name || pendingRecord.character_name
      );
      if (rawRow) {
        let matched = false;
        const nextVariants = rawRow.variants.map((v) => {
          const samePose =
            oldUrl && v.sprites?.[poseKey]?.split('?')[0] === oldUrl.split('?')[0];
          const sameIdle =
            pendingRecord.sprites.idle &&
            v.sprites?.idle?.split('?')[0] ===
              pendingRecord.sprites.idle.split('?')[0];
          if (samePose || sameIdle) {
            matched = true;
            return {
              ...v,
              sprites: updatedSprites,
              storagePaths: updatedPendingRecord!.storage_paths,
              qualityScore: updatedQualityScore,
            };
          }
          return v;
        });
        if (matched) {
          updatedVariantRow = {
            ...rawRow,
            variants: nextVariants,
            updated_at: getLocalTimestampString(),
          };
          await persistCharacterVariantPoolRowToSupabase(
            updatedVariantRow,
            updatedVariantRow.status
          ).catch(() => {});
        }
      }
    }
  }

  return {
    updatedUrl: finalPoseUrl,
    updatedSprites,
    updatedQualityScore,
    updatedVariantRow,
    updatedPendingRecord,
    storageSynced,
    dbSynced,
    error: dbError,
  };
}

interface NativeGoogleAuthEventDetail {
  success: boolean;
  idToken?: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
  statusCode?: number;
  error?: string;
}

/**
 * 透過 Android 原生系統帳號選擇器 (`MainActivity` -> `GoogleSignIn.getClient`) 取得 Google idToken
 * 統一由 MainActivity 原生橋接回傳 `chibimate-native-google-auth` 事件（已移除衝突的 @codetrix-studio/capacitor-google-auth）
 */
async function requestAndroidNativeGoogleIdToken(): Promise<{
  idToken?: string;
  statusCode?: number;
  cancelled?: boolean;
  error?: string;
}> {
  if (
    typeof window !== 'undefined' &&
    typeof window.DesktopPetNative?.signInWithGoogle === 'function'
  ) {
    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          window.removeEventListener(
            'chibimate-native-google-auth',
            handleAuthEvent as EventListener
          );
          resolve({ statusCode: -3, error: 'TIMEOUT' });
        }
      }, 45000);

      const handleAuthEvent = (evt: Event) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener(
          'chibimate-native-google-auth',
          handleAuthEvent as EventListener
        );
        const detail = (evt as CustomEvent<NativeGoogleAuthEventDetail>).detail;
        if (detail?.success && detail.idToken) {
          resolve({ idToken: detail.idToken, statusCode: 0 });
        } else {
          const code =
            typeof detail?.statusCode === 'number' ? detail.statusCode : -1;
          resolve({
            statusCode: code,
            cancelled: code === 12501,
            error: detail?.error || 'NATIVE_SIGN_IN_FAILED',
          });
        }
      };

      window.addEventListener(
        'chibimate-native-google-auth',
        handleAuthEvent as EventListener
      );

      const launched = window.DesktopPetNative!.signInWithGoogle!(
        GOOGLE_WEB_CLIENT_ID
      );
      if (!launched && !settled) {
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener(
          'chibimate-native-google-auth',
          handleAuthEvent as EventListener
        );
        resolve({ statusCode: -1, error: 'NATIVE_BRIDGE_UNAVAILABLE' });
      }
    });
  }

  return { statusCode: -1, error: 'NOT_ANDROID_NATIVE' };
}

/**
 * 系統瀏覽器 Chrome Custom Tabs (`@capacitor/browser` + `DesktopPetNative.openCustomTab`) 100% 保底自動切換機制
 * 當原生 GoogleSignIn 遇到任何環境錯誤（如 Code 10 或 Play Services 異常）時自動無縫切換，絕不顯示報錯框卡死玩家！
 */
async function launchAndroidSystemBrowserOAuthFallback(): Promise<{
  started: boolean;
  completedNative?: boolean;
  error?: string;
}> {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: ANDROID_OAUTH_REDIRECT_URI,
        skipBrowserRedirect: true,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error || !data?.url) {
      return {
        started: false,
        error: error?.message || '無法取得 Google OAuth 授權網址',
      };
    }

    const authUrl = data.url;
    if (
      typeof window !== 'undefined' &&
      typeof window.DesktopPetNative?.openCustomTab === 'function'
    ) {
      const openedNativeTab = window.DesktopPetNative.openCustomTab(authUrl);
      if (openedNativeTab) {
        return { started: true, completedNative: false };
      }
    }

    await Browser.open({ url: authUrl });
    return { started: true, completedNative: false };
  } catch (err) {
    return {
      started: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * 攔截並處理 `chibimate://auth-callback` Deep Link 回傳的 `access_token` / `refresh_token` 或 PKCE `code`
 */
export async function handleSupabaseDeepLinkCallback(
  rawUrl: string
): Promise<boolean> {
  if (!rawUrl || !rawUrl.startsWith('chibimate://auth-callback')) {
    return false;
  }

  try {
    await Browser.close().catch(() => {});
  } catch {
    // ignore if Custom Tab already closed automatically
  }

  try {
    const hashIndex = rawUrl.indexOf('#');
    const queryIndex = rawUrl.indexOf('?');
    const hashPart = hashIndex !== -1 ? rawUrl.slice(hashIndex + 1) : '';
    const queryPart =
      queryIndex !== -1
        ? rawUrl.slice(
            queryIndex + 1,
            hashIndex !== -1 && hashIndex > queryIndex ? hashIndex : undefined
          )
        : '';

    const hashParams = new URLSearchParams(hashPart);
    const queryParams = new URLSearchParams(queryPart);

    const accessToken =
      hashParams.get('access_token') || queryParams.get('access_token');
    const refreshToken =
      hashParams.get('refresh_token') || queryParams.get('refresh_token');
    const code = queryParams.get('code') || hashParams.get('code');

    if (accessToken && refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (!error && data?.session) {
        return true;
      }
    }

    if (code) {
      const { data, error } =
        await supabase.auth.exchangeCodeForSession(code);
      if (!error && data?.session) {
        return true;
      }
    }
  } catch (err) {
    console.warn('[DeepLink Auth] Parse/exchange error:', err);
  }

  return false;
}

/**
 * 【Android 原生 Google 登入 (`signInWithIdToken`) ＋ 系統 Chrome Custom Tabs (`@capacitor/browser`) 100% 保底自動切換】
 * 1. 優先透過 `MainActivity` 原生 `GoogleSignIn` 彈出底部 Google 帳號選擇器取得 `idToken`，呼叫 `supabase.auth.signInWithIdToken`。
 * 2. 若原生 `GoogleSignIn` 因任何環境因素發生非使用者取消 (`statusCode !== 12501`) 的錯誤，絕不跳出警告框卡死玩家，立即自動無縫切換至系統 Chrome Custom Tabs (`chibimate://auth-callback`) 完成授權！
 */
export async function signInWithSupabaseGoogleOAuth(): Promise<{
  started: boolean;
  completedNative?: boolean;
  cancelled?: boolean;
  error?: string;
}> {
  const isNativeAndroid =
    (typeof window !== 'undefined' &&
      typeof window.DesktopPetNative?.signInWithGoogle === 'function') ||
    Capacitor.isNativePlatform();

  if (isNativeAndroid) {
    try {
      const nativeRes = await requestAndroidNativeGoogleIdToken();

      // 若玩家主動點擊背景取消帳號選擇 (statusCode === 12501)，不跳瀏覽器也不報錯
      if (nativeRes.cancelled || nativeRes.statusCode === 12501) {
        return {
          started: false,
          cancelled: true,
          error: '已取消 Google 帳號選擇',
        };
      }

      if (nativeRes.idToken) {
        const { data, error: supaErr } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: nativeRes.idToken,
        });

        if (!supaErr && data?.session) {
          return { started: true, completedNative: true };
        }
      }

      // 原生登入發生非取消錯誤（如 Code 10 或裝置環境問題）：100% 自動無縫切換系統 Chrome Custom Tabs 保底登入！
      return await launchAndroidSystemBrowserOAuthFallback();
    } catch {
      return await launchAndroidSystemBrowserOAuthFallback();
    }
  }

  // 電腦瀏覽器預覽環境（非 Native）：維持使用 supabase.auth.signInWithOAuth 作為網頁端 fallback
  try {
    const redirectTo =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      return { started: false, error: error.message };
    }
    return { started: true, completedNative: false };
  } catch (err) {
    return {
      started: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function getVerifiedSupabaseAccount(): Promise<UserCloudAccount | null> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session?.user) return null;
    const user = data.session.user;
    const email = (user.email || '').trim().toLowerCase();
    if (!email || !user.id) return null;

    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const displayName = String(
      meta.full_name || meta.name || email.split('@')[0] || 'ChibiMate 玩家'
    );
    const avatarUrl =
      typeof meta.avatar_url === 'string' ? meta.avatar_url : undefined;

    return {
      isLoggedIn: true,
      uid: user.id,
      displayName,
      email,
      avatarUrl,
      provider: 'google',
      lastSyncedAt: Date.now(),
      hasClaimedGoogleBindReward: true,
      isAdmin: isAdminEmail(email),
    };
  } catch {
    return null;
  }
}

export async function signOutSupabaseAccount(): Promise<void> {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.DesktopPetNative?.signOutGoogle === 'function'
    ) {
      window.DesktopPetNative.signOutGoogle(GOOGLE_WEB_CLIENT_ID);
    }
  } catch {
    // ignore native signOut warning
  }
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('[Supabase Auth] SignOut warning:', err);
  }
}

// 記錄 `user_profiles` 資料表中不存在的選填欄位名稱，避免每次自動存檔重複觸發 schema 探測
const knownMissingUserProfileColumns = new Set<string>();

// 快取已上傳至 Supabase Storage 的角色貼圖 URL，避免 2 秒自動存檔時重複上傳相同 base64 圖片
const uploadedCharacterSpritesCache = new Map<string, CharacterSprites>();

interface EmbeddedAccountStateMeta {
  activeCharacterId?: string;
  vipExpiresAt?: number | string | null;
  lastCheckInDate?: string;
  totalCheckInDays?: number;
  lastVipMonthlyGrantMonth?: string;
  currentWallpaper?: MochiBackupPayload['currentWallpaper'];
  chibiScale?: number;
  hasClaimedBindBonus?: boolean;
  deletedCharacterIds?: string[];
  exportedAt?: number;
}

/**
 * 確保 Supabase Auth Session 具備有效存取憑證（且符合目標 UID），避免未帶 JWT 時 PostgREST RLS 靜默回傳 0 筆被誤判為全新帳號！
 */
async function ensureActiveSupabaseSessionForUid(
  expectedUid: string
): Promise<{ valid: boolean; reason?: string }> {
  try {
    const { data, error } = await supabase.auth.getSession();
    let session = !error ? data?.session : null;
    const nowSec = Math.floor(Date.now() / 1000);
    const isMissingOrExpiring =
      !session ||
      !session.access_token ||
      (typeof session.expires_at === 'number' && session.expires_at - nowSec < 30);

    if (isMissingOrExpiring) {
      const refreshed = await supabase.auth.refreshSession().catch(() => null);
      if (refreshed && !refreshed.error && refreshed.data?.session) {
        session = refreshed.data.session;
      }
    }

    if (!session || !session.access_token || !session.user?.id) {
      return { valid: false, reason: 'AUTH_SESSION_MISSING' };
    }
    if (expectedUid && session.user.id !== expectedUid) {
      return { valid: false, reason: 'AUTH_UID_MISMATCH' };
    }
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      reason: err instanceof Error ? err.message : 'AUTH_SESSION_CHECK_FAILED',
    };
  }
}

/**
 * 將玩家角色收藏櫃 (`collection`) 中的大型 Base64 圖片自動轉為 Supabase Storage 輕量 WebP/PNG 公開網址，
 * 並移除不必要的大型原始照片縮圖 (`originalThumbUrl`)，確保 `user_profiles.characters` JSONB 體積輕巧、秒存秒讀！
 * - 若任何姿勢上傳失敗，優先保留遠端既有的有效 HTTPS 網址，絕不用空字串覆蓋已存檔的雲端立繪！
 */
async function prepareCharactersForUserProfileCloudSync(
  uid: string,
  collection: CharacterProfile[],
  meta: EmbeddedAccountStateMeta,
  existingRemoteById?: Map<string, CharacterProfile>
): Promise<{
  characters: Array<CharacterProfile & { _accountMeta?: EmbeddedAccountStateMeta }>;
  hasIncompleteSpriteUploads: boolean;
}> {
  const safeList =
    Array.isArray(collection) && collection.length > 0
      ? collection
      : buildOfficialOriginalCharacters();

  const prepared: Array<
    CharacterProfile & { _accountMeta?: EmbeddedAccountStateMeta }
  > = [];
  let hasIncompleteSpriteUploads = false;

  const isValidRemoteAssetUrl = (u?: string | null): u is string =>
    Boolean(typeof u === 'string' && u.trim() && !u.trim().startsWith('data:'));

  for (let i = 0; i < safeList.length; i++) {
    const item = safeList[i];
    const remoteItem = existingRemoteById?.get(item.id);
    const isMio =
      item.id === 'oc-mio' ||
      isDefaultMioName(item.name) ||
      Boolean(item.name && item.name.includes('水月澪'));
    const isMomo =
      !isMio &&
      (item.id === 'oc-momo' ||
        isDefaultMomoName(item.name) ||
        Boolean(
          item.name &&
            (item.name.includes('櫻羽桃桃') || item.name.includes('樱羽桃桃'))
        ));
    const isLuna =
      !isMio &&
      !isMomo &&
      (item.id === 'oc-luna' ||
        isDefaultLunaName(item.name) ||
        Boolean(item.name && item.name.includes('星野露娜')));
    const isObo =
      !isMio &&
      !isMomo &&
      !isLuna &&
      (item.id === OBO_OWL_CHARACTER_ID ||
        item.unlockSku === OBO_OWL_UNLOCK_SKU);
    const isBuiltinStarter = isMio || isMomo || isLuna || isObo;

    let nextSprites = isMio
      ? { ...MIO_DEFAULT_SPRITES }
      : isMomo
      ? { ...MOMO_DEFAULT_SPRITES }
      : isLuna
      ? { ...LUNA_DEFAULT_SPRITES }
      : isObo
      ? { ...OBO_OWL_DEFAULT_SPRITES }
      : item.spriteSheet;
    let nextAvatarUrl = isMio
      ? MIO_AVATAR_URL
      : isMomo
      ? MOMO_AVATAR_URL
      : isLuna
      ? LUNA_DEFAULT_SPRITES.idle
      : isObo
      ? OBO_OWL_AVATAR_URL
      : item.avatarDataUrl;

    if (
      !isBuiltinStarter &&
      nextSprites &&
      (nextSprites.idle?.startsWith('data:') ||
        nextSprites.happy?.startsWith('data:') ||
        nextSprites.angry?.startsWith('data:') ||
        nextSprites.panic?.startsWith('data:'))
    ) {
      // P1-17 FIX: Hash ALL 4 poses so editing happy/angry/panic in SpriteImageEditor always invalidates cache & syncs to cloud!
      const poseSig = (s?: string) =>
        s ? `${s.slice(0, 32)}:${s.slice(-16)}:${s.length}` : '';
      const cacheKey = `${uid}_${item.id}_${poseSig(nextSprites.idle)}_${poseSig(
        nextSprites.happy
      )}_${poseSig(nextSprites.angry)}_${poseSig(nextSprites.panic)}`;
      const cached = uploadedCharacterSpritesCache.get(cacheKey);
      if (cached) {
        nextSprites = cached;
        nextAvatarUrl = cached.idle;
      } else {
        try {
          // P0-14 FIX: Upload personal character sprites under profile_sprites/${uid}/ so permanent account deletion cleans 100% of user photos
          const { publicSprites, failedPoses } =
            await uploadCharacterSpritesToStorage(
              sanitizeStringForJson(item.name || item.id) || 'chibi',
              nextSprites,
              { scope: 'profile', ownerUid: uid }
            );
          const remoteS = remoteItem?.spriteSheet;
          const resolvedIdle = isValidRemoteAssetUrl(publicSprites.idle)
            ? publicSprites.idle
            : isValidRemoteAssetUrl(remoteS?.idle)
            ? remoteS!.idle
            : '';
          const resolvedSprites: CharacterSprites = {
            idle: resolvedIdle,
            happy: isValidRemoteAssetUrl(publicSprites.happy)
              ? publicSprites.happy
              : isValidRemoteAssetUrl(remoteS?.happy)
              ? remoteS!.happy
              : resolvedIdle,
            angry: isValidRemoteAssetUrl(publicSprites.angry)
              ? publicSprites.angry
              : isValidRemoteAssetUrl(remoteS?.angry)
              ? remoteS!.angry
              : resolvedIdle,
            panic: isValidRemoteAssetUrl(publicSprites.panic)
              ? publicSprites.panic
              : isValidRemoteAssetUrl(remoteS?.panic)
              ? remoteS!.panic
              : resolvedIdle,
          };

          if (resolvedIdle && failedPoses.length === 0) {
            uploadedCharacterSpritesCache.set(cacheKey, resolvedSprites);
          } else if (!resolvedIdle) {
            hasIncompleteSpriteUploads = true;
          }

          nextSprites = resolvedSprites;
          nextAvatarUrl =
            resolvedIdle ||
            (isValidRemoteAssetUrl(remoteItem?.avatarDataUrl)
              ? remoteItem!.avatarDataUrl
              : '');
        } catch (err) {
          console.warn(
            '[Storage Upload] Failed to upload sprite for user_profiles:',
            item.id,
            err
          );
          if (isValidRemoteAssetUrl(remoteItem?.spriteSheet?.idle)) {
            nextSprites = remoteItem!.spriteSheet;
            nextAvatarUrl =
              (isValidRemoteAssetUrl(remoteItem?.avatarDataUrl)
                ? remoteItem!.avatarDataUrl
                : remoteItem!.spriteSheet!.idle) || '';
          } else {
            hasIncompleteSpriteUploads = true;
            nextSprites = {
              idle: '',
              happy: '',
              angry: '',
              panic: '',
            };
            nextAvatarUrl = '';
          }
        }
      }
    } else if (
      !isBuiltinStarter &&
      !isValidRemoteAssetUrl(nextSprites?.idle) &&
      isValidRemoteAssetUrl(remoteItem?.spriteSheet?.idle)
    ) {
      nextSprites = remoteItem!.spriteSheet;
      nextAvatarUrl =
        (isValidRemoteAssetUrl(remoteItem?.avatarDataUrl)
          ? remoteItem!.avatarDataUrl
          : remoteItem!.spriteSheet!.idle) || '';
    } else if (
      !isBuiltinStarter &&
      nextSprites?.idle &&
      (!nextAvatarUrl || nextAvatarUrl.startsWith('data:'))
    ) {
      nextAvatarUrl = nextSprites.idle.startsWith('data:')
        ? ''
        : nextSprites.idle;
    }

    if (nextAvatarUrl && nextAvatarUrl.startsWith('data:')) {
      nextAvatarUrl = isValidRemoteAssetUrl(remoteItem?.avatarDataUrl)
        ? remoteItem!.avatarDataUrl
        : isValidRemoteAssetUrl(nextSprites?.idle)
        ? nextSprites!.idle
        : '';
    }

    const cleanedItem: CharacterProfile & {
      _accountMeta?: EmbeddedAccountStateMeta;
    } = {
      ...item,
      avatarDataUrl: nextAvatarUrl,
      spriteSheet: nextSprites,
      originalImage:
        item.originalImage && !item.originalImage.startsWith('data:')
          ? item.originalImage
          : nextAvatarUrl,
      originalSpriteSheet:
        item.originalSpriteSheet &&
        !item.originalSpriteSheet.idle?.startsWith('data:')
          ? item.originalSpriteSheet
          : nextSprites,
      undoStack: undefined,
      // 若 originalThumbUrl 是龐大的 base64 原圖，不塞入 user_profiles JSONB 以免爆表
      originalThumbUrl:
        item.originalThumbUrl && !item.originalThumbUrl.startsWith('data:')
          ? item.originalThumbUrl
          : undefined,
    };

    if (i === 0) {
      cleanedItem._accountMeta = meta;
    }

    prepared.push(cleanedItem);
  }

  return {
    characters: prepared,
    hasIncompleteSpriteUploads,
  };
}

/**
 * 【用戶跨裝置雲端存檔同步 (`public.user_profiles`)】
 * 支援完整欄位對應（精準對齊 PostgreSQL 實際欄位，絕不傳送不存在的欄位與孤立 UTF-16 Surrogate）：
 * - `user_id` (PK): Supabase Auth UID
 * - `vip_expiry`: 到期時間戳字串
 * - `has_claimed_bind_bonus` / `has_claimed_google_bind`: 強制設為 `true` 鎖死
 * - `last_vip_monthly_grant`: 最近一次 VIP 月禮包月份
 * - `save_data`: 輕量設定與刪除墓碑（不重複複製 `characters` 陣列，減半 Payload 體積）
 */
/**
 * 非破壞性合併本地與雲端角色收藏清單：
 * 1. 嚴格尊重明確刪除的 `deletedIds` 墓碑（官方預設角色受保護永不因墓碑移除）
 * 2. 若雲端存在本地尚未載入或未包含的自訂角色（且不在 `deletedIds` 內），強制保留，避免任何搶先寫入覆蓋失蹤
 */
export function mergeCloudCharactersNonDestructive(
  localChars: CharacterProfile[] = [],
  remoteChars: CharacterProfile[] = [],
  deletedIds: string[] = []
): CharacterProfile[] {
  const deletedSet = new Set<string>();
  for (const id of deletedIds) {
    if (typeof id !== 'string') continue;
    const clean = sanitizeStringForJson(id).trim();
    if (clean && !isProtectedNonDeletableCharacterId(clean)) {
      deletedSet.add(clean);
    }
  }

  const remoteMap = new Map<string, CharacterProfile>();
  for (const rc of remoteChars) {
    if (!rc || typeof rc !== 'object' || !rc.id || !rc.name) continue;
    if (!isProtectedNonDeletableCharacterId(rc.id) && deletedSet.has(rc.id)) continue;
    if (!remoteMap.has(rc.id)) {
      remoteMap.set(rc.id, rc);
    }
  }

  const hasStr = (v?: string | null) => Boolean(typeof v === 'string' && v.trim());
  const merged: CharacterProfile[] = [];
  const seenIds = new Set<string>();

  for (const lc of localChars) {
    if (!lc || typeof lc !== 'object' || !lc.id || !lc.name) continue;
    if (!isProtectedNonDeletableCharacterId(lc.id) && deletedSet.has(lc.id)) continue;
    if (seenIds.has(lc.id)) continue;
    seenIds.add(lc.id);

    const rc = remoteMap.get(lc.id);
    if (!rc) {
      merged.push(lc);
      continue;
    }

    const maxExp = Math.max(
      Math.floor(Number(lc.affectionExp) || 0),
      Math.floor(Number(rc.affectionExp) || 0)
    );
    merged.push({
      ...rc,
      ...lc,
      avatarDataUrl: hasStr(lc.avatarDataUrl) ? lc.avatarDataUrl : rc.avatarDataUrl,
      spriteSheet: lc.spriteSheet?.idle ? lc.spriteSheet : rc.spriteSheet,
      affectionExp: maxExp,
      affectionLevel: getAffectionInfo(maxExp).level,
    });
  }

  for (const rc of remoteChars) {
    if (!rc || typeof rc !== 'object' || !rc.id || !rc.name) continue;
    if (!isProtectedNonDeletableCharacterId(rc.id) && deletedSet.has(rc.id)) continue;
    if (seenIds.has(rc.id)) continue;
    seenIds.add(rc.id);
    merged.push(rc);
  }

  return merged;
}

export async function syncUserProfileToSupabase(
  account: UserCloudAccount,
  payload: MochiBackupPayload,
  options?: { allowShrinkingCollection?: boolean }
): Promise<{ success: boolean; error?: string; incompleteSprites?: boolean }> {
  if (!account.isLoggedIn || !account.uid || account.uid === 'guest-local') {
    return { success: false, error: 'Not logged in' };
  }

  const sessionCheck = await ensureActiveSupabaseSessionForUid(account.uid);
  if (!sessionCheck.valid) {
    return {
      success: false,
      error: sessionCheck.reason || 'AUTH_SESSION_MISSING',
    };
  }

  const normalizedEmail = sanitizeStringForJson(account.email || '')
    .trim()
    .toLowerCase();
  const verifiedAdmin = isAdminEmail(normalizedEmail);
  const effectiveFish = Math.max(0, Math.floor(payload.fishCount ?? 0));
  const effectiveTickets = Math.max(0, Math.floor(payload.summonTickets ?? 0));

  // 嚴格鎖定 2099/12/31 站長 VIP 權限：非站長帳號絕對禁止寫入 2099/12/31 時間戳
  const hasLeakedAdminVip =
    !verifiedAdmin && isAdminVipTimestamp(payload.vipExpiresAt);

  const effectiveVip = verifiedAdmin
    ? true
    : hasLeakedAdminVip
    ? false
    : Boolean(payload.isVip);
  const effectiveVipExpiresAt = verifiedAdmin
    ? ADMIN_PERMANENT_VIP_EXPIRES_AT
    : hasLeakedAdminVip
    ? null
    : payload.vipExpiresAt || null;
  const effectiveLastVipGrantMonth = verifiedAdmin
    ? normalizeReadVipGrantMonth(payload.lastVipMonthlyGrantMonth, true) ||
      getLocalMonthKey()
    : hasLeakedAdminVip
    ? ''
    : normalizeReadVipGrantMonth(payload.lastVipMonthlyGrantMonth, false);

  let mergedDeletedIds = saveDeletedCharacterIds(account.uid, [
    ...loadDeletedCharacterIds(account.uid),
    ...(Array.isArray(payload.deletedCharacterIds)
      ? payload.deletedCharacterIds
      : []),
  ]);
  const localDeletedSet = new Set(mergedDeletedIds);

  let filteredCollection: CharacterProfile[] = Array.isArray(payload.collection)
    ? payload.collection.filter(
        (c) =>
          c &&
          (isProtectedNonDeletableCharacterId(c.id) || !localDeletedSet.has(c.id))
      )
    : [];

  const existingRemoteById = new Map<string, CharacterProfile>();
  if (!options?.allowShrinkingCollection) {
    const { data: existingRow, error: existingErr } = await supabase
      .from(USER_PROFILES_TABLE)
      .select('characters, save_data')
      .eq('user_id', account.uid)
      .maybeSingle();

    if (existingErr) {
      return {
        success: false,
        error: existingErr.message || 'Pre-sync safety read failed',
      };
    }

    if (existingRow) {
      const existingRec = existingRow as Record<string, unknown>;
      const existingNested =
        existingRec.save_data && typeof existingRec.save_data === 'object'
          ? (existingRec.save_data as Partial<MochiBackupPayload>)
          : {};
      const { characters: existingRemoteChars, accountMeta: existingMeta } =
        parseCharactersAndMetaFromRow(
          existingRec.characters,
          existingNested.collection
        );
      for (const rc of existingRemoteChars) {
        if (rc && rc.id) {
          existingRemoteById.set(rc.id, rc);
        }
      }
      const existingDeletedIds = [
        ...(Array.isArray(existingMeta?.deletedCharacterIds)
          ? existingMeta!.deletedCharacterIds
          : []),
        ...(Array.isArray(existingNested.deletedCharacterIds)
          ? existingNested.deletedCharacterIds
          : []),
      ];
      mergedDeletedIds = saveDeletedCharacterIds(account.uid, [
        ...mergedDeletedIds,
        ...existingDeletedIds,
      ]);
      filteredCollection = mergeCloudCharactersNonDestructive(
        filteredCollection,
        existingRemoteChars,
        mergedDeletedIds
      );
    }
  }

  const safeActiveCharId = filteredCollection.some(
    (c) => c.id === payload.activeCharacterId
  )
    ? payload.activeCharacterId
    : filteredCollection[0]?.id || 'oc-mio';

  const slimCurrentWallpaper = payload.currentWallpaper
    ? {
        ...payload.currentWallpaper,
        dataUrl:
          typeof payload.currentWallpaper.dataUrl === 'string' &&
          payload.currentWallpaper.dataUrl.startsWith('data:')
            ? undefined
            : payload.currentWallpaper.dataUrl,
      }
    : DEFAULT_WALLPAPERS[0];

  const slimCustomWallpapers = Array.isArray(payload.customWallpapers)
    ? payload.customWallpapers.map((wp) => ({
        ...wp,
        dataUrl:
          typeof wp.dataUrl === 'string' && wp.dataUrl.startsWith('data:')
            ? undefined
            : wp.dataUrl,
      }))
    : [];

  const exportedAt =
    typeof payload.exportedAt === 'number' &&
    Number.isFinite(payload.exportedAt) &&
    payload.exportedAt > 0
      ? payload.exportedAt
      : Date.now();

  const accountMeta: EmbeddedAccountStateMeta = {
    activeCharacterId: safeActiveCharId,
    vipExpiresAt: effectiveVipExpiresAt,
    lastCheckInDate: payload.lastCheckInDate || '',
    totalCheckInDays: payload.totalCheckInDays ?? 0,
    lastVipMonthlyGrantMonth: effectiveLastVipGrantMonth,
    currentWallpaper: slimCurrentWallpaper,
    chibiScale: payload.chibiScale ?? 1.0,
    hasClaimedBindBonus: true,
    deletedCharacterIds: mergedDeletedIds,
    exportedAt,
  };

  const {
    characters: cloudCharacters,
    hasIncompleteSpriteUploads,
  } = await prepareCharactersForUserProfileCloudSync(
    account.uid,
    filteredCollection,
    accountMeta,
    existingRemoteById
  );

  // 若有新角色立繪無法上傳至 Storage（例如暫時斷網或憑證過期），絕不把空白立繪寫入雲端並回報成功，交由上層自動重試！
  if (hasIncompleteSpriteUploads) {
    return {
      success: false,
      incompleteSprites: true,
      error: 'SPRITE_UPLOAD_INCOMPLETE',
    };
  }

  // `save_data` 專欄：不重複塞入 `collection`，將傳輸體積從 45KB 減半至 ~20KB
  const slimSaveData = sanitizePayloadForPostgrest({
    format: 'CHIBIMATE_MOCHI_BACKUP_V1' as const,
    exportedAt,
    appId: 'com.wilson.chibimate' as const,
    activeCharacterId: safeActiveCharId,
    chibiScale: payload.chibiScale ?? 1.0,
    currentWallpaper: slimCurrentWallpaper,
    customWallpapers: slimCustomWallpapers,
    deletedCharacterIds: mergedDeletedIds,
    vipExpiresAt: effectiveVipExpiresAt,
    lastVipMonthlyGrantMonth: effectiveLastVipGrantMonth,
    lastCheckInDate: payload.lastCheckInDate || '',
    totalCheckInDays: payload.totalCheckInDays ?? 0,
    hasClaimedGoogleBindReward: true,
  });

  const syncedPayload: MochiBackupPayload = sanitizePayloadForPostgrest({
    ...payload,
    exportedAt,
    activeCharacterId: safeActiveCharId,
    deletedCharacterIds: mergedDeletedIds,
    isVip: effectiveVip,
    vipExpiresAt: effectiveVipExpiresAt,
    lastVipMonthlyGrantMonth: effectiveLastVipGrantMonth,
    fishCount: effectiveFish,
    fishCoins: effectiveFish,
    summonTickets: effectiveTickets,
    hasClaimedGoogleBindReward: true,
    collection: cloudCharacters,
    customWallpapers: slimCustomWallpapers,
    currentWallpaper: slimCurrentWallpaper,
  });

  // 同步保存一份按 UID 隔離的輕量本地雲端鏡像保底（100% 不含 Base64 圖片與孤立代理字元）
  safeLocalStorageSetItem(
    `chibimate_cloud_profile_mirror_${account.uid}`,
    JSON.stringify(syncedPayload)
  );

  try {
    // 【H5 安全修復】前端同步 user_profiles 時絕對不傳送 is_admin 欄位，由後端資料庫與權限控管決定
    const rawUpsertRow: Record<string, unknown> = sanitizePayloadForPostgrest({
      user_id: account.uid,
      email: normalizedEmail,
      display_name: account.displayName,
      is_vip: effectiveVip,
      vip_expiry:
        effectiveVipExpiresAt !== null && effectiveVipExpiresAt !== undefined
          ? String(effectiveVipExpiresAt)
          : null,
      fish_count: effectiveFish,
      fish_coins: effectiveFish,
      ticket_count: effectiveTickets,
      summon_tickets: effectiveTickets,
      has_claimed_bind_bonus: true,
      has_claimed_google_bind: true,
      characters: cloudCharacters,
      last_check_in_date: payload.lastCheckInDate || '',
      total_check_in_days: payload.totalCheckInDays ?? 0,
      last_vip_monthly_grant: effectiveLastVipGrantMonth,
      save_data: slimSaveData,
      updated_at: getLocalTimestampString(),
    });

    // 先剔除已知在資料表中不存在的欄位
    const workingRow: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawUpsertRow)) {
      if (!knownMissingUserProfileColumns.has(k)) {
        workingRow[k] = v;
      }
    }

    let lastErrorMsg = '';

    // 智慧自適應欄位匹配進行 upsert（明確指定 `{ onConflict: 'user_id' }`）
    for (let attempt = 0; attempt < 15; attempt++) {
      const { error } = await supabase
        .from(USER_PROFILES_TABLE)
        .upsert(workingRow, { onConflict: 'user_id' });

      if (!error) {
        return { success: true };
      }

      lastErrorMsg = error.message || '';

      const missingColMatch =
        lastErrorMsg.match(
          /Could not find the '([^']+)' column of '[^']+' in the schema cache/i
        ) ||
        lastErrorMsg.match(/column "([^"]+)" of relation .* does not exist/i);

      if (missingColMatch && missingColMatch[1]) {
        const missingCol = missingColMatch[1];
        if (missingCol in workingRow) {
          console.warn('[Supabase Adaptive] Column dropped:', missingCol);
          knownMissingUserProfileColumns.add(missingCol);
          delete workingRow[missingCol];
          continue;
        }
      }

      break;
    }

    // 保底機制：明確使用主鍵 `user_id` 進行 Select -> Update / Insert
    if ('user_id' in workingRow) {
      const { data: existData, error: selErr } = await supabase
        .from(USER_PROFILES_TABLE)
        .select('user_id')
        .eq('user_id', account.uid)
        .maybeSingle();

      if (!selErr && existData) {
        const updatePayload = { ...workingRow };
        delete updatePayload.user_id;
        const { error: updErr } = await supabase
          .from(USER_PROFILES_TABLE)
          .update(updatePayload)
          .eq('user_id', account.uid);
        if (!updErr) {
          return { success: true };
        }
        lastErrorMsg = updErr.message;
      } else if (!selErr && !existData) {
        const { error: insErr } = await supabase
          .from(USER_PROFILES_TABLE)
          .insert(workingRow);
        if (!insErr) {
          return { success: true };
        }
        lastErrorMsg = insErr.message;
      }
    }

    return {
      success: false,
      error: lastErrorMsg || 'Exceeded adaptive upsert retries',
    };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/**
 * 【一鍵重置此帳號雲端存檔（測試用／洗白被汙染帳號）】
 * 將指定 Google 帳號的雲端與本地資料洗白回「預設初始陣營 + 20 小魚乾 + 0 張召喚券（權威額度以後端為準）」的全新初始狀態
 */
export async function resetUserCloudProfileToCleanInitial(
  account: UserCloudAccount
): Promise<{
  success: boolean;
  cleanPayload: MochiBackupPayload;
  error?: string;
}> {
  const verifiedAdmin = isAdminEmail(account.email);
  clearDeletedCharacterIds(account.uid);
  const cleanPayload = createCleanInitialBackupPayload({
    isAdmin: verifiedAdmin,
    summonTickets: 0,
    hasClaimedGoogleBindReward: true,
    fishCount: 20,
  });

  if (!account.isLoggedIn || !account.uid || account.uid === 'guest-local') {
    return {
      success: false,
      cleanPayload,
      error: '尚未登入 Google 雲端帳號',
    };
  }

  const res = await syncUserProfileToSupabase(account, cleanPayload, {
    allowShrinkingCollection: true,
  });
  return {
    success: res.success,
    cleanPayload,
    error: res.error,
  };
}

/**
 * 解析 `user_profiles.characters` 欄位（支援 JSONB 陣列或字串），並提取內嵌的 `_accountMeta`
 */
function parseCharactersAndMetaFromRow(
  rawCharacters: unknown,
  fallbackCollection?: CharacterProfile[]
): {
  characters: CharacterProfile[];
  accountMeta: EmbeddedAccountStateMeta | null;
} {
  let list: unknown[] = [];
  if (Array.isArray(rawCharacters)) {
    list = rawCharacters;
  } else if (typeof rawCharacters === 'string' && rawCharacters.trim()) {
    try {
      const parsed = JSON.parse(rawCharacters);
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    } catch {
      list = [];
    }
  } else if (Array.isArray(fallbackCollection)) {
    list = fallbackCollection;
  }

  let extractedMeta: EmbeddedAccountStateMeta | null = null;
  const validCharacters: CharacterProfile[] = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i] as
      | (CharacterProfile & { _accountMeta?: EmbeddedAccountStateMeta })
      | null;
    if (!item || typeof item !== 'object' || !item.id || !item.name) continue;
    if (i === 0 && item._accountMeta && typeof item._accountMeta === 'object') {
      extractedMeta = item._accountMeta;
    }
    if (
      item.id === 'oc-mio' ||
      isDefaultMioName(item.name) ||
      (item.name && item.name.includes('水月澪'))
    ) {
      const mioSprites = { ...MIO_DEFAULT_SPRITES };
      validCharacters.push({
        ...item,
        id: 'oc-mio',
        avatarDataUrl: MIO_AVATAR_URL,
        spriteSheet: mioSprites,
        originalImage: MIO_DEFAULT_SPRITES.idle,
        originalSpriteSheet: mioSprites,
        originalThumbUrl: MIO_AVATAR_URL,
      });
    } else if (
      item.id === 'oc-momo' ||
      isDefaultMomoName(item.name) ||
      (item.name &&
        (item.name.includes('櫻羽桃桃') || item.name.includes('樱羽桃桃')))
    ) {
      const momoSprites = { ...MOMO_DEFAULT_SPRITES };
      validCharacters.push({
        ...item,
        id: 'oc-momo',
        avatarDataUrl: MOMO_AVATAR_URL,
        spriteSheet: momoSprites,
        originalImage: MOMO_DEFAULT_SPRITES.idle,
        originalSpriteSheet: momoSprites,
        originalThumbUrl: MOMO_AVATAR_URL,
      });
    } else if (
      item.id === 'oc-luna' ||
      isDefaultLunaName(item.name) ||
      (item.name && item.name.includes('星野露娜'))
    ) {
      const lunaSprites = { ...LUNA_DEFAULT_SPRITES };
      validCharacters.push({
        ...item,
        id: 'oc-luna',
        avatarDataUrl: LUNA_DEFAULT_SPRITES.idle,
        spriteSheet: lunaSprites,
        originalImage: LUNA_DEFAULT_SPRITES.idle,
        originalSpriteSheet: lunaSprites,
      });
    } else if (
      item.id === OBO_OWL_CHARACTER_ID ||
      item.unlockSku === OBO_OWL_UNLOCK_SKU
    ) {
      const oboSprites = { ...OBO_OWL_DEFAULT_SPRITES };
      validCharacters.push({
        ...item,
        id: OBO_OWL_CHARACTER_ID,
        isPaidCharacter: true,
        unlockSku: OBO_OWL_UNLOCK_SKU,
        hasLive2DRig: true,
        avatarDataUrl: OBO_OWL_AVATAR_URL,
        spriteSheet: oboSprites,
        originalImage: OBO_OWL_DEFAULT_SPRITES.idle,
        originalSpriteSheet: oboSprites,
        originalThumbUrl: OBO_OWL_AVATAR_URL,
      });
    } else {
      validCharacters.push(item);
    }
  }

  return {
    characters: validCharacters,
    accountMeta: extractedMeta,
  };
}

/**
 * 【從 Supabase `public.user_profiles` 讀取雲端存檔與首綁領獎狀態】
 * 嚴格實作：
 * - 僅以主鍵 `user_id` 查詢（不再誤查不存在的 `id` 欄位觸發 42703）
 * - 自動合併本地與雲端的 `deletedCharacterIds` 墓碑，防止已刪除角色於重開後復活
 * - 優先讀取 `save_data` 欄位並向下相容舊版 `backup_payload`
 */
export type FetchUserProfileStatus = 'found' | 'not_found' | 'error';

function readLocalCloudProfileMirror(uid: string): MochiBackupPayload | null {
  try {
    const localMirrorRaw = localStorage.getItem(
      `chibimate_cloud_profile_mirror_${uid}`
    );
    if (!localMirrorRaw) return null;
    const parsedMirror = JSON.parse(localMirrorRaw) as MochiBackupPayload;
    if (!parsedMirror || parsedMirror.format !== 'CHIBIMATE_MOCHI_BACKUP_V1') {
      return null;
    }
    const mergedDeleted = saveDeletedCharacterIds(uid, [
      ...loadDeletedCharacterIds(uid),
      ...(Array.isArray(parsedMirror.deletedCharacterIds)
        ? parsedMirror.deletedCharacterIds
        : []),
    ]);
    const deletedSet = new Set(mergedDeleted);
    const filteredMirrorChars = Array.isArray(parsedMirror.collection)
      ? parsedMirror.collection.filter(
          (c) =>
            c && (isOfficialStarterCharacterId(c.id) || !deletedSet.has(c.id))
        )
      : [];
    const activeMirrorId = filteredMirrorChars.some(
      (c) => c.id === parsedMirror.activeCharacterId
    )
      ? parsedMirror.activeCharacterId
      : filteredMirrorChars[0]?.id || parsedMirror.activeCharacterId;
    return {
      ...parsedMirror,
      collection: filteredMirrorChars,
      activeCharacterId: activeMirrorId,
      deletedCharacterIds: mergedDeleted,
      hasClaimedGoogleBindReward: true,
    };
  } catch {
    return null;
  }
}

/**
 * 【從 Supabase `public.user_profiles` 讀取雲端存檔與讀取狀態】
 * 明確區分 `'found'`（找到雲端存檔）、`'not_found'`（確認為未初始化新帳號）與 `'error'`（網路／Auth／RLS 異常），
 * 防止在 `'error'` 時誤判為全新帳號而覆蓋雲端資料！
 */
export async function fetchUserProfileWithStatusFromSupabase(
  uid: string,
  currentUserEmail?: string
): Promise<{
  status: FetchUserProfileStatus;
  profile: MochiBackupPayload | null;
  error?: string;
}> {
  if (!uid || uid === 'guest-local') {
    return { status: 'not_found', profile: null };
  }
  try {
    // 嚴格檢查有效 Supabase Auth Session：若未帶 JWT 或 Token 過期，絕不可讓 RLS 靜默回傳 0 筆而被誤判為全新帳號！
    const sessionCheck = await ensureActiveSupabaseSessionForUid(uid);
    if (!sessionCheck.valid) {
      return {
        status: 'error',
        profile: readLocalCloudProfileMirror(uid),
        error: sessionCheck.reason || 'AUTH_SESSION_MISSING',
      };
    }

    const { data, error } = await supabase
      .from(USER_PROFILES_TABLE)
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (error) {
      return {
        status: 'error',
        profile: readLocalCloudProfileMirror(uid),
        error: error.message || 'Failed to query user_profiles',
      };
    }

    if (!data) {
      return { status: 'not_found', profile: null };
    }

    const rowData = data as Record<string, unknown>;

    const nested =
      rowData.save_data && typeof rowData.save_data === 'object'
        ? (rowData.save_data as Partial<MochiBackupPayload>)
        : rowData.backup_payload && typeof rowData.backup_payload === 'object'
        ? (rowData.backup_payload as Partial<MochiBackupPayload>)
        : {};

    const { characters: parsedCharsRaw, accountMeta } =
      parseCharactersAndMetaFromRow(rowData.characters, nested.collection);

    const mergedDeletedIds = saveDeletedCharacterIds(uid, [
      ...loadDeletedCharacterIds(uid),
      ...(Array.isArray(accountMeta?.deletedCharacterIds)
        ? accountMeta!.deletedCharacterIds
        : []),
      ...(Array.isArray(nested.deletedCharacterIds)
        ? nested.deletedCharacterIds
        : []),
    ]);
    const deletedSet = new Set(mergedDeletedIds);
    const parsedChars = parsedCharsRaw.filter(
      (c) =>
        c && (isProtectedNonDeletableCharacterId(c.id) || !deletedSet.has(c.id))
    );

    const hasClaimedBindBonusInRow =
      rowData.has_claimed_bind_bonus === true ||
      rowData.has_claimed_google_bind === true ||
      rowData.has_claimed_google_bind_reward === true ||
      nested.hasClaimedGoogleBindReward === true ||
      Boolean(accountMeta?.hasClaimedBindBonus);

    // 判斷是否為 Supabase Trigger 自動建立但尚未初始化過的空白列
    const isUninitializedBlankTriggerRow =
      !hasClaimedBindBonusInRow &&
      parsedChars.length === 0 &&
      !rowData.save_data &&
      !rowData.backup_payload &&
      (rowData.ticket_count === undefined || rowData.ticket_count === null || rowData.ticket_count === 0);

    if (isUninitializedBlankTriggerRow) {
      // 視為情況 B（人生第一次綁定），回傳 not_found 讓上層發放唯一一次首綁 +2 張召喚券並立即鎖死 has_claimed_bind_bonus: true
      return { status: 'not_found', profile: null };
    }

    const resolvedEmail = String(
      currentUserEmail || rowData.email || ''
    )
      .trim()
      .toLowerCase();
    const isWebmaster = isAdminEmail(resolvedEmail);

    const rawVipCandidate =
      (rowData.vip_expiry as number | string | null | undefined) ??
      (rowData.vip_expires_at as number | string | null | undefined) ??
      accountMeta?.vipExpiresAt ??
      nested.vipExpiresAt ??
      null;
    const rawVipExpiresAt: number | string | null =
      typeof rawVipCandidate === 'string' && /^\d+$/.test(rawVipCandidate.trim())
        ? Number(rawVipCandidate.trim())
        : rawVipCandidate;

    const rawLastGrantMonth = String(
      rowData.last_vip_monthly_grant ??
        rowData.last_vip_monthly_grant_month ??
        accountMeta?.lastVipMonthlyGrantMonth ??
        nested.lastVipMonthlyGrantMonth ??
        ''
    );
    const rawIsAdmin =
      typeof rowData.is_admin === 'boolean' ? rowData.is_admin : false;

    const wasContaminatedByWebmasterState =
      !isWebmaster && (isAdminVipTimestamp(rawVipExpiresAt) || rawIsAdmin);

    const fishCount =
      typeof rowData.fish_count === 'number'
        ? rowData.fish_count
        : typeof rowData.fish_coins === 'number'
        ? rowData.fish_coins
        : typeof nested.fishCount === 'number'
        ? nested.fishCount
        : 20;

    const summonTickets =
      typeof rowData.ticket_count === 'number'
        ? rowData.ticket_count
        : typeof rowData.summon_tickets === 'number'
        ? rowData.summon_tickets
        : typeof nested.summonTickets === 'number'
        ? nested.summonTickets
        : 0;

    const isVip = wasContaminatedByWebmasterState
      ? false
      : typeof rowData.is_vip === 'boolean'
      ? rowData.is_vip
      : Boolean(nested.isVip);

    const finalCollection =
      parsedChars.length > 0
        ? parsedChars
        : buildOfficialOriginalCharacters();

    const candidateActiveId = String(
      nested.activeCharacterId ||
        accountMeta?.activeCharacterId ||
        finalCollection[0]?.id ||
        ''
    );
    const activeCharId = finalCollection.some((c) => c.id === candidateActiveId)
      ? candidateActiveId
      : finalCollection[0]?.id || 'oc-mio';

    const parsedUpdatedAtMs =
      typeof rowData.updated_at === 'string' && rowData.updated_at
        ? Date.parse(rowData.updated_at)
        : 0;
    const resolvedExportedAt =
      (typeof nested.exportedAt === 'number' && Number.isFinite(nested.exportedAt) && nested.exportedAt > 0
        ? nested.exportedAt
        : 0) ||
      (typeof accountMeta?.exportedAt === 'number' &&
      Number.isFinite(accountMeta.exportedAt) &&
      accountMeta.exportedAt > 0
        ? accountMeta.exportedAt
        : 0) ||
      (Number.isFinite(parsedUpdatedAtMs) && parsedUpdatedAtMs > 0
        ? parsedUpdatedAtMs
        : Date.now());

    const resultPayload: MochiBackupPayload = {
      format: 'CHIBIMATE_MOCHI_BACKUP_V1',
      exportedAt: resolvedExportedAt,
      appId: 'com.wilson.chibimate',
      fishCount,
      fishCoins: fishCount,
      isVip: isWebmaster ? true : isVip,
      vipExpiresAt: isWebmaster
        ? ADMIN_PERMANENT_VIP_EXPIRES_AT
        : wasContaminatedByWebmasterState
        ? null
        : rawVipExpiresAt,
      summonTickets,
      // 情況 A（雲端已有紀錄的老玩家）：強制設為 true，嚴禁再次發放首綁 2 張召喚券！
      hasClaimedGoogleBindReward: true,
      lastCheckInDate: String(
        rowData.last_check_in_date ??
          accountMeta?.lastCheckInDate ??
          nested.lastCheckInDate ??
          ''
      ),
      totalCheckInDays: Number(
        rowData.total_check_in_days ??
          accountMeta?.totalCheckInDays ??
          nested.totalCheckInDays ??
          0
      ),
      lastVipMonthlyGrantMonth: isWebmaster
        ? normalizeReadVipGrantMonth(rawLastGrantMonth, true) ||
          getLocalMonthKey()
        : wasContaminatedByWebmasterState
        ? ''
        : normalizeReadVipGrantMonth(rawLastGrantMonth, false),
      activeCharacterId: activeCharId,
      collection: finalCollection,
      deletedCharacterIds: mergedDeletedIds,
      customWallpapers: Array.isArray(nested.customWallpapers)
        ? nested.customWallpapers
        : [],
      currentWallpaper:
        nested.currentWallpaper ||
        accountMeta?.currentWallpaper ||
        DEFAULT_WALLPAPERS[0],
      chibiScale:
        typeof nested.chibiScale === 'number'
          ? nested.chibiScale
          : typeof accountMeta?.chibiScale === 'number'
          ? accountMeta.chibiScale
          : 1.0,
    };

    // 若舊紀錄尚未標記 `has_claimed_bind_bonus: true` 或曾受污染，自動在背景補寫鎖死
    if (
      (rowData.has_claimed_bind_bonus !== true ||
        rowData.has_claimed_google_bind !== true ||
        wasContaminatedByWebmasterState) &&
      resolvedEmail
    ) {
      syncUserProfileToSupabase(
        {
          isLoggedIn: true,
          uid,
          displayName: String(
            rowData.display_name || resolvedEmail.split('@')[0] || '玩家'
          ),
          email: resolvedEmail,
          provider: 'google',
          lastSyncedAt: Date.now(),
          hasClaimedGoogleBindReward: true,
          isAdmin: isWebmaster,
        },
        resultPayload
      ).catch(() => {});
    }

    return { status: 'found', profile: resultPayload };
  } catch (err) {
    return {
      status: 'error',
      profile: readLocalCloudProfileMirror(uid),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function fetchUserProfileFromSupabase(
  uid: string,
  currentUserEmail?: string
): Promise<MochiBackupPayload | null> {
  const res = await fetchUserProfileWithStatusFromSupabase(
    uid,
    currentUserEmail
  );
  return res.profile;
}

/**
 * ============================================================================
 * 【🎁 親友禮包兌換碼系統 (`redeem_codes` & `redeem_logs`) ＆ 永久刪除帳號 API】
 * ============================================================================
 */
export const REDEEM_CODES_TABLE = 'redeem_codes';
export const REDEEM_LOGS_TABLE = 'redeem_logs';
export const UNLIMITED_REDEEM_MAX_USES = 999999999;

export function isUnlimitedRedeemMaxUses(maxUses?: number | null): boolean {
  return (
    maxUses === null ||
    maxUses === undefined ||
    maxUses <= 0 ||
    maxUses >= 99999999
  );
}

const DEVICE_ID_STORAGE_KEY = 'chibimate_device_id_v1';

const knownMissingRedeemCodesColumns = new Set<string>();

export type RedeemRewardType =
  | 'vip_30d'
  | 'tickets'
  | 'fish'
  | 'char_obo_owl'
  | 'super_vvvvvip';
export type RedeemErrorCode =
  | 'EMPTY'
  | 'NOT_FOUND'
  | 'EXPIRED'
  | 'QUOTA_EXHAUSTED'
  | 'ALREADY_REDEEMED'
  | 'NETWORK_ERROR';

export interface RedeemCodeRecord {
  id?: string | number;
  code: string;
  reward_type: RedeemRewardType | string;
  vip_days: number;
  bonus_tickets: number;
  bonus_fish: number;
  unlock_character_id?: string | null;
  max_uses: number;
  used_count: number;
  note: string;
  expires_at: string | null;
  created_at?: string;
}

export function getOrCreateDeviceIdentifier(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const generated =
      'dev_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 10);
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'dev_session_fallback';
  }
}

export function generateRandom8CharRedeemCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function parseEmbeddedRewardMetaFromNote(rawNote: string): {
  cleanNote: string;
  metaVipDays?: number;
  metaTickets?: number;
  metaFish?: number;
  metaMaxUses?: number;
  metaExpiresAt?: string | null;
  metaUnlockCharId?: string | null;
} {
  const match = rawNote.match(
    /^\s*\[META:vip=(\d+),tickets=(\d+),fish=(\d+)(?:,max=(\d+))?(?:,exp=([^,\]]*))?(?:,char=([^\]]*))?\]\s*(.*)$/i
  );
  if (!match) {
    return { cleanNote: rawNote.trim() };
  }
  const parsedMax = match[4] ? Number(match[4]) : undefined;
  const parsedExp = (match[5] || '').trim() || null;
  const parsedChar = (match[6] || '').trim() || null;
  return {
    metaVipDays: Number(match[1]) || 0,
    metaTickets: Number(match[2]) || 0,
    metaFish: Number(match[3]) || 0,
    metaMaxUses:
      typeof parsedMax === 'number' && Number.isFinite(parsedMax)
        ? parsedMax
        : undefined,
    metaExpiresAt: parsedExp,
    metaUnlockCharId: parsedChar,
    cleanNote: (match[7] || '').trim(),
  };
}

export function normalizeRedeemCodeRow(
  row: Record<string, unknown>
): RedeemCodeRecord {
  const code = String(row.code || '')
    .replace(/\s+/g, '')
    .toUpperCase();
  const rawType = String(row.reward_type || row.type || 'vip_30d')
    .trim()
    .toLowerCase();
  const rawNote = String(row.note ?? row.memo ?? row.description ?? '');
  const {
    cleanNote,
    metaVipDays,
    metaTickets,
    metaFish,
    metaMaxUses,
    metaExpiresAt,
    metaUnlockCharId,
  } = parseEmbeddedRewardMetaFromNote(rawNote);

  const rawUnlockChar =
    typeof row.unlock_character_id === 'string' && row.unlock_character_id.trim()
      ? row.unlock_character_id.trim()
      : metaUnlockCharId || null;

  let rewardType: RedeemRewardType | string = 'vip_30d';
  if (
    rawType === 'super_vvvvvip' ||
    rawType.includes('vvvvvip') ||
    rawUnlockChar === SUPER_VVVVVIP_UNLOCK_FLAG
  ) {
    rewardType = 'super_vvvvvip';
  } else if (
    rawType === 'char_obo_owl' ||
    rawType.includes('obo') ||
    rawUnlockChar === 'paid-obo-owl'
  ) {
    rewardType = 'char_obo_owl';
  } else if (rawType.includes('vip')) {
    rewardType = 'vip_30d';
  } else if (rawType.includes('ticket')) {
    rewardType = 'tickets';
  } else if (rawType.includes('fish')) {
    rewardType = 'fish';
  } else {
    rewardType = rawType || 'vip_30d';
  }
  const resolvedUnlockChar =
    rawUnlockChar ||
    (rewardType === 'super_vvvvvip'
      ? SUPER_VVVVVIP_UNLOCK_FLAG
      : rewardType === 'char_obo_owl'
      ? 'paid-obo-owl'
      : null);

  const pickFiniteNum = (...candidates: unknown[]): number | undefined => {
    for (const c of candidates) {
      if (typeof c === 'number' && Number.isFinite(c)) return c;
      if (typeof c === 'string' && c.trim() !== '' && Number.isFinite(Number(c))) {
        return Number(c);
      }
    }
    return undefined;
  };

  let vipDays =
    pickFiniteNum(row.vip_days, row.days, metaVipDays) ??
    (rewardType === 'vip_30d' ? 30 : 0);

  let bonusTickets =
    pickFiniteNum(
      row.bonus_tickets,
      row.ticket_count,
      row.tickets,
      metaTickets,
      rewardType === 'tickets' ? row.reward_value ?? row.reward_amount : undefined
    ) ?? (rewardType === 'vip_30d' ? 2 : rewardType === 'tickets' ? 1 : 0);

  let bonusFish =
    pickFiniteNum(
      row.bonus_fish,
      row.fish_count,
      row.fish,
      metaFish,
      rewardType === 'fish' ? row.reward_value ?? row.reward_amount : undefined
    ) ?? (rewardType === 'fish' ? 100 : 0);

  if (rewardType === 'vip_30d' && vipDays <= 0) {
    vipDays = 30;
  }
  if (rewardType === 'tickets' && bonusTickets <= 0) {
    bonusTickets = 1;
  }
  if (rewardType === 'fish' && bonusFish <= 0) {
    bonusFish = 50;
  }

  const rawMaxNum = pickFiniteNum(row.max_uses, row.max_limit, metaMaxUses);
  const maxUses =
    row.max_uses === null && metaMaxUses === undefined
      ? UNLIMITED_REDEEM_MAX_USES
      : isUnlimitedRedeemMaxUses(rawMaxNum ?? 1)
      ? UNLIMITED_REDEEM_MAX_USES
      : Math.max(1, Math.floor(rawMaxNum ?? 1));
  const usedCount = Math.max(
    0,
    Math.floor(pickFiniteNum(row.used_count, row.claimed_count) ?? 0)
  );
  const resolvedExpiresAt = row.expires_at
    ? String(row.expires_at)
    : metaExpiresAt || null;

  return {
    id: row.id as string | number | undefined,
    code,
    reward_type: rewardType,
    vip_days: Math.max(0, Math.floor(vipDays)),
    bonus_tickets: Math.max(0, Math.floor(bonusTickets)),
    bonus_fish: Math.max(0, Math.floor(bonusFish)),
    unlock_character_id: resolvedUnlockChar,
    max_uses: maxUses,
    used_count: usedCount,
    note: cleanNote,
    expires_at: resolvedExpiresAt,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

async function adaptiveRedeemSupabaseInsert(
  table: string,
  candidateRow: Record<string, unknown>,
  knownMissingSet: Set<string>
): Promise<{
  ok: boolean;
  insertedRow: Record<string, unknown> | null;
  error?: string;
}> {
  const working: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(candidateRow)) {
    if (v !== undefined && !knownMissingSet.has(k)) {
      working[k] = v;
    }
  }

  let lastErr = '';
  for (let attempt = 0; attempt < 25; attempt++) {
    const { data, error } = await supabase
      .from(table)
      .insert(working)
      .select('*')
      .maybeSingle();

    if (!error) {
      return {
        ok: true,
        insertedRow: (data as Record<string, unknown> | null) || working,
      };
    }

    lastErr = error.message || '';
    const missingMatch =
      lastErr.match(
        /Could not find the '([^']+)' column of '[^']+' in the schema cache/i
      ) || lastErr.match(/column "([^"]+)" of relation .* does not exist/i);

    if (missingMatch && missingMatch[1] && missingMatch[1] in working) {
      const col = missingMatch[1];
      knownMissingSet.add(col);
      delete working[col];
      continue;
    }
    break;
  }

  return { ok: false, insertedRow: null, error: lastErr };
}

/**
 * 【站長端：讀取所有已建立的親友兌換碼列表】
 */
export async function fetchAllRedeemCodesForAdmin(): Promise<{
  items: RedeemCodeRecord[];
  error?: string;
}> {
  try {
    let rows: Array<Record<string, unknown>> | null = null;
    const { data, error } = await supabase
      .from(REDEEM_CODES_TABLE)
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      rows = data as Array<Record<string, unknown>>;
    } else {
      const { data: fallbackData, error: fallbackErr } = await supabase
        .from(REDEEM_CODES_TABLE)
        .select('*');
      if (fallbackErr) {
        return { items: [], error: fallbackErr.message };
      }
      rows = (fallbackData as Array<Record<string, unknown>>) || [];
    }

    return {
      items: rows.map((r) => normalizeRedeemCodeRow(r)),
    };
  } catch (err) {
    return {
      items: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * 【站長端：一鍵建立親友禮包兌換碼】
 */
export async function createRedeemCodeForAdmin(params: {
  code?: string;
  rewardType: RedeemRewardType;
  vipDays?: number;
  bonusTickets?: number;
  bonusFish?: number;
  unlockCharacterId?: string | null;
  maxUses?: number;
  isUnlimitedUses?: boolean;
  note?: string;
  expiresAt?: string | null;
  adminEmail?: string;
}): Promise<{
  ok: boolean;
  item?: RedeemCodeRecord;
  error?: string;
}> {
  const finalCode =
    (params.code || '').replace(/\s+/g, '').toUpperCase() ||
    generateRandom8CharRedeemCode();
  const rewardType = params.rewardType;
  const unlockCharacterId =
    (params.unlockCharacterId || '').trim() ||
    (rewardType === 'super_vvvvvip'
      ? SUPER_VVVVVIP_UNLOCK_FLAG
      : rewardType === 'char_obo_owl'
      ? 'paid-obo-owl'
      : null);
  const vipDays =
    rewardType === 'super_vvvvvip'
      ? Math.max(365, Math.floor(params.vipDays ?? 3650))
      : rewardType === 'vip_30d'
      ? Math.max(1, Math.floor(params.vipDays ?? 30))
      : 0;
  const bonusTickets = Math.max(0, Math.floor(params.bonusTickets ?? 0));
  const bonusFish = Math.max(0, Math.floor(params.bonusFish ?? 0));
  const maxUses =
    params.isUnlimitedUses || isUnlimitedRedeemMaxUses(params.maxUses ?? 1)
      ? UNLIMITED_REDEEM_MAX_USES
      : Math.max(1, Math.floor(params.maxUses ?? 1));
  const cleanExpiresAt =
    params.expiresAt && params.expiresAt.trim() ? params.expiresAt.trim() : null;
  const userNote = (params.note || '').trim();
  const charMetaPart = unlockCharacterId ? `,char=${unlockCharacterId}` : '';
  const embeddedNote = `[META:vip=${vipDays},tickets=${bonusTickets},fish=${bonusFish},max=${maxUses},exp=${cleanExpiresAt || ''}${charMetaPart}] ${userNote}`.trim();

  const primaryRewardAmount =
    rewardType === 'super_vvvvvip'
      ? vipDays
      : rewardType === 'char_obo_owl'
      ? 1
      : rewardType === 'vip_30d'
      ? vipDays
      : rewardType === 'tickets'
      ? bonusTickets
      : bonusFish;

  const candidateRow: Record<string, unknown> = {
    code: finalCode,
    reward_type: rewardType,
    vip_days: vipDays,
    bonus_tickets: bonusTickets,
    bonus_fish: bonusFish,
    unlock_character_id: unlockCharacterId,
    reward_value: primaryRewardAmount,
    max_uses: maxUses,
    used_count: 0,
    note: embeddedNote,
    expires_at: cleanExpiresAt,
  };

  const res = await adaptiveRedeemSupabaseInsert(
    REDEEM_CODES_TABLE,
    candidateRow,
    knownMissingRedeemCodesColumns
  );

  if (!res.ok) {
    return { ok: false, error: res.error || '建立兌換碼失敗' };
  }

  const normalized = normalizeRedeemCodeRow(
    res.insertedRow || {
      code: finalCode,
      reward_type: rewardType,
      vip_days: vipDays,
      bonus_tickets: bonusTickets,
      bonus_fish: bonusFish,
      unlock_character_id: unlockCharacterId,
      max_uses: maxUses,
      used_count: 0,
      note: userNote,
      expires_at: params.expiresAt || null,
    }
  );
  return { ok: true, item: normalized };
}

/**
 * 【站長端：刪除指定親友兌換碼】
 */
export async function deleteRedeemCodeForAdmin(
  code: string,
  _id?: string | number
): Promise<{ ok: boolean; error?: string }> {
  const cleanCode = (code || '').replace(/\s+/g, '').toUpperCase();
  try {
    await supabase.from(REDEEM_LOGS_TABLE).delete().eq('code', cleanCode);

    const { error } = await supabase
      .from(REDEEM_CODES_TABLE)
      .delete()
      .eq('code', cleanCode);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * 【Google Play 合規必備：永久刪除帳號與雲端存檔資料】
 * 1. 先驗證有效 Auth Session，若離線或過期立即回傳失敗，絕不假裝刪除成功！
 * 2. 清除該帳號在 Storage `profile_sprites/${uid}`、`pending_pool/${uid}` 與舊版 `pool/user_${uid8}_*` 之全部個人圖檔。
 * 3. 嚴格檢查 `delete_my_account` RPC 回傳結果，必須伺服器確認刪除成功才登出並清除本地快取。
 */
export async function deleteUserAccountAndCloudData(
  account: UserCloudAccount
): Promise<{ success: boolean; error?: string }> {
  const uid = (account.uid || '').trim();
  const normalizedEmail = (account.email || '').trim().toLowerCase();

  try {
    if (uid && uid !== 'guest-local') {
      const sessionCheck = await ensureActiveSupabaseSessionForUid(uid);
      if (!sessionCheck.valid) {
        return {
          success: false,
          error:
            sessionCheck.reason ||
            '登入憑證已過期或目前無網路連線，請重新連線／重新登入後再執行永久刪除帳號。',
        };
      }

      // 1. P0-14 FIX: 透過後端 service_role 完整清理該帳號於 `profile_sprites/${uid}`、`pending_pool/${uid}` 與歷史遺留 `pool/` 的所有個人圖片（不誤刪公用社群角色）
      try {
        const { data: sessData } = await supabase.auth.getSession();
        const accessToken = sessData?.session?.access_token;
        if (accessToken) {
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = controller ? globalThis.setTimeout(() => controller.abort(), 10000) : null;
          try {
            await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/economy-actions`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_ANON_KEY,
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ action: 'cleanupLegacyUserStorage' }),
              signal: controller?.signal,
            });
          } finally {
            if (timer !== null) globalThis.clearTimeout(timer);
          }
        }
      } catch {
        // fallback to direct client cleanup below
      }

      // 額外用戶端雙重清理 `profile_sprites/${uid}` 與 `pending_pool/${uid}`
      const removeFolderFiles = async (folder: string, search?: string) => {
        try {
          const { data: files } = await supabase.storage
            .from(CHARACTER_SPRITES_BUCKET)
            .list(folder, { limit: 1000, ...(search ? { search } : {}) });
          if (Array.isArray(files) && files.length > 0) {
            const paths = files
              .filter((f) => Boolean(f?.name))
              .map((f) => `${folder}/${f.name}`);
            if (paths.length > 0) {
              await supabase.storage.from(CHARACTER_SPRITES_BUCKET).remove(paths);
            }
          }
        } catch {
          // ignore individual storage folder cleanup errors
        }
      };

      const uidPrefix8 = sliceByCodePoints(uid, 8);
      await Promise.all([
        removeFolderFiles(`profile_sprites/${uid}`),
        removeFolderFiles(`pending_pool/${uid}`),
        uidPrefix8 ? removeFolderFiles('pool', `user_${uidPrefix8}_`) : Promise.resolve(),
      ]);

      // 2. 永久刪除 Supabase `user_profiles` 內該帳號紀錄
      await supabase.from(USER_PROFILES_TABLE).delete().eq('user_id', uid);
      if (normalizedEmail) {
        await supabase
          .from(USER_PROFILES_TABLE)
          .delete()
          .eq('email', normalizedEmail);
      }

      // 3. 嚴格驗證後端自刪 Auth 帳號與配額紀錄 RPC (`delete_my_account`)
      const { data: rpcData, error: rpcError } = await supabase.rpc('delete_my_account');
      const rpcObj =
        rpcData && typeof rpcData === 'object'
          ? (rpcData as { ok?: boolean; error?: string })
          : null;
      if (rpcError || (rpcObj && rpcObj.ok === false)) {
        return {
          success: false,
          error:
            rpcError?.message ||
            rpcObj?.error ||
            '伺服器刪除帳號失敗，請確認網路連線後重試。',
        };
      }

      try {
        localStorage.removeItem(`chibimate_cloud_profile_mirror_${uid}`);
      } catch {
        // ignore
      }
      // P0-14 FIX: Clear global character pool IndexedDB on permanent account deletion
      try {
        if (typeof indexedDB !== 'undefined') {
          indexedDB.deleteDatabase('ChibiMateGlobalPoolDB');
        }
      } catch {
        // ignore
      }
    }

    // 4. 伺服器確認永久刪除成功後，徹底登出 Supabase Session 與 Android 原生 Google Sign-In
    await signOutSupabaseAccount();
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
