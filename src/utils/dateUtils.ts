/**
 * 本地時區日期與工具函式（M1 + L4 + H3 + M3 + L2 + R4-10）
 * 全面使用本地時區 getFullYear / getMonth / getDate，避免台灣/亞洲時區下午 4 點提前換日問題。
 */

export const APP_VERSION = '5.0.1';

/**
 * ============================================================================
 * 🛡️ 防快轉／倒退手機系統時間作弊（Anti-Time-Travel Clock Calibration）
 * 記錄每次有效連線的伺服器校準時間 (`lastTrustedServerMs`) 與單調遞增硬體時間戳 (`elapsedRealtime` / `performance.now()`)
 * ============================================================================
 */
export const TRUSTED_CLOCK_STORAGE_KEY = 'chibimate_trusted_clock_v1';

interface TrustedClockSnapshot {
  lastTrustedServerMs: number;
  lastLocalWallMs: number;
  lastBootElapsedMs: number;
}

let sessionAnchorServerMs: number | null = null;
let sessionAnchorPerfMs = 0;

export function getNativeElapsedRealtimeMillis(): number {
  try {
    if (
      typeof window !== 'undefined' &&
      (
        window as unknown as {
          DesktopPetNative?: { getElapsedRealtimeMillis?: () => number };
        }
      ).DesktopPetNative?.getElapsedRealtimeMillis
    ) {
      const val = Number(
        (
          window as unknown as {
            DesktopPetNative: { getElapsedRealtimeMillis: () => number };
          }
        ).DesktopPetNative.getElapsedRealtimeMillis()
      );
      if (Number.isFinite(val) && val > 0) {
        return Math.floor(val);
      }
    }
  } catch {
    // ignore native bridge lookup error
  }
  return typeof performance !== 'undefined' ? Math.floor(performance.now()) : 0;
}

function loadTrustedClockSnapshot(): TrustedClockSnapshot {
  try {
    const raw = localStorage.getItem(TRUSTED_CLOCK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrustedClockSnapshot>;
      return {
        lastTrustedServerMs:
          typeof parsed.lastTrustedServerMs === 'number' &&
          Number.isFinite(parsed.lastTrustedServerMs)
            ? parsed.lastTrustedServerMs
            : 0,
        lastLocalWallMs:
          typeof parsed.lastLocalWallMs === 'number' &&
          Number.isFinite(parsed.lastLocalWallMs)
            ? parsed.lastLocalWallMs
            : 0,
        lastBootElapsedMs:
          typeof parsed.lastBootElapsedMs === 'number' &&
          Number.isFinite(parsed.lastBootElapsedMs)
            ? parsed.lastBootElapsedMs
            : 0,
      };
    }
  } catch {
    // ignore
  }
  return { lastTrustedServerMs: 0, lastLocalWallMs: 0, lastBootElapsedMs: 0 };
}

export function recordTrustedServerTimestamp(serverMs: number): number {
  if (!Number.isFinite(serverMs) || serverMs < 1700000000000) {
    return getTrustedNowMs();
  }
  const prev = loadTrustedClockSnapshot();
  const monotonicServerMs = Math.max(
    prev.lastTrustedServerMs,
    Math.floor(serverMs)
  );
  sessionAnchorServerMs = monotonicServerMs;
  sessionAnchorPerfMs =
    typeof performance !== 'undefined' ? performance.now() : 0;

  const nextSnap: TrustedClockSnapshot = {
    lastTrustedServerMs: monotonicServerMs,
    lastLocalWallMs: Date.now(),
    lastBootElapsedMs: getNativeElapsedRealtimeMillis(),
  };
  try {
    localStorage.setItem(TRUSTED_CLOCK_STORAGE_KEY, JSON.stringify(nextSnap));
  } catch {
    // ignore
  }
  return monotonicServerMs;
}

export function getTrustedNowMs(): number {
  if (sessionAnchorServerMs !== null && typeof performance !== 'undefined') {
    const perfDelta = Math.max(0, performance.now() - sessionAnchorPerfMs);
    return Math.floor(sessionAnchorServerMs + perfDelta);
  }
  const snap = loadTrustedClockSnapshot();
  const bootNow = getNativeElapsedRealtimeMillis();
  if (
    snap.lastTrustedServerMs > 0 &&
    snap.lastBootElapsedMs > 0 &&
    bootNow >= snap.lastBootElapsedMs
  ) {
    const hardwareDelta = bootNow - snap.lastBootElapsedMs;
    return Math.floor(snap.lastTrustedServerMs + hardwareDelta);
  }
  return Math.max(Date.now(), snap.lastTrustedServerMs || 0);
}

