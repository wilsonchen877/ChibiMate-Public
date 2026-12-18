import { CharacterProfile, ChibiSpriteSheet, WallpaperConfig } from '../types/chibi';
import {
  notifyStorageWarningToast,
  STORAGE_QUOTA_WARNING_TOAST_TEXT,
} from '../utils/dateUtils';

const DB_NAME = 'chibimate_media_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'app_kv_store';

function isBase64DataUrl(val?: string | null): boolean {
  return typeof val === 'string' && val.startsWith('data:');
}

function stripBase64FromSprites(
  sprites?: ChibiSpriteSheet | null
): ChibiSpriteSheet | undefined {
  if (!sprites) return undefined;
  const idle = isBase64DataUrl(sprites.idle) ? '' : sprites.idle || '';
  const happy = isBase64DataUrl(sprites.happy) ? '' : sprites.happy || '';
  const angry = isBase64DataUrl(sprites.angry) ? '' : sprites.angry || '';
  const panic = isBase64DataUrl(sprites.panic) ? '' : sprites.panic || '';
  const dizzy = isBase64DataUrl(sprites.dizzy) ? '' : sprites.dizzy || '';
  const smug = isBase64DataUrl(sprites.smug) ? '' : sprites.smug || '';
  const confused = isBase64DataUrl(sprites.confused) ? '' : sprites.confused || '';
  const sad = isBase64DataUrl(sprites.sad) ? '' : sprites.sad || '';
  const shy = isBase64DataUrl(sprites.shy) ? '' : sprites.shy || '';
  const sleepy = isBase64DataUrl(sprites.sleepy) ? '' : sprites.sleepy || '';
  const peace = isBase64DataUrl(sprites.peace) ? '' : sprites.peace || '';
  const music = isBase64DataUrl(sprites.music) ? '' : sprites.music || '';
  const speechless = isBase64DataUrl(sprites.speechless) ? '' : sprites.speechless || '';
  const dismissive = isBase64DataUrl(sprites.dismissive) ? '' : sprites.dismissive || '';
  const grumpy = isBase64DataUrl(sprites.grumpy) ? '' : sprites.grumpy || '';
  const sigh = isBase64DataUrl(sprites.sigh) ? '' : sprites.sigh || '';
  const sweat = isBase64DataUrl(sprites.sweat) ? '' : sprites.sweat || '';
  const normal = isBase64DataUrl(sprites.normal) ? '' : sprites.normal || '';
  if (
    !idle &&
    !happy &&
    !angry &&
    !panic &&
    !dizzy &&
    !smug &&
    !confused &&
    !sad &&
    !shy &&
    !sleepy &&
    !peace &&
    !music &&
    !speechless &&
    !dismissive &&
    !grumpy &&
    !sigh &&
    !sweat &&
    !normal
  ) {
    return undefined;
  }
  return {
    idle,
    happy,
    angry,
    panic,
    ...(dizzy ? { dizzy } : {}),
    ...(smug ? { smug } : {}),
    ...(confused ? { confused } : {}),
    ...(sad ? { sad } : {}),
    ...(shy ? { shy } : {}),
    ...(sleepy ? { sleepy } : {}),
    ...(peace ? { peace } : {}),
    ...(music ? { music } : {}),
    ...(speechless ? { speechless } : {}),
    ...(dismissive ? { dismissive } : {}),
    ...(grumpy ? { grumpy } : {}),
    ...(sigh ? { sigh } : {}),
    ...(sweat ? { sweat } : {}),
    ...(normal ? { normal } : {}),
  };
}

/**
 * 剝除角色物件中的所有 Base64 圖片欄位（sprites / avatarDataUrl / originalImage / originalSpriteSheet / originalThumbUrl / undoStack），
 * 僅保留輕量 ID、名稱、好感度數值、稱呼與台詞設定，供 localStorage 輕量索引使用（體積 < 2KB）
 */
export function stripBase64FromCharacterForLocalStorage(
  char: CharacterProfile
): CharacterProfile {
  return {
    ...char,
    avatarDataUrl: isBase64DataUrl(char.avatarDataUrl)
      ? null
      : char.avatarDataUrl ?? null,
    spriteSheet: stripBase64FromSprites(char.spriteSheet) ?? null,
    originalImage: isBase64DataUrl(char.originalImage)
      ? null
      : char.originalImage ?? null,
    originalSpriteSheet: stripBase64FromSprites(char.originalSpriteSheet) ?? null,
    originalThumbUrl: isBase64DataUrl(char.originalThumbUrl)
      ? null
      : char.originalThumbUrl ?? null,
    undoStack: [],
  };
}

/**
 * 剝除桌布設定中的 Base64 圖片字串，供 localStorage 輕量索引使用
 */
