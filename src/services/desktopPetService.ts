import { AmbientSoundMode, CharacterProfile } from '../types/chibi';
import { loadImageCrossOriginSafe } from '../utils/backgroundRemoval';
import {
  LUNA_DEFAULT_SPRITES,
  MIO_DEFAULT_SPRITES,
  MOMO_DEFAULT_SPRITES,
  OBO_OWL_CHARACTER_ID,
  OBO_OWL_DEFAULT_SPRITES,
  OBO_OWL_VOICE_PACK,
} from './characterCachePoolService';
import { getOboLocalizedMeta, isDefaultOboName } from './oboOwlContent';
import {
  getCurrentLanguage,
  getLocalizedLunaProfile,
  getLocalizedMioProfile,
  getLocalizedMomoProfile,
  getLocalizedWallpaperFocusCopy,
  isDefaultLunaName,
  isDefaultMioName,
  isDefaultMomoName,
  isDefaultUserTitle,
  tr,
} from '../i18n';

export type LiveWallpaperTheme = 'starry' | 'campfire';

export interface DesktopPetSettings {
  wallpaperTheme: LiveWallpaperTheme;
  wallpaperScale: number; // 0.6 ~ 1.35 (60% ~ 135%)
  overlayScale: number; // 0.6 ~ 1.2 (60% ~ 120%)
  overlayEnabled: boolean;
}

interface DesktopPetNativeBridge {
  syncCharacterAssets: (
    configJson: string,
    idleBase64: string,
    happyBase64: string,
    angryBase64: string,
    panicBase64: string
  ) => boolean;
  updateDesktopSettings: (
    wallpaperTheme: string,
    wallpaperScale: number,
    overlayScale: number
  ) => boolean;
  syncFocusModeState?: (focusJson: string) => boolean;
  ensureNotificationPermission?: () => boolean;
  consumePendingDistractionPauseSec?: () => number;
  scheduleFocusNotification?: (
    endTimeMillis: number,
    title: string,
    body: string
  ) => boolean;
  cancelFocusNotification?: () => boolean;
  vibrateFocusComplete?: () => boolean;
  applyLiveWallpaper: () => boolean;
  canDrawOverlays: () => boolean;
  requestOverlayPermission: () => void;
  startFloatingPet: () => 'STARTED' | 'NEEDS_PERMISSION' | 'ERROR' | string;
  stopFloatingPet: () => boolean;
  isFloatingPetRunning: () => boolean;
  signInWithGoogle?: (serverClientId: string) => boolean;
  signOutGoogle?: (serverClientId: string) => boolean;
  openCustomTab?: (url: string) => boolean;
  setAdMobSsvUserId?: (userId: string) => boolean;
  prepareRewardVideoAd?: (adUnitId: string) => boolean;
  showRewardedAd?: (adUnitId: string, placementTag: string) => boolean;
  showRewardedAdWithNonce?: (
    adUnitId: string,
    placementTag: string,
    clientNonce: string
  ) => boolean;
  prepareInterstitial?: (adUnitId: string) => boolean;
  showInterstitial?: (adUnitId: string, placementTag: string) => boolean;
  prepareRewardedInterstitialAd?: (adUnitId: string) => boolean;
  showRewardedInterstitialAd?: (adUnitId: string, placementTag: string) => boolean;
  cancelPendingAdShow?: (channel: string) => boolean;
  showBannerAd?: (
    adUnitId: string,
    position: string,
    size: string
  ) => boolean;
  hideBannerAd?: () => boolean;
  resumeBannerAd?: (adUnitId: string) => boolean;
  removeBannerAd?: () => boolean;
  purchaseProduct?: (productId: string, productType: 'inapp' | 'subs' | string) => boolean;
  purchaseProductForAccount?: (
    productId: string,
    productType: 'inapp' | 'subs' | string,
    obfuscatedAccountId: string
  ) => boolean;
  finishVerifiedPurchase?: (productType: 'inapp' | 'subs' | string, purchaseToken: string) => boolean;
  restorePurchases?: () => boolean;
  queryProductPrices?: () => boolean;
  setVipExpiryMillis?: (expiryMillis: number) => boolean;
  getBillingDiagnosticsJson?: () => string;
  isNetworkConnected?: () => boolean;
  getElapsedRealtimeMillis?: () => number;
  getCachedServerTimeMillis?: () => number;
  requestServerTimeSync?: (callbackId: string) => boolean;
  showToast?: (message: string) => void;
  minimizeToHomeScreen?: () => boolean;
  exitApp?: () => void;
}