export function getTrustedUtcDateKey(ms: number = getTrustedNowMs()): string {
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSystemClockTampered(serverMs?: number | null): boolean {
  const wallNow = Date.now();
  const snap = loadTrustedClockSnapshot();

  if (typeof serverMs === 'number' && Number.isFinite(serverMs) && serverMs > 0) {
    recordTrustedServerTimestamp(serverMs);
    return Math.abs(wallNow - serverMs) > 15 * 60 * 1000;
  }

  // 1. 檢查是否將手機時間往回調（早於歷史已驗證伺服器時間或上次紀錄時間）
  if (
    snap.lastTrustedServerMs > 0 &&
    wallNow + 10 * 60 * 1000 < snap.lastTrustedServerMs
  ) {
    return true;
  }
  if (
    snap.lastLocalWallMs > 0 &&
    wallNow + 10 * 60 * 1000 < snap.lastLocalWallMs
  ) {
    return true;
  }

  // 2. 檢查離線狀態下是否手動快轉系統時間（比較系統時間增量與硬體單調時鐘增量）
  if (sessionAnchorServerMs !== null && typeof performance !== 'undefined') {
    const expectedNow =
      sessionAnchorServerMs + Math.max(0, performance.now() - sessionAnchorPerfMs);
    if (Math.abs(wallNow - expectedNow) > 15 * 60 * 1000) {
      return true;
    }
  }

  const bootNow = getNativeElapsedRealtimeMillis();
  if (
    snap.lastLocalWallMs > 0 &&
    snap.lastBootElapsedMs > 0 &&
    bootNow >= snap.lastBootElapsedMs
  ) {
    const wallDelta = wallNow - snap.lastLocalWallMs;
    const bootDelta = bootNow - snap.lastBootElapsedMs;
    if (Math.abs(wallDelta - bootDelta) > 15 * 60 * 1000) {
      return true;
    }
  }

  return false;
}

/**
 * 取得本地時區 `YYYY-MM-DD` 字串
 */
export function getLocalDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 取得本地時區 `YYYY-MM` 字串
 */
export function getLocalMonthKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * 判斷是否為舊版遺留的純數字時間戳字串（如 `"1796515200000"`），用於 `lastVipMonthlyGrantMonth` 讀取端相容
 */
export function isLegacyNumericVipGrantTimestamp(val: unknown): boolean {
  if (typeof val !== 'string' && typeof val !== 'number') return false;
  const trimmed = String(val).trim();
  return /^\d{10,16}$/.test(trimmed);
}

/**
 * 讀取端正規化 `lastVipMonthlyGrantMonth`：
 * - 標準本地 `YYYY-MM` 直接保留
 * - 舊版純數字時間字串相容保留（視為已紀錄、不觸發偽造剝除；非站長若誤帶 `4102444800000` 僅清空此欄，不剝除合法 VIP）
 */
export function normalizeReadVipGrantMonth(
  val: unknown,
  isWebmaster = false
): string {
  if (typeof val !== 'string' && typeof val !== 'number') return '';
  const trimmed = String(val).trim();
  if (!trimmed) return '';
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(trimmed)) {
    return trimmed;
  }
  if (isLegacyNumericVipGrantTimestamp(trimmed)) {
    if (!isWebmaster && trimmed === '4102444800000') {
      return '';
    }
    return trimmed;
  }
  return '';
}

/**
 * 檢查當月 VIP 月度召喚券是否已紀錄發放（相容 `YYYY-MM` 與舊版純數字時間字串）
 */
export function hasRecordedVipGrantForMonth(
  savedVal: unknown,
  currentMonthKey: string = getLocalMonthKey()
): boolean {
  if (typeof savedVal !== 'string') return false;
  const trimmed = savedVal.trim();
  if (!trimmed) return false;
  if (trimmed === currentMonthKey) return true;
  if (isLegacyNumericVipGrantTimestamp(trimmed)) return true;
  return false;
}

/**
 * 取得本地時區完整時間字串 `YYYY-MM-DDTHH:mm:ss+TZ`
 */