export function stripBase64FromWallpaperForLocalStorage(
  wp: WallpaperConfig
): WallpaperConfig {
  return {
    ...wp,
    dataUrl: isBase64DataUrl(wp.dataUrl) ? undefined : wp.dataUrl,
  };
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function saveToIndexedDb<T>(key: string, value: T): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    const activeDb = db;
    await new Promise<void>((resolve, reject) => {
      const tx = activeDb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB tx error'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB tx aborted'));
      req.onerror = () => reject(req.error || new Error('IndexedDB put error'));
    });
  } catch (err) {
    console.warn(`[IndexedDB] Failed to save key "${key}":`, err);
    notifyStorageWarningToast(STORAGE_QUOTA_WARNING_TOAST_TEXT);
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

export async function loadFromIndexedDb<T>(key: string): Promise<T | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    const activeDb = db;
    const result = await new Promise<T | null>((resolve, reject) => {
      const tx = activeDb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
      tx.onerror = () => reject(tx.error || new Error('IndexedDB read tx error'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB read tx aborted'));
    });
    return result;
  } catch (err) {
    console.warn(`[IndexedDB] Failed to load key "${key}":`, err);
    return null;
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

export async function deleteFromIndexedDb(key: string): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDb();
    const activeDb = db;
    await new Promise<void>((resolve, reject) => {
      const tx = activeDb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB delete tx error'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB delete tx aborted'));
      req.onerror = () => reject(req.error || new Error('IndexedDB delete error'));
    });
  } catch (err) {
    console.warn(`[IndexedDB] Failed to delete key "${key}":`, err);
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

export const IDB_KEYS = {
  COLLECTION: 'chibimate_idb_collection_v1',
  CUSTOM_WALLPAPERS: 'chibimate_idb_custom_wallpapers_v1',
};

function resolveAccountScopeKey(
  baseType: 'collection' | 'custom_wallpapers',
  accountUid?: string
): string {
  const scope =
    accountUid && accountUid.trim() && accountUid !== 'guest-local'
      ? accountUid.trim()
      : 'guest';
  return `chibimate_save_${scope}_${baseType}_v2`;
}

export async function saveCollectionToIdb(
  collection: CharacterProfile[],
  accountUid?: string
): Promise<void> {
  const scopedKey = resolveAccountScopeKey('collection', accountUid);
  await saveToIndexedDb(scopedKey, collection);
}

export async function loadCollectionFromIdb(
  accountUid?: string
): Promise<CharacterProfile[] | null> {
  const scopedKey = resolveAccountScopeKey('collection', accountUid);
  const existing = await loadFromIndexedDb<CharacterProfile[]>(scopedKey);
  if (existing && Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  // 【N14 舊版存檔遷移】若為訪客狀態且新命名空間無資料，自動檢查並遷移舊版未分帳號的 IDB 角色收藏
  const isGuest =
    !accountUid || !accountUid.trim() || accountUid === 'guest-local';
  if (isGuest) {
    const legacy = await loadFromIndexedDb<CharacterProfile[]>(
      IDB_KEYS.COLLECTION
    );
    if (legacy && Array.isArray(legacy) && legacy.length > 0) {
      await saveToIndexedDb(scopedKey, legacy);
      await deleteFromIndexedDb(IDB_KEYS.COLLECTION);
      return legacy;
    }
  }
  return existing;
}

export async function saveCustomWallpapersToIdb(
  wallpapers: WallpaperConfig[],
  accountUid?: string
): Promise<void> {
  const scopedKey = resolveAccountScopeKey('custom_wallpapers', accountUid);
  await saveToIndexedDb(scopedKey, wallpapers);
}

export async function loadCustomWallpapersFromIdb(
  accountUid?: string
): Promise<WallpaperConfig[] | null> {
  const scopedKey = resolveAccountScopeKey('custom_wallpapers', accountUid);
  const existing = await loadFromIndexedDb<WallpaperConfig[]>(scopedKey);
  if (existing && Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  // 【N14 舊版存檔遷移】若為訪客狀態且新命名空間無資料，自動檢查並遷移舊版未分帳號的自訂桌布
  const isGuest =
    !accountUid || !accountUid.trim() || accountUid === 'guest-local';
  if (isGuest) {
    const legacy = await loadFromIndexedDb<WallpaperConfig[]>(
      IDB_KEYS.CUSTOM_WALLPAPERS
    );
    if (legacy && Array.isArray(legacy) && legacy.length > 0) {
      await saveToIndexedDb(scopedKey, legacy);
      await deleteFromIndexedDb(IDB_KEYS.CUSTOM_WALLPAPERS);
      return legacy;
    }
  }
  return existing;
}

export async function clearAccountDataFromIdb(
  accountUid?: string
): Promise<void> {
  const colKey = resolveAccountScopeKey('collection', accountUid);
  const wpKey = resolveAccountScopeKey('custom_wallpapers', accountUid);
  await Promise.all([
    deleteFromIndexedDb(colKey),
    deleteFromIndexedDb(wpKey),
    // 同時清除舊版未分帳號的全局殘留 Key，徹底杜絕跨帳號汙染
    deleteFromIndexedDb(IDB_KEYS.COLLECTION),
    deleteFromIndexedDb(IDB_KEYS.CUSTOM_WALLPAPERS),
  ]);
}