declare global {
  interface Window {
    DesktopPetNative?: DesktopPetNativeBridge;
    __chibimateHandleBackButton?: () => void;
    __chibimateHandleDeepLink?: (url: string) => void;
  }
}

const STORAGE_KEY_DESKTOP_SETTINGS = 'chibimate_desktop_pet_settings_v1';
let activeDesktopSettingsUid = 'guest';

export function setActiveDesktopPetSettingsScope(uid?: string | null): void {
  const clean = (uid || '').trim();
  activeDesktopSettingsUid =
    clean && clean !== 'guest-local' ? clean : 'guest';
}

function getScopedDesktopSettingsKey(uid?: string | null): string {
  const clean = (uid ?? activeDesktopSettingsUid ?? '').trim();
  const scope = clean && clean !== 'guest-local' ? clean : 'guest';
  return `${STORAGE_KEY_DESKTOP_SETTINGS}_${scope}`;
}

export function isAndroidNativeBridgeAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.DesktopPetNative);
}

export function loadDesktopPetSettings(uid?: string | null): DesktopPetSettings {
  try {
    const scopedKey = getScopedDesktopSettingsKey(uid);
    const raw =
      localStorage.getItem(scopedKey) ||
      (scopedKey.endsWith('_guest')
        ? localStorage.getItem(STORAGE_KEY_DESKTOP_SETTINGS)
        : null);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DesktopPetSettings>;
      return {
        wallpaperTheme:
          parsed.wallpaperTheme === 'campfire' ? 'campfire' : 'starry',
        wallpaperScale:
          typeof parsed.wallpaperScale === 'number' &&
          parsed.wallpaperScale >= 0.6 &&
          parsed.wallpaperScale <= 2.2
            ? parsed.wallpaperScale
            : 1.0,
        overlayScale:
          typeof parsed.overlayScale === 'number' &&
          parsed.overlayScale >= 0.6 &&
          parsed.overlayScale <= 2.0
            ? parsed.overlayScale
            : 0.9,
        overlayEnabled: Boolean(parsed.overlayEnabled),
      };
    }
  } catch {
    // ignore
  }
  return {
    wallpaperTheme: 'starry',
    wallpaperScale: 1.0,
    overlayScale: 0.9,
    overlayEnabled: false,
  };
}

export function saveDesktopPetSettings(
  settings: DesktopPetSettings,
  uid?: string | null
): void {
  try {
    localStorage.setItem(
      getScopedDesktopSettingsKey(uid),
      JSON.stringify(settings)
    );
  } catch {
    // ignore
  }
  if (window.DesktopPetNative) {
    try {
      window.DesktopPetNative.updateDesktopSettings(
        settings.wallpaperTheme,
        settings.wallpaperScale,
        settings.overlayScale
      );
    } catch {
      // ignore
    }
  }
}

export function syncVipExpiryToDesktopNative(
  vipExpiresAt: number | null | undefined,
  isAdmin = false
): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.setVipExpiryMillis === 'function'
    ) {
      const val = isAdmin
        ? Number.MAX_SAFE_INTEGER
        : typeof vipExpiresAt === 'number' && Number.isFinite(vipExpiresAt) && vipExpiresAt > 0
        ? Math.floor(vipExpiresAt)
        : 0;
      window.DesktopPetNative.setVipExpiryMillis(val);
    }
  } catch {
    // ignore
  }
}

/**
 * 登出或切換帳號時重設原生動態桌布／懸浮桌寵為預設水月澪，避免前帳號的付費角色或私人照片殘留在系統桌面！
 */