export function getLocalTimestampString(d: Date = new Date()): string {
  const datePart = getLocalDateKey(d);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const tzOffsetMin = -d.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(tzOffsetMin);
  const tzH = String(Math.floor(absMin / 60)).padStart(2, '0');
  const tzM = String(absMin % 60).padStart(2, '0');
  return `${datePart}T${hh}:${mm}:${ss}${sign}${tzH}:${tzM}`;
}

/**
 * 嚴格檢查 VIP 月卡是否在有效期限內（H3）
 * 必須同時滿足 `isVip === true` 且 `Date.now() < new Date(vipExpiresAt).getTime()`
 */
export function isVipActiveNow(
  isVip: boolean,
  vipExpiresAt: number | string | null | undefined
): boolean {
  if (!isVip || !vipExpiresAt) return false;
  const expMs =
    typeof vipExpiresAt === 'number'
      ? vipExpiresAt
      : new Date(vipExpiresAt).getTime();
  if (!Number.isFinite(expMs)) return false;
  return getTrustedNowMs() < expMs;
}

/**
 * 格式化 VIP 到期日為本地 `YYYY/MM/DD`（H3）
 */
export function formatVipExpiryDate(
  vipExpiresAt: number | string | null | undefined
): string {
  if (!vipExpiresAt) return '未開通';
  const expMs =
    typeof vipExpiresAt === 'number'
      ? vipExpiresAt
      : new Date(vipExpiresAt).getTime();
  if (!Number.isFinite(expMs)) return '未開通';
  const d = new Date(expMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

/**
 * 安全寫入 localStorage 並於容量超限時發出警告（M3）
 */
/**
 * 自動清理 localStorage 中殘留的大型圖片快取或超過配額的舊項目，確保輕量設定與數值永遠可正常寫入
 */
export const STORAGE_QUOTA_WARNING_TOAST_TEXT =
  '⚠️ 本地儲存空間受限，建議綁定 Google 帳號開啟雲端自動備份！';
export const STORAGE_SLIMMED_ONCE_TOAST_TEXT =
  '🧹 已自動整理本地快取空間，核心角色與存檔數值皆已完整保留！';

let hasShownStorageQuotaToastInSession = false;
let hasShownStorageSlimNoticeInSession = false;
let registeredStorageToastHandler: ((msg: string) => void) | null = null;

export function registerStorageToastListener(
  handler: ((msg: string) => void) | null
): void {
  registeredStorageToastHandler = handler;
}

function renderFallbackDomStorageToast(msg: string): void {
  if (typeof document === 'undefined') return;
  const mountToast = () => {
    if (!document.body) return;
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText =
      'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:9999;max-width:92vw;padding:10px 16px;border-radius:16px;background:rgba(15,23,42,0.96);border:1px solid rgba(251,191,36,0.65);color:#fef3c7;font-size:12px;font-weight:800;box-shadow:0 12px 32px rgba(0,0,0,0.6);text-align:center;pointer-events:none;';
    document.body.appendChild(el);
    window.setTimeout(() => {
      try {
        el.remove();
      } catch {
        // ignore
      }
    }, 5200);
  };
  if (document.body) {
    mountToast();
  } else {
    document.addEventListener('DOMContentLoaded', mountToast, { once: true });
  }
}

function slimCloudProfileMirrorJson(raw: string): string {
  const regexStripped = raw.replace(/"data:image\/[^"]+"/g, '""');
  try {
    const parsed = JSON.parse(regexStripped) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return regexStripped;
    }
    const stripDataStr = (v: unknown) =>
      typeof v === 'string' && v.startsWith('data:') ? '' : v;
    const stripSpritesObj = (sp: unknown) => {
      if (!sp || typeof sp !== 'object') return sp;
      const rec = sp as Record<string, unknown>;
      return {
        ...rec,
        idle: stripDataStr(rec.idle),
        happy: stripDataStr(rec.happy),
        angry: stripDataStr(rec.angry),
        panic: stripDataStr(rec.panic),
      };
    };
    if (Array.isArray(parsed.collection)) {
      parsed.collection = parsed.collection.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const ch = item as Record<string, unknown>;
        return {
          ...ch,
          avatarDataUrl: stripDataStr(ch.avatarDataUrl) || null,
          originalImage: stripDataStr(ch.originalImage) || null,
          originalThumbUrl: stripDataStr(ch.originalThumbUrl) || null,
          spriteSheet: stripSpritesObj(ch.spriteSheet),
          originalSpriteSheet: stripSpritesObj(ch.originalSpriteSheet),
          undoStack: [],
        };
      });
    }
    if (Array.isArray(parsed.customWallpapers)) {
      parsed.customWallpapers = parsed.customWallpapers.map((wp) => {
        if (!wp || typeof wp !== 'object') return wp;
        const w = wp as Record<string, unknown>;
        return {
          ...w,
          dataUrl:
            typeof w.dataUrl === 'string' && w.dataUrl.startsWith('data:')
              ? undefined
              : w.dataUrl,
        };
      });
    }
    if (parsed.currentWallpaper && typeof parsed.currentWallpaper === 'object') {
      const cw = parsed.currentWallpaper as Record<string, unknown>;
      parsed.currentWallpaper = {
        ...cw,
        dataUrl:
          typeof cw.dataUrl === 'string' && cw.dataUrl.startsWith('data:')
            ? undefined
            : cw.dataUrl,
      };
    }
    return JSON.stringify(parsed);
  } catch {
    return regexStripped;
  }
}