export async function resetDesktopPetToDefaultOnLogout(): Promise<void> {
  try {
    syncVipExpiryToDesktopNative(0, false);
    cancelNativeFocusNotification();
    if (typeof window !== 'undefined' && window.DesktopPetNative) {
      try {
        window.DesktopPetNative.stopFloatingPet?.();
      } catch {
        // ignore
      }
    }
    const lang = getCurrentLanguage();
    const mio = getLocalizedMioProfile(lang);
    const defaultProfile: CharacterProfile = {
      id: 'oc-mio',
      name: mio.name,
      sourceWork: mio.sourceWork,
      personality: 'gentle',
      personalityTag: mio.personalityTag,
      customPersonality: mio.customPersonality,
      defaultUserTitle: mio.defaultUserTitle,
      userTitle: mio.defaultUserTitle,
      avatarDataUrl: '/assets/mio/avatar.jpg',
      hairColor: '#8ecae6',
      outfitColor: '#7aa2bd',
      eyeColor: '#c96a6a',
      affectionExp: 0,
      affectionLevel: 1,
      voicePack: mio.voicePack,
      voicePackLang: lang,
      spriteSheet: { ...MIO_DEFAULT_SPRITES },
      createdAt: 0,
    };
    await syncCharacterToDesktopNative(defaultProfile, {
      wallpaperTheme: 'starry',
      wallpaperScale: 1.0,
      overlayScale: 0.9,
      overlayEnabled: false,
    });
  } catch {
    // ignore reset errors
  }
}

/**
 * 將任意圖片 DataURL / URL 轉為標準透明 PNG Base64，並強制將邊長壓縮限制於 `<= 1024px`（預設 512px），
 * 確保 Android 原生 `WallpaperService` 與 `FloatingPetService` 100% 穩定讀取且絕不因超大圖發生 OOM 閃退！
 */
async function normalizeImageToPngBase64(
  src: string,
  targetSize = 768
): Promise<string> {
  if (!src) return '';
  const safeCap = Math.max(256, Math.min(1024, Math.floor(targetSize)));
  try {
    // 使用 CORS 安全的 fetch -> Blob -> ObjectURL 載入，避免 Chromium 非 CORS 快取毒化造成遠端立繪同步懸浮寵/動態桌布失敗
    const img = await loadImageCrossOriginSafe(src);
    const origW = Math.max(1, img.naturalWidth || img.width || 1);
    const origH = Math.max(1, img.naturalHeight || img.height || 1);
    const canvas = document.createElement('canvas');
    canvas.width = safeCap;
    canvas.height = safeCap;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return src.startsWith('data:') && src.length <= 1_200_000 ? src : '';
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // 僅在超過 safeCap 時等比縮小，若原圖較小則維持原尺寸（scale <= 1），避免放大模糊
    const scale = Math.min(1, safeCap / origW, safeCap / origH);
    const w = Math.max(1, Math.round(origW * scale));
    const h = Math.max(1, Math.round(origH * scale));
    const x = Math.round((safeCap - w) / 2);
    const y = Math.round(safeCap - h);
    ctx.clearRect(0, 0, safeCap, safeCap);
    ctx.drawImage(img, x, y, w, h);
    return canvas.toDataURL('image/png');
  } catch {
    return src.startsWith('data:') && src.length <= 1_200_000 ? src : '';
  }
}

/**
 * 將角色的完整 4 張去背姿勢圖（idle / happy / angry / panic，缺圖自動 fallback 至 idle）
 * 與對應當前 12 國語系的互動台詞同步至 Android 原生儲存空間，並即時廣播刷新動態桌布與懸浮寵！
 */
export async function syncCharacterToDesktopNative(
  profile: CharacterProfile,
  settings?: DesktopPetSettings
): Promise<boolean> {
  const currentSettings = settings || loadDesktopPetSettings();
  const lang = getCurrentLanguage();
  const mioLocalized = getLocalizedMioProfile(lang);
  const momoLocalized = getLocalizedMomoProfile(lang);
  const lunaLocalized = getLocalizedLunaProfile(lang);
  const isMio =
    profile.id === 'oc-mio' || isDefaultMioName(profile.name || '');
  const isMomo =
    !isMio &&
    (profile.id === 'oc-momo' || isDefaultMomoName(profile.name || ''));
  const isLuna =
    !isMio &&
    !isMomo &&
    (profile.id === 'oc-luna' || isDefaultLunaName(profile.name || ''));
  const isObo =
    !isMio &&
    !isMomo &&
    !isLuna &&
    (profile.id === OBO_OWL_CHARACTER_ID || isDefaultOboName(profile.name || ''));
  const oboMeta = getOboLocalizedMeta(lang);
  const officialLocalized = isMomo
    ? momoLocalized
    : isLuna
    ? lunaLocalized
    : mioLocalized;

  const rawTitle =
    profile.userTitle?.trim() || profile.defaultUserTitle?.trim() || '';
  const localizedUserTitle =
    !rawTitle || isDefaultUserTitle(rawTitle)
      ? isObo
        ? oboMeta.defaultUserTitle
        : officialLocalized.defaultUserTitle
      : tr(rawTitle);

  const localizedCharName = isMio
    ? mioLocalized.name
    : isMomo
    ? momoLocalized.name
    : isLuna
    ? lunaLocalized.name
    : isObo
    ? oboMeta.name
    : tr(profile.name || mioLocalized.name);

  const wpFocusCopy = getLocalizedWallpaperFocusCopy(lang, localizedUserTitle);
  const vp = isMio
    ? mioLocalized.voicePack
    : isMomo
    ? momoLocalized.voicePack
    : isLuna
    ? lunaLocalized.voicePack
    : isObo
    ? profile.voicePack || OBO_OWL_VOICE_PACK
    : profile.voicePack;

  const localizeLines = (
    arr: string[] | undefined,
    fallbackArr: string[]
  ): string[] => {
    if (Array.isArray(arr) && arr.length > 0) {
      const mapped = arr
        .map((line) => tr(String(line || '').trim()))
        .filter((s) => s.length > 0);
      if (mapped.length > 0) return mapped;
    }
    return fallbackArr;
  };

  const idleLines = localizeLines(vp?.idle, wpFocusCopy.fallbackIdleLines);
  const happyLines = localizeLines(vp?.pet, wpFocusCopy.fallbackHappyLines);
  const angryLines = localizeLines(vp?.poke, wpFocusCopy.fallbackAngryLines);
  const panicLines = localizeLines(vp?.drag, wpFocusCopy.fallbackPanicLines);

  const configPayload = {
    characterId: profile.id,
    characterName: localizedCharName,
    userTitle: localizedUserTitle,
    language: lang,
    wallpaperTheme: currentSettings.wallpaperTheme,
    wallpaperScale: currentSettings.wallpaperScale,
    overlayScale: currentSettings.overlayScale,
    backToAppLabel: tr('🏠 回主程式'),
    hidePetLabel: tr('✖ 收起'),
    greetingBubble:
      lang === 'zh-TW' || lang === 'zh-CN'
        ? tr(`🐾 ${localizedCharName}來陪${localizedUserTitle}囉！`)
        : `🐾 ${localizedCharName} · ${tr('隨時陪伴你！')}`,
    focusPausedBubble: tr('💢 倒數已暫停！不要分心玩手機喔！'),
    fallbackBubble: tr('嘿嘿～一直陪著你喔！✨'),
    fgNotifChannelName: tr('ChibiMate 跨 App 桌面懸浮寵'),
    fgNotifTitle: tr('ChibiMate 跨 App 懸浮桌寵隨行中'),
    fgNotifBody: tr('點擊返回主程式，或點擊右側按鈕收起'),
    fgNotifStopAction: tr('❌ 關閉隨行與伴讀'),
    idleLines,
    happyLines,
    angryLines,
    panicLines,
  };

  let idleB64 = '';
  let happyB64 = '';
  let angryB64 = '';
  let panicB64 = '';

  const defaultSprites = isMomo
    ? MOMO_DEFAULT_SPRITES
    : isLuna
    ? LUNA_DEFAULT_SPRITES
    : isObo
    ? OBO_OWL_DEFAULT_SPRITES
    : MIO_DEFAULT_SPRITES;
  const baseIdleSrc =
    profile.spriteSheet?.idle ||
    profile.spriteSheet?.normal ||
    profile.avatarDataUrl ||
    defaultSprites.idle;

  if (profile.spriteSheet && (profile.spriteSheet.idle || profile.spriteSheet.normal)) {
    const rawHappy = profile.spriteSheet.happy || '';
    const rawAngry = profile.spriteSheet.angry || '';
    const rawPanic = profile.spriteSheet.panic || '';
    const isSinglePoseOnly =
      Boolean(profile.isDirectOriginal) ||
      ((!rawHappy || rawHappy === baseIdleSrc) &&
        (!rawAngry || rawAngry === baseIdleSrc) &&
        (!rawPanic || rawPanic === baseIdleSrc));

    if (isSinglePoseOnly) {
      // 原圖直出或單圖角色：僅轉換壓縮 1 張 idle 圖，差分留空交由 Android 原生安全 fallback 至 idle，節省 75% 記憶體！
      idleB64 = await normalizeImageToPngBase64(baseIdleSrc, 512);
      happyB64 = '';
      angryB64 = '';
      panicB64 = '';
    } else {
      [idleB64, happyB64, angryB64, panicB64] = await Promise.all([
        normalizeImageToPngBase64(baseIdleSrc, 512),
        rawHappy && rawHappy !== baseIdleSrc
          ? normalizeImageToPngBase64(rawHappy, 512)
          : Promise.resolve(''),
        rawAngry && rawAngry !== baseIdleSrc
          ? normalizeImageToPngBase64(rawAngry, 512)
          : Promise.resolve(''),
        rawPanic && rawPanic !== baseIdleSrc
          ? normalizeImageToPngBase64(rawPanic, 512)
          : Promise.resolve(''),
      ]);
    }
  } else if (profile.avatarDataUrl) {
    idleB64 = await normalizeImageToPngBase64(profile.avatarDataUrl, 512);
    happyB64 = '';
    angryB64 = '';
    panicB64 = '';
  } else {
    [idleB64, happyB64, angryB64, panicB64] = await Promise.all([
      normalizeImageToPngBase64(defaultSprites.idle, 512),
      normalizeImageToPngBase64(defaultSprites.happy, 512),
      normalizeImageToPngBase64(defaultSprites.angry, 512),
      normalizeImageToPngBase64(defaultSprites.panic, 512),
    ]);
  }

  if (window.DesktopPetNative) {
    try {
      return window.DesktopPetNative.syncCharacterAssets(
        JSON.stringify(configPayload),
        idleB64,
        happyB64,
        angryB64,
        panicB64
      );
    } catch {
      return false;
    }
  }
  return true;
}