export function notifyStorageSlimmedOnce(): void {
  if (hasShownStorageSlimNoticeInSession) return;
  hasShownStorageSlimNoticeInSession = true;
  if (registeredStorageToastHandler) {
    registeredStorageToastHandler(STORAGE_SLIMMED_ONCE_TOAST_TEXT);
  } else {
    renderFallbackDomStorageToast(STORAGE_SLIMMED_ONCE_TOAST_TEXT);
  }
}

/**
 * 自動清理 localStorage 中殘留的大型圖片快取或超過配額的舊項目，確保輕量設定與數值永遠可正常寫入
 * - `chibimate_cloud_profile_mirror_*` 僅裁剪圖片欄位值，絕不整鍵刪除（不進入 `removeItem` 清單）
 * - 實際有刪除或裁剪項目時顯示一次性告知（同 session 節流）
 */
export function purgeOversizedLocalStorageEntries(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    const keysToSlim: Array<{ key: string; slimVal: string }> = [];

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;

      // mirror 鍵專屬分支：僅裁除圖片值、保留完整帳號鏡像鍵，絕不進入 removeItem 清單
      if (k.startsWith('chibimate_cloud_profile_mirror_')) {
        const rawMirror = localStorage.getItem(k);
        if (
          rawMirror &&
          (rawMirror.includes('data:image/') ||
            rawMirror.includes('"data:') ||
            rawMirror.length > 50000)
        ) {
          const slimmedMirror = slimCloudProfileMirrorJson(rawMirror);
          if (slimmedMirror !== rawMirror) {
            keysToSlim.push({ key: k, slimVal: slimmedMirror });
          }
        }
        continue;
      }

      if (
        k === 'chibimate_variant_pool_mirror_v1' ||
        k === 'chibimate_cloud_moderation_mirror_v1' ||
        k.includes('chibimate_collection_') ||
        k.includes('chibimate_custom_wps_')
      ) {
        keysToRemove.push(k);
        continue;
      }

      // 嚴禁清除 Supabase Auth Token、雲端帳號、對話紀錄、待驗證 Google Play 憑證與信任時鐘
      if (
        k.startsWith('sb-') ||
        k === 'chibimate_cloud_account_v1' ||
        k.startsWith('chibimate_chat_history_') ||
        k === 'chibimate_pending_play_receipts_v1' ||
        k === TRUSTED_CLOCK_STORAGE_KEY
      ) {
        continue;
      }

      const raw = localStorage.getItem(k);
      if (!raw) continue;

      if (raw.includes('data:image/') || raw.length > 50000) {
        const stripped = raw.replace(/"data:image\/[^"]+"/g, '""');
        if (stripped.length < raw.length && stripped.length < 50000) {
          keysToSlim.push({ key: k, slimVal: stripped });
        } else if (raw.includes('data:image/') || raw.length > 180000) {
          keysToRemove.push(k);
        }
      }
    }

    let mutatedCount = 0;
    for (const k of keysToRemove) {
      try {
        localStorage.removeItem(k);
        mutatedCount++;
      } catch {
        // ignore
      }
    }
    for (const item of keysToSlim) {
      try {
        localStorage.setItem(item.key, item.slimVal);
        mutatedCount++;
      } catch {
        // ignore
      }
    }

    if (mutatedCount > 0) {
      notifyStorageSlimmedOnce();
    }
  } catch {
    // ignore
  }
}