export interface DesktopFocusSyncParams {
  isFocusModeActive: boolean;
  isFocusPaused?: boolean;
  focusEndTimeMillis: number;
  focusPausedRemainingSec: number;
  ambientMode: AmbientSoundMode | 'fire' | 'none';
  character?: CharacterProfile;
}

/**
 * 🍅 番茄鐘伴讀即時橋接（Web ➔ Android Native SharedPreferences + ACTION_CHIBI_STATE_CHANGED Broadcast）
 * 當使用者在 App 內啟動、暫停、重置或完成番茄鐘伴讀時，0 延遲同步至動態桌布與桌面懸浮寵！
 */
export function syncFocusModeToDesktopNative(
  params: DesktopFocusSyncParams
): boolean {
  const lang = getCurrentLanguage();
  const mioLocalized = getLocalizedMioProfile(lang);
  const momoLocalized = getLocalizedMomoProfile(lang);
  const lunaLocalized = getLocalizedLunaProfile(lang);
  const profile = params.character;
  const isMio =
    !profile ||
    profile.id === 'oc-mio' ||
    isDefaultMioName(profile.name || '');
  const isMomo =
    !isMio &&
    Boolean(profile) &&
    (profile!.id === 'oc-momo' || isDefaultMomoName(profile!.name || ''));
  const isLuna =
    !isMio &&
    !isMomo &&
    Boolean(profile) &&
    (profile!.id === 'oc-luna' || isDefaultLunaName(profile!.name || ''));
  const isObo =
    !isMio &&
    !isMomo &&
    !isLuna &&
    Boolean(profile) &&
    (profile!.id === OBO_OWL_CHARACTER_ID || isDefaultOboName(profile!.name || ''));
  const localizedCharName = isMomo
    ? momoLocalized.name
    : isLuna
    ? lunaLocalized.name
    : isObo
    ? getOboLocalizedMeta(lang).name
    : isMio
    ? mioLocalized.name
    : tr(profile?.name || mioLocalized.name);

  const rawTitle =
    profile?.userTitle?.trim() || profile?.defaultUserTitle?.trim() || '';
  const localizedUserTitle =
    !rawTitle || isDefaultUserTitle(rawTitle)
      ? isObo
        ? getOboLocalizedMeta(lang).defaultUserTitle
        : isMomo
        ? momoLocalized.defaultUserTitle
        : isLuna
        ? lunaLocalized.defaultUserTitle
        : mioLocalized.defaultUserTitle
      : tr(rawTitle);

  const wpFocusCopy = getLocalizedWallpaperFocusCopy(lang, localizedUserTitle);

  const nativeAmbient: 'rain' | 'fire' | 'none' =
    params.ambientMode === 'rain'
      ? 'rain'
      : params.ambientMode === 'campfire' || params.ambientMode === 'fire'
      ? 'fire'
      : 'none';

  const charStudyTapLines = Array.isArray(params.character?.voicePack?.studyTap)
    ? params.character!.voicePack!.studyTap!
        .map((line) => tr(String(line || '').trim()))
        .filter((s) => s.length > 0)
    : [];

  // 合併當前 12 國語言專屬防分心督促台詞與角色伴讀戳戳台詞
  const mergedScoldLines = Array.from(
    new Set([...wpFocusCopy.focusScoldLines, ...charStudyTapLines])
  );

  const payload = {
    isFocusModeActive: Boolean(params.isFocusModeActive),
    isFocusPaused: Boolean(params.isFocusPaused),
    focusEndTimeMillis: Math.max(0, Math.floor(params.focusEndTimeMillis || 0)),
    focusPausedRemainingSec: Math.max(
      0,
      Math.floor(params.focusPausedRemainingSec || 0)
    ),
    ambientMode: nativeAmbient,
    focusLabel: wpFocusCopy.focusLabel,
    focusPausedLabel: wpFocusCopy.focusPausedLabel,
    focusCompleteLine: wpFocusCopy.focusCompleteLine,
    pauseNotifTitle: wpFocusCopy.pauseNotifTitle,
    pauseNotifBody: wpFocusCopy.pauseNotifBody.replace('{name}', localizedCharName),
    pauseNotifAction: wpFocusCopy.pauseNotifAction,
    focusScoldLines: mergedScoldLines,
  };

  if (
    typeof window !== 'undefined' &&
    window.DesktopPetNative &&
    typeof window.DesktopPetNative.syncFocusModeState === 'function'
  ) {
    try {
      return window.DesktopPetNative.syncFocusModeState(JSON.stringify(payload));
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * 免費功能：一鍵同步角色並喚起 Android 系統動態桌布選擇器
 */
export async function applyCharacterLiveWallpaper(
  profile: CharacterProfile,
  settings: DesktopPetSettings
): Promise<{ ok: boolean; isNative: boolean }> {
  saveDesktopPetSettings(settings);
  await syncCharacterToDesktopNative(profile, settings);

  if (window.DesktopPetNative) {
    const ok = window.DesktopPetNative.applyLiveWallpaper();
    return { ok, isNative: true };
  }
  return { ok: true, isNative: false };
}

/**
 * 查詢是否已取得 Android「顯示在其他應用程式上層」權限
 */
export function checkAndroidOverlayPermission(): boolean {
  if (window.DesktopPetNative) {
    try {
      return window.DesktopPetNative.canDrawOverlays();
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * 開啟 Android「顯示在其他應用程式上層」系統設定頁
 */
export function openAndroidOverlayPermissionSettings(): void {
  if (window.DesktopPetNative) {
    try {
      window.DesktopPetNative.requestOverlayPermission();
    } catch {
      // ignore
    }
  }
}

/**
 * 查詢跨 App 桌面懸浮寵是否正在執行中
 */
export function isFloatingOverlayPetActive(): boolean {
  if (window.DesktopPetNative) {
    try {
      return window.DesktopPetNative.isFloatingPetRunning();
    } catch {
      return false;
    }
  }
  return loadDesktopPetSettings().overlayEnabled;
}

/**
 * 👑 VIP 專屬：啟動或關閉跨 App 桌面懸浮隨行桌寵
 */
export async function toggleFloatingOverlayPet(
  enable: boolean,
  profile: CharacterProfile,
  settings: DesktopPetSettings
): Promise<'STARTED' | 'STOPPED' | 'NEEDS_PERMISSION' | 'WEB_SIMULATED'> {
  if (!enable) {
    const next = { ...settings, overlayEnabled: false };
    saveDesktopPetSettings(next);
    if (window.DesktopPetNative) {
      window.DesktopPetNative.stopFloatingPet();
    }
    return 'STOPPED';
  }

  await syncCharacterToDesktopNative(profile, settings);
  if (window.DesktopPetNative) {
    const result = window.DesktopPetNative.startFloatingPet();
    if (result === 'NEEDS_PERMISSION') {
      return 'NEEDS_PERMISSION';
    }
    const next = { ...settings, overlayEnabled: true };
    saveDesktopPetSettings(next);
    return 'STARTED';
  }

  const next = { ...settings, overlayEnabled: true };
  saveDesktopPetSettings(next);
  return 'WEB_SIMULATED';
}

/**
 * 一鍵退回手機桌面查看跨 App 懸浮桌寵（呼叫 Android 原生 moveTaskToBack(true) 並立即將懸浮窗設為 View.VISIBLE）
 */
export function minimizeAppToDesktopForOverlayPet(): boolean {
  if (window.DesktopPetNative) {
    try {
      if (typeof window.DesktopPetNative.minimizeToHomeScreen === 'function') {
        return window.DesktopPetNative.minimizeToHomeScreen();
      }
      if (typeof window.DesktopPetNative.exitApp === 'function') {
        window.DesktopPetNative.exitApp();
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * 🍅 提前申請系統通知權限（Android 13+ POST_NOTIFICATIONS 或 Web Notification）
 */
export function ensureNativeNotificationPermission(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.ensureNotificationPermission === 'function'
    ) {
      window.DesktopPetNative.ensureNotificationPermission();
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function consumeNativePendingDistractionPauseSec(): number {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.consumePendingDistractionPauseSec ===
        'function'
    ) {
      return window.DesktopPetNative.consumePendingDistractionPauseSec();
    }
  } catch {
    // ignore
  }
  return -1;
}

/**
 * 🍅 預約番茄鐘鎖屏／背景完成通知與原生震動
 */
export function scheduleNativeFocusNotification(
  endTimeMillis: number,
  title: string,
  body: string
): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.scheduleFocusNotification === 'function'
    ) {
      window.DesktopPetNative.scheduleFocusNotification(
        Math.round(endTimeMillis),
        title,
        body
      );
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function cancelNativeFocusNotification(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.cancelFocusNotification === 'function'
    ) {
      window.DesktopPetNative.cancelFocusNotification();
    }
  } catch {
    // ignore
  }
}

export function triggerNativeFocusCompleteFeedback(
  title?: string,
  body?: string,
  showWebNotifIfHidden = false
): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.vibrateFocusComplete === 'function'
    ) {
      window.DesktopPetNative.vibrateFocusComplete();
    } else {
      navigator.vibrate?.([140, 80, 200, 80, 280]);
    }
  } catch {
    // ignore
  }

  try {
    if (
      showWebNotifIfHidden &&
      typeof window !== 'undefined' &&
      !window.DesktopPetNative &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      title
    ) {
      new Notification(title, { body: body || '' });
    }
  } catch {
    // ignore
  }
}