export function notifyStorageWarningToast(
  msg: string = STORAGE_QUOTA_WARNING_TOAST_TEXT
): void {
  if (hasShownStorageQuotaToastInSession) return;
  hasShownStorageQuotaToastInSession = true;
  const text = msg || STORAGE_QUOTA_WARNING_TOAST_TEXT;
  if (registeredStorageToastHandler) {
    registeredStorageToastHandler(text);
  } else {
    renderFallbackDomStorageToast(text);
  }
}

export function safeLocalStorageSetItem(
  key: string,
  value: string,
  onQuotaWarning?: (msg: string) => void
): boolean {
  try {
    const safeVal = value.includes('data:image/')
      ? value.replace(/"data:image\/[^"]+"/g, '""')
      : value;
    localStorage.setItem(key, safeVal);
    return true;
  } catch (err) {
    console.warn(
      `[Storage] localStorage.setItem quota reached for key "${key}", auto-slimming bloated keys...`,
      err
    );
    try {
      purgeOversizedLocalStorageEntries();
      const safeVal = value.includes('data:image/')
        ? value.replace(/"data:image\/[^"]+"/g, '""')
        : value;
      localStorage.setItem(key, safeVal);
      return true;
    } catch {
      const warnMsg = STORAGE_QUOTA_WARNING_TOAST_TEXT;
      if (onQuotaWarning) {
        onQuotaWarning(warnMsg);
      } else {
        notifyStorageWarningToast(warnMsg);
      }
      return false;
    }
  }
}

/**
 * 隨機台詞不連號抽取器（L2）
 * 記錄各分類上次抽中的索引，當陣列長度 > 1 時保證不連續抽中同一句
 */
const lastPickedIndexMap = new Map<string, number>();

export function pickNonRepeatingLine(
  lines: string[],
  bucketKey = 'default'
): string {
  if (!Array.isArray(lines) || lines.length === 0) return '';
  if (lines.length === 1) return lines[0];

  const prevIdx = lastPickedIndexMap.get(bucketKey);
  let idx = Math.floor(Math.random() * lines.length);
  if (prevIdx !== undefined && idx === prevIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (lines.length - 1))) % lines.length;
  }
  lastPickedIndexMap.set(bucketKey, idx);
  return lines[idx];
}

/**
 * 🛡️ 超大圖片 OOM 防閃退與高畫質保留壓縮保護：
 * 將任意上傳圖片或立繪長邊保留至少 `1024px`（若原圖小於 `maxEdge` 則保持原尺寸絕不硬拉大模糊化），
 * 並開啟 Canvas 高品質平滑 (`imageSmoothingQuality = 'high'`) 與 `>= 0.92` 高畫質輸出！
 */
export function downscaleImageDataUrlMaxEdge(
  dataUrl: string,
  maxEdge = 1024,
  outputMime: 'image/png' | 'image/webp' | 'image/jpeg' = 'image/png',
  quality = 0.92
): Promise<string> {
  if (!dataUrl || typeof document === 'undefined') {
    return Promise.resolve(dataUrl);
  }
  const safeCap = Math.max(1024, Math.min(2048, Math.floor(maxEdge)));
  const safeQuality = Math.max(0.9, Math.min(1, quality));
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const origW = Math.max(1, img.naturalWidth || img.width || 1);
        const origH = Math.max(1, img.naturalHeight || img.height || 1);
        // 若原圖長邊本來就 <= safeCap (1024px)，直接保留原圖不重新縮放、絕不硬拉大模糊化
        if (
          origW <= safeCap &&
          origH <= safeCap &&
          dataUrl.startsWith('data:image/') &&
          dataUrl.length < 2_800_000
        ) {
          resolve(dataUrl);
          return;
        }
        // scale 永遠 <= 1：僅在原圖大於 safeCap 時等比例縮至 safeCap，小圖維持 1:1 原尺寸
        const scale = Math.min(1, safeCap / Math.max(origW, origH));
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(
          outputMime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL(outputMime, safeQuality)
        );
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
