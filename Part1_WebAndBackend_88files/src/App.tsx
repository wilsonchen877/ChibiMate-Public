import React, {
  Suspense,
  lazy,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import {
  useI18n,
  tr,
  getCurrentLanguage,
  SUPPORTED_LANGUAGES,
  getLocalizedLunaProfile,
  getLocalizedMioProfile,
  getLocalizedMomoProfile,
  isDefaultLunaName,
  isDefaultMioName,
  isDefaultMomoName,
  isDefaultUserTitle,
  getLocalizedNicknamePresets,
  getLocalizedPersonalityPresets,
  getLocalizedFeaturePresets,
  getLocalizedShakeDizzyLines,
  getLocalizedStudyShakeScoldLines,
  getLocalizedBannerBoostCopy,
  getLocalizedStoreComplianceCopy,
  getLocalizedExperiencePolishCopy,
  getLocalizedSecurityGuardCopy,
  getLocalizedWallpaperFocusCopy,
} from './i18n';
import {
  Send,
  X,
  Upload,
  Sparkles,
  Check,
  Trash2,
  Loader2,
  Plus,
  Crown,
  RefreshCw,
  LayoutGrid,
  Scissors,
  Timer,
  Smartphone,
  Image as ImageIcon,
  Settings,
  ChevronRight,
  Users,
  ArrowLeft,
} from 'lucide-react';
import {
  AmbientSoundMode,
  CharacterProfile,
  ChibiActivityMode,
  ChibiExpression,
  ChibiSpriteSheet,
  IapProductItem,
  MochiBackupPayload,
  PhysicsEventType,
  SoulPersonalityCapsule,
  SpeechBubbleData,
  SummonVisionResult,
  UserCloudAccount,
  VoicePack,
  WallpaperConfig,
} from './types/chibi';
import {
  WallpaperBackground,
  DEFAULT_WALLPAPERS,
} from './components/WallpaperBackground';
import { ChibiStage } from './components/ChibiStage';
import { PhoebeChibiSvg } from './components/PhoebeChibiSvg';
import type { PomodoroPresetType } from './components/PomodoroStudyOverlay';
import type { CommercialModalTab } from './components/CommercialStoreAndBackupModal';
import type { SpriteEditorPoseKey } from './components/SpriteImageEditorModal';
import {
  AD_PREPARING_RETRY_NOTICE,
  IAP_PRODUCTS,
  NativeBillingEnvDiagnostics,
  NativeBillingPurchaseResult,
  OFFLINE_FREE_SUPPLY_NOTICE,
  REQUIRED_SUMMON_ADS,
  STRICT_AD_BLOCKED_ERROR_MESSAGE,
  findIapProductBySku,
  enqueuePendingPlayReceipt,
  getSavedFreeAdRetryFlag,
  getSavedSummonRewardedProgress,
  hideBanner,
  isDeviceOnlineForAd,
  isLocalhostWebmasterDevMode,
  launchNativeGooglePlayBilling,
  loadPendingPlayReceipts,
  prepareInterstitial,
  prepareRewardVideoAd,
  queryNativeGooglePlayPurchases,
  readNativeBillingEnvDiagnostics,
  removeBanner,
  removePendingPlayReceipt,
  resetSummonRewardedProgress,
  resolveAuthoritativeVipExpiryMs,
  resumeBanner,
  saveFreeAdRetryFlag,
  saveSummonRewardedProgress,
  setRuntimeAdminFlag,
  showBanner,
  showInterstitialWithFallback,
  showRewardVideoAd,
  verifyPlayPurchaseWithServer,
} from './services/backupAndBillingService';
import { MascotApologyDialogBox } from './components/MascotApologyTheater';
import type {
  BillingDiagnosticModalData,
  BillingToastBannerData,
} from './components/BillingFeedbackOverlay';

const BillingFeedbackOverlay = lazy(() =>
  import('./components/BillingFeedbackOverlay').then((m) => ({
    default: m.BillingFeedbackOverlay,
  }))
);

const PomodoroStudyOverlay = lazy(() =>
  import('./components/PomodoroStudyOverlay').then((m) => ({
    default: m.PomodoroStudyOverlay,
  }))
);
const CommercialStoreAndBackupModal = lazy(() =>
  import('./components/CommercialStoreAndBackupModal').then((m) => ({
    default: m.CommercialStoreAndBackupModal,
  }))
);
const AdminModerationModal = lazy(() =>
  import('./components/AdminModerationModal').then((m) => ({
    default: m.AdminModerationModal,
  }))
);
const SpriteImageEditorModal = lazy(() =>
  import('./components/SpriteImageEditorModal').then((m) => ({
    default: m.SpriteImageEditorModal,
  }))
);
const DesktopPetAndWallpaperModal = lazy(() =>
  import('./components/DesktopPetAndWallpaperModal').then((m) => ({
    default: m.DesktopPetAndWallpaperModal,
  }))
);
const SystemSettingsModal = lazy(() =>
  import('./components/SystemSettingsModal').then((m) => ({
    default: m.SystemSettingsModal,
  }))
);
import {
  cancelNativeFocusNotification,
  consumeNativePendingDistractionPauseSec,
  ensureNativeNotificationPermission,
  isAndroidNativeBridgeAvailable,
  loadDesktopPetSettings,
  scheduleNativeFocusNotification,
  syncCharacterToDesktopNative,
  syncFocusModeToDesktopNative,
  toggleFloatingOverlayPet,
  triggerNativeFocusCompleteFeedback,
} from './services/desktopPetService';
import {
  ADMIN_PERMANENT_VIP_EXPIRES_AT,
  clearDeletedCharacterIds,
  createCleanInitialBackupPayload,
  deleteUserAccountAndCloudData,
  fetchUserProfileFromSupabase,
  fetchUserProfileWithStatusFromSupabase,
  getVerifiedSupabaseAccount,
  handleSupabaseDeepLinkCallback,
  isAdminEmail,
  isAdminVipTimestamp,
  loadDeletedCharacterIds,
  redeemGiftCodeFromSupabase,
  resetUserCloudProfileToCleanInitial,
  saveDeletedCharacterIds,
  signInWithSupabaseGoogleOAuth,
  signOutSupabaseAccount,
  sliceByCodePoints,
  submitSelectedCharacterToPendingPool,
  supabase,
  syncUserProfileToSupabase,
  verifyRealInternetAndServerTime,
} from './services/cloudService';
import { PERSONALITY_META } from './services/dialogueService';
import {
  AnalyzedCharacterData,
  FREE_CHAT_MEMORY_LIMIT,
  VIP_CHAT_MEMORY_LIMIT,
  analyzeCharacterImage,
  chatWithChibi,
  cleanSpriteSheetBorders,
  findCanonicalCharacter,
  generateCharacterVoicePack,
  generateConfirmedChibiStage2,
  generateFourConsistentChibiSprites,
  getConfiguredGeminiApiKey,
  hasCustomGeminiApiKey,
  precheckCanExecuteAiSummon,
  processDirectOriginalImageToSprites,
  truncateBubbleReply,
} from './services/aiService';
import {
  CachedCharacterVersion,
  LUNA_DEFAULT_SPRITES,
  LUNA_VOICE_PACK,
  MIO_AVATAR_URL,
  MIO_DEFAULT_SPRITES,
  MIO_VOICE_PACK,
  MOMO_AVATAR_URL,
  MOMO_DEFAULT_SPRITES,
  MOMO_VOICE_PACK,
  OFFICIAL_ORIGINAL_CHARACTERS,
  adaptVoicePackToUserTitle,
  buildLocalizedDefaultLunaCharacter,
  buildLocalizedDefaultMioCharacter,
  buildLocalizedDefaultMomoCharacter,
  buildOfficialOriginalCharacters,
  getCachedCharacterVersionsFromPool,
  inferDefaultUserTitle,
  isOfficialOriginalCharacterId,
  saveCharacterVersionToPool,
} from './services/characterCachePoolService';
import {
  pauseAmbientAudioTemporarily,
  playPomodoroCompleteChime,
  resumeAmbientAudioIfActive,
  setAmbientSound,
  syncAmbientMediaSessionMetadata,
} from './services/ambientAudioService';
import {
  downscaleImageDataUrlMaxEdge,
  getLocalDateKey,
  getLocalMonthKey,
  getNativeElapsedRealtimeMillis,
  getTrustedNowMs,
  getTrustedUtcDateKey,
  hasRecordedVipGrantForMonth,
  isLegacyNumericVipGrantTimestamp,
  isSystemClockTampered,
  isVipActiveNow,
  normalizeReadVipGrantMonth,
  pickNonRepeatingLine,
  purgeOversizedLocalStorageEntries,
  registerStorageToastListener,
  safeLocalStorageSetItem,
} from './utils/dateUtils';
import {
  AFFECTION_COOLDOWN_MS,
  AFFECTION_EXP_PER_PET,
  LEVEL_UP_BONUS_FISH,
  MAX_DAILY_SURPRISE_GIFTS,
  SURPRISE_GIFT_PROBABILITY,
  getAffectionInfo,
  getAffectionLevelUpDialogueLine,
  getDailySurpriseGiftCount,
  getUnlockedAffectionLines,
  incrementDailySurpriseGiftCount,
  pickSurpriseGiftDialogueLine,
} from './utils/affectionUtils';
import {
  clearAccountDataFromIdb,
  loadCollectionFromIdb,
  loadCustomWallpapersFromIdb,
  saveCollectionToIdb,
  saveCustomWallpapersToIdb,
  stripBase64FromCharacterForLocalStorage,
  stripBase64FromWallpaperForLocalStorage,
} from './services/localMediaDbService';

const STORAGE_KEYS = {
  CURRENT_CHAR: 'chibimate_active_char_v10',
  COLLECTION: 'chibimate_collection_v10',
  CURRENT_WP: 'chibimate_current_wp_v4',
  CUSTOM_WPS: 'chibimate_custom_wps_v4',
  FISH_COUNT: 'chibimate_fish_count_v4',
  ACTIVITY_MODE: 'chibimate_activity_mode_v4',
  CHIBI_SCALE: 'chibimate_chibi_scale_v8',
  IS_VIP: 'chibimate_is_vip_v1',
  VIP_EXPIRES_AT: 'chibimate_vip_expires_v1',
  VIP_LAST_DAILY: 'chibimate_vip_last_daily_v1',
  SUMMON_TICKETS: 'chibimate_summon_tickets_v1',
  HAS_CLAIMED_GOOGLE_BIND_REWARD: 'chibimate_has_claimed_google_bind_v1',
  CLAIMED_GOOGLE_UIDS: 'chibimate_claimed_google_uids_v1',
  LAST_CHECK_IN_DATE: 'chibimate_last_check_in_date_v1',
  LAST_CHECK_IN_UTC_DATE: 'chibimate_last_check_in_utc_date_v1',
  TOTAL_CHECK_IN_DAYS: 'chibimate_total_check_in_days_v1',
  LAST_VIP_MONTHLY_GRANT_MONTH: 'chibimate_last_vip_monthly_grant_month_v1',
  BANNER_DOUBLED_DATE: 'chibimate_banner_doubled_date_v1',
  CLOUD_ACCOUNT: 'chibimate_cloud_account_v1',
  STUDY_END_AT: 'chibimate_study_end_at_v1',
  STUDY_PAUSED_REMAINING: 'chibimate_study_paused_remaining_v1',
  STUDY_MODE: 'chibimate_study_mode_v1',
  STUDY_DURATION: 'chibimate_study_duration_v1',
  STUDY_SESSION_META: 'chibimate_study_session_meta_v1',
};

const BANNER_PREF_KEYS = {
  ENABLED: 'chibimate_top_banner_enabled_v2',
  ENABLED_AT: 'chibimate_top_banner_enabled_at_v1',
  BOOST_UNTIL: 'chibimate_banner_boost_until_v1',
  ELAPSED_MS: 'chibimate_banner_elapsed_ms_v1',
  START_BOOT_MS: 'chibimate_banner_start_boot_ms_v1',
  SERVER_UNLOCK_AT: 'chibimate_banner_server_unlock_at_v1',
  DISMISSED_DATE: 'chibimate_banner_dismissed_date_v1',
  SNOOZE_UNTIL: 'chibimate_banner_snooze_until_v1',
};
const BANNER_LOCK_24H_MS = 24 * 60 * 60 * 1000;

/**
 * ============================================================================
 * 【1. 依帳號 UID 隔離的獨立儲存空間（Per-Account Storage）】
 * - 已登入帳號綁定為 `chibimate_save_${userId}`，未登入訪客則為 `chibimate_save_guest`
 * - 不同帳號之間 100% 獨立，絕對不可共用未帶 UID 前綴的 LocalStorage / IndexedDB Key！
 * ============================================================================
 */
function getAccountScope(uid?: string | null): string {
  return uid && uid.trim() && uid !== 'guest-local' ? uid.trim() : 'guest';
}

function getAccountSaveKey(uid?: string | null): string {
  return `chibimate_save_${getAccountScope(uid)}`;
}

function getScopedStorageKey(baseKey: string, uid?: string | null): string {
  return `${getAccountSaveKey(uid)}_${baseKey}`;
}

function clearAccountLocalStorage(uid?: string | null): void {
  try {
    clearDeletedCharacterIds(uid);
    const scopePrefix = getAccountSaveKey(uid);
    localStorage.removeItem(scopePrefix);
    Object.values(STORAGE_KEYS).forEach((baseKey) => {
      if (baseKey === STORAGE_KEYS.CLAIMED_GOOGLE_UIDS) return;
      localStorage.removeItem(`${scopePrefix}_${baseKey}`);
      // 同步清除舊版未綁定 UID 的全局殘留 Key，徹底杜絕跨帳號汙染
      localStorage.removeItem(baseKey);
    });
  } catch {
    // ignore
  }
}

function migrateAndPurgeLegacyUnscopedStorageKeys(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((baseKey) => {
      if (
        baseKey === STORAGE_KEYS.CLAIMED_GOOGLE_UIDS ||
        baseKey === STORAGE_KEYS.CLOUD_ACCOUNT ||
        baseKey === STORAGE_KEYS.STUDY_END_AT ||
        baseKey === STORAGE_KEYS.STUDY_PAUSED_REMAINING ||
        baseKey === STORAGE_KEYS.STUDY_MODE ||
        baseKey === STORAGE_KEYS.STUDY_DURATION ||
        baseKey === STORAGE_KEYS.STUDY_SESSION_META
      ) {
        return;
      }
      // 【N14 舊版存檔遷移】清除舊版非命名空間 Key 前，若訪客命名空間尚無資料，先遷移至 guest-local（大型圖片直接移入 IndexedDB）
      const legacyVal = localStorage.getItem(baseKey);
      if (legacyVal !== null) {
        if (baseKey === STORAGE_KEYS.COLLECTION) {
          try {
            const parsed = JSON.parse(legacyVal) as CharacterProfile[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              loadCollectionFromIdb('guest-local')
                .then((existing) => {
                  if (!existing || existing.length === 0) {
                    return saveCollectionToIdb(parsed, 'guest-local');
                  }
                })
                .catch(() => {});
            }
          } catch {
            // ignore
          }
        } else if (baseKey === STORAGE_KEYS.CUSTOM_WPS) {
          try {
            const parsed = JSON.parse(legacyVal) as WallpaperConfig[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              loadCustomWallpapersFromIdb('guest-local')
                .then((existing) => {
                  if (!existing || existing.length === 0) {
                    return saveCustomWallpapersToIdb(parsed, 'guest-local');
                  }
                })
                .catch(() => {});
            }
          } catch {
            // ignore
          }
        } else {
          const guestScopedKey = getScopedStorageKey(baseKey, 'guest-local');
          if (localStorage.getItem(guestScopedKey) === null) {
            try {
              const safeVal = legacyVal.includes('data:image/')
                ? legacyVal.replace(/"data:image\/[^"]+"/g, '""')
                : legacyVal;
              localStorage.setItem(guestScopedKey, safeVal);
            } catch {
              // ignore quota errors
            }
          }
        }
      }
      localStorage.removeItem(baseKey);
    });

    // 啟動時主動檢查 localStorage 內的舊肥大項目，將含 Base64 圖片的角色與自訂桌布移入 IndexedDB 後立即為 localStorage 瘦身！
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const scopeMatch = k.match(/^chibimate_save_(.+?)_chibimate_(collection_v10|active_char_v10|custom_wps_v4)$/);
      if (!scopeMatch) continue;
      const scopeUid = scopeMatch[1] === 'guest' ? 'guest-local' : scopeMatch[1];
      const kind = scopeMatch[2];
      const raw = localStorage.getItem(k);
      if (!raw || !raw.includes('data:image/')) continue;

      if (kind === 'collection_v10') {
        try {
          const parsedCol = JSON.parse(raw) as CharacterProfile[];
          if (Array.isArray(parsedCol) && parsedCol.length > 0) {
            loadCollectionFromIdb(scopeUid)
              .then((existing) => {
                if (!existing || existing.length <= 1) {
                  return saveCollectionToIdb(parsedCol, scopeUid);
                }
              })
              .catch(() => {});
          }
        } catch {
          // ignore
        }
      } else if (kind === 'active_char_v10') {
        try {
          const parsedChar = JSON.parse(raw) as CharacterProfile;
          if (parsedChar && parsedChar.id) {
            loadCollectionFromIdb(scopeUid)
              .then((existing) => {
                const list = Array.isArray(existing) ? existing : [];
                if (!list.some((c) => c.id === parsedChar.id && c.spriteSheet?.idle)) {
                  const merged = [
                    parsedChar,
                    ...list.filter((c) => c.id !== parsedChar.id),
                  ];
                  return saveCollectionToIdb(merged, scopeUid);
                }
              })
              .catch(() => {});
          }
        } catch {
          // ignore
        }
      } else if (kind === 'custom_wps_v4') {
        try {
          const parsedWps = JSON.parse(raw) as WallpaperConfig[];
          if (Array.isArray(parsedWps) && parsedWps.length > 0) {
            loadCustomWallpapersFromIdb(scopeUid)
              .then((existing) => {
                if (!existing || existing.length === 0) {
                  return saveCustomWallpapersToIdb(parsedWps, scopeUid);
                }
              })
              .catch(() => {});
          }
        } catch {
          // ignore
        }
      }
    }

    // 徹底剝除或移除 localStorage 中所有含 Base64 圖片字串的肥大舊項目與 variant_pool_mirror
    purgeOversizedLocalStorageEntries();
  } catch {
    // ignore
  }
}

// 模組載入時先將舊版未分帳號的訪客資料與肥大圖片安全遷移至 IndexedDB，再為 localStorage 徹底瘦身
migrateAndPurgeLegacyUnscopedStorageKeys();

function getInitialSavedCloudAccount(): UserCloudAccount {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CLOUD_ACCOUNT);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserCloudAccount>;
      if (parsed && parsed.isLoggedIn && parsed.uid && parsed.uid !== 'guest-local') {
        const email = String(parsed.email || '').trim().toLowerCase();
        const isWebmaster = isAdminEmail(email);
        return {
          isLoggedIn: true,
          uid: String(parsed.uid),
          displayName: String(parsed.displayName || email.split('@')[0] || '玩家'),
          email,
          avatarUrl: parsed.avatarUrl,
          provider: 'google',
          lastSyncedAt: parsed.lastSyncedAt ?? null,
          hasClaimedGoogleBindReward: Boolean(parsed.hasClaimedGoogleBindReward),
          isAdmin: isWebmaster,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    isLoggedIn: false,
    uid: 'guest-local',
    displayName: '遊客玩家',
    email: '',
    provider: 'guest',
    lastSyncedAt: null,
    hasClaimedGoogleBindReward: false,
    isAdmin: false,
  };
}

const DEFAULT_OFFICIAL_OC: CharacterProfile = OFFICIAL_ORIGINAL_CHARACTERS[0];
const MIGRATION_KEY_DEFAULT_MIO = 'chibimate_default_mio_v1';

function getSavedActiveStudyCharacterId(): string | null {
  try {
    const rawEndAt = localStorage.getItem(STORAGE_KEYS.STUDY_END_AT);
    const rawPaused = localStorage.getItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
    if (!rawEndAt && !rawPaused) return null;
    const rawMeta = localStorage.getItem(STORAGE_KEYS.STUDY_SESSION_META);
    if (!rawMeta) return null;
    const parsed = JSON.parse(rawMeta) as { characterId?: unknown };
    if (typeof parsed?.characterId === 'string' && parsed.characterId.trim()) {
      return parsed.characterId.trim();
    }
  } catch {
    // ignore
  }
  return null;
}

function getInitialPreferredCharacterState(
  uid?: string | null,
  shouldMigrateMio = false
): {
  activeId: string;
  initialChar: CharacterProfile;
} {
  const starterChars = buildOfficialOriginalCharacters(getCurrentLanguage());
  const mioFallback = starterChars[0] || { ...DEFAULT_OFFICIAL_OC };
  if (shouldMigrateMio && !getSavedActiveStudyCharacterId()) {
    return { activeId: mioFallback.id, initialChar: mioFallback };
  }
  const studyCharId = getSavedActiveStudyCharacterId();
  let currentCharObj: CharacterProfile | null = null;
  try {
    const savedCur = localStorage.getItem(
      getScopedStorageKey(STORAGE_KEYS.CURRENT_CHAR, uid)
    );
    if (savedCur) {
      const parsed = JSON.parse(savedCur) as CharacterProfile;
      const sanitized = sanitizeSavedCharacterItem(parsed);
      if (sanitized?.id) {
        currentCharObj = sanitized;
      }
    }
  } catch {
    // ignore
  }

  let snapshotActiveId = '';
  try {
    const rawSnap = localStorage.getItem(getAccountSaveKey(uid));
    if (rawSnap) {
      const parsedSnap = JSON.parse(rawSnap) as { activeCharacterId?: unknown };
      if (typeof parsedSnap?.activeCharacterId === 'string') {
        snapshotActiveId = parsedSnap.activeCharacterId.trim();
      }
    }
  } catch {
    // ignore
  }

  const preferredId =
    studyCharId || currentCharObj?.id || snapshotActiveId || mioFallback.id;
  const starterMatch = starterChars.find((c) => c.id === preferredId);
  if (currentCharObj && currentCharObj.id === preferredId) {
    return { activeId: preferredId, initialChar: currentCharObj };
  }
  if (starterMatch) {
    return { activeId: preferredId, initialChar: starterMatch };
  }
  return {
    activeId: preferredId,
    initialChar: currentCharObj || mioFallback,
  };
}

function sanitizeSavedCharacterItem(item: CharacterProfile): CharacterProfile | null {
  if (!item || !item.id) return null;
  if (item.id === 'oc-yukimi' || item.id === 'oc-mochi' || item.id === 'phoebe-default') {
    return null;
  }
  const normalizedExp = Math.max(0, Math.floor(Number(item.affectionExp) || 0));
  const normalizedLevel = getAffectionInfo(normalizedExp).level;

  if (
    item.id === 'oc-mio' ||
    isDefaultMioName(item.name)
  ) {
    // 1. 自動修復並依當前語言同步預設初始角色「水月澪 (Mio)」！
    const localizedMio = buildLocalizedDefaultMioCharacter(getCurrentLanguage());
    const rawSavedTitle =
      typeof item.userTitle === 'string' ? item.userTitle.trim() : undefined;
    const savedMioTitle =
      rawSavedTitle === ''
        ? ''
        : !rawSavedTitle || isDefaultUserTitle(rawSavedTitle)
        ? localizedMio.defaultUserTitle || 'Partner'
        : rawSavedTitle;
    const savedCustomName =
      item.name && !isDefaultMioName(item.name)
        ? item.name.trim()
        : localizedMio.name;
    return {
      ...localizedMio,
      id: 'oc-mio',
      name: savedCustomName,
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      customDailyLines: item.customDailyLines || '',
      userTitle: savedMioTitle,
      defaultUserTitle: localizedMio.defaultUserTitle,
      avatarDataUrl: MIO_AVATAR_URL,
      spriteSheet: { ...MIO_DEFAULT_SPRITES },
      originalImage: MIO_DEFAULT_SPRITES.idle,
      originalSpriteSheet: { ...MIO_DEFAULT_SPRITES },
      originalThumbUrl: MIO_AVATAR_URL,
      undoStack: [],
      voicePack: adaptVoicePackToUserTitle(
        localizedMio.voicePack || MIO_VOICE_PACK,
        savedMioTitle,
        localizedMio.defaultUserTitle
      ),
    };
  }

  if (
    item.id === 'oc-momo' ||
    isDefaultMomoName(item.name)
  ) {
    // 2. 自動修復並依當前語言同步預設初始角色「櫻羽桃桃 (Momo)」！
    const localizedMomo = buildLocalizedDefaultMomoCharacter(
      getCurrentLanguage()
    );
    const rawSavedTitle =
      typeof item.userTitle === 'string' ? item.userTitle.trim() : undefined;
    const savedMomoTitle =
      rawSavedTitle === ''
        ? ''
        : !rawSavedTitle || isDefaultUserTitle(rawSavedTitle)
        ? localizedMomo.defaultUserTitle || 'Partner'
        : rawSavedTitle;
    const savedCustomName =
      item.name && !isDefaultMomoName(item.name)
        ? item.name.trim()
        : localizedMomo.name;
    return {
      ...localizedMomo,
      id: 'oc-momo',
      name: savedCustomName,
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      customDailyLines: item.customDailyLines || '',
      userTitle: savedMomoTitle,
      defaultUserTitle: localizedMomo.defaultUserTitle,
      avatarDataUrl: MOMO_AVATAR_URL,
      spriteSheet: { ...MOMO_DEFAULT_SPRITES },
      originalImage: MOMO_DEFAULT_SPRITES.idle,
      originalSpriteSheet: { ...MOMO_DEFAULT_SPRITES },
      originalThumbUrl: MOMO_AVATAR_URL,
      undoStack: [],
      voicePack: adaptVoicePackToUserTitle(
        localizedMomo.voicePack || MOMO_VOICE_PACK,
        savedMomoTitle,
        localizedMomo.defaultUserTitle
      ),
    };
  }

  if (
    item.id === 'oc-luna' ||
    isDefaultLunaName(item.name)
  ) {
    // 2. 自動修復並依當前語言同步預設角色「星野露娜 (Luna)」！
    const localizedLuna = buildLocalizedDefaultLunaCharacter(getCurrentLanguage());
    const rawSavedTitle =
      typeof item.userTitle === 'string' ? item.userTitle.trim() : undefined;
    const savedLunaTitle =
      rawSavedTitle === ''
        ? ''
        : !rawSavedTitle || isDefaultUserTitle(rawSavedTitle)
        ? localizedLuna.defaultUserTitle || 'Partner'
        : rawSavedTitle;
    const savedCustomName =
      item.name && !isDefaultLunaName(item.name)
        ? item.name.trim()
        : localizedLuna.name;
    return {
      ...localizedLuna,
      id: 'oc-luna',
      name: savedCustomName,
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      customDailyLines: item.customDailyLines || '',
      userTitle: savedLunaTitle,
      defaultUserTitle: localizedLuna.defaultUserTitle,
      avatarDataUrl: LUNA_DEFAULT_SPRITES.idle,
      spriteSheet: { ...LUNA_DEFAULT_SPRITES },
      originalImage: LUNA_DEFAULT_SPRITES.idle,
      originalSpriteSheet: { ...LUNA_DEFAULT_SPRITES },
      undoStack: [],
      voicePack: adaptVoicePackToUserTitle(
        localizedLuna.voicePack || LUNA_VOICE_PACK,
        savedLunaTitle,
        localizedLuna.defaultUserTitle
      ),
    };
  }

  const resolvedOriginalImage =
    item.originalImage ||
    (item.isDirectOriginal && item.originalThumbUrl
      ? item.originalThumbUrl
      : null) ||
    item.avatarDataUrl ||
    item.spriteSheet?.idle ||
    null;

  const resolvedOriginalSprites: ChibiSpriteSheet | null =
    item.originalSpriteSheet ||
    (item.isDirectOriginal && resolvedOriginalImage
      ? {
          idle: resolvedOriginalImage,
          happy: resolvedOriginalImage,
          angry: resolvedOriginalImage,
          panic: resolvedOriginalImage,
        }
      : item.spriteSheet
      ? { ...item.spriteSheet }
      : null);

  const resolvedUndoStack = Array.isArray(item.undoStack)
    ? item.undoStack.slice(-10)
    : [];

  // 自動將先前被舊版形容詞規則強制改名的「白髮精靈魔法師」還原為真實名稱「芙莉蓮」
  if (item.name === '白髮精靈魔法師') {
    return {
      ...item,
      name: '芙莉蓮',
      real_character_name: '芙莉蓮',
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      originalImage: resolvedOriginalImage,
      originalSpriteSheet: resolvedOriginalSprites,
      undoStack: resolvedUndoStack,
      visual_tags: item.appearanceFeaturesZh || '白髮精靈魔法師',
      sourceWork:
        !item.sourceWork || item.sourceWork === '個人伴讀 · 特徵重繪'
          ? '葬送的芙莉蓮'
          : item.sourceWork,
    };
  }
  if (item.name === '紫髮龍角小醫仙') {
    return {
      ...item,
      name: '白露',
      real_character_name: '白露',
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      originalImage: resolvedOriginalImage,
      originalSpriteSheet: resolvedOriginalSprites,
      undoStack: resolvedUndoStack,
      visual_tags: item.appearanceFeaturesZh || '紫髮龍角小醫仙',
      sourceWork:
        !item.sourceWork || item.sourceWork === '個人伴讀 · 特徵重繪'
          ? '崩壞：星穹鐵道'
          : item.sourceWork,
    };
  }
  return {
    ...item,
    affectionExp: normalizedExp,
    affectionLevel: normalizedLevel,
    originalImage: resolvedOriginalImage,
    originalSpriteSheet: resolvedOriginalSprites,
    undoStack: resolvedUndoStack,
    real_character_name: item.real_character_name || item.name,
    visual_tags: item.visual_tags || item.appearanceFeaturesZh || '',
  };
}

function sanitizeCharacterCollectionList(
  rawList: CharacterProfile[]
): CharacterProfile[] {
  const cleaned = rawList
    .map(sanitizeSavedCharacterItem)
    .filter((c): c is CharacterProfile => Boolean(c));
  const lang = getCurrentLanguage();
  const hasMio = cleaned.some((c) => c.id === 'oc-mio');
  const hasMomo = cleaned.some((c) => c.id === 'oc-momo');
  const hasLuna = cleaned.some((c) => c.id === 'oc-luna');
  const nextList = [...cleaned];
  if (!hasMio) {
    nextList.unshift(buildLocalizedDefaultMioCharacter(lang));
  }
  if (!hasMomo) {
    const localizedMomo = buildLocalizedDefaultMomoCharacter(lang);
    const mioIdx = nextList.findIndex((c) => c.id === 'oc-mio');
    if (mioIdx >= 0) {
      nextList.splice(mioIdx + 1, 0, localizedMomo);
    } else {
      nextList.unshift(localizedMomo);
    }
  }
  if (!hasLuna) {
    const localizedLuna = buildLocalizedDefaultLunaCharacter(lang);
    const momoIdx = nextList.findIndex((c) => c.id === 'oc-momo');
    const mioIdx = nextList.findIndex((c) => c.id === 'oc-mio');
    const insertAfterIdx = momoIdx >= 0 ? momoIdx : mioIdx;
    if (insertAfterIdx >= 0) {
      nextList.splice(insertAfterIdx + 1, 0, localizedLuna);
    } else {
      nextList.unshift(localizedLuna);
    }
  }
  return nextList;
}

function getEffectiveUserTitle(char: CharacterProfile): string {
  if (typeof char.userTitle === 'string') {
    return char.userTitle.trim();
  }
  return (
    char.defaultUserTitle ||
    inferDefaultUserTitle(char.name, char.sourceWork)
  );
}

/**
 * 🎯 全域唯一真實角色顯示名稱解析函式（Single Source of Truth）
 * 1. 嚴禁誤用 Google 帳號 displayName 作為角色名稱。
 * 2. 若角色名稱不慎被污染為玩家登入名稱 (如 "Joyce Zhuang")，且該角色具備 real_character_name (如 "火花")，強制優先還原為真實角色名稱！
 * 3. 支援括號清理 (compact 模式)，保證「左上角狀態列」、「專屬稱呼彈窗標題」、「聊天框 placeholder」、「AI 聊天提示詞」100% 一致。
 */
export function resolveCharacterDisplayName(
  char: Partial<CharacterProfile> | null | undefined,
  userDisplayName?: string,
  options?: { compact?: boolean }
): string {
  if (!char) return '我的專屬夥伴';

  const rawName = (char.name || '').trim();
  const realName = (char.real_character_name || '').trim();
  const userAccountName = (userDisplayName || '').trim();

  let resolved = rawName;

  // 防護鐵則：若角色名稱與 Google 使用者名稱完全相同，但該角色擁有不同的真實動漫角色名稱 (real_character_name)，代表發生了名稱誤綁，強制校正回真實角色名稱！
  if (
    userAccountName &&
    rawName &&
    rawName.toLowerCase() === userAccountName.toLowerCase() &&
    realName &&
    realName.toLowerCase() !== userAccountName.toLowerCase()
  ) {
    resolved = realName;
  } else if (!resolved) {
    resolved = realName || '我的專屬夥伴';
  }

  if (options?.compact) {
    return resolved.replace(/\s*[(（][^)）]*[)）]/g, '').trim() || resolved;
  }
  return resolved;
}

/**
 * 【🖼️ 原圖直出不重繪模式】通用預設台詞 ＋ 玩家自訂日常台詞組裝器（100% 本地組裝，0 AI 消耗、0 審查）
 * - 若玩家未填寫自訂日常台詞，自動套用可愛的通用預設台詞（如『今天也要一起加油喔✨』、『點我幹嘛呀～嘿嘿！』、『休息一下喝口水吧！』）
 * - 若玩家有輸入自訂日常台詞（以換行或逗號分隔），點擊/摸頭/戳角色時優先顯示玩家自訂台詞！
 */
function buildDirectOriginalVoicePack(
  charName: string,
  userTitle: string,
  customLinesRaw?: string
): VoicePack {
  const safeName = charName.trim() || '我的專屬夥伴';
  const rawTitle = (userTitle ?? '').trim();
  const safeTitle = rawTitle || '你';
  const parsedCustom = (customLinesRaw || '')
    .split(/[\r\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const defaultGenericLines = [
    '今天也要一起加油喔✨',
    '點我幹嘛呀～嘿嘿！',
    '休息一下喝口水吧！',
    rawTitle
      ? `${rawTitle}～我會在桌面上乖乖陪著你喔✨`
      : '我會在桌面上乖乖陪著你喔✨',
    `看到${safeTitle}認真的模樣，${safeName}也覺得超有精神！`,
  ];

  const activeDailyPool =
    parsedCustom.length >= 3
      ? parsedCustom
      : parsedCustom.length === 2
      ? [...parsedCustom, parsedCustom[0]]
      : parsedCustom.length === 1
      ? [parsedCustom[0], parsedCustom[0], parsedCustom[0]]
      : defaultGenericLines;

  return {
    idle: activeDailyPool,
    pet:
      parsedCustom.length > 0
        ? activeDailyPool
        : [
            '點我幹嘛呀～嘿嘿！',
            '今天也要一起加油喔✨',
            '休息一下喝口水吧！',
            `嘿嘿～被${safeTitle}摸頭好開心喔💕`,
            `有${safeTitle}在身邊真好✨`,
          ],
    poke:
      parsedCustom.length > 0
        ? activeDailyPool
        : [
            '點我幹嘛呀～嘿嘿！',
            '休息一下喝口水吧！',
            '今天也要一起加油喔✨',
            `呀！${safeTitle}再戳我就要變Q彈麻糬囉～`,
            `${safeTitle}是不是想找我聊天呀？✨`,
          ],
    drag: [
      '哇～飛起來啦！要帶我去哪裡呀？✨',
      '嘿咻嘿咻～換個新位置看風景！',
      `${safeTitle}慢一點嘛，頭有點暈暈的～`,
    ],
    drop: [
      '安全著陸！這個位置視野超棒呢✨',
      '嘿嘿，穩穩落地囉！',
      '從這裡可以清楚看到你喔！',
    ],
    studyTap: [
      `欸～現在還在番茄鐘專注時間喔！先別摸我，等響鈴再陪${safeTitle}玩✨`,
      `${safeTitle}專心專心！我就在這裡乖乖陪你讀書喔📖`,
    ],
    studyDrag: [
      `哇啊～番茄鐘還在倒數耶！${safeTitle}快放我下來繼續專心啦！`,
      `頭好暈喔～先把這段專注目標完成嘛！`,
    ],
    studyIdle: [
      '今天也要一起加油喔✨',
      `看著${safeTitle}專注的樣子真好看，繼續保持喔！`,
    ],
    studyComplete: [
      `太棒了！${safeTitle}成功完成專注目標囉，休息一下喝口水吧！🎉`,
    ],
  };
}

export const App: React.FC = () => {
  const { lang, setLang, t } = useI18n();
  const initialSavedAccount = getInitialSavedCloudAccount();
  const initialAccountUid = initialSavedAccount.uid;
  const initialIsWebmaster =
    initialSavedAccount.isLoggedIn &&
    isAdminEmail(initialSavedAccount.email);

  // 切換帳號／登出期間鎖定旗標，防止舊帳號 State 在異步切換瞬間誤寫入新帳號 LocalStorage 或雲端
  const isSwitchingAccountRef = useRef<boolean>(false);
  // 區分「玩家主動點擊登出／永久刪除帳號」與「背景 Token 刷新失敗等被動 SIGNED_OUT 事件」
  const isExplicitUserSignOutRef = useRef<boolean>(false);
  const activeAccountUidRef = useRef<string>(initialAccountUid);
  // 標記當前登入帳號是否已完成雲端 `user_profiles` 首次讀檔繼承（完成後才啟動 2 秒 Debounce 自動背景存檔）
  const isCloudProfileHydratedRef = useRef<boolean>(false);
  const hydratedAccountUidRef = useRef<string | null>(null);
  const verifyingAccountUidRef = useRef<string | null>(null);
  const autoSyncDebounceTimerRef = useRef<number | null>(null);
  // ⏳ IndexedDB 水合保護鎖：在 async loadCollectionFromIdb / loadCustomWallpapersFromIdb 完成前，嚴禁覆寫 activeCharacterId 或覆蓋 IndexedDB！
  const isIdbCollectionHydratedRef = useRef<boolean>(false);
  const isIdbWallpapersHydratedRef = useRef<boolean>(false);

  // 1. Dried Fish (🐟 小魚乾) Commercial Stamina State (Default gift: 30)
  const [fishCount, setFishCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, initialAccountUid)
      );
      return saved !== null ? Math.max(0, parseInt(saved, 10)) : 30;
    } catch {
      return 30;
    }
  });

  // Summon Unlock & Native AdMob Rewarded Ad Modal State ($0.99 USD or Real AdMob RewardedAd)
  const [summon30sAdModalOpen, setSummon30sAdModalOpen] = useState(false);
  const [adBlockedModalOpen, setAdBlockedModalOpen] = useState(false);
  const [pendingUnlockAction, setPendingUnlockAction] = useState<
    'initial_summon' | 'extra_reroll'
  >('initial_summon');

  // 💎 Commercial IAP Store & VIP & Cloud Backup States
  const [commercialModalOpen, setCommercialModalOpen] = useState(false);
  const [commercialModalTab, setCommercialModalTab] =
    useState<CommercialModalTab>('store');

  const [vipExpiresAt, setVipExpiresAt] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, initialAccountUid)
      );
      const parsed = saved ? parseInt(saved, 10) : null;
      if (!initialIsWebmaster && isAdminVipTimestamp(parsed)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [isVip, setIsVip] = useState<boolean>(() => {
    try {
      const savedVip =
        localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.IS_VIP, initialAccountUid)
        ) === 'true';
      const savedExp = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, initialAccountUid)
      );
      const expNum = savedExp ? parseInt(savedExp, 10) : null;
      if (!initialIsWebmaster && isAdminVipTimestamp(expNum)) {
        return false;
      }
      return isVipActiveNow(savedVip, expNum);
    } catch {
      return false;
    }
  });

  const [lastVipDailyDate, setLastVipDailyDate] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.VIP_LAST_DAILY, initialAccountUid)
        ) || ''
      );
    } catch {
      return '';
    }
  });

  // 🎟️ 魔法召喚券 (Summon Tickets) 數量（依帳號 UID 獨立儲存）
  const [summonTickets, setSummonTickets] = useState<number>(() => {
    try {
      const savedSummon = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, initialAccountUid)
      );
      return savedSummon !== null ? Math.max(0, parseInt(savedSummon, 10)) : 0;
    } catch {
      return 0;
    }
  });

  // 是否已領取首次綁定 Google 帳號的 2 張魔法召喚券獎勵
  const [hasClaimedGoogleBindReward, setHasClaimedGoogleBindReward] =
    useState<boolean>(() => {
      try {
        return (
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.HAS_CLAIMED_GOOGLE_BIND_REWARD,
              initialAccountUid
            )
          ) === 'true'
        );
      } catch {
        return false;
      }
    });

  // 已領取過綁定禮包的 Google UID 清單（每個 Google 帳號 UID 終身限領一次）
  const [claimedGoogleUids, setClaimedGoogleUids] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CLAIMED_GOOGLE_UIDS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [googleBindRewardModalOpen, setGoogleBindRewardModalOpen] =
    useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // 📅 每日登入簽到與 10 日累計里程碑追蹤欄位 (依帳號 UID 隔離，伺服器時間雙重校驗)
  const [lastCheckInDate, setLastCheckInDate] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(
          getScopedStorageKey(
            STORAGE_KEYS.LAST_CHECK_IN_DATE,
            initialAccountUid
          )
        ) || ''
      );
    } catch {
      return '';
    }
  });
  const [lastCheckInUtcDate, setLastCheckInUtcDate] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(
          getScopedStorageKey(
            STORAGE_KEYS.LAST_CHECK_IN_UTC_DATE,
            initialAccountUid
          )
        ) || ''
      );
    } catch {
      return '';
    }
  });

  const [totalCheckInDays, setTotalCheckInDays] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(
          STORAGE_KEYS.TOTAL_CHECK_IN_DAYS,
          initialAccountUid
        )
      );
      return saved !== null ? Math.max(0, parseInt(saved, 10)) : 0;
    } catch {
      return 0;
    }
  });

  const [lastVipMonthlyGrantMonth, setLastVipMonthlyGrantMonth] =
    useState<string>(() => {
      try {
        const saved =
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.LAST_VIP_MONTHLY_GRANT_MONTH,
              initialAccountUid
            )
          ) || '';
        return normalizeReadVipGrantMonth(saved, initialIsWebmaster);
      } catch {
        return '';
      }
    });

  // 每日首次開啟自動簽到彈窗與領取慶祝提示（M1：使用本地時區 getLocalDateKey）
  const [dailyCheckInModalOpen, setDailyCheckInModalOpen] = useState<boolean>(
    () => {
      try {
        const savedDate =
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.LAST_CHECK_IN_DATE,
              initialAccountUid
            )
          ) || '';
        const currentDay = getLocalDateKey();
        return savedDate !== currentDay;
      } catch {
        return true;
      }
    }
  );
  const [checkInCelebrationMsg, setCheckInCelebrationMsg] = useState<
    string | null
  >(null);

  // 🎁 主頁頂部自選橫幅廣告 (BannerAd) ＋ 每日簽到小魚乾 ×2 應援加成狀態 & 禮包兌換碼慶祝視窗
  const bannerCopy = getLocalizedBannerBoostCopy(lang);
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  const [redeemCelebrationModal, setRedeemCelebrationModal] = useState<{
    message: string;
  } | null>(null);
  const [bannerEnabled, setBannerEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BANNER_PREF_KEYS.ENABLED) === 'true';
    } catch {
      return false;
    }
  });
  const [topBannerEnabledAt, setTopBannerEnabledAt] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BANNER_PREF_KEYS.ENABLED_AT));
      if (Number.isFinite(saved) && saved > 0) return saved;
      const savedUntil = Number(
        localStorage.getItem(BANNER_PREF_KEYS.BOOST_UNTIL)
      );
      if (Number.isFinite(savedUntil) && savedUntil > BANNER_LOCK_24H_MS) {
        return savedUntil - BANNER_LOCK_24H_MS;
      }
      return 0;
    } catch {
      return 0;
    }
  });
  const [bannerBoostUntil, setBannerBoostUntil] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BANNER_PREF_KEYS.BOOST_UNTIL));
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [bannerElapsedMs, setBannerElapsedMs] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BANNER_PREF_KEYS.ELAPSED_MS));
      return Number.isFinite(saved) && saved >= 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [bannerStartBootMs, setBannerStartBootMs] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BANNER_PREF_KEYS.START_BOOT_MS));
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [bannerServerUnlockAt, setBannerServerUnlockAt] = useState<number>(
    () => {
      try {
        const saved = Number(
          localStorage.getItem(BANNER_PREF_KEYS.SERVER_UNLOCK_AT)
        );
        return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
      } catch {
        return 0;
      }
    }
  );
  const [bannerDismissedDate, setBannerDismissedDate] = useState<string>(() => {
    try {
      return localStorage.getItem(BANNER_PREF_KEYS.DISMISSED_DATE) || '';
    } catch {
      return '';
    }
  });
  const [bannerPromptSnoozeUntil, setBannerPromptSnoozeUntil] =
    useState<number>(() => {
      try {
        const saved = Number(
          localStorage.getItem(BANNER_PREF_KEYS.SNOOZE_UNTIL)
        );
        return Number.isFinite(saved) && saved > 0 ? saved : 0;
      } catch {
        return 0;
      }
    });
  const [lastBannerDoubledDate, setLastBannerDoubledDate] = useState<string>(
    () => {
      try {
        return (
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.BANNER_DOUBLED_DATE,
              initialAccountUid
            )
          ) || ''
        );
      } catch {
        return '';
      }
    }
  );
  const [bannerInviteModalOpen, setBannerInviteModalOpen] =
    useState<boolean>(false);
  const [nativeBannerBottomDp, setNativeBannerBottomDp] = useState<number>(0);
  const [bannerNowTick, setBannerNowTick] = useState<number>(() =>
    getTrustedNowMs()
  );

  const [cloudAccount, setCloudAccount] =
    useState<UserCloudAccount>(initialSavedAccount);

  // 🛡️ 站長審核中心與最高優先級站長豁免判定（統一集中至單一函式 `isAdminEmail`）
  const isAdmin = Boolean(
    cloudAccount.isAdmin || isAdminEmail(cloudAccount.email)
  );

  // 頂端橫幅廣告（Top Banner Ad）開關狀態：
  // 🚨 站長最高安全防禦：若為站長（isAdmin === true），絕對強制關閉且禁止載入頂端橫幅廣告（isTopBannerEnabled 恆為 false）！
  // 一般玩家 / Mochi VIP：取決於是否開啟 `bannerEnabled`（開啟後需維持 24 小時才可關閉）
  const isTopBannerEnabled = isAdmin ? false : Boolean(bannerEnabled);

  // 簽到與特權加成：站長無需開啟廣告即自動享有最高 2x 加成；一般玩家取決於 isTopBannerEnabled
  const isBannerBoostActive = isAdmin ? true : isTopBannerEnabled;

  const effectiveBannerEnabledAt =
    isAdmin
      ? 0
      : topBannerEnabledAt > 0
      ? topBannerEnabledAt
      : bannerBoostUntil > BANNER_LOCK_24H_MS
      ? bannerBoostUntil - BANNER_LOCK_24H_MS
      : 0;
  const bannerLockRemainingMs =
    !isAdmin && isTopBannerEnabled && effectiveBannerEnabledAt > 0
      ? Math.max(
          0,
          effectiveBannerEnabledAt + BANNER_LOCK_24H_MS - bannerNowTick
        )
      : 0;

  // Activity Mode State: 'locked' (🔒乖乖坐好) | 'calm' (🐢偶爾散步，預設) | 'lively' (🐇活潑亂跳)
  const [activityMode, setActivityMode] = useState<ChibiActivityMode>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.ACTIVITY_MODE, initialAccountUid)
      );
      if (saved === 'locked' || saved === 'calm' || saved === 'lively') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'calm';
  });

  // 2. My Character Collection Cabinet (內建官方初始角色陣營：「水月澪 (Mio)」與「星野露娜 (Luna)」)
  const shouldMigrateToDefaultMioRef = useRef<boolean | null>(null);
  if (shouldMigrateToDefaultMioRef.current === null) {
    let needsMigration = false;
    try {
      if (localStorage.getItem(MIGRATION_KEY_DEFAULT_MIO) !== '1') {
        needsMigration = true;
        localStorage.setItem(MIGRATION_KEY_DEFAULT_MIO, '1');
      }
    } catch {
      needsMigration = false;
    }
    shouldMigrateToDefaultMioRef.current = needsMigration;
  }

  const [collection, setCollection] = useState<CharacterProfile[]>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.COLLECTION, initialAccountUid)
      );
      if (saved) {
        const parsed = JSON.parse(saved) as CharacterProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeCharacterCollectionList(parsed);
        }
      }
    } catch {
      // ignore
    }
    return buildOfficialOriginalCharacters(getCurrentLanguage());
  });
  const collectionRef = useRef<CharacterProfile[]>(collection);
  const fishCountRef = useRef<number>(fishCount);
  const summonTicketsRef = useRef<number>(summonTickets);
  const lastCheckInDateRef = useRef<string>(lastCheckInDate);
  const lastCheckInUtcDateRef = useRef<string>(lastCheckInUtcDate);

  // 🛡️ 全域毫秒級同步防連點互斥鎖（Mutex Ref Locks，不等待 React re-render 週期）
  const summonMutexRef = useRef<boolean>(false);
  const dailyCheckInMutexRef = useRef<boolean>(false);
  const redeemCodeMutexRef = useRef<boolean>(false);
  const purchaseMutexRef = useRef<boolean>(false);
  const chatSendMutexRef = useRef<boolean>(false);

  useEffect(() => {
    collectionRef.current = collection;
  }, [collection]);
  useEffect(() => {
    fishCountRef.current = fishCount;
  }, [fishCount]);
  useEffect(() => {
    summonTicketsRef.current = summonTickets;
  }, [summonTickets]);
  useEffect(() => {
    lastCheckInDateRef.current = lastCheckInDate;
  }, [lastCheckInDate]);
  useEffect(() => {
    lastCheckInUtcDateRef.current = lastCheckInUtcDate;
  }, [lastCheckInUtcDate]);

  const initialPreferredChar = useMemo(
    () =>
      getInitialPreferredCharacterState(
        initialAccountUid,
        Boolean(shouldMigrateToDefaultMioRef.current)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const desiredActiveCharacterIdRef = useRef<string>(
    initialPreferredChar.activeId
  );

  const [character, setCharacter] = useState<CharacterProfile>(
    () => initialPreferredChar.initialChar
  );

  // 🎯 activeCharacterId: 當前桌面主角色唯一 ID 索引（Single Source of Truth 錨點）
  const [activeCharacterId, setActiveCharacterId] = useState<string>(
    () => initialPreferredChar.activeId
  );

  // 🎯 activeCharacter: 100% 由最新 collection 與 activeCharacterId 即時衍生（IndexedDB 水合前絕不退回預設水月澪）
  const activeCharacter: CharacterProfile = useMemo(() => {
    if (Array.isArray(collection) && collection.length > 0) {
      const found = collection.find((c) => c.id === activeCharacterId);
      if (found) return found;
      if (!isIdbCollectionHydratedRef.current) {
        return character;
      }
      const foundById = collection.find((c) => c.id === character.id);
      if (foundById) return foundById;
      return collection[0];
    }
    return character || { ...DEFAULT_OFFICIAL_OC };
  }, [collection, activeCharacterId, character]);

  // 保證 character 本地副本與 activeCharacter (來自 collection) 0 秒雙向同步
  useEffect(() => {
    if (!isIdbCollectionHydratedRef.current) return;
    if (activeCharacter && activeCharacter.id) {
      if (activeCharacterId !== activeCharacter.id) {
        desiredActiveCharacterIdRef.current = activeCharacter.id;
        setActiveCharacterId(activeCharacter.id);
      }
      if (
        character.id !== activeCharacter.id ||
        character.name !== activeCharacter.name ||
        character.userTitle !== activeCharacter.userTitle ||
        character.avatarDataUrl !== activeCharacter.avatarDataUrl ||
        character.affectionExp !== activeCharacter.affectionExp
      ) {
        setCharacter(activeCharacter);
      }
    }
  }, [activeCharacter, activeCharacterId, character]);

  // 🎯 activeCharDisplayName / compactCharacterName: 全畫面統一使用的衍生顯示名稱
  const activeCharDisplayName = resolveCharacterDisplayName(
    activeCharacter,
    cloudAccount.displayName
  );
  const compactCharacterName = resolveCharacterDisplayName(
    activeCharacter,
    cloudAccount.displayName,
    { compact: true }
  );

  // 🛡️ 自動修復角色名稱受 Google 帳號 displayName 污染的前端狀態 Bug
  useEffect(() => {
    const userDisplay = (cloudAccount.displayName || '').trim();
    if (!userDisplay || !Array.isArray(collection) || collection.length === 0) return;

    let hasContamination = false;
    const repairedCol = collection.map((c) => {
      if (
        c.name &&
        c.name.trim().toLowerCase() === userDisplay.toLowerCase() &&
        c.real_character_name &&
        c.real_character_name.trim().toLowerCase() !== userDisplay.toLowerCase()
      ) {
        hasContamination = true;
        return {
          ...c,
          name: c.real_character_name.trim(),
          userTitle: c.userTitle || userDisplay,
        };
      }
      return c;
    });

    if (hasContamination) {
      setCollection(repairedCol);
      const activeChar =
        repairedCol.find((c) => c.id === activeCharacterId) || repairedCol[0];
      if (activeChar) {
        setCharacter(activeChar);
        setDesktopCharNameDraft(activeChar.name);
      }
    }
  }, [cloudAccount.displayName, collection, activeCharacterId]);

  const [isGeneratingOcId, setIsGeneratingOcId] = useState<string | null>(null);
  const polishCopy = getLocalizedExperiencePolishCopy(
    lang,
    getEffectiveUserTitle(activeCharacter),
    compactCharacterName
  );

  // 🌙 4. 當玩家切換語言時，預設初始角色「水月澪 (oc-mio)」、「櫻羽桃桃 (oc-momo)」與「星野露娜 (oc-luna)」（若尚未手動改為自訂名字）的顯示名稱、設定、稱呼與內建台詞自動切換為對應語言版本！
  useEffect(() => {
    const mioProfile = getLocalizedMioProfile(lang);
    const momoProfile = getLocalizedMomoProfile(lang);
    const lunaProfile = getLocalizedLunaProfile(lang);
    const localizeOfficialItem = (c: CharacterProfile): CharacterProfile => {
      if (c.id === 'oc-mio' && isDefaultMioName(c.name)) {
        const nextUserTitle =
          !c.userTitle || isDefaultUserTitle(c.userTitle)
            ? mioProfile.defaultUserTitle
            : c.userTitle;
        const adaptedPack = adaptVoicePackToUserTitle(
          mioProfile.voicePack,
          nextUserTitle,
          mioProfile.defaultUserTitle
        );
        return {
          ...c,
          name: mioProfile.name,
          sourceWork: mioProfile.sourceWork,
          personalityTag: mioProfile.personalityTag,
          customPersonality: mioProfile.personalityTag,
          userTitle: nextUserTitle,
          defaultUserTitle: mioProfile.defaultUserTitle,
          appearanceFeaturesZh: mioProfile.appearanceFeaturesZh,
          voicePack: adaptedPack,
        };
      }
      if (c.id === 'oc-momo' && isDefaultMomoName(c.name)) {
        const nextUserTitle =
          !c.userTitle || isDefaultUserTitle(c.userTitle)
            ? momoProfile.defaultUserTitle
            : c.userTitle;
        const adaptedPack = adaptVoicePackToUserTitle(
          momoProfile.voicePack,
          nextUserTitle,
          momoProfile.defaultUserTitle
        );
        return {
          ...c,
          name: momoProfile.name,
          sourceWork: momoProfile.sourceWork,
          personalityTag: momoProfile.personalityTag,
          customPersonality: momoProfile.personalityTag,
          userTitle: nextUserTitle,
          defaultUserTitle: momoProfile.defaultUserTitle,
          appearanceFeaturesZh: momoProfile.appearanceFeaturesZh,
          voicePack: adaptedPack,
        };
      }
      if (c.id === 'oc-luna' && isDefaultLunaName(c.name)) {
        const nextUserTitle =
          !c.userTitle || isDefaultUserTitle(c.userTitle)
            ? lunaProfile.defaultUserTitle
            : c.userTitle;
        const adaptedPack = adaptVoicePackToUserTitle(
          lunaProfile.voicePack,
          nextUserTitle,
          lunaProfile.defaultUserTitle
        );
        return {
          ...c,
          name: lunaProfile.name,
          sourceWork: lunaProfile.sourceWork,
          personalityTag: lunaProfile.personalityTag,
          customPersonality: lunaProfile.personalityTag,
          userTitle: nextUserTitle,
          defaultUserTitle: lunaProfile.defaultUserTitle,
          appearanceFeaturesZh: lunaProfile.appearanceFeaturesZh,
          voicePack: adaptedPack,
        };
      }
      return c;
    };

    setCollection((prev) => prev.map(localizeOfficialItem));
    setCharacter((prev) => {
      const updated = localizeOfficialItem(prev);
      if (updated === prev) {
        return prev;
      }
      const fallbackFirstLine =
        prev.id === 'oc-mio'
          ? mioProfile.voicePack.idle[0]
          : prev.id === 'oc-momo'
          ? momoProfile.voicePack.idle[0]
          : lunaProfile.voicePack.idle[0];
      setDesktopCharNameDraft(updated.name);
      setNicknameInput(getEffectiveUserTitle(updated));
      setSpeechBubble({
        id: Date.now(),
        text: updated.voicePack?.idle?.[0] || fallbackFirstLine,
        isAiGenerated: false,
        timestamp: Date.now(),
      });
      return updated;
    });
  }, [lang]);

  // 3. Wallpaper State
  const [currentWallpaper, setCurrentWallpaper] = useState<WallpaperConfig>(
    () => {
      try {
        const saved = localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.CURRENT_WP, initialAccountUid)
        );
        return saved ? JSON.parse(saved) : DEFAULT_WALLPAPERS[0];
      } catch {
        return DEFAULT_WALLPAPERS[0];
      }
    }
  );

  const [customWallpapers, setCustomWallpapers] = useState<WallpaperConfig[]>(
    () => {
      try {
        const saved = localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.CUSTOM_WPS, initialAccountUid)
        );
        return saved ? JSON.parse(saved) : [];
      } catch {
        return [];
      }
    }
  );

  // Bottom Sheet Drawer state: MUST be null (completely hidden) by default!
  // 拆分為獨立面板：'summon' (✨ 角色召喚／轉生) 與 'collection' (🎒 角色收藏庫)
  const [activeDrawer, setActiveDrawer] = useState<
    null | 'menu' | 'wallpaper' | 'summon' | 'collection'
  >(null);

  // 🔍 角色大小縮放 (50% ~ 350%，預設 100%，適應手機、平板與摺疊機展開螢幕)
  const [chibiScale, setChibiScale] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.CHIBI_SCALE, initialAccountUid)
      );
      if (saved) {
        const val = parseFloat(saved);
        if (!Number.isNaN(val) && val >= 0.5 && val <= 3.5) return val;
      }
    } catch {
      // ignore
    }
    return 1.0;
  });
  const [showScalePopover, setShowScalePopover] = useState<boolean>(false);
  const [pendingDeleteChar, setPendingDeleteChar] =
    useState<CharacterProfile | null>(null);
  const [isDeletingChar, setIsDeletingChar] = useState<boolean>(false);

  // 🍅 5. Fullscreen Pomodoro Study Companion States (番茄鐘全螢幕伴讀模式)
  const [isStudyFullscreen, setIsStudyFullscreen] = useState<boolean>(false);
  const [studyPreset, setStudyPreset] = useState<PomodoroPresetType>('25m');
  const [studyCustomMinutes, setStudyCustomMinutes] = useState<number>(25);
  const [studyTotalSeconds, setStudyTotalSeconds] = useState<number>(25 * 60);
  const [studyRemainingSeconds, setStudyRemainingSeconds] = useState<number>(
    25 * 60
  );
  const [isStudyRunning, setIsStudyRunning] = useState<boolean>(false);
  const [isStudyPaused, setIsStudyPaused] = useState<boolean>(false);
  const [studyTaskName, setStudyTaskName] = useState<string>('');
  const studyTaskNameRef = useRef<string>('');
  studyTaskNameRef.current = studyTaskName;
  const [ambientMode, setAmbientMode] = useState<AmbientSoundMode>('off');
  const [studyCompletedReward, setStudyCompletedReward] = useState<
    number | null
  >(null);
  const [showStudyConfetti, setShowStudyConfetti] = useState<boolean>(false);
  const [celebrationJumpTrigger, setCelebrationJumpTrigger] =
    useState<number>(0);
  const [studySettlementModal, setStudySettlementModal] = useState<{
    fish: number;
    exp: number;
    mins: number;
  } | null>(null);
  const pendingWakeCelebrationRef = useRef<boolean>(false);
  const confettiTimerRef = useRef<number | null>(null);

  // 4. 兩階段確認轉生視窗 State & 共享角色池 (IndexedDB) + 2 次機會 (含 1 次免費重抽) State
  const prestartedVisionPromiseRef =
    useRef<Promise<AnalyzedCharacterData> | null>(null);
  const pendingSummonModeRef = useRef<'ai_reincarnate' | 'direct_original'>(
    'ai_reincarnate'
  );

  const [reincarnationStep, setReincarnationStep] = useState<0 | 1 | 2 | 3>(0);
  const [summonMode, setSummonMode] = useState<
    'ai_reincarnate' | 'direct_original'
  >('ai_reincarnate');
  // 🖼️ 原圖直出不重繪模式專屬 State（0 AI 消耗、保留原圖/純本地去背切換、選填名稱與自訂台詞、5 秒短片免費直出）
  const [directRemoveBg, setDirectRemoveBg] = useState<boolean>(false);
  const [directProcessedUrl, setDirectProcessedUrl] = useState<string | null>(
    null
  );
  const [isProcessingDirectBg, setIsProcessingDirectBg] =
    useState<boolean>(false);
  const [directCustomLinesInput, setDirectCustomLinesInput] =
    useState<string>('');
  const [freeRerollsLeft, setFreeRerollsLeft] = useState<number>(0);
  // 🎬 通道 A 專屬：AI 魔法轉生觀看獎勵廣告門檻（`REQUIRED_SUMMON_ADS = 2` 部即可立即召喚，與通道 B 插頁廣告 100% 隔離）
  const [summonAdWatchedCount, setSummonAdWatchedCount] = useState<number>(() =>
    getSavedSummonRewardedProgress()
  );
  // 🎬 看完獎勵廣告後若雲端生圖失敗的持久化保護標記（免重看廣告直接免費重試，直到該次召喚成功為止）
  const [hasFreeAdRetry, setHasFreeAdRetry] = useState<boolean>(() =>
    getSavedFreeAdRetryFlag()
  );
  const updateFreeAdRetryState = (next: boolean) => {
    setHasFreeAdRetry(next);
    saveFreeAdRetryFlag(next);
  };
  const [isPrecheckingSummon, setIsPrecheckingSummon] =
    useState<boolean>(false);
  const [purchasingProductSku, setPurchasingProductSku] = useState<string | null>(
    null
  );
  const [billingToastBanner, setBillingToastBanner] =
    useState<BillingToastBannerData | null>(null);
  const billingToastTimerRef = useRef<number | null>(null);
  const [billingDiagnosticModal, setBillingDiagnosticModal] =
    useState<BillingDiagnosticModalData | null>(null);

  const showHighZBillingToast = useCallback(
    (
      tone: 'error' | 'warn' | 'info' | 'success',
      title: string,
      detail: string,
      durationMs = 5500
    ) => {
      if (billingToastTimerRef.current !== null) {
        window.clearTimeout(billingToastTimerRef.current);
        billingToastTimerRef.current = null;
      }
      const nextId = Date.now();
      setBillingToastBanner({ id: nextId, tone, title, detail });
      if (durationMs > 0) {
        billingToastTimerRef.current = window.setTimeout(() => {
          setBillingToastBanner((prev) => (prev?.id === nextId ? null : prev));
        }, durationMs);
      }
    },
    []
  );

  const buildBillingTroubleshootingHints = (
    res: Partial<NativeBillingPurchaseResult> & {
      productId: string;
      env?: NativeBillingEnvDiagnostics;
    }
  ): string[] => {
    const hints: string[] = [];
    const env = res.env;
    const codeName = res.errorCodeName || '';
    const unfetched = res.unfetchedReason || '';

    if (
      codeName === 'NOT_ANDROID_NATIVE_BRIDGE' ||
      codeName === 'MISSING_PURCHASE_BRIDGE'
    ) {
      hints.push(
        '目前是在瀏覽器 / 非 Android 原生 WebView 環境執行，無法喚醒 Google Play 結帳視窗；請在 Android 手機安裝測試軌道或正式 Release 安裝包。'
      );
    }
    if (env?.isDebuggable) {
      hints.push(
        '目前安裝包為 Debug 可除錯版本（isDebuggable = true），Google Play 商店可能會拒絕未授權帳號或阻擋商品查詢，請使用 Release 簽章版本測試。'
      );
    }
    if (env && env.isFromPlayStore === false) {
      hints.push(
        `目前安裝來源為「${env.installerPackage || 'adb / 手動側載'}」（非 Google Play 商店 com.android.vending）。建議透過 Google Play Console「內部測試 / 封閉測試」連結下載安裝後再結帳。`
      );
    }
    if (env && env.playStoreInstalled === false) {
      hints.push(
        '裝置未安裝 Google Play 商店 (com.android.vending)，無法使用 Google Play Billing（請確認模擬器含 Google Play 服務或換用實體 Android 手機）。'
      );
    }
    if (
      unfetched === 'PRODUCT_NOT_FOUND' ||
      codeName === 'ITEM_UNAVAILABLE' ||
      res.errorCode === 4
    ) {
      hints.push(
        `請至 Google Play Console → 營利 → 商品 / 訂閱，逐字核對 ID「${res.productId}」是否已建立且設為【已啟用 (Active)】，並確認目前的 Google 帳號已加入「授權測試人員 (License Testers)」。`
      );
    }
    if (unfetched === 'NO_ELIGIBLE_OFFER') {
      hints.push(
        `訂閱商品「${res.productId}」缺少有效的 Base Plan（基本方案）或優惠 Offer，請在 Play Console 確認基本方案為「已啟用」且支援目前地區。`
      );
    }
    if (codeName === 'DEVELOPER_ERROR' || res.errorCode === 5) {
      hints.push(
        'DEVELOPER_ERROR (5)：常見原因為簽章憑證 SHA-1 與 Google Play Console 不一致、套件 ID 不符 (`com.wilson.chibimate`) 或版號尚未上傳至 Play Console 測試軌道。'
      );
    }
    if (codeName === 'BILLING_UNAVAILABLE' || res.errorCode === 3) {
      hints.push(
        'BILLING_UNAVAILABLE (3)：裝置未登入 Google Play 帳號、Play 商店版本過舊、或目前帳號所在地區不支援 Google Play 內購。'
      );
    }
    if (codeName === 'NETWORK_ERROR' || res.errorCode === 12) {
      hints.push('目前裝置網路不穩或離線，請確認 Wi-Fi / 行動網路連線後重試。');
    }
    if (codeName === 'ITEM_ALREADY_OWNED' || res.errorCode === 7) {
      hints.push('系統偵測到此商品已購買尚未消耗，請點擊「🔄 恢復購買」立即同步補發。');
    }
    if (hints.length === 0) {
      hints.push(
        `請確認已在 Play Console 上架並啟用「${res.productId}」，且此版本 (` +
          (env?.versionName ? `v${env.versionName} / code ${env.versionCode}` : 'Android Release') +
          ') 已發布到內部測試或封閉測試軌道。'
      );
    }
    return hints;
  };
  const [sessionVersions, setSessionVersions] = useState<
    CachedCharacterVersion[]
  >([]);
  const [selectedVersionIdx, setSelectedVersionIdx] = useState<number>(0);
  const [spriteRenderNonce, setSpriteRenderNonce] = useState<number>(() =>
    Date.now()
  );

  const [progressStatusText, setProgressStatusText] = useState<string>('');
  const [apiErrorMessage, setApiErrorMessage] = useState<string | null>(null);
  const [previewPoseExpr, setPreviewPoseExpr] =
    useState<ChibiExpression>('NORMAL');
  const [uploadedOrigUrl, setUploadedOrigUrl] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<SummonVisionResult | null>(
    null
  );
  const [generatedChibiPng, setGeneratedChibiPng] = useState<string | null>(
    null
  );
  const [generatedSpriteSheet, setGeneratedSpriteSheet] =
    useState<ChibiSpriteSheet | null>(null);

  // 階段一與階段三編輯欄位（角色名稱/出處作品、角色個性、她對你的專屬稱呼、中文外觀關鍵特徵）
  const [isAnalyzingStep1, setIsAnalyzingStep1] = useState<boolean>(false);
  const [draftName, setDraftName] = useState('');
  const [draftWork, setDraftWork] = useState('');
  const [draftCapsule, setDraftCapsule] =
    useState<SoulPersonalityCapsule>('溫柔');
  const [draftCustomTrait, setDraftCustomTrait] = useState('');
  const [draftUserTitle, setDraftUserTitle] = useState(() =>
    getLocalizedMioProfile(getCurrentLanguage()).defaultUserTitle
  );
  const [draftFeaturesZh, setDraftFeaturesZh] = useState('');
  const [draftVoicePack, setDraftVoicePack] = useState<VoicePack>(
    () => getLocalizedMioProfile(getCurrentLanguage()).voicePack
  );
  const [isRegeneratingLines, setIsRegeneratingLines] = useState(false);

  // 已召喚角色（桌面與收藏櫃）隨時自訂「角色名稱」、「自訂日常台詞」與「她對我的稱呼 / 我的暱稱」
  const [desktopCharNameDraft, setDesktopCharNameDraft] = useState<string>(
    () =>
      resolveCharacterDisplayName(activeCharacter, cloudAccount.displayName)
  );
  const [desktopCustomLinesDraft, setDesktopCustomLinesDraft] =
    useState<string>(() => activeCharacter.customDailyLines || '');
  const [nicknameInput, setNicknameInput] = useState<string>(() =>
    getEffectiveUserTitle(activeCharacter)
  );
  const draftUserTitleInputRef = useRef<HTMLInputElement | null>(null);
  const desktopUserTitleInputRef = useRef<HTMLInputElement | null>(null);

  // 僅在切換角色（activeCharacter.id 變更）或名字校正時同步輸入框初始值，絕不在玩家打字/退格時覆蓋！
  useEffect(() => {
    setDesktopCharNameDraft(
      resolveCharacterDisplayName(activeCharacter, cloudAccount.displayName)
    );
    setDesktopCustomLinesDraft(activeCharacter.customDailyLines || '');
    setNicknameInput(getEffectiveUserTitle(activeCharacter));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCharacter.id, activeCharacter.name]);

  // Overhead Manga Speech Bubble (fades out after 4 seconds)
  const [speechBubble, setSpeechBubble] = useState<SpeechBubbleData | null>({
    id: 1,
    text: tr(
      character.voicePack?.idle?.[0] ||
        getLocalizedMioProfile(getCurrentLanguage()).voicePack.idle[0]
    ),
    expression: 'HAPPY',
    isAiGenerated: false,
    timestamp: Date.now(),
  });
  const [forcedExpression, setForcedExpression] =
    useState<ChibiExpression | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isChatSending, setIsChatSending] = useState(false);
  const [chatHistory, setChatHistory] = useState<
    { role: string; content: string }[]
  >(() => {
    try {
      const raw = localStorage.getItem(
        `chibimate_chat_history_${cloudAccount.uid || 'guest'}_${character.id || 'oc-mio'}`
      );
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter(
              (m) =>
                m &&
                typeof m.role === 'string' &&
                typeof m.content === 'string' &&
                m.content.trim().length > 0
            )
            .slice(-24);
        }
      }
    } catch {
      // ignore storage read error
    }
    return [];
  });

  // 切換角色或帳號時，載入該角色專屬的最近 24 句對話歷史（確保免費玩家中途升級 VIP 也能立即銜接前 20 句記憶！）
  useEffect(() => {
    try {
      const key = `chibimate_chat_history_${cloudAccount.uid || 'guest'}_${character.id || 'oc-mio'}`;
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setChatHistory(
            parsed
              .filter(
                (m) =>
                  m &&
                  typeof m.role === 'string' &&
                  typeof m.content === 'string' &&
                  m.content.trim().length > 0
              )
              .slice(-24)
          );
          return;
        }
      }
    } catch {
      // ignore
    }
    setChatHistory([]);
  }, [character.id, cloudAccount.uid]);

  // 將單一角色的對話歷史持久化保存在本機（保留最近 24 句，高於 VIP 20 句上限，絕不在儲存時砍成 6 句）
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    const key = `chibimate_chat_history_${cloudAccount.uid || 'guest'}_${character.id || 'oc-mio'}`;
    safeLocalStorageSetItem(key, JSON.stringify(chatHistory.slice(-24)));
  }, [chatHistory, character.id, cloudAccount.uid]);

  const wpFileInputRef = useRef<HTMLInputElement | null>(null);
  const summonFileInputRef = useRef<HTMLInputElement | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const lastEventTimeRef = useRef<Record<string, number>>({});

  // Persist states to Per-Account LocalStorage (`chibimate_save_${userId}` / `chibimate_save_guest`) & IndexedDB safely
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
      String(fishCount)
    );
  }, [fishCount, cloudAccount.uid]);

  // 📱 桌面伴遊與動態桌布面板 & ⚙️ 系統設定面板 & 🎁 開局 Google 登入引導與帳號繼承歡迎彈窗開關 State
  const [desktopPetModalOpen, setDesktopPetModalOpen] =
    useState<boolean>(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);
  const [onboardingAuthModalOpen, setOnboardingAuthModalOpen] =
    useState<boolean>(false);
  const [isSigningInOnboarding, setIsSigningInOnboarding] =
    useState<boolean>(false);
  const hasDismissedOnboardingThisSessionRef = useRef<boolean>(false);

  // 🔙 Android 系統返回鍵＆側滑返回手勢三層狀態堆疊與「主頁連按兩次退出」狀態
  const [watchingStore5sAd, setWatchingStore5sAd] = useState<boolean>(false);
  const [isLoadingAdMobVideo, setIsLoadingAdMobVideo] =
    useState<boolean>(false);
  const [isChatInputFocused, setIsChatInputFocused] = useState<boolean>(false);
  const [backExitToastVisible, setBackExitToastVisible] =
    useState<boolean>(false);
  const lastBackPressTimeRef = useRef<number>(0);
  const lastBackEventHandledAtRef = useRef<number>(0);
  const backExitToastTimerRef = useRef<number | null>(null);

  // 記錄啟動時因離線番茄鐘到期而待加總的好感度 EXP，確保 IndexedDB 載入完成後不會覆蓋剛補發的 EXP
  const pendingStartupPomodoroExpRef = useRef<{
    charId: string;
    addExp: number;
  } | null>(null);

  // M3: 當對應帳號 (`cloudAccount.uid`) 啟動或切換時，從該帳號專屬的 IndexedDB 載入完整收藏角色與自訂桌布（並過濾已刪除角色墓碑）
  useEffect(() => {
    let cancelled = false;
    const scopeUid = cloudAccount.uid;
    isIdbCollectionHydratedRef.current = false;
    isIdbWallpapersHydratedRef.current = false;

    loadCollectionFromIdb(scopeUid)
      .then((idbCol) => {
        if (
          cancelled ||
          isSwitchingAccountRef.current ||
          activeAccountUidRef.current !== scopeUid
        ) {
          return;
        }
        const deletedSet = new Set(loadDeletedCharacterIds(scopeUid));
        if (Array.isArray(idbCol) && idbCol.length > 0) {
          let sanitizedCol = sanitizeCharacterCollectionList(
            idbCol.filter(
              (c) =>
                c &&
                (isOfficialOriginalCharacterId(c.id) || !deletedSet.has(c.id))
            )
          );
          const pendingExp = pendingStartupPomodoroExpRef.current;
          if (pendingExp && pendingExp.addExp > 0) {
            pendingStartupPomodoroExpRef.current = null;
            sanitizedCol = sanitizedCol.map((c) => {
              if (c.id !== pendingExp.charId) return c;
              const prevInfo = getAffectionInfo(c.affectionExp);
              const nextExp = prevInfo.totalExp + pendingExp.addExp;
              const nextInfo = getAffectionInfo(nextExp);
              return {
                ...c,
                affectionExp: nextExp,
                affectionLevel: nextInfo.level,
              };
            });
          }
          const studyCharId = getSavedActiveStudyCharacterId();
          const targetId =
            studyCharId ||
            desiredActiveCharacterIdRef.current ||
            activeCharacterId;
          const preferDefaultMio =
            Boolean(shouldMigrateToDefaultMioRef.current) && !studyCharId;
          shouldMigrateToDefaultMioRef.current = false;
          const matchedFromIdb =
            (preferDefaultMio
              ? sanitizedCol.find((c) => c.id === 'oc-mio')
              : undefined) ||
            sanitizedCol.find((c) => c.id === targetId) ||
            sanitizedCol.find((c) => c.id === activeCharacterId) ||
            sanitizedCol.find((c) => c.id === character.id) ||
            sanitizedCol[0] ||
            DEFAULT_OFFICIAL_OC;

          isIdbCollectionHydratedRef.current = true;
          desiredActiveCharacterIdRef.current = matchedFromIdb.id;
          setCollection(sanitizedCol);
          setActiveCharacterId(matchedFromIdb.id);
          setCharacter(matchedFromIdb);
          setDesktopCharNameDraft(
            resolveCharacterDisplayName(
              matchedFromIdb,
              cloudAccount.displayName
            )
          );
          setNicknameInput(getEffectiveUserTitle(matchedFromIdb));
          setDesktopCustomLinesDraft(matchedFromIdb.customDailyLines || '');
          if (preferDefaultMio && matchedFromIdb.id === 'oc-mio') {
            setSpeechBubble({
              id: Date.now(),
              text:
                matchedFromIdb.voicePack?.idle?.[0] ||
                getLocalizedMioProfile(getCurrentLanguage()).voicePack.idle[0],
              expression: 'HAPPY',
              isAiGenerated: false,
              timestamp: Date.now(),
            });
          }
        } else {
          isIdbCollectionHydratedRef.current = true;
        }
      })
      .catch(() => {
        if (!cancelled && activeAccountUidRef.current === scopeUid) {
          isIdbCollectionHydratedRef.current = true;
        }
      });

    loadCustomWallpapersFromIdb(scopeUid)
      .then((idbWps) => {
        if (
          cancelled ||
          isSwitchingAccountRef.current ||
          activeAccountUidRef.current !== scopeUid
        ) {
          return;
        }
        isIdbWallpapersHydratedRef.current = true;
        if (Array.isArray(idbWps) && idbWps.length > 0) {
          setCustomWallpapers(idbWps);
          setCurrentWallpaper((prev) => {
            const matchedWp = idbWps.find((w) => w.id === prev.id);
            return matchedWp || prev;
          });
        }
      })
      .catch(() => {
        if (!cancelled && activeAccountUidRef.current === scopeUid) {
          isIdbWallpapersHydratedRef.current = true;
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current || !isIdbCollectionHydratedRef.current) {
      return;
    }
    // 嚴禁將含有 Base64 圖片字串的角色資料寫入 localStorage！僅保留輕量 ID、名稱與好感度數值索引
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.CURRENT_CHAR, cloudAccount.uid),
      JSON.stringify(stripBase64FromCharacterForLocalStorage(character))
    );
    // 自動將當前角色 4 大姿勢與專屬台詞（依當前 12 國語言）同步至 Android 原生動態桌布與跨 App 懸浮寵
    syncCharacterToDesktopNative(character).catch(() => {});
  }, [character, cloudAccount.uid, lang]);

  useEffect(() => {
    if (isSwitchingAccountRef.current || !isIdbCollectionHydratedRef.current) {
      return;
    }
    // R4-4 / M3: 角色收藏庫改為僅存於 IndexedDB，停止將整包 Base64 JSON 雙寫至 localStorage
    saveCollectionToIdb(collection, cloudAccount.uid).catch(() => {});
    try {
      localStorage.removeItem(
        getScopedStorageKey(STORAGE_KEYS.COLLECTION, cloudAccount.uid)
      );
    } catch {
      // ignore
    }
  }, [collection, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    // 嚴禁將含有 Base64 圖片字串的自訂桌布寫入 localStorage！僅保留輕量桌布索引
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.CURRENT_WP, cloudAccount.uid),
      JSON.stringify(stripBase64FromWallpaperForLocalStorage(currentWallpaper))
    );
  }, [currentWallpaper, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current || !isIdbWallpapersHydratedRef.current) {
      return;
    }
    // R4-4 / M3: 自訂桌布改為僅存於 IndexedDB，停止將整包 Base64 JSON 雙寫至 localStorage
    saveCustomWallpapersToIdb(customWallpapers, cloudAccount.uid).catch(
      () => {}
    );
    try {
      localStorage.removeItem(
        getScopedStorageKey(STORAGE_KEYS.CUSTOM_WPS, cloudAccount.uid)
      );
    } catch {
      // ignore
    }
  }, [customWallpapers, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.ACTIVITY_MODE, cloudAccount.uid),
      activityMode
    );
  }, [activityMode, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.CHIBI_SCALE, cloudAccount.uid),
      String(chibiScale)
    );
  }, [chibiScale, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.IS_VIP, cloudAccount.uid),
      String(isVip)
    );
  }, [isVip, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    const key = getScopedStorageKey(
      STORAGE_KEYS.VIP_EXPIRES_AT,
      cloudAccount.uid
    );
    if (vipExpiresAt) {
      safeLocalStorageSetItem(key, String(vipExpiresAt));
    } else {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
  }, [vipExpiresAt, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.VIP_LAST_DAILY, cloudAccount.uid),
      lastVipDailyDate
    );
  }, [lastVipDailyDate, cloudAccount.uid]);

  // H3 + 嚴格鎖定 2099/12/31 站長 VIP 權限：非站長帳號若被誤寫 2099/12/31 或已到期，自動將其 VIP 修正回 isVip: false, vipExpiresAt: null
  useEffect(() => {
    const isWebmaster =
      cloudAccount.isLoggedIn && isAdminEmail(cloudAccount.email);
    if (!isWebmaster && isAdminVipTimestamp(vipExpiresAt)) {
      setIsVip(false);
      setVipExpiresAt(null);
      setLastVipMonthlyGrantMonth('');
      toggleFloatingOverlayPet(
        false,
        character,
        loadDesktopPetSettings()
      ).catch(() => {});
      return;
    }
    if (!isVip) return;
    if (isWebmaster) {
      return;
    }
    if (!isVipActiveNow(isVip, vipExpiresAt)) {
      setIsVip(false);
      toggleFloatingOverlayPet(
        false,
        character,
        loadDesktopPetSettings()
      ).catch(() => {});
    }
  }, [isVip, vipExpiresAt, character, cloudAccount.isLoggedIn, cloudAccount.email]);

  // 👑 當玩家首次開通或續訂 Mochi VIP 月卡時（以本地月份 YYYY-MM 紀錄，讀取端相容舊純數字時間字串視為已紀錄），開通首日立即獲贈 +2 張 🎟️ 魔法召喚券！
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    const isWebmaster =
      cloudAccount.isLoggedIn && isAdminEmail(cloudAccount.email);
    if (!isWebmaster && isAdminVipTimestamp(vipExpiresAt)) return;
    if (!isVipActiveNow(isVip, vipExpiresAt)) return;
    const currentMonthKey = getLocalMonthKey();
    if (!currentMonthKey) return;
    if (isLegacyNumericVipGrantTimestamp(lastVipMonthlyGrantMonth)) {
      setLastVipMonthlyGrantMonth(currentMonthKey);
      return;
    }
    if (!hasRecordedVipGrantForMonth(lastVipMonthlyGrantMonth, currentMonthKey)) {
      setLastVipMonthlyGrantMonth(currentMonthKey);
      setSummonTickets((prev) => prev + 2);
    }
  }, [
    isVip,
    vipExpiresAt,
    lastVipMonthlyGrantMonth,
    cloudAccount.isLoggedIn,
    cloudAccount.email,
  ]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.LAST_CHECK_IN_DATE, cloudAccount.uid),
      lastCheckInDate
    );
  }, [lastCheckInDate, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(
        STORAGE_KEYS.LAST_CHECK_IN_UTC_DATE,
        cloudAccount.uid
      ),
      lastCheckInUtcDate
    );
  }, [lastCheckInUtcDate, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.TOTAL_CHECK_IN_DAYS, cloudAccount.uid),
      String(totalCheckInDays)
    );
  }, [totalCheckInDays, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(
        STORAGE_KEYS.LAST_VIP_MONTHLY_GRANT_MONTH,
        cloudAccount.uid
      ),
      lastVipMonthlyGrantMonth
    );
  }, [lastVipMonthlyGrantMonth, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, cloudAccount.uid),
      String(summonTickets)
    );
  }, [summonTickets, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(
        STORAGE_KEYS.HAS_CLAIMED_GOOGLE_BIND_REWARD,
        cloudAccount.uid
      ),
      String(hasClaimedGoogleBindReward)
    );
  }, [hasClaimedGoogleBindReward, cloudAccount.uid]);

  useEffect(() => {
    safeLocalStorageSetItem(
      STORAGE_KEYS.CLAIMED_GOOGLE_UIDS,
      JSON.stringify(claimedGoogleUids)
    );
  }, [claimedGoogleUids]);

  useEffect(() => {
    safeLocalStorageSetItem(
      STORAGE_KEYS.CLOUD_ACCOUNT,
      JSON.stringify(cloudAccount)
    );
  }, [cloudAccount]);

  // 同步將當前帳號的統一輕量存檔快照寫入 `chibimate_save_${userId}`（未登入訪客則為 `chibimate_save_guest`）
  useEffect(() => {
    if (isSwitchingAccountRef.current || !isIdbCollectionHydratedRef.current) {
      return;
    }
    const accountSaveKey = getAccountSaveKey(cloudAccount.uid);
    const snapshot = {
      uid: cloudAccount.uid,
      email: cloudAccount.email,
      fishCount,
      summonTickets,
      isVip,
      vipExpiresAt,
      hasClaimedGoogleBindReward,
      lastCheckInDate,
      totalCheckInDays,
      lastVipMonthlyGrantMonth,
      activeCharacterId: character.id,
      characterIds: collection.map((c) => c.id),
      chibiScale,
      updatedAt: Date.now(),
    };
    safeLocalStorageSetItem(accountSaveKey, JSON.stringify(snapshot));
  }, [
    cloudAccount.uid,
    cloudAccount.email,
    fishCount,
    summonTickets,
    isVip,
    vipExpiresAt,
    hasClaimedGoogleBindReward,
    lastCheckInDate,
    totalCheckInDays,
    lastVipMonthlyGrantMonth,
    character.id,
    collection,
    chibiScale,
  ]);

  const handleOpenRewardAd = (tab: CommercialModalTab = 'store') => {
    setCommercialModalTab(tab);
    setCommercialModalOpen(true);
  };

  // Display overhead text bubble (durationMs = 0 keeps the bubble visible while waiting for AI response)
  const showBubble = useCallback(
    (
      text: string,
      expression?: ChibiExpression,
      isAiGenerated: boolean = false,
      durationMs: number = 5500
    ) => {
      if (bubbleTimerRef.current) {
        window.clearTimeout(bubbleTimerRef.current);
        bubbleTimerRef.current = null;
      }
      const rawLocalized = isAiGenerated ? text : tr(text);
      const safeText = (rawLocalized || '').trim();
      if (!safeText) {
        console.error('[ChibiMate] Blocked empty speech bubble text:', {
          text,
          isAiGenerated,
        });
        return;
      }
      setSpeechBubble({
        id: Date.now() + Math.random(),
        text: safeText,
        expression,
        isAiGenerated,
        timestamp: Date.now(),
      });
      if (expression) {
        setForcedExpression(expression);
      }
      if (durationMs > 0) {
        bubbleTimerRef.current = window.setTimeout(() => {
          setSpeechBubble(null);
        }, durationMs);
      }
    },
    []
  );

  // Initial welcome bubble 4s fade-out
  useEffect(() => {
    bubbleTimerRef.current = window.setTimeout(() => {
      setSpeechBubble(null);
    }, 4000);
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  // ❤️ 桌寵撫摸好感度系統 (Affection System) 與 🎁 互動不定時驚喜送禮機制 State
  const lastAffectionExpTimeRef = useRef<number>(0);
  const rewardToastTimerRef = useRef<number | null>(null);
  const [hasWalkingGiftBox, setHasWalkingGiftBox] = useState<boolean>(false);
  const [dailySurpriseGiftCount, setDailySurpriseGiftCount] = useState<number>(
    () => getDailySurpriseGiftCount()
  );
  const [floatingRewardToast, setFloatingRewardToast] = useState<{
    id: number;
    text: string;
    subtext?: string;
    isLevelUp?: boolean;
  } | null>(null);

  const showFloatingRewardToast = useCallback(
    (
      text: string,
      subtext?: string,
      isLevelUp: boolean = false,
      durationMs: number = 4200
    ) => {
      if (rewardToastTimerRef.current) {
        window.clearTimeout(rewardToastTimerRef.current);
        rewardToastTimerRef.current = null;
      }
      setFloatingRewardToast({
        id: Date.now() + Math.random(),
        text: tr(text),
        subtext: subtext ? tr(subtext) : undefined,
        isLevelUp,
      });
      rewardToastTimerRef.current = window.setTimeout(() => {
        setFloatingRewardToast(null);
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    registerStorageToastListener((msg) => {
      showFloatingRewardToast(msg, undefined, false, 5500);
    });
    return () => {
      registerStorageToastListener(null);
    };
  }, [showFloatingRewardToast]);

  // 🎁 定時散步撿寶：當桌寵在主畫面待機散步時，每隔 3 ～ 5 分鐘在頭頂冒出一個跳動發光的「🎁 驚喜禮物盒」圖示！
  useEffect(() => {
    if (isStudyFullscreen || hasWalkingGiftBox) return;
    if (getDailySurpriseGiftCount() >= MAX_DAILY_SURPRISE_GIFTS) return;

    const randomDelayMs = (180 + Math.floor(Math.random() * 121)) * 1000; // 3 ~ 5 分鐘 (180s ~ 300s)
    const timer = window.setTimeout(() => {
      const usedToday = getDailySurpriseGiftCount();
      setDailySurpriseGiftCount(usedToday);
      if (usedToday < MAX_DAILY_SURPRISE_GIFTS && !isStudyFullscreen) {
        setHasWalkingGiftBox(true);
        const activeTitle = getEffectiveUserTitle(character);
        showBubble(
          activeTitle
            ? `🎁 ${activeTitle}快看！我剛剛在桌面上散步時撿到一個閃亮亮的驚喜禮物盒耶，快點開領取吧✨`
            : `🎁 快看！我剛剛在桌面上散步時撿到一個閃亮亮的驚喜禮物盒耶，快點開領取吧✨`,
          'HAPPY',
          false,
          6500
        );
      }
    }, randomDelayMs);

    return () => window.clearTimeout(timer);
  }, [
    isStudyFullscreen,
    hasWalkingGiftBox,
    dailySurpriseGiftCount,
    character,
    showBubble,
  ]);

  // 點擊頭頂「🎁 驚喜禮物盒」領取散步驚喜小魚乾 (1 ~ 3 🐟)
  const handleClaimWalkingGiftBox = useCallback(() => {
    setHasWalkingGiftBox(false);
    const activeUserTitle = getEffectiveUserTitle(character);
    const addr = activeUserTitle || '你';

    const usedToday = getDailySurpriseGiftCount();
    if (usedToday >= MAX_DAILY_SURPRISE_GIFTS) {
      setDailySurpriseGiftCount(usedToday);
      showBubble(
        `嘿嘿～今天的 6 個散步驚喜禮物都已經送給${addr}囉，明天再幫你尋寶喔❤️`,
        'HAPPY',
        false,
        5000
      );
      return;
    }

    const nextUsed = incrementDailySurpriseGiftCount();
    setDailySurpriseGiftCount(nextUsed);
    const giftFish = Math.floor(Math.random() * 3) + 1;

    // 同時增加 +2 好感經驗值（若超過 5 秒冷卻）並檢查是否升等
    const now = Date.now();
    const canGainExp =
      now - lastAffectionExpTimeRef.current >= AFFECTION_COOLDOWN_MS;
    const prevInfo = getAffectionInfo(character.affectionExp);
    const nextExp = canGainExp
      ? prevInfo.totalExp + AFFECTION_EXP_PER_PET
      : prevInfo.totalExp;
    if (canGainExp) {
      lastAffectionExpTimeRef.current = now;
    }
    const nextInfo = getAffectionInfo(nextExp);
    const didLevelUp = nextInfo.level > prevInfo.level;
    const totalGrantedFish =
      giftFish + (didLevelUp ? LEVEL_UP_BONUS_FISH : 0);

    const updatedChar: CharacterProfile = {
      ...character,
      affectionExp: nextExp,
      affectionLevel: nextInfo.level,
    };
    setCharacter(updatedChar);
    setCollection((prev) =>
      prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
    );
    setFishCount((f) => f + totalGrantedFish);

    if (didLevelUp) {
      showFloatingRewardToast(
        `🎉 好感度提升至 ${nextInfo.fullLabel}！`,
        `🎁 散步禮物 +${giftFish} 🐟 ＆ 升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟`,
        true,
        6000
      );
      showBubble(
        getAffectionLevelUpDialogueLine(
          nextInfo.level,
          nextInfo.title,
          character.name,
          activeUserTitle
        ),
        'HAPPY',
        false,
        6500
      );
    } else {
      showFloatingRewardToast(
        `🎁 驚喜送禮！獲得 🐟 小魚乾 x${giftFish}`,
        `今日驚喜掉寶：${nextUsed}/${MAX_DAILY_SURPRISE_GIFTS} 次`,
        false,
        4500
      );
      showBubble(
        pickSurpriseGiftDialogueLine(character.name, activeUserTitle, true),
        'HAPPY',
        false,
        6000
      );
    }
  }, [character, showBubble, showFloatingRewardToast]);

  // Map AI emotion tag ("idle" | "happy" | "angry" | "panic") to ChibiExpression
  const mapAiEmotionToExpression = (
    emotion: 'idle' | 'happy' | 'angry' | 'panic'
  ): ChibiExpression => {
    if (emotion === 'happy') return 'HAPPY';
    if (emotion === 'angry') return 'ANGRY';
    if (emotion === 'panic') return 'PANIC';
    return 'NORMAL';
  };

  // Physics event trigger -> Heavy Drop / 5x Poke / Petting / Study Distracted
  const handlePhysicsEvent = useCallback(
    async (eventType: PhysicsEventType) => {
      if (isChatSending) return; // Never interrupt active user chat request!
      const now = Date.now();
      const cooldown =
        eventType === 'IDLE_CHAT'
          ? 450
          : eventType === 'PETTING_LOVE'
          ? 650
          : eventType === 'STUDY_TAP_PET' ||
            eventType === 'STUDY_DRAG_START' ||
            eventType === 'STUDY_DRAG_DROP' ||
            eventType === 'STUDY_DISTRACTED'
          ? 1600
          : eventType === 'GRABBED'
          ? 3000
          : 2500;
      if (now - (lastEventTimeRef.current[eventType] || 0) < cooldown) {
        return;
      }
      lastEventTimeRef.current[eventType] = now;

      const activeUserTitle = getEffectiveUserTitle(character);
      const addr = activeUserTitle || '你';

      // 🍅 【情境 A：番茄鐘期間 — 玩家伸手「摸頭 / 戳她 (Tap / Pet)」時的反應（100% 讀取本地 voicePack，0 API 消耗）】
      if (eventType === 'STUDY_TAP_PET' || eventType === 'STUDY_DISTRACTED') {
        const defaultTapLines = [
          `欸～手怎麼又伸過來摸我頭了？現在還在番茄鐘倒數喔，快把視線移回課本/工作上，等響鈴再讓你摸個夠！`,
          `抓到了！${addr}又在偷懶摸我對不對？快點專心，我就在這裡陪你！`,
          `不行不行！現在禁止摸頭撒嬌！先把這段進度完成，等一下再獎勵你摸我啦！`,
        ];
        const tapPool =
          Array.isArray(character.voicePack?.studyTap) &&
          character.voicePack!.studyTap!.length > 0
            ? character.voicePack!.studyTap!
            : defaultTapLines;
        const chosenTapLine = pickNonRepeatingLine(tapPool, 'study_tap');

        showBubble(chosenTapLine, 'ANGRY', false, 6000);
        return;
      }

      // 🍅 【情境 B-1：番茄鐘期間 — 玩家「抓起她搖晃 / 拖曳玩她 (Drag / Shake)」時的反應（100% 本地 voicePack）】
      if (eventType === 'STUDY_DRAG_START') {
        const defaultDragStartLines = [
          `哇啊啊別抓我起來晃啦！${
            activeUserTitle ? `${activeUserTitle}你` : '你'
          }現在應該要握著筆專心，不是握著我玩啦！快放我下來乖乖去專注！`,
          `喂——！番茄鐘還在跑耶，把桌寵抓起來甩是不會讓作業自己寫完的喔！快去專心啦！`,
        ];
        const dragPool =
          Array.isArray(character.voicePack?.studyDrag) &&
          character.voicePack!.studyDrag!.length > 0
            ? character.voicePack!.studyDrag!.slice(0, 2)
            : defaultDragStartLines;
        const chosenDragLine = pickNonRepeatingLine(
          dragPool,
          'study_drag_start'
        );

        showBubble(chosenDragLine, 'PANIC', false, 5500);
        return;
      }

      // 🍅 【情境 B-2：番茄鐘期間 — 玩家「把她丟下 / 放下 (Drop)」時的反應（100% 本地 voicePack）】
      if (eventType === 'STUDY_DRAG_DROP') {
        const dragPool = character.voicePack?.studyDrag;
        const defaultDropLine = `救命啊頭好暈～${addr}再玩我今天的進度就要做不完了啦！快點回座位專心！`;
        const chosenDropLine =
          Array.isArray(dragPool) && dragPool.length >= 3
            ? dragPool[2]
            : Array.isArray(dragPool) && dragPool.length > 0
            ? dragPool[dragPool.length - 1]
            : defaultDropLine;

        showBubble(chosenDropLine, 'ANGRY', false, 6000);
        return;
      }

      const isActiveMomo =
        character.id === 'oc-momo' || isDefaultMomoName(character.name);
      const isActiveLuna =
        !isActiveMomo &&
        (character.id === 'oc-luna' || isDefaultLunaName(character.name));
      const currentStarterPack = isActiveMomo
        ? getLocalizedMomoProfile(getCurrentLanguage()).voicePack
        : isActiveLuna
        ? getLocalizedLunaProfile(getCurrentLanguage()).voicePack
        : getLocalizedMioProfile(getCurrentLanguage()).voicePack;

      if (eventType === 'GRABBED') {
        const dragLines =
          Array.isArray(character.voicePack?.drag) &&
          character.voicePack!.drag.length > 0
            ? character.voicePack!.drag
            : currentStarterPack.drag;
        const line = pickNonRepeatingLine(dragLines, 'grabbed_drag');
        showBubble(line, 'PANIC', false, 4000);
        return;
      }

      // 日常點擊、連戳、摸頭、重摔等互動：100% 直接讀取角色內建的預設語音台詞庫 (voicePack) 即時秒回，0 API 消耗！
      if (eventType === 'HEAVY_DROP') {
        const dropPool =
          Array.isArray(character.voicePack?.drop) &&
          character.voicePack!.drop.length > 0
            ? character.voicePack!.drop
            : currentStarterPack.drop;
        const line = pickNonRepeatingLine(dropPool, 'heavy_drop');
        showBubble(line, 'DIZZY', false, 5500);
        return;
      }

      if (eventType === 'POKE_SPAM') {
        const pokePool =
          Array.isArray(character.voicePack?.poke) &&
          character.voicePack!.poke.length > 0
            ? character.voicePack!.poke
            : currentStarterPack.poke;
        const line = pickNonRepeatingLine(pokePool, 'poke_spam');
        showBubble(line, 'ANGRY', false, 5500);
        return;
      }

      // ❤️ 撫摸 (PETTING_LOVE) 或 點擊互動 (IDLE_CHAT)：
      // 1. 若頭頂正好有散步撿到的「🎁 驚喜禮物盒」，撫摸或點擊角色也會直接幫玩家拆開禮物盒！
      // 2. 增加好感度 affectionExp + 2（設有 5 秒冷卻時間，防止外掛連點刷經驗，但愛心特效與互動台詞可隨時觸發）
      // 3. 在有效互動冷卻外，有 15% 機率觸發「🎁 撫摸隨機送禮」（每日與散步送禮合計上限 6 次）
      // 4. 當好感度升級時，彈出「🎉 好感度提升！」慶祝特效並自動贈送 🐟 小魚乾 x 10 + 解鎖更親密的日常互動台詞！
      if (eventType === 'PETTING_LOVE' || eventType === 'IDLE_CHAT') {
        if (hasWalkingGiftBox) {
          handleClaimWalkingGiftBox();
          return;
        }

        const prevAffection = getAffectionInfo(character.affectionExp);
        let activeLevel = prevAffection.level;

        if (now - lastAffectionExpTimeRef.current >= AFFECTION_COOLDOWN_MS) {
          lastAffectionExpTimeRef.current = now;
          const nextExp = prevAffection.totalExp + AFFECTION_EXP_PER_PET;
          const nextAffection = getAffectionInfo(nextExp);
          activeLevel = nextAffection.level;

          const updatedChar: CharacterProfile = {
            ...character,
            affectionExp: nextExp,
            affectionLevel: nextAffection.level,
          };
          setCharacter(updatedChar);
          setCollection((prev) =>
            prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
          );

          // 🎉 檢查是否達成「好感度升級里程碑獎勵（Level Up Bonus）」(+10 🐟 小魚乾)
          if (nextAffection.level > prevAffection.level) {
            setFishCount((f) => f + LEVEL_UP_BONUS_FISH);
            showFloatingRewardToast(
              `🎉 好感度提升至 ${nextAffection.fullLabel}！`,
              `🎁 獲得升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟 小魚乾 ＆ 解鎖親密台詞✨`,
              true,
              5800
            );
            showBubble(
              getAffectionLevelUpDialogueLine(
                nextAffection.level,
                nextAffection.title,
                character.name,
                activeUserTitle
              ),
              'HAPPY',
              false,
              6500
            );
            return;
          }

          // 🎁 檢查 15% 機率「撫摸隨機送禮」（每日上限 6 次，超過後仍加好感與冒愛心，但不再額外掉魚乾）
          const usedToday = getDailySurpriseGiftCount();
          setDailySurpriseGiftCount(usedToday);
          if (
            usedToday < MAX_DAILY_SURPRISE_GIFTS &&
            Math.random() < SURPRISE_GIFT_PROBABILITY
          ) {
            const nextUsed = incrementDailySurpriseGiftCount();
            setDailySurpriseGiftCount(nextUsed);
            const giftFish = Math.floor(Math.random() * 3) + 1;
            setFishCount((f) => f + giftFish);

            showFloatingRewardToast(
              `🎁 驚喜送禮！獲得 🐟 小魚乾 x${giftFish}`,
              `❤️ 好感 +${AFFECTION_EXP_PER_PET} EXP · 今日送禮 ${nextUsed}/${MAX_DAILY_SURPRISE_GIFTS}`,
              false,
              4500
            );
            showBubble(
              pickSurpriseGiftDialogueLine(
                character.name,
                activeUserTitle,
                false
              ),
              'HAPPY',
              false,
              6000
            );
            return;
          }

          // 輕量顯示好感度經驗增加提示
          showFloatingRewardToast(
            `❤️ 好感度 +${AFFECTION_EXP_PER_PET} EXP`,
            nextAffection.isMax
              ? `${nextAffection.fullLabel} (MAX)`
              : `${nextAffection.fullLabel} (${nextAffection.currentTierExp}/${nextAffection.nextTierNeed})`,
            false,
            2000
          );
        }

        const unlockedIntimateLines = getUnlockedAffectionLines(
          activeLevel,
          character.name,
          activeUserTitle
        );

        if (eventType === 'PETTING_LOVE') {
          const basePetPool =
            Array.isArray(character.voicePack?.pet) &&
            character.voicePack!.pet.length > 0
              ? character.voicePack!.pet
              : currentStarterPack.pet;
          const combinedPetPool = [
            ...basePetPool,
            ...unlockedIntimateLines,
          ];
          const line = pickNonRepeatingLine(combinedPetPool, 'petting_love');
          showBubble(line, 'HAPPY', false, 5000);
          return;
        }

        const baseIdlePool =
          Array.isArray(character.voicePack?.idle) &&
          character.voicePack!.idle.length > 0
            ? character.voicePack!.idle
            : currentStarterPack.idle;
        const combinedIdlePool =
          activeLevel >= 2
            ? [...baseIdlePool, ...unlockedIntimateLines]
            : [...baseIdlePool, ...unlockedIntimateLines.slice(0, 1)];
        const line = pickNonRepeatingLine(combinedIdlePool, 'idle_chat_tap');
        showBubble(line, 'HAPPY', false, 4500);
      }
    },
    [
      character,
      hasWalkingGiftBox,
      handleClaimWalkingGiftBox,
      isChatSending,
      showBubble,
      showFloatingRewardToast,
    ]
  );

  // 💫 搖晃手機物理彩蛋（`devicemotion` 防誤觸演算法 + 3 秒頭暈搖擺與 💫 旋轉星星 + 震動回饋 + 12 國語言台詞）
  const [isShakeDizzy, setIsShakeDizzy] = useState<boolean>(false);
  const shakeDizzyTimerRef = useRef<number | null>(null);
  const lastShakeTriggerTimeRef = useRef<number>(0);
  const lastShakeAffectionTimeRef = useRef<number>(0);

  const canDetectDeviceShake =
    activeDrawer === null &&
    !showScalePopover &&
    !settingsModalOpen &&
    !commercialModalOpen &&
    !desktopPetModalOpen &&
    !adminModalOpen &&
    !summon30sAdModalOpen &&
    !adBlockedModalOpen &&
    !googleBindRewardModalOpen &&
    !redeemCelebrationModal &&
    !studySettlementModal &&
    !dailyCheckInModalOpen &&
    !bannerInviteModalOpen &&
    !onboardingAuthModalOpen &&
    reincarnationStep === 0 &&
    !isLoadingAdMobVideo &&
    !watchingStore5sAd &&
    !isChatInputFocused &&
    !isChatSending;

  const handleDeviceShakeTriggered = useCallback(() => {
    // 1. 觸覺震動回饋（安全包裹 try/catch）
    try {
      navigator.vibrate?.([50, 50, 90]);
    } catch {
      // ignore unsupported environments
    }

    // 2. 切換為 DIZZY（頭暈）表情並啟動 3 秒頭暈搖擺與 💫 星星特效，3 秒後自動恢復待機
    if (shakeDizzyTimerRef.current !== null) {
      window.clearTimeout(shakeDizzyTimerRef.current);
    }
    setIsShakeDizzy(true);
    setForcedExpression('DIZZY');
    shakeDizzyTimerRef.current = window.setTimeout(() => {
      setIsShakeDizzy(false);
      setForcedExpression('NORMAL');
      shakeDizzyTimerRef.current = null;
    }, 3000);

    const currentLang = getCurrentLanguage();
    const activeUserTitle = getEffectiveUserTitle(character);
    const isPomodoroFocusing =
      isStudyRunning && !isStudyPaused && studyPreset !== '5m_break';

    // 3A. 番茄鐘伴讀進行中：顯示 12 國語言番茄鐘專屬督促台詞
    if (isPomodoroFocusing) {
      const studyScoldPool = getLocalizedStudyShakeScoldLines(
        currentLang,
        activeUserTitle
      );
      const scoldLine = pickNonRepeatingLine(studyScoldPool, 'study_shake_scold');
      showBubble(scoldLine, 'DIZZY', true, 4200);
      return;
    }

    // 3B. 一般主畫面模式：隨機彈出 12 國語言頭暈氣泡台詞 + 獨立冷卻 (30s) 給予 +1 EXP 好感度
    const dizzyPool = getLocalizedShakeDizzyLines(currentLang, activeUserTitle);
    const dizzyLine = pickNonRepeatingLine(dizzyPool, 'shake_dizzy_line');
    showBubble(dizzyLine, 'DIZZY', true, 3800);

    const now = Date.now();
    if (now - lastShakeAffectionTimeRef.current >= 30000) {
      lastShakeAffectionTimeRef.current = now;
      const prevAffection = getAffectionInfo(character.affectionExp);
      const nextExp = prevAffection.totalExp + 1;
      const nextAffection = getAffectionInfo(nextExp);

      const updatedChar: CharacterProfile = {
        ...character,
        affectionExp: nextExp,
        affectionLevel: nextAffection.level,
      };
      setCharacter(updatedChar);
      setCollection((prev) =>
        prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
      );

      if (nextAffection.level > prevAffection.level) {
        setFishCount((f) => f + LEVEL_UP_BONUS_FISH);
        showFloatingRewardToast(
          `🎉 好感度提升至 ${nextAffection.fullLabel}！`,
          `🎁 獲得升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟 小魚乾 ＆ 解鎖親密台詞✨`,
          true,
          5500
        );
      } else {
        showFloatingRewardToast(
          '❤️ 好感度 +1 EXP',
          nextAffection.isMax
            ? `${nextAffection.fullLabel} (MAX)`
            : `${nextAffection.fullLabel} (${nextAffection.currentTierExp}/${nextAffection.nextTierNeed})`,
          false,
          2000
        );
      }
    }
  }, [
    character,
    isStudyRunning,
    isStudyPaused,
    studyPreset,
    showBubble,
    showFloatingRewardToast,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined' || !canDetectDeviceShake) return;

    let lastX: number | null = null;
    let lastY: number | null = null;
    let lastZ: number | null = null;
    let lastSampleAt = 0;
    let lastPeakAt = 0;
    let lastPeakDir = 0;
    let peakTimestamps: number[] = [];

    const SHAKE_DELTA_THRESHOLD = 25;
    const SHAKE_WINDOW_MS = 600;
    const SHAKE_MIN_PEAKS = 3;
    const SHAKE_COOLDOWN_MS = 4000;

    const onDeviceMotion = (ev: DeviceMotionEvent) => {
      if (typeof document !== 'undefined') {
        if (document.visibilityState !== 'visible') return;
        const activeEl = document.activeElement as HTMLElement | null;
        const tag = activeEl?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || activeEl?.isContentEditable) {
          return;
        }
      }

      const acc = ev.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      const now = Date.now();
      if (
        lastX === null ||
        lastY === null ||
        lastZ === null ||
        now - lastSampleAt > 400
      ) {
        lastX = acc.x;
        lastY = acc.y;
        lastZ = acc.z;
        lastSampleAt = now;
        return;
      }

      const dx = acc.x - lastX;
      const dy = acc.y - lastY;
      const dz = acc.z - lastZ;
      lastX = acc.x;
      lastY = acc.y;
      lastZ = acc.z;
      lastSampleAt = now;

      const deltaSum = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
      if (deltaSum <= SHAKE_DELTA_THRESHOLD) return;
      if (now - lastPeakAt < 85) return;

      // 取變化最大的軸向正負號，要求往復換向才累計（過濾單向拿起手機或走路震動）
      const dominantDelta =
        Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz)
          ? dx
          : Math.abs(dy) >= Math.abs(dz)
          ? dy
          : dz;
      const currentDir = dominantDelta >= 0 ? 1 : -1;
      if (
        peakTimestamps.length > 0 &&
        now - lastPeakAt < SHAKE_WINDOW_MS &&
        currentDir === lastPeakDir
      ) {
        return;
      }

      lastPeakAt = now;
      lastPeakDir = currentDir;
      peakTimestamps = peakTimestamps.filter((t) => now - t <= SHAKE_WINDOW_MS);
      peakTimestamps.push(now);

      if (
        peakTimestamps.length >= SHAKE_MIN_PEAKS &&
        now - lastShakeTriggerTimeRef.current >= SHAKE_COOLDOWN_MS
      ) {
        lastShakeTriggerTimeRef.current = now;
        peakTimestamps = [];
        handleDeviceShakeTriggered();
      }
    };

    window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
    return () => {
      window.removeEventListener('devicemotion', onDeviceMotion);
    };
  }, [canDetectDeviceShake, handleDeviceShakeTriggered]);

  useEffect(() => {
    return () => {
      if (shakeDizzyTimerRef.current !== null) {
        window.clearTimeout(shakeDizzyTimerRef.current);
      }
    };
  }, []);

  // 🍅 番茄鐘全螢幕伴讀模式：進入 / 退出 / 切換時長 / 開始 / 暫停 / 放棄 / 10分鐘打氣 / 完成結算
  const handleEnterStudyMode = () => {
    setActiveDrawer(null);
    setShowScalePopover(false);
    setIsStudyFullscreen(true);
    ensureNativeNotificationPermission();
    try {
      if (
        typeof document !== 'undefined' &&
        !document.fullscreenElement &&
        document.documentElement.requestFullscreen
      ) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // ignore fullscreen permission restrictions
    }
    showBubble(
      `🍅 已進入全螢幕伴讀空間！設定好任務與時間，${character.name} 就會乖乖坐在中央陪你專注讀書喔📖✨`,
      'HAPPY',
      false,
      5500
    );
  };

  // M5: 番茄鐘目標結束時間戳 (`endAt = Date.now() + remainingSeconds * 1000`) 持久化與背景切回補償
  const studyEndAtRef = useRef<number | null>(null);
  const lastStudyCheerBucketRef = useRef<number>(0);

  const persistStudyEndAt = useCallback(
    (
      endAtMs: number | null,
      sessionMeta?: {
        mode: PomodoroPresetType;
        durationMinutes: number;
        taskName?: string;
        characterId?: string;
      }
    ) => {
      studyEndAtRef.current = endAtMs;
      if (endAtMs !== null) {
        const activeMode = sessionMeta?.mode ?? studyPreset;
        const activeDurationMinutes = Math.max(
          1,
          Math.round(
            sessionMeta?.durationMinutes ??
              (activeMode === '5m_break'
                ? 5
                : activeMode === '50m'
                ? 50
                : activeMode === '25m'
                ? 25
                : studyTotalSeconds / 60 || 25)
          )
        );
        const activeTaskName =
          typeof sessionMeta?.taskName === 'string'
            ? sessionMeta.taskName
            : studyTaskNameRef.current;
        const activeCharForStudy =
          sessionMeta?.characterId ||
          desiredActiveCharacterIdRef.current ||
          activeCharacterId ||
          character.id;
        safeLocalStorageSetItem(STORAGE_KEYS.STUDY_END_AT, String(endAtMs));
        try {
          localStorage.removeItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
        } catch {
          // ignore
        }
        safeLocalStorageSetItem(STORAGE_KEYS.STUDY_MODE, activeMode);
        safeLocalStorageSetItem(
          STORAGE_KEYS.STUDY_DURATION,
          String(activeDurationMinutes)
        );
        safeLocalStorageSetItem(
          STORAGE_KEYS.STUDY_SESSION_META,
          JSON.stringify({
            mode: activeMode,
            durationMinutes: activeDurationMinutes,
            taskName: activeTaskName,
            characterId: activeCharForStudy,
          })
        );
      } else {
        try {
          localStorage.removeItem(STORAGE_KEYS.STUDY_END_AT);
          localStorage.removeItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
          localStorage.removeItem(STORAGE_KEYS.STUDY_MODE);
          localStorage.removeItem(STORAGE_KEYS.STUDY_DURATION);
          localStorage.removeItem(STORAGE_KEYS.STUDY_SESSION_META);
        } catch {
          // ignore
        }
      }
    },
    [studyPreset, studyTotalSeconds, activeCharacterId, character.id]
  );

  const persistPausedStudySession = useCallback(
    (
      remainingSec: number | null,
      sessionMeta?: {
        mode: PomodoroPresetType;
        durationMinutes: number;
        taskName?: string;
        characterId?: string;
      }
    ) => {
      if (remainingSec !== null && remainingSec > 0) {
        studyEndAtRef.current = null;
        try {
          localStorage.removeItem(STORAGE_KEYS.STUDY_END_AT);
        } catch {
          // ignore
        }
        const activeMode = sessionMeta?.mode ?? studyPreset;
        const activeDurationMinutes = Math.max(
          1,
          Math.round(
            sessionMeta?.durationMinutes ??
              (activeMode === '5m_break'
                ? 5
                : activeMode === '50m'
                ? 50
                : activeMode === '25m'
                ? 25
                : studyTotalSeconds / 60 || 25)
          )
        );
        const activeTaskName =
          typeof sessionMeta?.taskName === 'string'
            ? sessionMeta.taskName
            : studyTaskNameRef.current;
        const activeCharForStudy =
          sessionMeta?.characterId ||
          desiredActiveCharacterIdRef.current ||
          activeCharacterId ||
          character.id;
        safeLocalStorageSetItem(
          STORAGE_KEYS.STUDY_PAUSED_REMAINING,
          String(Math.max(1, Math.round(remainingSec)))
        );
        safeLocalStorageSetItem(STORAGE_KEYS.STUDY_MODE, activeMode);
        safeLocalStorageSetItem(
          STORAGE_KEYS.STUDY_DURATION,
          String(activeDurationMinutes)
        );
        safeLocalStorageSetItem(
          STORAGE_KEYS.STUDY_SESSION_META,
          JSON.stringify({
            mode: activeMode,
            durationMinutes: activeDurationMinutes,
            taskName: activeTaskName,
            characterId: activeCharForStudy,
          })
        );
      } else {
        try {
          localStorage.removeItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
        } catch {
          // ignore
        }
      }
    },
    [studyPreset, studyTotalSeconds, activeCharacterId, character.id]
  );

  useEffect(() => {
    if (!isStudyRunning || isStudyPaused || !studyEndAtRef.current) return;
    try {
      const rawMeta = localStorage.getItem(STORAGE_KEYS.STUDY_SESSION_META);
      const prevMeta = rawMeta ? JSON.parse(rawMeta) : {};
      safeLocalStorageSetItem(
        STORAGE_KEYS.STUDY_SESSION_META,
        JSON.stringify({
          mode: prevMeta.mode ?? studyPreset,
          durationMinutes:
            typeof prevMeta.durationMinutes === 'number' &&
            prevMeta.durationMinutes > 0
              ? prevMeta.durationMinutes
              : Math.max(1, Math.round(studyTotalSeconds / 60 || 25)),
          taskName: studyTaskName,
          characterId:
            typeof prevMeta.characterId === 'string' && prevMeta.characterId
              ? prevMeta.characterId
              : desiredActiveCharacterIdRef.current ||
                activeCharacterId ||
                character.id,
        })
      );
    } catch {
      // ignore
    }
  }, [
    studyTaskName,
    isStudyRunning,
    isStudyPaused,
    studyPreset,
    studyTotalSeconds,
    activeCharacterId,
    character.id,
  ]);

  const handleExitStudyMode = useCallback(() => {
    setIsStudyFullscreen(false);
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore
    }
    if (isStudyRunning) {
      showBubble(
        '🍅 伴讀計時持續進行中！可隨時點擊頂部 🍅 倒數按鈕回到伴讀室喔✨',
        'HAPPY'
      );
      return;
    }
    setIsStudyRunning(false);
    setIsStudyPaused(false);
    persistStudyEndAt(null);
    setAmbientMode('off');
    setAmbientSound('off');
    setForcedExpression(null);
    showBubble('辛苦了✨ 隨時想專注讀書都可以再叫我陪你喔！', 'HAPPY');
  }, [isStudyRunning, persistStudyEndAt, showBubble]);

  // 🔙 Android 系統返回鍵＆側邊滑動返回手勢三層智慧攔截（@capacitor/app + History popstate + Native OnBackPressedDispatcher）
  const handleSystemBackNavigation = useCallback(() => {
    const now = Date.now();
    // 防止單次實體返回手勢同時觸發多個監聽器 (80ms 去重保護)
    if (now - lastBackEventHandledAtRef.current < 80) {
      return;
    }
    lastBackEventHandledAtRef.current = now;

    // =========================================================================
    // 1. 第一優先（關閉最上層子彈窗，停留在原畫面）
    // =========================================================================
    if (studySettlementModal) {
      setStudySettlementModal(null);
      return;
    }
    if (redeemCelebrationModal) {
      setRedeemCelebrationModal(null);
      return;
    }
    if (adBlockedModalOpen) {
      setAdBlockedModalOpen(false);
      return;
    }
    if (googleBindRewardModalOpen) {
      setGoogleBindRewardModalOpen(false);
      return;
    }
    if (onboardingAuthModalOpen) {
      hasDismissedOnboardingThisSessionRef.current = true;
      setOnboardingAuthModalOpen(false);
      return;
    }
    if (adminModalOpen) {
      setAdminModalOpen(false);
      return;
    }
    if (dailyCheckInModalOpen) {
      setDailyCheckInModalOpen(false);
      return;
    }
    if (bannerInviteModalOpen) {
      setBannerInviteModalOpen(false);
      return;
    }
    if (summon30sAdModalOpen) {
      setSummon30sAdModalOpen(false);
      return;
    }
    if (commercialModalOpen && watchingStore5sAd) {
      setWatchingStore5sAd(false);
      return;
    }

    // =========================================================================
    // 2. 第二優先（從功能頁回到 App 桌寵主畫面：關閉百寶袋/商城/設定/桌面伴遊/魔法召喚/番茄鐘/角色微調/聊天輸入焦點）
    // =========================================================================
    const activeEl =
      typeof document !== 'undefined' ? document.activeElement : null;
    const isInputElementFocused =
      activeEl instanceof HTMLElement &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');

    const hasOpenFeaturePanel =
      commercialModalOpen ||
      settingsModalOpen ||
      desktopPetModalOpen ||
      reincarnationStep > 0 ||
      activeDrawer !== null ||
      isStudyFullscreen ||
      showScalePopover ||
      isChatInputFocused ||
      isInputElementFocused;

    if (hasOpenFeaturePanel) {
      lastBackPressTimeRef.current = 0;
      setBackExitToastVisible(false);

      if (isStudyFullscreen) {
        handleExitStudyMode();
      }
      setCommercialModalOpen(false);
      setWatchingStore5sAd(false);
      setSettingsModalOpen(false);
      setDesktopPetModalOpen(false);
      setReincarnationStep(0);
      setIsAnalyzingStep1(false);
      setActiveDrawer(null);
      setShowScalePopover(false);
      setIsChatInputFocused(false);
      if (activeEl instanceof HTMLElement) {
        activeEl.blur();
      }
      return;
    }

    // =========================================================================
    // 3. 第三優先（已經在 App 桌寵主畫面時 — 防誤觸連按兩下退出）
    // =========================================================================
    if (now - lastBackPressTimeRef.current < 2000) {
      lastBackPressTimeRef.current = 0;
      setBackExitToastVisible(false);
      window.DesktopPetNative?.exitApp?.();
      CapacitorApp.exitApp().catch(() => {});
      return;
    }

    lastBackPressTimeRef.current = now;
    setBackExitToastVisible(true);
    if (backExitToastTimerRef.current) {
      window.clearTimeout(backExitToastTimerRef.current);
    }
    backExitToastTimerRef.current = window.setTimeout(() => {
      setBackExitToastVisible(false);
    }, 2000);

    window.DesktopPetNative?.showToast?.('再按一次返回鍵即可離開 ChibiMate 🐾');
    showBubble('咦？要離開了嗎？再按一次我就去休息囉～', 'PANIC', false, 2500);
  }, [
    studySettlementModal,
    redeemCelebrationModal,
    adBlockedModalOpen,
    googleBindRewardModalOpen,
    onboardingAuthModalOpen,
    adminModalOpen,
    dailyCheckInModalOpen,
    bannerInviteModalOpen,
    summon30sAdModalOpen,
    commercialModalOpen,
    watchingStore5sAd,
    settingsModalOpen,
    desktopPetModalOpen,
    reincarnationStep,
    activeDrawer,
    isStudyFullscreen,
    showScalePopover,
    isChatInputFocused,
    handleExitStudyMode,
    showBubble,
  ]);

  // 當任何彈窗或面板開啟時，自動寫入 History Guard 並重置連按退出計時
  useEffect(() => {
    const anyOverlayOpen =
      Boolean(studySettlementModal) ||
      Boolean(redeemCelebrationModal) ||
      adBlockedModalOpen ||
      googleBindRewardModalOpen ||
      onboardingAuthModalOpen ||
      adminModalOpen ||
      dailyCheckInModalOpen ||
      bannerInviteModalOpen ||
      summon30sAdModalOpen ||
      watchingStore5sAd ||
      commercialModalOpen ||
      settingsModalOpen ||
      desktopPetModalOpen ||
      reincarnationStep > 0 ||
      activeDrawer !== null ||
      isStudyFullscreen ||
      showScalePopover ||
      isChatInputFocused;

    if (anyOverlayOpen) {
      lastBackPressTimeRef.current = 0;
      setBackExitToastVisible(false);
      try {
        window.history.pushState({ chibimateGuard: true }, '');
      } catch {
        // ignore
      }
    }
  }, [
    studySettlementModal,
    redeemCelebrationModal,
    adBlockedModalOpen,
    googleBindRewardModalOpen,
    onboardingAuthModalOpen,
    adminModalOpen,
    dailyCheckInModalOpen,
    bannerInviteModalOpen,
    summon30sAdModalOpen,
    watchingStore5sAd,
    commercialModalOpen,
    settingsModalOpen,
    desktopPetModalOpen,
    reincarnationStep,
    activeDrawer,
    isStudyFullscreen,
    showScalePopover,
    isChatInputFocused,
  ]);

  // 註冊 @capacitor/app backButton、瀏覽器 History popstate 與 Android 原生 OnBackPressedDispatcher 雙重攔截
  useEffect(() => {
    try {
      if (!window.history.state || !window.history.state.chibimateGuard) {
        window.history.pushState({ chibimateGuard: true }, '');
      }
    } catch {
      // ignore
    }

    window.__chibimateHandleBackButton = handleSystemBackNavigation;

    const onNativeBackEvent = () => {
      handleSystemBackNavigation();
    };

    const onPopState = () => {
      try {
        window.history.pushState({ chibimateGuard: true }, '');
      } catch {
        // ignore
      }
      handleSystemBackNavigation();
    };

    window.addEventListener('chibimate-native-back', onNativeBackEvent);
    window.addEventListener('popstate', onPopState);

    let capBackSub: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('backButton', () => {
      handleSystemBackNavigation();
    })
      .then((sub) => {
        capBackSub = sub;
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('chibimate-native-back', onNativeBackEvent);
      window.removeEventListener('popstate', onPopState);
      if (window.__chibimateHandleBackButton === handleSystemBackNavigation) {
        delete window.__chibimateHandleBackButton;
      }
      if (capBackSub) {
        capBackSub.remove().catch(() => {});
      }
    };
  }, [handleSystemBackNavigation]);

  const triggerPomodoroCelebrationBurst = useCallback(() => {
    if (confettiTimerRef.current !== null) {
      window.clearTimeout(confettiTimerRef.current);
    }
    setForcedExpression('HAPPY');
    setCelebrationJumpTrigger((n) => n + 1);
    setShowStudyConfetti(true);
    confettiTimerRef.current = window.setTimeout(() => {
      setShowStudyConfetti(false);
      confettiTimerRef.current = null;
    }, 6800);
  }, []);

  const handleSelectStudyPreset = (
    preset: PomodoroPresetType,
    customMin?: number
  ) => {
    setStudyPreset(preset);
    setStudyCompletedReward(null);
    let mins = 25;
    if (preset === '25m') mins = 25;
    else if (preset === '50m') mins = 50;
    else if (preset === '5m_break') mins = 5;
    else {
      mins = Math.max(1, Math.min(180, customMin ?? studyCustomMinutes));
      setStudyCustomMinutes(mins);
    }
    persistStudyEndAt(null);
    cancelNativeFocusNotification();
    setStudyTotalSeconds(mins * 60);
    setStudyRemainingSeconds(mins * 60);
  };

  const handleChangeAmbient = (mode: AmbientSoundMode) => {
    setAmbientMode(mode);
    setAmbientSound(mode, character.name);
  };

  const wasDistractionAutoPausedRef = useRef<boolean>(false);
  const pomodoroLifecycleRef = useRef({
    isStudyRunning: false,
    isStudyPaused: false,
    studyPreset: '25m' as PomodoroPresetType,
    studyTotalSeconds: 25 * 60,
    studyRemainingSeconds: 25 * 60,
    studyTaskName: '',
    ambientMode: 'off' as AmbientSoundMode,
    character,
    userTitle: '',
  });
  pomodoroLifecycleRef.current = {
    isStudyRunning,
    isStudyPaused,
    studyPreset,
    studyTotalSeconds,
    studyRemainingSeconds,
    studyTaskName,
    ambientMode,
    character,
    userTitle: getEffectiveUserTitle(character),
  };

  const applyDistractionAutoPause = useCallback(
    (explicitRemainingSec?: number) => {
      consumeNativePendingDistractionPauseSec();
      const cur = pomodoroLifecycleRef.current;
      if (!cur.isStudyRunning || cur.studyPreset === '5m_break') {
        if (!cur.isStudyRunning && cur.ambientMode !== 'off') {
          pauseAmbientAudioTemporarily();
        }
        return;
      }

      let remSec =
        typeof explicitRemainingSec === 'number' && explicitRemainingSec > 0
          ? Math.ceil(explicitRemainingSec)
          : studyEndAtRef.current
          ? Math.max(1, Math.ceil((studyEndAtRef.current - Date.now()) / 1000))
          : cur.studyRemainingSeconds;
      remSec = Math.max(1, remSec);

      wasDistractionAutoPausedRef.current = true;
      if (!cur.isStudyPaused) {
        setIsStudyPaused(true);
        setStudyRemainingSeconds(remSec);
        const durationMinutes = Math.max(
          1,
          Math.round(cur.studyTotalSeconds / 60)
        );
        persistPausedStudySession(remSec, {
          mode: cur.studyPreset,
          durationMinutes,
          taskName: cur.studyTaskName,
        });
      }

      setIsStudyFullscreen(true);
      setActiveDrawer(null);
      setShowScalePopover(false);
      cancelNativeFocusNotification();
      pauseAmbientAudioTemporarily();
      setForcedExpression('ANGRY');

      const mmss = `${String(Math.floor(remSec / 60)).padStart(2, '0')}:${String(
        remSec % 60
      ).padStart(2, '0')}`;
      const wpCopy = getLocalizedWallpaperFocusCopy(
        getCurrentLanguage(),
        cur.userTitle
      );
      showBubble(
        wpCopy.distractionReturnBubble.replace('{time}', mmss),
        'ANGRY',
        false,
        6500
      );
    },
    [persistPausedStudySession, showBubble]
  );

  useEffect(() => {
    const onNativeDistractionPause = (ev: Event) => {
      const detail = (ev as CustomEvent<{ remainingSeconds?: number }>).detail;
      applyDistractionAutoPause(detail?.remainingSeconds);
    };

    const onNativeScreenOff = () => {
      pauseAmbientAudioTemporarily();
    };

    const onNativeResume = () => {
      const pendingSec = consumeNativePendingDistractionPauseSec();
      if (pendingSec > 0) {
        applyDistractionAutoPause(pendingSec);
        return;
      }
      const cur = pomodoroLifecycleRef.current;
      if (
        cur.isStudyRunning &&
        cur.isStudyPaused &&
        cur.studyPreset !== '5m_break' &&
        wasDistractionAutoPausedRef.current
      ) {
        const mmss = `${String(
          Math.floor(cur.studyRemainingSeconds / 60)
        ).padStart(2, '0')}:${String(cur.studyRemainingSeconds % 60).padStart(
          2,
          '0'
        )}`;
        const wpCopy = getLocalizedWallpaperFocusCopy(
          getCurrentLanguage(),
          cur.userTitle
        );
        setIsStudyFullscreen(true);
        setForcedExpression('ANGRY');
        showBubble(
          wpCopy.distractionReturnBubble.replace('{time}', mmss),
          'ANGRY',
          false,
          6500
        );
        return;
      }
      if (
        cur.ambientMode !== 'off' &&
        (!cur.isStudyRunning || !cur.isStudyPaused)
      ) {
        resumeAmbientAudioIfActive();
      }
    };

    // 瀏覽器 / PWA 環境無 Android Native Bridge 時，透過 visibilitychange 執行防分心暫停與瀏覽器通知
    const onWebVisibilityChange = () => {
      if (isAndroidNativeBridgeAvailable()) return;
      const cur = pomodoroLifecycleRef.current;
      if (document.hidden) {
        if (
          cur.isStudyRunning &&
          cur.studyPreset !== '5m_break' &&
          !cur.isStudyPaused
        ) {
          const remSec = studyEndAtRef.current
            ? Math.max(
                1,
                Math.ceil((studyEndAtRef.current - Date.now()) / 1000)
              )
            : cur.studyRemainingSeconds;
          applyDistractionAutoPause(remSec);
          try {
            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              const mmss = `${String(Math.floor(remSec / 60)).padStart(
                2,
                '0'
              )}:${String(remSec % 60).padStart(2, '0')}`;
              const wpCopy = getLocalizedWallpaperFocusCopy(
                getCurrentLanguage(),
                cur.userTitle
              );
              new Notification(wpCopy.pauseNotifTitle.replace('{time}', mmss), {
                body: wpCopy.pauseNotifBody.replace(
                  '{name}',
                  cur.character.name
                ),
              });
            }
          } catch {
            // ignore
          }
        } else {
          pauseAmbientAudioTemporarily();
        }
      } else {
        if (
          cur.isStudyRunning &&
          cur.isStudyPaused &&
          cur.studyPreset !== '5m_break' &&
          wasDistractionAutoPausedRef.current
        ) {
          const mmss = `${String(
            Math.floor(cur.studyRemainingSeconds / 60)
          ).padStart(2, '0')}:${String(cur.studyRemainingSeconds % 60).padStart(
            2,
            '0'
          )}`;
          const wpCopy = getLocalizedWallpaperFocusCopy(
            getCurrentLanguage(),
            cur.userTitle
          );
          setIsStudyFullscreen(true);
          setForcedExpression('ANGRY');
          showBubble(
            wpCopy.distractionReturnBubble.replace('{time}', mmss),
            'ANGRY',
            false,
            6500
          );
        } else if (
          cur.ambientMode !== 'off' &&
          (!cur.isStudyRunning || !cur.isStudyPaused)
        ) {
          resumeAmbientAudioIfActive();
        }
      }
    };

    window.addEventListener(
      'chibimate-pomodoro-distraction-pause',
      onNativeDistractionPause
    );
    window.addEventListener('chibimate-native-screen-off', onNativeScreenOff);
    window.addEventListener('chibimate-native-resume', onNativeResume);
    document.addEventListener('visibilitychange', onWebVisibilityChange);

    // 若啟動時原生層已先寫入防分心暫停，立刻補同步
    const initialPending = consumeNativePendingDistractionPauseSec();
    if (initialPending > 0) {
      applyDistractionAutoPause(initialPending);
    }

    return () => {
      window.removeEventListener(
        'chibimate-pomodoro-distraction-pause',
        onNativeDistractionPause
      );
      window.removeEventListener(
        'chibimate-native-screen-off',
        onNativeScreenOff
      );
      window.removeEventListener('chibimate-native-resume', onNativeResume);
      document.removeEventListener('visibilitychange', onWebVisibilityChange);
    };
  }, [applyDistractionAutoPause, showBubble]);

  useEffect(() => {
    if (ambientMode !== 'off') {
      if (isStudyRunning && isStudyPaused) {
        syncAmbientMediaSessionMetadata(ambientMode, character.name);
      } else {
        setAmbientSound(ambientMode, character.name);
      }
    }
  }, [ambientMode, character.name, lang, isStudyRunning, isStudyPaused]);

  const handleStartStudy = () => {
    wasDistractionAutoPausedRef.current = false;
    setStudyCompletedReward(null);
    setStudySettlementModal(null);
    pendingWakeCelebrationRef.current = false;
    const initialRemaining =
      studyRemainingSeconds <= 0 ? studyTotalSeconds : studyRemainingSeconds;
    const durationMinutes = Math.max(1, Math.round(studyTotalSeconds / 60));
    const endAtMs = Date.now() + initialRemaining * 1000;
    setStudyRemainingSeconds(initialRemaining);
    persistStudyEndAt(endAtMs, {
      mode: studyPreset,
      durationMinutes,
      taskName: studyTaskName,
    });
    lastStudyCheerBucketRef.current = 0;
    setIsStudyRunning(true);
    setIsStudyPaused(false);
    setForcedExpression('NORMAL');

    const activeUserTitle = getEffectiveUserTitle(character);

    if (studyPreset === '5m_break') {
      cancelNativeFocusNotification();
      showBubble(
        '☕ 5 分鐘休息時間開始！伸個懶腰、喝口水放鬆一下吧✨',
        'HAPPY',
        false,
        5500
      );
      return;
    }

    const isDeep = studyPreset === '50m' || durationMinutes >= 45;
    const expectedFish = isDeep ? 10 : 5;
    const expectedExp = isDeep ? 35 : 15;
    const activePolish = getLocalizedExperiencePolishCopy(
      getCurrentLanguage(),
      activeUserTitle,
      character.name
    );
    scheduleNativeFocusNotification(
      endAtMs,
      activePolish.notifTitle,
      activePolish.notifBody(expectedFish, expectedExp)
    );

    const studyPool = character.voicePack?.study;
    const defaultStartLine = activeUserTitle
      ? `📖 ${activeUserTitle}，專注開始！我會安靜坐在這裡陪你完成「${
          studyTaskName.trim() || '讀書任務'
        }」，專注期間要認真喔✨`
      : `📖 專注開始！我會安靜坐在這裡陪你完成「${
          studyTaskName.trim() || '讀書任務'
        }」，專注期間要認真喔✨`;
    const chosenStartLine =
      Array.isArray(studyPool) && studyPool.length > 0
        ? studyPool[0]
        : defaultStartLine;
    showBubble(chosenStartLine, 'HAPPY', false, 6000);
  };

  const handleToggleStudyPause = () => {
    if (!isStudyPaused) {
      wasDistractionAutoPausedRef.current = false;
      let syncedRemaining = studyRemainingSeconds;
      if (studyEndAtRef.current) {
        syncedRemaining = Math.max(
          1,
          Math.ceil((studyEndAtRef.current - Date.now()) / 1000)
        );
      }
      setStudyRemainingSeconds(syncedRemaining);
      setIsStudyPaused(true);
      const durationMinutes = Math.max(1, Math.round(studyTotalSeconds / 60));
      persistPausedStudySession(syncedRemaining, {
        mode: studyPreset,
        durationMinutes,
        taskName: studyTaskName,
      });
      cancelNativeFocusNotification();
      pauseAmbientAudioTemporarily();
      showBubble('⏸ 計時已暫停，處理完事情記得回來繼續專注喔！', 'NORMAL');
      return;
    }

    // 繼續時重新設定目標結束時間戳 endAt = Date.now() + remainingSeconds * 1000
    wasDistractionAutoPausedRef.current = false;
    persistPausedStudySession(null);
    const durationMinutes = Math.max(1, Math.round(studyTotalSeconds / 60));
    const safeRem = Math.max(1, studyRemainingSeconds);
    const endAtMs = Date.now() + safeRem * 1000;
    persistStudyEndAt(endAtMs, {
      mode: studyPreset,
      durationMinutes,
      taskName: studyTaskName,
    });
    setIsStudyPaused(false);
    setForcedExpression('NORMAL');
    if (studyPreset !== '5m_break') {
      const isDeep = studyPreset === '50m' || durationMinutes >= 45;
      const activePolish = getLocalizedExperiencePolishCopy(
        getCurrentLanguage(),
        getEffectiveUserTitle(character),
        character.name
      );
      scheduleNativeFocusNotification(
        endAtMs,
        activePolish.notifTitle,
        activePolish.notifBody(isDeep ? 10 : 5, isDeep ? 35 : 15)
      );
    }
    if (ambientMode !== 'off') {
      setAmbientSound(ambientMode, character.name);
    }
    showBubble('▶ 繼續專注伴讀！我們一起加油📖✨', 'HAPPY');
  };

  const handleAbandonStudy = () => {
    wasDistractionAutoPausedRef.current = false;
    setIsStudyRunning(false);
    setIsStudyPaused(false);
    persistStudyEndAt(null);
    cancelNativeFocusNotification();
    pendingWakeCelebrationRef.current = false;
    setStudyRemainingSeconds(studyTotalSeconds);
    setStudyCompletedReward(null);
    setForcedExpression('ANGRY');

    const activeUserTitle = getEffectiveUserTitle(character);
    const addr = activeUserTitle || '你';

    const abandonLine = `💢 嗚…${addr}怎麼半途放棄了呢？這次拿不到小魚乾獎勵喔，調整呼吸我們再試一次啦！`;
    showBubble(abandonLine, 'ANGRY', false, 6000);
  };

  const handleStartBreakMode = () => {
    cancelNativeFocusNotification();
    pendingWakeCelebrationRef.current = false;
    setStudySettlementModal(null);
    setStudyPreset('5m_break');
    setStudyTotalSeconds(5 * 60);
    setStudyRemainingSeconds(5 * 60);
    persistStudyEndAt(Date.now() + 5 * 60 * 1000, {
      mode: '5m_break',
      durationMinutes: 5,
    });
    setStudyCompletedReward(null);
    setIsStudyRunning(true);
    setIsStudyPaused(false);
    setForcedExpression('HAPPY');
    showBubble(
      '☕ 進入 5 分鐘休息充電模式！我陪你一起放鬆休息一下吧✨',
      'HAPPY',
      false,
      5500
    );
  };

  // 🍅 即時將番茄鐘伴讀專注狀態（啟動 / 暫停 / 繼續 / 放棄 / 完成 / 切換白噪音 / 切換 12 國語系）0 延遲同步至 Android 原生動態桌布與懸浮寵
  useEffect(() => {
    const isFocusActive = isStudyRunning && studyPreset !== '5m_break';
    const endMillis =
      isFocusActive && !isStudyPaused
        ? studyEndAtRef.current || Date.now() + studyRemainingSeconds * 1000
        : 0;
    syncFocusModeToDesktopNative({
      isFocusModeActive: isFocusActive,
      isFocusPaused: isFocusActive && isStudyPaused,
      focusEndTimeMillis: endMillis,
      focusPausedRemainingSec: isFocusActive ? studyRemainingSeconds : 0,
      ambientMode: isFocusActive ? ambientMode : 'off',
      character,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isStudyRunning,
    isStudyPaused,
    isStudyPaused ? studyRemainingSeconds : 0,
    studyPreset,
    ambientMode,
    character.id,
    character.userTitle,
    lang,
  ]);

  // M5 / R4-5 / N20: 啟動時讀回 STUDY_END_AT / STUDY_PAUSED_REMAINING 與 STUDY_SESSION_META
  useEffect(() => {
    try {
      const rawEndAt = localStorage.getItem(STORAGE_KEYS.STUDY_END_AT);
      const rawPausedRem = localStorage.getItem(
        STORAGE_KEYS.STUDY_PAUSED_REMAINING
      );
      if (!rawEndAt && !rawPausedRem) return;

      const savedEndAt = rawEndAt ? Number(rawEndAt) : 0;
      const savedPausedSec = rawPausedRem ? Number(rawPausedRem) : 0;
      const hasValidEndAt = Number.isFinite(savedEndAt) && savedEndAt > 0;
      const hasValidPaused =
        !hasValidEndAt &&
        Number.isFinite(savedPausedSec) &&
        savedPausedSec > 0;

      if (!hasValidEndAt && !hasValidPaused) {
        persistStudyEndAt(null);
        return;
      }

      let savedMode: PomodoroPresetType = '25m';
      let savedDurationMinutes = 25;
      let savedTaskName = '';
      let savedStudyCharId = '';
      let hasSavedTaskName = false;
      try {
        const rawMeta = localStorage.getItem(STORAGE_KEYS.STUDY_SESSION_META);
        if (rawMeta) {
          const parsedMeta = JSON.parse(rawMeta) as {
            mode?: string;
            durationMinutes?: number;
            taskName?: string;
            characterId?: string;
          };
          if (
            parsedMeta.mode === '25m' ||
            parsedMeta.mode === '50m' ||
            parsedMeta.mode === '5m_break' ||
            parsedMeta.mode === 'custom'
          ) {
            savedMode = parsedMeta.mode;
          }
          if (
            typeof parsedMeta.durationMinutes === 'number' &&
            parsedMeta.durationMinutes > 0
          ) {
            savedDurationMinutes = Math.round(parsedMeta.durationMinutes);
          }
          if (typeof parsedMeta.taskName === 'string') {
            savedTaskName = parsedMeta.taskName;
            hasSavedTaskName = true;
          }
          if (
            typeof parsedMeta.characterId === 'string' &&
            parsedMeta.characterId.trim()
          ) {
            savedStudyCharId = parsedMeta.characterId.trim();
          }
        } else {
          const rawMode = localStorage.getItem(STORAGE_KEYS.STUDY_MODE);
          if (
            rawMode === '25m' ||
            rawMode === '50m' ||
            rawMode === '5m_break' ||
            rawMode === 'custom'
          ) {
            savedMode = rawMode;
          }
          const rawDur = Number(
            localStorage.getItem(STORAGE_KEYS.STUDY_DURATION)
          );
          if (Number.isFinite(rawDur) && rawDur > 0) {
            savedDurationMinutes = Math.round(rawDur);
          } else if (savedMode === '50m') {
            savedDurationMinutes = 50;
          } else if (savedMode === '5m_break') {
            savedDurationMinutes = 5;
          }
        }
      } catch {
        // ignore meta parse error
      }

      if (hasSavedTaskName) {
        setStudyTaskName(savedTaskName);
      }
      if (savedStudyCharId) {
        desiredActiveCharacterIdRef.current = savedStudyCharId;
        setActiveCharacterId(savedStudyCharId);
        const matchedStudyChar = collectionRef.current.find(
          (c) => c.id === savedStudyCharId
        );
        if (matchedStudyChar) {
          setCharacter(matchedStudyChar);
        }
      }

      const now = Date.now();
      if (hasValidPaused) {
        const remainingSec = Math.max(1, Math.round(savedPausedSec));
        studyEndAtRef.current = null;
        setStudyPreset(savedMode);
        if (savedMode === 'custom') {
          setStudyCustomMinutes(savedDurationMinutes);
        }
        setStudyTotalSeconds(
          Math.max(remainingSec, savedDurationMinutes * 60)
        );
        setStudyRemainingSeconds(remainingSec);
        setIsStudyFullscreen(true);
        setIsStudyRunning(true);
        setIsStudyPaused(true);
        cancelNativeFocusNotification();
      } else if (savedEndAt > now) {
        const remainingSec = Math.max(1, Math.ceil((savedEndAt - now) / 1000));
        studyEndAtRef.current = savedEndAt;
        setStudyPreset(savedMode);
        if (savedMode === 'custom') {
          setStudyCustomMinutes(savedDurationMinutes);
        }
        setStudyTotalSeconds(
          Math.max(remainingSec, savedDurationMinutes * 60)
        );
        setStudyRemainingSeconds(remainingSec);
        setIsStudyFullscreen(true);
        setIsStudyRunning(true);
        setIsStudyPaused(false);
        if (savedMode !== '5m_break') {
          const isDeep = savedMode === '50m' || savedDurationMinutes >= 45;
          const activePolish = getLocalizedExperiencePolishCopy(
            getCurrentLanguage(),
            getEffectiveUserTitle(character),
            character.name
          );
          scheduleNativeFocusNotification(
            savedEndAt,
            activePolish.notifTitle,
            activePolish.notifBody(isDeep ? 10 : 5, isDeep ? 35 : 15)
          );
        }
      } else {
        persistStudyEndAt(null);
        cancelNativeFocusNotification();
        // N20 / R4-5: 若已到期，依 savedMode 與 savedDurationMinutes 分級結算雙重獎勵（休息模式 0 魚；>=45 分鐘 +10 魚 +35 EXP；<45 分鐘 +5 魚 +15 EXP）
        if (savedMode === '5m_break') {
          showFloatingRewardToast(
            '☕ 上次 5 分鐘休息時間已結束！',
            '隨時可以開始新一輪專注伴讀喔✨',
            false,
            4500
          );
        } else {
          const isDeepStudy =
            savedMode === '50m' || savedDurationMinutes >= 45;
          const rewardFish = isDeepStudy ? 10 : 5;
          const rewardAffectionExp = isDeepStudy ? 35 : 15;

          setFishCount((f) => f + rewardFish);
          setStudyCompletedReward(rewardFish);
          playPomodoroCompleteChime();
          triggerNativeFocusCompleteFeedback('', '', false);
          triggerPomodoroCelebrationBurst();
          setStudySettlementModal({
            fish: rewardFish,
            exp: rewardAffectionExp,
            mins: savedDurationMinutes,
          });

          const targetCharId =
            savedStudyCharId ||
            desiredActiveCharacterIdRef.current ||
            activeCharacterId ||
            character.id;
          pendingStartupPomodoroExpRef.current = {
            charId: targetCharId,
            addExp: rewardAffectionExp,
          };

          setCharacter((prev) => {
            if (prev.id !== targetCharId) return prev;
            const prevInfo = getAffectionInfo(prev.affectionExp);
            const nextExp = prevInfo.totalExp + rewardAffectionExp;
            const nextInfo = getAffectionInfo(nextExp);
            return {
              ...prev,
              affectionExp: nextExp,
              affectionLevel: nextInfo.level,
            };
          });
          setCollection((prev) =>
            prev.map((c) => {
              if (c.id !== targetCharId) return c;
              const prevInfo = getAffectionInfo(c.affectionExp);
              const nextExp = prevInfo.totalExp + rewardAffectionExp;
              const nextInfo = getAffectionInfo(nextExp);
              return {
                ...c,
                affectionExp: nextExp,
                affectionLevel: nextInfo.level,
              };
            })
          );

          showFloatingRewardToast(
            `🍅 上次番茄鐘已完成！獲得 +${rewardFish} 🐟 小魚乾`,
            `❤️ 親密好感度 +${rewardAffectionExp} EXP · 專注伴讀獎勵已入帳✨`,
            false,
            5500
          );
          showBubble(
            `🎉 上次的專注伴讀順利完成囉！為你送上 +${rewardFish} 🐟 小魚乾與 ❤️ +${rewardAffectionExp} 好感度 EXP✨`,
            'HAPPY',
            false,
            6500
          );
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    persistStudyEndAt,
    showFloatingRewardToast,
    triggerPomodoroCelebrationBurst,
  ]);

  // M5: 番茄鐘防休眠時間戳倒數 (`targetEndTime - Date.now()`) 與鎖屏喚醒 0 延遲重算
  useEffect(() => {
    if (!isStudyRunning || isStudyPaused) return;

    if (!studyEndAtRef.current) {
      persistStudyEndAt(Date.now() + studyRemainingSeconds * 1000);
    }

    const tickFromTimestamp = () => {
      const endAt = studyEndAtRef.current;
      if (!endAt) return;
      const nextRemaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));

      if (nextRemaining <= 0) {
        persistStudyEndAt(null);
        setIsStudyRunning(false);
        setIsStudyPaused(false);
        playPomodoroCompleteChime();

        if (studyPreset === '5m_break') {
          cancelNativeFocusNotification();
          triggerNativeFocusCompleteFeedback('', '', false);
          setStudyPreset('25m');
          setStudyTotalSeconds(25 * 60);
          setStudyRemainingSeconds(25 * 60);
          setForcedExpression('HAPPY');
          setCelebrationJumpTrigger((n) => n + 1);
          showBubble(
            '⏰ 5 分鐘休息結束囉！精神飽滿地開始下一輪番茄鐘吧✨',
            'HAPPY',
            false,
            6500
          );
          return;
        }

        const completedMins = Math.max(1, Math.round(studyTotalSeconds / 60));
        const isDeepStudy = studyPreset === '50m' || completedMins >= 45;
        const rewardFish = isDeepStudy ? 10 : 5;
        const rewardAffectionExp = isDeepStudy ? 35 : 15;

        const activeUserTitle = getEffectiveUserTitle(character);
        const activePolish = getLocalizedExperiencePolishCopy(
          getCurrentLanguage(),
          activeUserTitle,
          character.name
        );
        const isVisibleNow =
          typeof document === 'undefined' ||
          document.visibilityState === 'visible';
        if (isVisibleNow) {
          cancelNativeFocusNotification();
          triggerNativeFocusCompleteFeedback(
            activePolish.notifTitle,
            activePolish.notifBody(rewardFish, rewardAffectionExp),
            false
          );
        } else {
          pendingWakeCelebrationRef.current = true;
          triggerNativeFocusCompleteFeedback(
            activePolish.notifTitle,
            activePolish.notifBody(rewardFish, rewardAffectionExp),
            true
          );
        }

        const prevInfo = getAffectionInfo(character.affectionExp);
        const nextExp = prevInfo.totalExp + rewardAffectionExp;
        const nextInfo = getAffectionInfo(nextExp);
        const didLevelUp = nextInfo.level > prevInfo.level;

        const updatedChar: CharacterProfile = {
          ...character,
          affectionExp: nextExp,
          affectionLevel: nextInfo.level,
        };
        setCharacter(updatedChar);
        setCollection((prev) =>
          prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
        );

        setFishCount((f) => f + rewardFish);
        setStudyCompletedReward(rewardFish);
        triggerPomodoroCelebrationBurst();
        setStudySettlementModal({
          fish: rewardFish,
          exp: rewardAffectionExp,
          mins: completedMins,
        });

        showFloatingRewardToast(
          `🎉 專注達成！獲得 +${rewardFish} 🐟 小魚乾`,
          `❤️ ${character.name} 親密好感度 +${rewardAffectionExp} EXP (${nextInfo.fullLabel})`,
          didLevelUp,
          5800
        );

        const addr = activeUserTitle || '你';

        const completePool = character.voicePack?.studyComplete;
        const defaultCompleteLine = `太棒啦！${addr}剛剛超級專心，這輪番茄鐘完美達成！現在可以摸摸我、好好休息一下囉！`;
        const chosenCompleteLine =
          Array.isArray(completePool) && completePool.length > 0
            ? pickNonRepeatingLine(completePool, 'study_complete')
            : defaultCompleteLine;

        showBubble(
          `${chosenCompleteLine} (獲得 +${rewardFish} 🐟 ＆ ❤️ +${rewardAffectionExp} EXP)`,
          'HAPPY',
          false,
          7500
        );

        setStudyRemainingSeconds(studyTotalSeconds);
        return;
      }

      setStudyRemainingSeconds(nextRemaining);
      const elapsed = studyTotalSeconds - nextRemaining;
      const cheerBucket = Math.floor(elapsed / 180);

      // 🍅 【情境 C：番茄鐘期間 — 玩家沒有亂動她（定時安靜伴讀打氣，100% 本地 voicePack）】
      if (
        studyPreset !== '5m_break' &&
        cheerBucket > 0 &&
        cheerBucket !== lastStudyCheerBucketRef.current &&
        nextRemaining > 15
      ) {
        lastStudyCheerBucketRef.current = cheerBucket;
        const activeUserTitle = getEffectiveUserTitle(character);
        const addr = activeUserTitle || '你';
        const idleStudyPool = character.voicePack?.studyIdle;
        const defaultIdleStudyLines = [
          `看到${addr}這麼認真專注的樣子，我也覺得好有幹勁喔，繼續保持～`,
          `只剩下一點點時間就完成這輪番茄鐘了，${
            activeUserTitle ? `${activeUserTitle}撐住別分心喔！` : '撐住別分心喔！'
          }`,
        ];
        const pool =
          Array.isArray(idleStudyPool) && idleStudyPool.length > 0
            ? idleStudyPool
            : defaultIdleStudyLines;
        const chosenQuietLine = pickNonRepeatingLine(pool, 'study_idle');

        showBubble(chosenQuietLine, 'NORMAL', false, 6000);
      }
    };

    tickFromTimestamp();
    const timer = window.setInterval(tickFromTimestamp, 1000);
    const handleWakeSync = () => {
      if (
        typeof document === 'undefined' ||
        document.visibilityState === 'visible'
      ) {
        tickFromTimestamp();
      }
    };
    document.addEventListener('visibilitychange', handleWakeSync);
    window.addEventListener('focus', handleWakeSync);
    window.addEventListener('chibimate-native-resume', handleWakeSync);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleWakeSync);
      window.removeEventListener('focus', handleWakeSync);
      window.removeEventListener('chibimate-native-resume', handleWakeSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isStudyFullscreen,
    isStudyRunning,
    isStudyPaused,
    studyPreset,
    studyTotalSeconds,
    studyTaskName,
    character,
    persistStudyEndAt,
    showBubble,
    showFloatingRewardToast,
    triggerPomodoroCelebrationBurst,
  ]);

  // 🎉 若番茄鐘於鎖屏/背景期間歸零，當使用者解鎖回到畫面的瞬間，立即補播開心跳躍動畫 ＋ 繽紛彩帶 ＋ 清脆提示音！
  useEffect(() => {
    const replayCelebrationOnWake = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (!pendingWakeCelebrationRef.current) return;
      pendingWakeCelebrationRef.current = false;
      cancelNativeFocusNotification();
      playPomodoroCompleteChime();
      triggerPomodoroCelebrationBurst();
    };
    document.addEventListener('visibilitychange', replayCelebrationOnWake);
    window.addEventListener('focus', replayCelebrationOnWake);
    window.addEventListener('chibimate-native-resume', replayCelebrationOnWake);
    return () => {
      document.removeEventListener('visibilitychange', replayCelebrationOnWake);
      window.removeEventListener('focus', replayCelebrationOnWake);
      window.removeEventListener(
        'chibimate-native-resume',
        replayCelebrationOnWake
      );
    };
  }, [triggerPomodoroCelebrationBurst]);

  // 🌅 主畫面專屬時段主動問候（早晨 / 午後 / 黃昏夕陽 / 夜晚 / 凌晨 01:00 後傲嬌催睡，100% 支援 12 國語言 i18n）
  useEffect(() => {
    const canGreetOnMainRoom =
      !dailyCheckInModalOpen &&
      !onboardingAuthModalOpen &&
      !googleBindRewardModalOpen &&
      !studySettlementModal &&
      !redeemCelebrationModal &&
      !bannerInviteModalOpen &&
      !isStudyFullscreen &&
      !isStudyRunning &&
      reincarnationStep === 0 &&
      !commercialModalOpen &&
      !settingsModalOpen &&
      !desktopPetModalOpen &&
      !adminModalOpen &&
      !isChatSending;

    if (!canGreetOnMainRoom) return;

    const checkAndGreetTimeSlot = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const slot =
        mins >= 60 && mins <= 359
          ? 'late_night'
          : mins >= 360 && mins <= 689
          ? 'morning'
          : mins >= 690 && mins <= 989
          ? 'afternoon'
          : mins >= 990 && mins <= 1139
          ? 'dusk'
          : 'evening';

      const slotStamp = `${getLocalDateKey()}_${slot}`;
      const TIME_GREET_KEY = 'chibimate_last_time_greeting_v1';
      try {
        if (localStorage.getItem(TIME_GREET_KEY) === slotStamp) {
          return;
        }
      } catch {
        return;
      }

      safeLocalStorageSetItem(TIME_GREET_KEY, slotStamp);
      const activePolish = getLocalizedExperiencePolishCopy(
        getCurrentLanguage(),
        getEffectiveUserTitle(character),
        character.name
      );
      const pool =
        slot === 'late_night'
          ? activePolish.lateNightLines
          : slot === 'morning'
          ? activePolish.morningLines
          : slot === 'afternoon'
          ? activePolish.afternoonLines
          : slot === 'dusk'
          ? activePolish.duskLines
          : activePolish.eveningLines;

      const line = pickNonRepeatingLine(pool, `time_greeting_${slot}`);
      if (slot === 'late_night') {
        showBubble(line, 'ANGRY', true, 7500);
      } else {
        setCelebrationJumpTrigger((n) => n + 1);
        showBubble(line, 'HAPPY', true, 7000);
      }
    };

    const delayTimer = window.setTimeout(checkAndGreetTimeSlot, 650);
    document.addEventListener('visibilitychange', checkAndGreetTimeSlot);
    window.addEventListener('chibimate-native-resume', checkAndGreetTimeSlot);
    return () => {
      window.clearTimeout(delayTimer);
      document.removeEventListener('visibilitychange', checkAndGreetTimeSlot);
      window.removeEventListener(
        'chibimate-native-resume',
        checkAndGreetTimeSlot
      );
    };
  }, [
    dailyCheckInModalOpen,
    onboardingAuthModalOpen,
    googleBindRewardModalOpen,
    studySettlementModal,
    redeemCelebrationModal,
    bannerInviteModalOpen,
    isStudyFullscreen,
    isStudyRunning,
    reincarnationStep,
    commercialModalOpen,
    settingsModalOpen,
    desktopPetModalOpen,
    adminModalOpen,
    isChatSending,
    character,
    lang,
    showBubble,
  ]);

  // Ensure ambient sound and timers stop if component unmounts
  useEffect(() => {
    return () => {
      if (confettiTimerRef.current !== null) {
        window.clearTimeout(confettiTimerRef.current);
      }
      setAmbientSound('off');
    };
  }, []);

  // 啟動時自動從 IndexedDB 共享池載入 3 隻官方原創角色已快取的 2x2 去背貼圖（若有）
  useEffect(() => {
    let cancelled = false;
    async function hydrateOfficialOcsFromPool() {
      for (const oc of OFFICIAL_ORIGINAL_CHARACTERS) {
        const cached = await getCachedCharacterVersionsFromPool(oc.name);
        if (cancelled || cached.length === 0) continue;
        const latest = cached[cached.length - 1];
        setCollection((prev) =>
          prev.map((item) =>
            item.id === oc.id && !item.spriteSheet
              ? {
                  ...item,
                  avatarDataUrl: latest.sprites.idle,
                  spriteSheet: latest.sprites,
                }
              : item
          )
        );
        setCharacter((prev) =>
          prev.id === oc.id && !prev.spriteSheet
            ? {
                ...prev,
                avatarDataUrl: latest.sprites.idle,
                spriteSheet: latest.sprites,
              }
            : prev
        );
      }
    }
    hydrateOfficialOcsFromPool();
    return () => {
      cancelled = true;
    };
  }, []);

  // 啟動與角色切換時：自動檢查「水月澪 (Mio)」、「櫻羽桃桃 (Momo)」與「星野露娜 (Luna)」圖片是否遭覆蓋為 Base64 或損壞，若是則強制還原回內建 `/assets/mio/*`、`/assets/momo/*` 與 `/assets/luna/*.png` 原始圖檔！
  useEffect(() => {
    const isMio =
      character.id === 'oc-mio' ||
      Boolean(character.name && character.name.includes('水月澪'));
    const isMomo =
      !isMio &&
      (character.id === 'oc-momo' ||
        Boolean(
          character.name &&
            (character.name.includes('櫻羽桃桃') ||
              character.name.includes('樱羽桃桃'))
        ));
    const isLuna =
      !isMio &&
      !isMomo &&
      (character.id === 'oc-luna' ||
        Boolean(character.name && character.name.includes('星野露娜')));
    if (
      isMio &&
      (character.avatarDataUrl !== MIO_AVATAR_URL ||
        character.spriteSheet?.idle !== MIO_DEFAULT_SPRITES.idle ||
        character.spriteSheet?.dizzy !== MIO_DEFAULT_SPRITES.dizzy) &&
      (!character.undoStack || character.undoStack.length === 0)
    ) {
      setCharacter((prev) => ({
        ...prev,
        id: 'oc-mio',
        avatarDataUrl: MIO_AVATAR_URL,
        spriteSheet: { ...MIO_DEFAULT_SPRITES },
        originalImage: MIO_DEFAULT_SPRITES.idle,
        originalSpriteSheet: { ...MIO_DEFAULT_SPRITES },
        originalThumbUrl: MIO_AVATAR_URL,
      }));
      setCollection((prev) =>
        prev.map((item) =>
          item.id === 'oc-mio' ||
          Boolean(item.name && item.name.includes('水月澪'))
            ? {
                ...item,
                id: 'oc-mio',
                avatarDataUrl: MIO_AVATAR_URL,
                spriteSheet: { ...MIO_DEFAULT_SPRITES },
                originalImage: MIO_DEFAULT_SPRITES.idle,
                originalSpriteSheet: { ...MIO_DEFAULT_SPRITES },
                originalThumbUrl: MIO_AVATAR_URL,
              }
            : item
        )
      );
      return;
    }
    if (
      isMomo &&
      (character.avatarDataUrl !== MOMO_AVATAR_URL ||
        character.spriteSheet?.idle !== MOMO_DEFAULT_SPRITES.idle ||
        character.spriteSheet?.dizzy !== MOMO_DEFAULT_SPRITES.dizzy) &&
      (!character.undoStack || character.undoStack.length === 0)
    ) {
      setCharacter((prev) => ({
        ...prev,
        id: 'oc-momo',
        avatarDataUrl: MOMO_AVATAR_URL,
        spriteSheet: { ...MOMO_DEFAULT_SPRITES },
        originalImage: MOMO_DEFAULT_SPRITES.idle,
        originalSpriteSheet: { ...MOMO_DEFAULT_SPRITES },
        originalThumbUrl: MOMO_AVATAR_URL,
      }));
      setCollection((prev) =>
        prev.map((item) =>
          item.id === 'oc-momo' ||
          Boolean(
            item.name &&
              (item.name.includes('櫻羽桃桃') ||
                item.name.includes('樱羽桃桃'))
          )
            ? {
                ...item,
                id: 'oc-momo',
                avatarDataUrl: MOMO_AVATAR_URL,
                spriteSheet: { ...MOMO_DEFAULT_SPRITES },
                originalImage: MOMO_DEFAULT_SPRITES.idle,
                originalSpriteSheet: { ...MOMO_DEFAULT_SPRITES },
                originalThumbUrl: MOMO_AVATAR_URL,
              }
            : item
        )
      );
      return;
    }
    if (
      isLuna &&
      (character.avatarDataUrl !== LUNA_DEFAULT_SPRITES.idle ||
        character.spriteSheet?.idle !== LUNA_DEFAULT_SPRITES.idle) &&
      (!character.undoStack || character.undoStack.length === 0)
    ) {
      setCharacter((prev) => ({
        ...prev,
        id: 'oc-luna',
        avatarDataUrl: LUNA_DEFAULT_SPRITES.idle,
        spriteSheet: { ...LUNA_DEFAULT_SPRITES },
        originalImage: LUNA_DEFAULT_SPRITES.idle,
        originalSpriteSheet: { ...LUNA_DEFAULT_SPRITES },
      }));
      setCollection((prev) =>
        prev.map((item) =>
          item.id === 'oc-luna' ||
          Boolean(item.name && item.name.includes('星野露娜'))
            ? {
                ...item,
                id: 'oc-luna',
                avatarDataUrl: LUNA_DEFAULT_SPRITES.idle,
                spriteSheet: { ...LUNA_DEFAULT_SPRITES },
                originalImage: LUNA_DEFAULT_SPRITES.idle,
                originalSpriteSheet: { ...LUNA_DEFAULT_SPRITES },
              }
            : item
        )
      );
    }
  }, [
    character.id,
    character.name,
    character.avatarDataUrl,
    character.spriteSheet,
    character.undoStack,
  ]);

  // 當桌面目前角色缺少 defaultUserTitle 或 studyTap 時，進行舊資料補齊（保留玩家明確儲存的空字串 `""`，絕不強制跳回 `'同學'`！）
  useEffect(() => {
    const inferredDefault =
      character.defaultUserTitle ||
      inferDefaultUserTitle(character.name, character.sourceWork);
    const hasExplicitTitle = typeof character.userTitle === 'string';
    const activeTitle = hasExplicitTitle
      ? character.userTitle!.trim()
      : inferredDefault;

    if (
      !hasExplicitTitle ||
      !character.defaultUserTitle ||
      (character.voicePack && !character.voicePack.studyTap)
    ) {
      const adaptedPack = character.voicePack
        ? adaptVoicePackToUserTitle(character.voicePack, activeTitle)
        : undefined;
      setCharacter((prev) =>
        prev.id === character.id
          ? {
              ...prev,
              userTitle: activeTitle,
              defaultUserTitle: inferredDefault,
              voicePack: adaptedPack || prev.voicePack,
            }
          : prev
      );
      setCollection((prev) =>
        prev.map((item) =>
          item.id === character.id
            ? {
                ...item,
                userTitle: activeTitle,
                defaultUserTitle: inferredDefault,
                voicePack: adaptedPack || item.voicePack,
              }
            : item
        )
      );
    }
  }, [
    character.id,
    character.name,
    character.sourceWork,
    character.userTitle,
    character.defaultUserTitle,
    character.voicePack,
  ]);

  // 隨時修改已召喚/當前桌面角色的「她對我的稱呼 / 我的暱稱」，允許留空儲存 `""`（自然對話不使用稱呼），修改後立即生效並同步套用至 30 句預設台詞與 AI 聊天！
  const handleUpdateActiveCharacterUserTitle = useCallback(
    (newTitleRaw: string, showConfirmBubble: boolean = false) => {
      const fallbackDefault =
        character.defaultUserTitle ||
        inferDefaultUserTitle(character.name, character.sourceWork);
      // 允許玩家留空儲存 ("")，絕對禁止強制 Fallback 回 '同學'！
      const cleanTitle = (newTitleRaw ?? '').trim();
      const prevTitle =
        typeof character.userTitle === 'string' && character.userTitle.trim()
          ? character.userTitle.trim()
          : fallbackDefault;

      setNicknameInput(newTitleRaw);

      const isMio =
        character.id === 'oc-mio' || isDefaultMioName(character.name);
      const isMomo =
        !isMio &&
        (character.id === 'oc-momo' || isDefaultMomoName(character.name));
      const isLuna =
        !isMio &&
        !isMomo &&
        (character.id === 'oc-luna' || isDefaultLunaName(character.name));
      const mioInfo = getLocalizedMioProfile(getCurrentLanguage());
      const momoInfo = getLocalizedMomoProfile(getCurrentLanguage());
      const lunaInfo = getLocalizedLunaProfile(getCurrentLanguage());
      const basePackToAdapt = isMio
        ? mioInfo.voicePack
        : isMomo
        ? momoInfo.voicePack
        : isLuna
        ? lunaInfo.voicePack
        : character.voicePack;

      const adaptedVoicePack = basePackToAdapt
        ? adaptVoicePackToUserTitle(
            basePackToAdapt,
            cleanTitle,
            isMio
              ? mioInfo.defaultUserTitle
              : isMomo
              ? momoInfo.defaultUserTitle
              : isLuna
              ? lunaInfo.defaultUserTitle
              : prevTitle
          )
        : undefined;

      setCharacter((prev) => ({
        ...prev,
        userTitle: cleanTitle,
        defaultUserTitle: prev.defaultUserTitle || fallbackDefault,
        voicePack: adaptedVoicePack || prev.voicePack,
      }));
      setCollection((prev) =>
        prev.map((item) =>
          item.id === character.id
            ? {
                ...item,
                userTitle: cleanTitle,
                defaultUserTitle: item.defaultUserTitle || fallbackDefault,
                voicePack: adaptedVoicePack || item.voicePack,
              }
            : item
        )
      );

      if (showConfirmBubble) {
        if (cleanTitle) {
          showBubble(
            `好喔！從現在開始我就叫你「${cleanTitle}」囉✨`,
            'HAPPY',
            true,
            4500
          );
        } else {
          showBubble(
            '好喔！之後我們就自然對話，不加特定稱呼囉✨',
            'HAPPY',
            true,
            4500
          );
        }
      }
    },
    [character, showBubble]
  );

  // 在【🎒 角色收藏庫】中隨時修改當前選中角色的「角色名稱」、「對我的稱呼」與「專屬日常台詞」（允許稱呼留空 `""`，0 AI 消耗，立即套用！）
  const handleUpdateActiveCharacterNameAndLines = useCallback(() => {
    const cleanName = desktopCharNameDraft.trim() || '我的專屬夥伴';
    const cleanTitle = nicknameInput.trim();
    const cleanCustomLines = desktopCustomLinesDraft.trim();
    const fallbackDefault =
      character.defaultUserTitle ||
      inferDefaultUserTitle(character.name, character.sourceWork);
    const prevTitle =
      typeof character.userTitle === 'string' && character.userTitle.trim()
        ? character.userTitle.trim()
        : fallbackDefault;

    const mioInfo = getLocalizedMioProfile(getCurrentLanguage());
    const momoInfo = getLocalizedMomoProfile(getCurrentLanguage());
    const lunaInfo = getLocalizedLunaProfile(getCurrentLanguage());
    let nextVoicePack = character.voicePack || mioInfo.voicePack;
    if (cleanCustomLines.length > 0 || character.isDirectOriginal) {
      nextVoicePack = buildDirectOriginalVoicePack(
        cleanName,
        cleanTitle,
        cleanCustomLines
      );
    } else {
      const isMio =
        character.id === 'oc-mio' || isDefaultMioName(character.name);
      const isMomo =
        !isMio &&
        (character.id === 'oc-momo' || isDefaultMomoName(character.name));
      const isLuna =
        !isMio &&
        !isMomo &&
        (character.id === 'oc-luna' || isDefaultLunaName(character.name));
      const basePack = isMio
        ? mioInfo.voicePack
        : isMomo
        ? momoInfo.voicePack
        : isLuna
        ? lunaInfo.voicePack
        : nextVoicePack;
      nextVoicePack = adaptVoicePackToUserTitle(
        basePack,
        cleanTitle,
        isMio
          ? mioInfo.defaultUserTitle
          : isMomo
          ? momoInfo.defaultUserTitle
          : isLuna
          ? lunaInfo.defaultUserTitle
          : prevTitle
      );
    }

    setDesktopCharNameDraft(cleanName);
    setNicknameInput(cleanTitle);
    setCharacter((prev) => ({
      ...prev,
      name: cleanName,
      userTitle: cleanTitle,
      customDailyLines: cleanCustomLines,
      voicePack: nextVoicePack,
    }));
    setCollection((prev) =>
      prev.map((item) =>
        item.id === character.id
          ? {
              ...item,
              name: cleanName,
              userTitle: cleanTitle,
              customDailyLines: cleanCustomLines,
              voicePack: nextVoicePack,
            }
          : item
      )
    );

    const previewLine =
      nextVoicePack.idle?.[0] || '今天也要一起加油喔✨';
    showBubble(
      `✅ 已儲存設定！我是「${cleanName}」：${previewLine}`,
      'HAPPY',
      false,
      5000
    );
  }, [
    character,
    desktopCharNameDraft,
    desktopCustomLinesDraft,
    nicknameInput,
    showBubble,
  ]);

  // 🪄 非破壞性去背系統（originalImage 最初原圖永久備份 + undoStack 最多保留 10 步 + 專用魔術棒即時預覽畫布）
  const [isCleaningCharacterBg, setIsCleaningCharacterBg] =
    useState<boolean>(false);
  const [isCollectionEditorExpanded, setIsCollectionEditorExpanded] =
    useState<boolean>(true);
  const [magicWandModeOpen, setMagicWandModeOpen] = useState<boolean>(false);
  const [wandPreviewSprites, setWandPreviewSprites] =
    useState<ChibiSpriteSheet | null>(null);
  const [wandActivePose, setWandActivePose] = useState<
    'idle' | 'happy' | 'angry' | 'panic'
  >('idle');
  const [clientSpriteEditorSource, setClientSpriteEditorSource] = useState<
    'active_character' | 'summon_step3'
  >('active_character');

  // 1. [🪄 自動去毛邊]：修改前先將當前圖片推入 undoStack (最多 10 步)，再執行防掏空自動去毛邊
  const handleDeepCleanActiveCharacterBg = useCallback(async () => {
    if (!character.spriteSheet || isCleaningCharacterBg) return;
    setIsCleaningCharacterBg(true);
    try {
      const prevSnapshot = {
        avatarDataUrl: character.avatarDataUrl,
        spriteSheet: character.spriteSheet
          ? { ...character.spriteSheet }
          : null,
      };
      const ensuredOrigImage =
        character.originalImage ||
        character.avatarDataUrl ||
        character.spriteSheet.idle;
      const ensuredOrigSprites = character.originalSpriteSheet
        ? { ...character.originalSpriteSheet }
        : { ...character.spriteSheet };

      const cleaned = await cleanSpriteSheetBorders(character.spriteSheet);
      const nextUndoStack = [
        ...(character.undoStack || []),
        prevSnapshot,
      ].slice(-10);

      setCharacter((prev) =>
        prev.id === character.id
          ? {
              ...prev,
              avatarDataUrl: cleaned.idle,
              spriteSheet: cleaned,
              originalImage: prev.originalImage || ensuredOrigImage,
              originalSpriteSheet:
                prev.originalSpriteSheet || ensuredOrigSprites,
              undoStack: nextUndoStack,
            }
          : prev
      );
      setCollection((prev) =>
        prev.map((item) =>
          item.id === character.id
            ? {
                ...item,
                avatarDataUrl: cleaned.idle,
                spriteSheet: cleaned,
                originalImage: item.originalImage || ensuredOrigImage,
                originalSpriteSheet:
                  item.originalSpriteSheet || ensuredOrigSprites,
                undoStack: nextUndoStack,
              }
            : item
        )
      );
      showBubble(
        '🪄 自動去毛邊完成！若有誤刪可隨時點「↩️ 回到上一步」或「🔄 還原最初原圖」✨',
        'HAPPY',
        false,
        4500
      );
    } catch {
      showBubble('⚠️ 去背處理時發生錯誤，請再試一次！', 'PANIC');
    } finally {
      setIsCleaningCharacterBg(false);
    }
  }, [character, isCleaningCharacterBg, showBubble]);

  // 2. [↩️ 回到上一步 (Undo)]：從角色的 undoStack 取出上一步快照還原
  const handleUndoCharacterBg = useCallback(() => {
    const stack = character.undoStack || [];
    if (stack.length === 0) return;
    const lastSnap = stack[stack.length - 1];
    const nextStack = stack.slice(0, -1);

    setCharacter((prev) =>
      prev.id === character.id
        ? {
            ...prev,
            avatarDataUrl: lastSnap.avatarDataUrl,
            spriteSheet: lastSnap.spriteSheet
              ? { ...lastSnap.spriteSheet }
              : prev.spriteSheet,
            undoStack: nextStack,
          }
        : prev
    );
    setCollection((prev) =>
      prev.map((item) =>
        item.id === character.id
          ? {
              ...item,
              avatarDataUrl: lastSnap.avatarDataUrl,
              spriteSheet: lastSnap.spriteSheet
                ? { ...lastSnap.spriteSheet }
                : item.spriteSheet,
              undoStack: nextStack,
            }
          : item
      )
    );
    showBubble('↩️ 已回到上一步圖片狀態✨', 'HAPPY', false, 3500);
  }, [character, showBubble]);

  // 3. [🔄 還原最初原圖 (Reset)]：一鍵恢復到最初未經二次去背破壞的完整原始圖片
  const handleResetCharacterOriginalBg = useCallback(async () => {
    const isMio =
      character.id === 'oc-mio' ||
      Boolean(character.name && character.name.includes('水月澪'));
    const isMomo =
      !isMio &&
      (character.id === 'oc-momo' ||
        Boolean(
          character.name &&
            (character.name.includes('櫻羽桃桃') ||
              character.name.includes('樱羽桃桃'))
        ));
    const isLuna =
      !isMio &&
      !isMomo &&
      (character.id === 'oc-luna' ||
        Boolean(character.name && character.name.includes('星野露娜')));

    let targetSprites: ChibiSpriteSheet | null = null;
    let targetAvatar: string | null = null;
    let targetOriginalImage: string | null = null;

    if (isMio) {
      targetSprites = { ...MIO_DEFAULT_SPRITES };
      targetAvatar = MIO_AVATAR_URL;
      targetOriginalImage = MIO_DEFAULT_SPRITES.idle;
    } else if (isMomo) {
      targetSprites = { ...MOMO_DEFAULT_SPRITES };
      targetAvatar = MOMO_AVATAR_URL;
      targetOriginalImage = MOMO_DEFAULT_SPRITES.idle;
    } else if (isLuna) {
      targetSprites = { ...LUNA_DEFAULT_SPRITES };
      targetAvatar = LUNA_DEFAULT_SPRITES.idle;
      targetOriginalImage = LUNA_DEFAULT_SPRITES.idle;
    } else if (character.isDirectOriginal && character.originalThumbUrl) {
      targetAvatar = character.originalThumbUrl;
      targetOriginalImage = character.originalThumbUrl;
      targetSprites = {
        idle: character.originalThumbUrl,
        happy: character.originalThumbUrl,
        angry: character.originalThumbUrl,
        panic: character.originalThumbUrl,
      };
    } else if (character.originalSpriteSheet) {
      targetSprites = { ...character.originalSpriteSheet };
      targetAvatar =
        character.originalImage || character.originalSpriteSheet.idle;
      targetOriginalImage = targetAvatar;
    } else {
      // 嘗試從本地快取池取回最初生成版本
      const cached = await getCachedCharacterVersionsFromPool(character.name);
      if (cached.length > 0) {
        const firstVer = cached[0];
        targetSprites = { ...firstVer.sprites };
        targetAvatar = firstVer.sprites.idle;
        targetOriginalImage = targetAvatar;
      } else if (character.spriteSheet) {
        targetSprites = { ...character.spriteSheet };
        targetAvatar = character.originalImage || character.spriteSheet.idle;
        targetOriginalImage = targetAvatar;
      }
    }

    if (!targetSprites && !targetAvatar) return;

    setCharacter((prev) =>
      prev.id === character.id
        ? {
            ...prev,
            avatarDataUrl: targetAvatar,
            spriteSheet: targetSprites,
            originalImage: targetOriginalImage || targetAvatar,
            originalSpriteSheet: targetSprites,
            undoStack: [],
          }
        : prev
    );
    setCollection((prev) =>
      prev.map((item) =>
        item.id === character.id
          ? {
              ...item,
              avatarDataUrl: targetAvatar,
              spriteSheet: targetSprites,
              originalImage: targetOriginalImage || targetAvatar,
              originalSpriteSheet: targetSprites,
              undoStack: [],
            }
          : item
      )
    );
    showBubble('🔄 已還原至最初完整原圖✨', 'HAPPY', false, 4000);
  }, [character, showBubble]);

  // 4. [✂️ 手動修圖/去背]：開啟全能互動 Canvas 精修編輯器（雙指縮放、魔術棒、橡皮擦、還原筆刷、裁切、智慧去背）
  const handleOpenMagicWandModal = useCallback(() => {
    const fallbackSprites =
      character.id === 'oc-momo'
        ? MOMO_DEFAULT_SPRITES
        : character.id === 'oc-luna'
        ? LUNA_DEFAULT_SPRITES
        : MIO_DEFAULT_SPRITES;
    const baseSprites: ChibiSpriteSheet = character.spriteSheet
      ? { ...character.spriteSheet }
      : {
          idle: character.avatarDataUrl || fallbackSprites.idle,
          happy: character.avatarDataUrl || fallbackSprites.happy,
          angry: character.avatarDataUrl || fallbackSprites.angry,
          panic: character.avatarDataUrl || fallbackSprites.panic,
        };
    setClientSpriteEditorSource('active_character');
    setWandPreviewSprites(baseSprites);
    setWandActivePose('idle');
    setMagicWandModeOpen(true);
  }, [character]);

  // 4B. 召喚步驟 3 預覽時開啟立繪精修/去背工具
  const handleOpenSummonStep3SpriteEditor = useCallback(() => {
    if (!generatedSpriteSheet) return;
    const exprToPose: Record<ChibiExpression, SpriteEditorPoseKey> = {
      NORMAL: 'idle',
      HAPPY: 'happy',
      ANGRY: 'angry',
      PANIC: 'panic',
      DIZZY: 'panic',
    };
    setClientSpriteEditorSource('summon_step3');
    setWandPreviewSprites({ ...generatedSpriteSheet });
    setWandActivePose(exprToPose[previewPoseExpr] || 'idle');
    setMagicWandModeOpen(true);
  }, [generatedSpriteSheet, previewPoseExpr]);

  const handleSaveClientEditedSprites = useCallback(
    ({
      sprites,
      editedPoses,
    }: {
      sprites: ChibiSpriteSheet;
      editedPoses: SpriteEditorPoseKey[];
    }) => {
      if (editedPoses.length === 0) {
        setMagicWandModeOpen(false);
        return;
      }

      if (clientSpriteEditorSource === 'summon_step3') {
        setGeneratedSpriteSheet({ ...sprites });
        setGeneratedChibiPng(sprites.idle);
        setSessionVersions((prev) =>
          prev.map((ver, idx) =>
            idx === selectedVersionIdx ? { ...ver, sprites: { ...sprites } } : ver
          )
        );
        setSpriteRenderNonce(Date.now());
        setMagicWandModeOpen(false);
        showBubble('✨ 已套用召喚立繪修圖與去背微調！', 'HAPPY', false, 3600);
        return;
      }

      const finalSprites: ChibiSpriteSheet =
        character.id === 'oc-momo' && editedPoses.includes('panic')
          ? { ...sprites, dizzy: sprites.panic }
          : { ...sprites };
      const shouldPreserveDedicatedAvatar =
        Boolean(character.avatarDataUrl?.endsWith('/avatar.jpg')) &&
        !editedPoses.includes('idle');

      const prevSnapshot = {
        avatarDataUrl: character.avatarDataUrl,
        spriteSheet: character.spriteSheet
          ? { ...character.spriteSheet }
          : null,
      };
      const ensuredOrigImage =
        character.originalImage ||
        character.avatarDataUrl ||
        finalSprites.idle;
      const ensuredOrigSprites = character.originalSpriteSheet
        ? { ...character.originalSpriteSheet }
        : character.spriteSheet
        ? { ...character.spriteSheet }
        : { ...finalSprites };
      const nextUndoStack = [
        ...(character.undoStack || []),
        prevSnapshot,
      ].slice(-10);

      setCharacter((prev) =>
        prev.id === character.id
          ? {
              ...prev,
              avatarDataUrl:
                prev.avatarDataUrl?.endsWith('/avatar.jpg') &&
                !editedPoses.includes('idle')
                  ? prev.avatarDataUrl
                  : shouldPreserveDedicatedAvatar
                  ? character.avatarDataUrl
                  : finalSprites.idle,
              spriteSheet: { ...finalSprites },
              originalImage: prev.originalImage || ensuredOrigImage,
              originalSpriteSheet:
                prev.originalSpriteSheet || ensuredOrigSprites,
              undoStack: nextUndoStack,
            }
          : prev
      );
      setCollection((prev) =>
        prev.map((item) =>
          item.id === character.id
            ? {
                ...item,
                avatarDataUrl:
                  item.avatarDataUrl?.endsWith('/avatar.jpg') &&
                  !editedPoses.includes('idle')
                    ? item.avatarDataUrl
                    : finalSprites.idle,
                spriteSheet: { ...finalSprites },
                originalImage: item.originalImage || ensuredOrigImage,
                originalSpriteSheet:
                  item.originalSpriteSheet || ensuredOrigSprites,
                undoStack: nextUndoStack,
              }
            : item
        )
      );
      setSpriteRenderNonce(Date.now());
      setMagicWandModeOpen(false);
      showBubble('✅ 已儲存修圖與去背結果✨', 'HAPPY', false, 4000);
    },
    [
      character,
      clientSpriteEditorSource,
      selectedVersionIdx,
      showBubble,
    ]
  );

  // 當使用者點擊切換收藏櫃角色
  const handleSelectCharacterFromCollection = async (
    item: CharacterProfile,
    options?: { keepDrawerOpen?: boolean }
  ) => {
    desiredActiveCharacterIdRef.current = item.id;
    setActiveCharacterId(item.id);
    const itemDisplayName = resolveCharacterDisplayName(
      item,
      cloudAccount.displayName
    );
    const itemDefaultTitle =
      item.defaultUserTitle ||
      inferDefaultUserTitle(itemDisplayName, item.sourceWork);
    const itemActiveTitle = getEffectiveUserTitle(item);
    const adaptedItem: CharacterProfile = {
      ...item,
      name: itemDisplayName,
      userTitle: itemActiveTitle,
      defaultUserTitle: itemDefaultTitle,
      voicePack: item.voicePack
        ? adaptVoicePackToUserTitle(item.voicePack, itemActiveTitle, item.userTitle)
        : item.voicePack,
    };

    desiredActiveCharacterIdRef.current = adaptedItem.id;
    setActiveCharacterId(adaptedItem.id);
    setCharacter(adaptedItem);
    setCollection((prev) =>
      prev.map((c) => (c.id === item.id ? adaptedItem : c))
    );
    setDesktopCharNameDraft(itemDisplayName);
    setNicknameInput(itemActiveTitle);
    setDesktopCustomLinesDraft(item.customDailyLines || '');
    if (!options?.keepDrawerOpen) {
      setActiveDrawer(null);
    }
    const greet =
      adaptedItem.voicePack?.idle?.[0] ||
      (itemActiveTitle
        ? `嗨，${itemActiveTitle}！我是${itemDisplayName}✨`
        : `嗨！我是${itemDisplayName}✨`);
    showBubble(greet, 'HAPPY');

    if (
      isOfficialOriginalCharacterId(item.id) &&
      !item.spriteSheet &&
      isGeneratingOcId !== item.id
    ) {
      const cached = await getCachedCharacterVersionsFromPool(item.name);
      if (cached.length > 0) {
        const latest = cached[cached.length - 1];
        const hydrated: CharacterProfile = {
          ...adaptedItem,
          avatarDataUrl: latest.sprites.idle,
          spriteSheet: latest.sprites,
        };
        setCollection((prev) =>
          prev.map((c) => (c.id === item.id ? hydrated : c))
        );
        setCharacter((prev) => (prev.id === item.id ? hydrated : prev));
        return;
      }

      if (getConfiguredGeminiApiKey() && item.visualPrompt) {
        setIsGeneratingOcId(item.id);
        try {
          const sprites = await generateFourConsistentChibiSprites(
            item.visualPrompt,
            () => {},
            item.name
          );
          await saveCharacterVersionToPool({
            characterName: item.name,
            sourceWork: item.sourceWork || '官方原創',
            personalityTag: item.personalityTag || '傲嬌毒舌小學霸',
            userTitle: itemActiveTitle,
            appearanceFeaturesZh: item.appearanceFeaturesZh || '',
            appearancePrompt: item.visualPrompt,
            sprites,
            voicePack: adaptedItem.voicePack || LUNA_VOICE_PACK,
          });
          const updatedOc: CharacterProfile = {
            ...adaptedItem,
            avatarDataUrl: sprites.idle,
            spriteSheet: sprites,
          };
          setCollection((prev) =>
            prev.map((c) => (c.id === item.id ? updatedOc : c))
          );
          setCharacter((prev) => (prev.id === item.id ? updatedOc : prev));
        } catch {
          // 若無網路或生圖配額受限，保留高品質內建原創 SVG 外觀
        } finally {
          setIsGeneratingOcId(null);
        }
      }
    }
  };

  // Handle bottom active chat submission：
  // 1. 聊天輸入框強制截斷在 100 字以內 (.slice(0, 100))
  // 2. 傳送給 Gemini API 的歷史對話紀錄依 VIP 身分動態調整上下文記憶視窗：
  //    - 一般免費玩家（非 VIP）：截取最近 6 句對話訊息（3 輪問答，slice(-6)）
  //    - Mochi VIP 玩家（含站長）：擴充至截取最近 20 句對話訊息（10 輪問答，slice(-20)）
  //    - 前端本地 State 與 localStorage 皆完整保留最近 24 句，免費玩家中途開通 VIP 可立即接上前面聊過的記憶！
  // 3. 收到 AI 回覆後強制執行 80 字安全截斷保護（truncateBubbleReply）
  // 4. 防連點鎖定（isChatSending）＋ 10 秒 AbortController 超時保護：若超過 10 秒未回應或發生任何 API 錯誤，自動退回角色內建台詞回覆，且不扣除玩家的小魚乾！
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputText = sliceByCodePoints(chatInput.trim(), 100);
    if (!inputText || isChatSending || chatSendMutexRef.current) return;

    if (fishCountRef.current < 1) {
      showBubble(
        '小魚乾不足囉！觀看獎勵影片領取 +10 🐟，或每日登入領取吧！',
        'PANIC',
        false,
        6500
      );
      handleOpenRewardAd('store');
      return;
    }

    // 毫秒級同步鎖定並預扣 1 🐟 小魚乾（若 10 秒超時或連線異常將在 catch 立即全額退還，絕不扣成負數或白扣！）
    chatSendMutexRef.current = true;
    const deductedFish = Math.max(0, fishCountRef.current - 1);
    fishCountRef.current = deductedFish;
    setFishCount(deductedFish);
    setChatInput('');
    setIsChatSending(true);
    showBubble('💭 思考中...', 'NORMAL', true, 0);

    try {
      const personalityStr =
        activeCharacter.personalityTag ||
        activeCharacter.customPersonality ||
        PERSONALITY_META[activeCharacter.personality].badge;
      const activeUserTitle = getEffectiveUserTitle(activeCharacter);
      const hasVipMemory = Boolean(
        isAdmin || isVipActiveNow(isVip, vipExpiresAt)
      );
      const contextWindowLimit = hasVipMemory
        ? VIP_CHAT_MEMORY_LIMIT
        : FREE_CHAT_MEMORY_LIMIT;

      // 依 VIP 狀態動態截取歷史對話：免費玩家最近 6 句（3 輪），Mochi VIP 玩家最近 20 句（10 輪），每則最多取前 120 字
      const slimHistoryForApi = chatHistory
        .slice(-contextWindowLimit)
        .map((m) => ({
          role: m.role,
          content: sliceByCodePoints(String(m.content || '').trim(), 120),
        }));

      const { reply, emotion } = await chatWithChibi(
        compactCharacterName,
        personalityStr,
        inputText,
        slimHistoryForApi,
        activeCharacter.voicePack,
        activeUserTitle,
        hasVipMemory,
        {
          realCharacterName:
            activeCharacter.real_character_name || compactCharacterName,
          sourceWork: activeCharacter.sourceWork || '',
          personalityTag: activeCharacter.personalityTag || '',
          customPersonality: character.customPersonality || '',
          appearanceFeaturesZh:
            character.appearanceFeaturesZh || character.visual_tags || '',
          visualTags: character.visual_tags || '',
          customDailyLines: character.customDailyLines || '',
          affectionLevel: character.affectionLevel || 1,
        }
      );

      let safeReply = truncateBubbleReply(reply, 80).trim();
      if (!safeReply) {
        console.error(
          '[ChibiMate] Empty chat reply after truncation, using fallback line'
        );
        const fallbackPool = [
          ...(character.voicePack?.pet || []),
          ...(character.voicePack?.idle || []),
          ...MIO_VOICE_PACK.idle,
        ];
        safeReply = truncateBubbleReply(
          pickNonRepeatingLine(fallbackPool, 'chat_empty_fallback'),
          80
        ).trim() || '今天也要一起加油喔✨';
      }

      // 本地與 State 保留最近 24 句（大於 VIP 的 20 句上限），確保免費玩家中途開通 VIP 也能立刻銜接剛聊過的對話記憶
      setChatHistory((prev) =>
        [
          ...prev,
          { role: 'user', content: sliceByCodePoints(inputText, 120) },
          { role: 'assistant', content: sliceByCodePoints(safeReply, 120) },
        ].slice(-24)
      );

      const expr = mapAiEmotionToExpression(emotion);
      setApiErrorMessage(null);
      showBubble(safeReply, expr, true, 6500);
    } catch {
      // 超過 10 秒未回應或發生任何 API 錯誤：立即退還 1 🐟 小魚乾（不扣除玩家小魚乾），並自動抽出一句該角色的內建台詞回覆，絕不崩潰或報錯！
      const refundedFish = fishCountRef.current + 1;
      fishCountRef.current = refundedFish;
      setFishCount(refundedFish);
      const fallbackPool = [
        ...(character.voicePack?.pet || []),
        ...(character.voicePack?.idle || []),
        ...MIO_VOICE_PACK.idle,
      ];
      const naturalReply = truncateBubbleReply(
        pickNonRepeatingLine(fallbackPool, 'chat_fallback'),
        80
      );
      setApiErrorMessage(null);
      showBubble(naturalReply, 'HAPPY', false, 6000);
    } finally {
      chatSendMutexRef.current = false;
      setIsChatSending(false);
    }
  };

  // 💎 Commercial Store, VIP, Daily Check-In & Supabase Google OAuth Cloud Sync Handlers
  const todayStr = getLocalDateKey(new Date(getTrustedNowMs()));
  const todayUtcStr = getTrustedUtcDateKey();
  const hasCheckedInToday =
    lastCheckInDate === todayStr ||
    (Boolean(lastCheckInUtcDate) && lastCheckInUtcDate === todayUtcStr);

  /**
   * 徹底清空當前記憶體中的所有角色、貨幣、VIP 狀態與原生懸浮窗，回到「官方初始角色陣營（預設水月澪 Mio + 星野露娜 Luna）」的乾淨初始狀態
   */
  const resetAllStateToCleanInitial = useCallback(
    (options?: {
      isAdmin?: boolean;
      summonTickets?: number;
      hasClaimedBind?: boolean;
      fishCount?: number;
    }) => {
      const adminFlag = Boolean(options?.isAdmin);
      const starterChars: CharacterProfile[] = buildOfficialOriginalCharacters(
        getCurrentLanguage()
      );
      const cleanMio: CharacterProfile = starterChars[0];

      desiredActiveCharacterIdRef.current = cleanMio.id;
      setActiveCharacterId(cleanMio.id);
      setCollection(starterChars);
      setCharacter(cleanMio);
      setDesktopCharNameDraft(cleanMio.name);
      setNicknameInput(getEffectiveUserTitle(cleanMio));
      setFishCount(
        typeof options?.fishCount === 'number' ? options.fishCount : 30
      );
      setSummonTickets(
        typeof options?.summonTickets === 'number' ? options.summonTickets : 0
      );
      setHasClaimedGoogleBindReward(Boolean(options?.hasClaimedBind));
      setIsVip(adminFlag ? true : false);
      setVipExpiresAt(adminFlag ? ADMIN_PERMANENT_VIP_EXPIRES_AT : null);
      setLastVipMonthlyGrantMonth(adminFlag ? getLocalMonthKey() : '');
      setLastVipDailyDate('');
      setLastCheckInDate('');
      setLastCheckInUtcDate('');
      setLastBannerDoubledDate('');
      setTotalCheckInDays(0);
      setCustomWallpapers([]);
      setCurrentWallpaper(DEFAULT_WALLPAPERS[0]);
      setChibiScale(1.0);
      setChatHistory([]);
      setAdminModalOpen(false);

      // 同步通知 Android 原生懸浮窗／動態桌布切換回預設角色或關閉懸浮窗，絕不殘留上一個帳號的角色或 VIP 懸浮窗！
      const currentPetSettings = loadDesktopPetSettings();
      toggleFloatingOverlayPet(false, cleanMio, {
        ...currentPetSettings,
        overlayEnabled: false,
      }).catch(() => {});
      syncCharacterToDesktopNative(cleanMio).catch(() => {});
    },
    []
  );

  const buildCurrentBackupPayload = useCallback(
    (
      overrideTickets?: number,
      overrideClaimedBind?: boolean,
      overrideCheckIn?: {
        fishCount?: number;
        lastCheckInDate?: string;
        totalCheckInDays?: number;
        lastVipMonthlyGrantMonth?: string;
      }
    ): MochiBackupPayload => {
      const tickets =
        typeof overrideTickets === 'number' ? overrideTickets : summonTickets;
      const claimed =
        typeof overrideClaimedBind === 'boolean'
          ? overrideClaimedBind
          : hasClaimedGoogleBindReward;
      const isWebmaster =
        cloudAccount.isLoggedIn && isAdminEmail(cloudAccount.email);
      const sanitizedExp =
        !isWebmaster && isAdminVipTimestamp(vipExpiresAt) ? null : vipExpiresAt;
      const activeVip =
        !isWebmaster && isAdminVipTimestamp(vipExpiresAt)
          ? false
          : isVipActiveNow(isVip, sanitizedExp);
      return {
        format: 'CHIBIMATE_MOCHI_BACKUP_V1',
        exportedAt: Date.now(),
        appId: 'com.wilson.chibimate',
        fishCount:
          typeof overrideCheckIn?.fishCount === 'number'
            ? overrideCheckIn.fishCount
            : fishCount,
        isVip: activeVip,
        vipExpiresAt: sanitizedExp,
        summonTickets: tickets,
        hasClaimedGoogleBindReward: claimed,
        lastCheckInDate: overrideCheckIn?.lastCheckInDate ?? lastCheckInDate,
        totalCheckInDays:
          typeof overrideCheckIn?.totalCheckInDays === 'number'
            ? overrideCheckIn.totalCheckInDays
            : totalCheckInDays,
        lastVipMonthlyGrantMonth:
          overrideCheckIn?.lastVipMonthlyGrantMonth ??
          normalizeReadVipGrantMonth(lastVipMonthlyGrantMonth, isWebmaster),
        activeCharacterId: character.id,
        collection,
        deletedCharacterIds: loadDeletedCharacterIds(cloudAccount.uid),
        customWallpapers,
        currentWallpaper,
        chibiScale,
      };
    },
    [
      cloudAccount.isLoggedIn,
      cloudAccount.uid,
      cloudAccount.email,
      summonTickets,
      hasClaimedGoogleBindReward,
      isVip,
      vipExpiresAt,
      fishCount,
      lastCheckInDate,
      totalCheckInDays,
      lastVipMonthlyGrantMonth,
      character.id,
      collection,
      customWallpapers,
      currentWallpaper,
      chibiScale,
    ]
  );

  const restoreFromBackupPayload = useCallback(
    (
      payload: MochiBackupPayload,
      accountEmail?: string,
      accountUid?: string
    ) => {
      const normalizedEmail = (accountEmail || '').trim().toLowerCase();
      const isWebmaster = isAdminEmail(normalizedEmail);

      const mergedDeletedIds = saveDeletedCharacterIds(accountUid, [
        ...loadDeletedCharacterIds(accountUid),
        ...(Array.isArray(payload.deletedCharacterIds)
          ? payload.deletedCharacterIds
          : []),
      ]);
      const deletedSet = new Set(mergedDeletedIds);

      const starterCharsNow = buildOfficialOriginalCharacters(
        getCurrentLanguage()
      );
      const defaultMioNow = starterCharsNow[0];
      const rawCollection = Array.isArray(payload.collection)
        ? payload.collection.filter(
            (c) =>
              c &&
              (isOfficialOriginalCharacterId(c.id) || !deletedSet.has(c.id))
          )
        : [];
      const mergedCol =
        rawCollection.length > 0
          ? sanitizeCharacterCollectionList(rawCollection)
          : starterCharsNow;

      const studyCharId = getSavedActiveStudyCharacterId();
      const active =
        (studyCharId
          ? mergedCol.find((c) => c.id === studyCharId)
          : undefined) ||
        mergedCol.find((c) => c.id === payload.activeCharacterId) ||
        mergedCol[0] ||
        defaultMioNow;

      isIdbCollectionHydratedRef.current = true;
      isIdbWallpapersHydratedRef.current = true;
      desiredActiveCharacterIdRef.current = active.id;
      setActiveCharacterId(active.id);
      setCollection(mergedCol);
      setCharacter(active);
      setDesktopCharNameDraft(
        resolveCharacterDisplayName(
          active,
          cloudAccount.displayName || normalizedEmail
        )
      );
      setNicknameInput(getEffectiveUserTitle(active));
      setDesktopCustomLinesDraft(active.customDailyLines || '');

      if (accountUid) {
        saveCollectionToIdb(mergedCol, accountUid).catch(() => {});
      }

      const nextFish =
        typeof payload.fishCount === 'number'
          ? Math.max(0, Math.floor(payload.fishCount))
          : 30;
      setFishCount(nextFish);

      const rawExp =
        typeof payload.vipExpiresAt === 'number'
          ? payload.vipExpiresAt
          : typeof payload.vipExpiresAt === 'string' && payload.vipExpiresAt
          ? new Date(payload.vipExpiresAt).getTime()
          : null;

      // 嚴格鎖定 2099/12/31 站長 VIP 權限：非 站長 (VITE_ADMIN_EMAIL) 帳號若出現 2099/12/31，強制修正回 isVip: false, vipExpiresAt: null
      const leakedAdminVip = !isWebmaster && isAdminVipTimestamp(rawExp);
      const finalExp = isWebmaster
        ? ADMIN_PERMANENT_VIP_EXPIRES_AT
        : leakedAdminVip
        ? null
        : rawExp;
      const validVip = isWebmaster
        ? true
        : leakedAdminVip
        ? false
        : isVipActiveNow(Boolean(payload.isVip), finalExp);

      setIsVip(validVip);
      setVipExpiresAt(finalExp);

      const nextTickets =
        typeof payload.summonTickets === 'number'
          ? Math.max(0, Math.floor(payload.summonTickets))
          : 0;
      setSummonTickets(nextTickets);
      setHasClaimedGoogleBindReward(Boolean(payload.hasClaimedGoogleBindReward));
      setLastCheckInDate(
        typeof payload.lastCheckInDate === 'string'
          ? payload.lastCheckInDate
          : ''
      );
      setTotalCheckInDays(
        typeof payload.totalCheckInDays === 'number'
          ? Math.max(0, Math.floor(payload.totalCheckInDays))
          : 0
      );

      const rawGrantMonth =
        typeof payload.lastVipMonthlyGrantMonth === 'string'
          ? payload.lastVipMonthlyGrantMonth
          : '';
      setLastVipMonthlyGrantMonth(
        isWebmaster
          ? normalizeReadVipGrantMonth(rawGrantMonth, true) ||
              getLocalMonthKey()
          : normalizeReadVipGrantMonth(rawGrantMonth, false)
      );

      const nextWps = Array.isArray(payload.customWallpapers)
        ? payload.customWallpapers
        : [];
      setCustomWallpapers(nextWps);
      if (accountUid) {
        saveCustomWallpapersToIdb(nextWps, accountUid).catch(() => {});
      }

      setCurrentWallpaper(payload.currentWallpaper || DEFAULT_WALLPAPERS[0]);
      setChibiScale(
        typeof payload.chibiScale === 'number' &&
          payload.chibiScale >= 0.5 &&
          payload.chibiScale <= 3.5
          ? payload.chibiScale
          : 1.0
      );

      syncCharacterToDesktopNative(active).catch(() => {});
      if (!validVip) {
        toggleFloatingOverlayPet(
          false,
          active,
          loadDesktopPetSettings()
        ).catch(() => {});
      }
    },
    []
  );

  const latestBackupBuilderRef = useRef(buildCurrentBackupPayload);
  useEffect(() => {
    latestBackupBuilderRef.current = buildCurrentBackupPayload;
  }, [buildCurrentBackupPayload]);

  // 🛡️ 水位鎖定寫入守衛：未完成 IndexedDB 與雲端存檔雙向 Hydration 前，嚴禁直接將記憶體中的 3 隻初始角色覆寫回 Supabase `user_profiles`
  const syncProfileIfHydrated = useCallback(
    (
      targetAcc: UserCloudAccount,
      payload: MochiBackupPayload
    ): Promise<{ success: boolean; error?: string }> => {
      if (
        !targetAcc.isLoggedIn ||
        !targetAcc.uid ||
        targetAcc.uid === 'guest-local' ||
        isSwitchingAccountRef.current ||
        !isCloudProfileHydratedRef.current ||
        !isIdbCollectionHydratedRef.current ||
        hydratedAccountUidRef.current !== targetAcc.uid
      ) {
        return Promise.resolve({
          success: false,
          error: 'WAITING_FOR_HYDRATION',
        });
      }
      return syncUserProfileToSupabase(targetAcc, payload);
    },
    []
  );

  // ☁️ 日常遊玩全自動背景存檔（2 秒 Debounce Auto-Sync to Supabase `user_profiles`）：
  // 只要處於已登入 Google 帳號狀態（且已完成登入讀檔繼承），無論發生任何資料變動：
  // 1. 召喚／新增／刪除／修改角色，或撫摸角色導致好感度提升
  // 2. 小魚乾 (fishCount) 或召喚券 (summonTickets) 數量增減（聊天消耗、看廣告領取、撫摸驚喜送禮、番茄鐘獎勵、商城購買）
  // 3. 開通 VIP 或完成每日簽到
  // 均自動觸發 2 秒 Debounce 背景靜默同步，無需手動點擊上傳！
  useEffect(() => {
    if (
      isSwitchingAccountRef.current ||
      !isCloudProfileHydratedRef.current ||
      !cloudAccount.isLoggedIn ||
      !cloudAccount.uid ||
      cloudAccount.uid === 'guest-local' ||
      activeAccountUidRef.current !== cloudAccount.uid ||
      hydratedAccountUidRef.current !== cloudAccount.uid
    ) {
      return;
    }
    const targetAccount = cloudAccount;
    if (autoSyncDebounceTimerRef.current !== null) {
      window.clearTimeout(autoSyncDebounceTimerRef.current);
      autoSyncDebounceTimerRef.current = null;
    }
    const timer = window.setTimeout(async () => {
      autoSyncDebounceTimerRef.current = null;
      if (
        isSwitchingAccountRef.current ||
        !isCloudProfileHydratedRef.current ||
        activeAccountUidRef.current !== targetAccount.uid ||
        hydratedAccountUidRef.current !== targetAccount.uid
      ) {
        return;
      }
      const res = await syncUserProfileToSupabase(
        targetAccount,
        latestBackupBuilderRef.current()
      ).catch(() => ({ success: false }));
      if (
        res.success &&
        !isSwitchingAccountRef.current &&
        activeAccountUidRef.current === targetAccount.uid
      ) {
        setCloudAccount((prev) =>
          prev.uid === targetAccount.uid
            ? { ...prev, lastSyncedAt: Date.now() }
            : prev
        );
      }
    }, 2000);
    autoSyncDebounceTimerRef.current = timer;
    return () => {
      if (autoSyncDebounceTimerRef.current !== null) {
        window.clearTimeout(autoSyncDebounceTimerRef.current);
        autoSyncDebounceTimerRef.current = null;
      }
    };
  }, [
    collection,
    character,
    fishCount,
    summonTickets,
    isVip,
    vipExpiresAt,
    lastCheckInDate,
    totalCheckInDays,
    lastVipMonthlyGrantMonth,
    customWallpapers,
    currentWallpaper,
    chibiScale,
    cloudAccount.isLoggedIn,
    cloudAccount.uid,
  ]);

  // H4 + H5 + M6: 啟動時與 Auth 狀態變更時透過真實 `supabase.auth.getSession()` 驗證身分，並執行嚴格帳號隔離的雲端同步
  useEffect(() => {
    let cancelled = false;
    let lastHandledDeepLinkUrl = '';

    const handleVerifiedSession = async (forceReload = false) => {
      const verifiedAcc = await getVerifiedSupabaseAccount();
      if (cancelled) return;
      if (!verifiedAcc) {
        isCloudProfileHydratedRef.current = false;
        hydratedAccountUidRef.current = null;
        verifyingAccountUidRef.current = null;
        activeAccountUidRef.current = 'guest-local';
        setCloudAccount({
          isLoggedIn: false,
          uid: 'guest-local',
          displayName: '遊客玩家',
          email: '',
          provider: 'guest',
          lastSyncedAt: null,
          hasClaimedGoogleBindReward: false,
          isAdmin: false,
        });
        setIsSigningInOnboarding(false);
        if (!hasDismissedOnboardingThisSessionRef.current) {
          setOnboardingAuthModalOpen(true);
        }
        return;
      }

      setOnboardingAuthModalOpen(false);
      setIsSigningInOnboarding(false);

      // 防範同一個帳號在啟動／OAuth 回調／Token 刷新時重複併發觸發登入讀檔流程
      if (
        !forceReload &&
        (verifyingAccountUidRef.current === verifiedAcc.uid ||
          hydratedAccountUidRef.current === verifiedAcc.uid)
      ) {
        return;
      }

      verifyingAccountUidRef.current = verifiedAcc.uid;
      isCloudProfileHydratedRef.current = false;

      // 4. 嚴格鎖定站長權限：統一經由單一函式 `isAdminEmail` 判定
      const normalizedEmail = verifiedAcc.email.trim().toLowerCase();
      const isAdminUser = isAdminEmail(normalizedEmail);

      const finalAcc: UserCloudAccount = {
        ...verifiedAcc,
        email: normalizedEmail,
        isAdmin: isAdminUser,
      };

      // 【N10 & R4-8 訪客進度合併】若登入前處於訪客狀態 (guest-local)，先保留訪客期間抽到的自訂角色與資源，避免首次登入時被洗白
      const wasGuestBeforeLogin =
        activeAccountUidRef.current === 'guest-local' ||
        !activeAccountUidRef.current;
      const wasSameAccountSession =
        !wasGuestBeforeLogin && activeAccountUidRef.current === finalAcc.uid;
      const guestCustomCharsToMerge: CharacterProfile[] = wasGuestBeforeLogin
        ? collectionRef.current.filter(
            (c) => !isOfficialOriginalCharacterId(c.id)
          )
        : [];
      const guestFishBeforeLogin = wasGuestBeforeLogin
        ? fishCountRef.current
        : 30;
      const guestTicketsBeforeLogin = wasGuestBeforeLogin
        ? summonTicketsRef.current
        : 0;

      // 只有在「切換帳號（guest -> Google 或 A 帳號 -> B 帳號）」時才鎖旗標並重置記憶體狀態；同帳號重開 App 絕不洗白回預設水月澪！
      activeAccountUidRef.current = finalAcc.uid;
      if (!wasSameAccountSession) {
        isSwitchingAccountRef.current = true;
        resetAllStateToCleanInitial({
          isAdmin: isAdminUser,
          summonTickets: 0,
          hasClaimedBind: true,
          fishCount: 30,
        });
      }
      setCloudAccount(finalAcc);

      try {
        // 3. 讀取該帳號在 Supabase `user_profiles` 的專屬雲端存檔，並同時讀出本機 IndexedDB（同帳號合併與異常保底用）
        const [fetchRes, localIdbCol, localIdbWps] = await Promise.all([
          fetchUserProfileWithStatusFromSupabase(finalAcc.uid, finalAcc.email),
          loadCollectionFromIdb(finalAcc.uid).catch(() => null),
          wasSameAccountSession
            ? loadCustomWallpapersFromIdb(finalAcc.uid).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;
        const cloudProfile = fetchRes.profile;

        let parsedClaimedUids: string[] = [];
        try {
          const rawUids = localStorage.getItem(
            STORAGE_KEYS.CLAIMED_GOOGLE_UIDS
          );
          if (rawUids) {
            const parsed = JSON.parse(rawUids);
            if (Array.isArray(parsed)) parsedClaimedUids = parsed;
          }
        } catch {
          // ignore
        }

        if (cloudProfile) {
          // 【情況 A：該 Google 帳號在雲端已有紀錄】
          const mergedDeletedIds = saveDeletedCharacterIds(finalAcc.uid, [
            ...loadDeletedCharacterIds(finalAcc.uid),
            ...(Array.isArray(cloudProfile.deletedCharacterIds)
              ? cloudProfile.deletedCharacterIds
              : []),
          ]);
          const deletedSet = new Set(mergedDeletedIds);

          const cloudCharsFiltered = (cloudProfile.collection || []).filter(
            (c) =>
              c &&
              (isOfficialOriginalCharacterId(c.id) || !deletedSet.has(c.id))
          );

          let mergedCloudCollection: CharacterProfile[] = cloudCharsFiltered;
          let finalActiveCharId = cloudProfile.activeCharacterId;
          let finalFishCount =
            typeof cloudProfile.fishCount === 'number'
              ? Math.max(0, Math.floor(cloudProfile.fishCount))
              : 30;
          let finalSummonTickets =
            typeof cloudProfile.summonTickets === 'number'
              ? Math.max(0, Math.floor(cloudProfile.summonTickets))
              : 0;
          let finalChibiScale = cloudProfile.chibiScale;
          let finalCustomWallpapers = cloudProfile.customWallpapers || [];
          let finalCurrentWallpaper = cloudProfile.currentWallpaper;
          let didMergeGuestProgress = false;
          let shouldPushMergedUpToCloud =
            (cloudProfile.collection || []).length !== cloudCharsFiltered.length;

          if (wasGuestBeforeLogin) {
            const existingIds = new Set(cloudCharsFiltered.map((c) => c.id));
            const newGuestChars = guestCustomCharsToMerge.filter(
              (c) => !existingIds.has(c.id) && !deletedSet.has(c.id)
            );
            if (newGuestChars.length > 0) {
              mergedCloudCollection = sanitizeCharacterCollectionList([
                ...newGuestChars,
                ...cloudCharsFiltered,
              ]);
            }
            const cloudFish = finalFishCount;
            const cloudTickets = finalSummonTickets;
            finalFishCount = Math.max(
              cloudFish,
              Math.max(0, Math.floor(guestFishBeforeLogin))
            );
            const guestTicketDelta = Math.max(
              0,
              Math.floor(guestTicketsBeforeLogin)
            );
            finalSummonTickets = cloudTickets + guestTicketDelta;
            didMergeGuestProgress =
              newGuestChars.length > 0 ||
              finalFishCount > cloudFish ||
              guestTicketDelta > 0;
            if (newGuestChars.length > 0) {
              finalActiveCharId = newGuestChars[0].id;
            }
          } else if (wasSameAccountSession) {
            // 同帳號重開 App（如番茄鐘倒數時關掉重開／上次離線或雲端同步失敗）：智慧合併本機與雲端，絕不退回預設水月澪或復活已刪角色！
            const studyCharId = getSavedActiveStudyCharacterId();
            let localSnap: {
              updatedAt?: number;
              activeCharacterId?: string;
              fishCount?: number;
              chibiScale?: number;
            } | null = null;
            try {
              const rawSnap = localStorage.getItem(
                getAccountSaveKey(finalAcc.uid)
              );
              if (rawSnap) {
                localSnap = JSON.parse(rawSnap);
              }
            } catch {
              // ignore
            }
            const rawLocalChars =
              Array.isArray(localIdbCol) && localIdbCol.length > 0
                ? localIdbCol
                : collectionRef.current;
            const localCharsFiltered = rawLocalChars.filter(
              (c) =>
                c &&
                (isOfficialOriginalCharacterId(c.id) || !deletedSet.has(c.id))
            );
            const maxLocalCharCreated = localCharsFiltered.reduce(
              (mx, c) => Math.max(mx, Number(c.createdAt) || 0),
              0
            );
            const effectiveLocalUpdatedAt = Math.max(
              Number(localSnap?.updatedAt) || 0,
              maxLocalCharCreated
            );
            const cloudExportedAt = Number(cloudProfile.exportedAt) || 0;
            const localIsNewerOrEqual =
              Boolean(studyCharId) ||
              (effectiveLocalUpdatedAt > 0 &&
                effectiveLocalUpdatedAt >= cloudExportedAt - 1000);

            const cloudMap = new Map<string, CharacterProfile>();
            for (const cc of cloudCharsFiltered) {
              cloudMap.set(cc.id, cc);
            }
            const mergedList: CharacterProfile[] = [];
            const seenMergedIds = new Set<string>();

            for (const lc of localCharsFiltered) {
              seenMergedIds.add(lc.id);
              const cc = cloudMap.get(lc.id);
              if (!cc) {
                mergedList.push(lc);
                shouldPushMergedUpToCloud = true;
              } else {
                const maxExp = Math.max(
                  Math.floor(Number(lc.affectionExp) || 0),
                  Math.floor(Number(cc.affectionExp) || 0)
                );
                const preferred = localIsNewerOrEqual ? lc : cc;
                const fallback = localIsNewerOrEqual ? cc : lc;
                const hasVal = (v?: string | null) => Boolean(v && v.trim());
                mergedList.push({
                  ...fallback,
                  ...preferred,
                  avatarDataUrl: hasVal(preferred.avatarDataUrl)
                    ? preferred.avatarDataUrl
                    : fallback.avatarDataUrl,
                  spriteSheet: preferred.spriteSheet?.idle
                    ? preferred.spriteSheet
                    : fallback.spriteSheet,
                  affectionExp: maxExp,
                  affectionLevel: getAffectionInfo(maxExp).level,
                });
              }
            }
            for (const cc of cloudCharsFiltered) {
              if (!seenMergedIds.has(cc.id)) {
                mergedList.push(cc);
              }
            }
            mergedCloudCollection = sanitizeCharacterCollectionList(mergedList);

            const localPrefId =
              studyCharId ||
              desiredActiveCharacterIdRef.current ||
              (typeof localSnap?.activeCharacterId === 'string'
                ? localSnap.activeCharacterId
                : '');
            if (
              localIsNewerOrEqual &&
              localPrefId &&
              mergedCloudCollection.some((c) => c.id === localPrefId)
            ) {
              finalActiveCharId = localPrefId;
            } else if (
              !mergedCloudCollection.some((c) => c.id === finalActiveCharId)
            ) {
              finalActiveCharId =
                mergedCloudCollection.find((c) => c.id === localPrefId)?.id ||
                mergedCloudCollection[0]?.id ||
                'oc-mio';
            }

            if (localIsNewerOrEqual) {
              if (
                typeof localSnap?.fishCount === 'number' &&
                Number.isFinite(localSnap.fishCount)
              ) {
                finalFishCount = Math.max(
                  0,
                  Math.floor(localSnap.fishCount)
                );
              }
              if (
                typeof localSnap?.chibiScale === 'number' &&
                localSnap.chibiScale >= 0.5 &&
                localSnap.chibiScale <= 3.5
              ) {
                finalChibiScale = localSnap.chibiScale;
              }
              if (finalActiveCharId !== cloudProfile.activeCharacterId) {
                shouldPushMergedUpToCloud = true;
              }
            }

            // 保留本機自訂房間桌布的 Base64 圖片資料
            const localWps = Array.isArray(localIdbWps) ? localIdbWps : [];
            if (localWps.length > 0) {
              const mergedWps = [...localWps];
              const localWpIds = new Set(localWps.map((w) => w.id));
              for (const cw of cloudProfile.customWallpapers || []) {
                if (cw?.id && !localWpIds.has(cw.id) && cw.dataUrl) {
                  mergedWps.push(cw);
                }
              }
              finalCustomWallpapers = mergedWps;
            }
            try {
              const savedLocalWpRaw = localStorage.getItem(
                getScopedStorageKey(STORAGE_KEYS.CURRENT_WP, finalAcc.uid)
              );
              const parsedLocalWp = savedLocalWpRaw
                ? (JSON.parse(savedLocalWpRaw) as WallpaperConfig)
                : null;
              const targetWp =
                localIsNewerOrEqual && parsedLocalWp?.id
                  ? parsedLocalWp
                  : cloudProfile.currentWallpaper;
              if (targetWp?.id) {
                const matchedCustom = finalCustomWallpapers.find(
                  (w) => w.id === targetWp.id
                );
                finalCurrentWallpaper = matchedCustom || targetWp;
              }
            } catch {
              // ignore
            }
          }

          const finalCloudPayload: MochiBackupPayload = {
            ...cloudProfile,
            fishCount: finalFishCount,
            fishCoins: finalFishCount,
            summonTickets: finalSummonTickets,
            activeCharacterId: finalActiveCharId,
            collection: mergedCloudCollection,
            deletedCharacterIds: mergedDeletedIds,
            chibiScale: finalChibiScale,
            customWallpapers: finalCustomWallpapers,
            currentWallpaper: finalCurrentWallpaper,
            isVip: isAdminUser ? true : Boolean(cloudProfile.isVip),
            vipExpiresAt: isAdminUser
              ? ADMIN_PERMANENT_VIP_EXPIRES_AT
              : cloudProfile.vipExpiresAt,
            lastVipMonthlyGrantMonth: isAdminUser
              ? normalizeReadVipGrantMonth(
                  cloudProfile.lastVipMonthlyGrantMonth,
                  true
                ) || getLocalMonthKey()
              : normalizeReadVipGrantMonth(
                  cloudProfile.lastVipMonthlyGrantMonth,
                  false
                ),
            hasClaimedGoogleBindReward: true,
          };

          if (didMergeGuestProgress) {
            clearAccountLocalStorage('guest-local');
            clearAccountDataFromIdb('guest-local').catch(() => {});
            showFloatingRewardToast(
              finalCloudPayload.collection.length > cloudCharsFiltered.length &&
                finalFishCount === cloudProfile.fishCount
                ? '✅ 已將訪客期間獲得的角色合併至您的雲端帳號'
                : '✅ 已將訪客期間獲得的角色與資源合併至您的雲端帳號',
              undefined,
              false,
              5000
            );
          }

          if (!parsedClaimedUids.includes(finalAcc.uid)) {
            const nextUids = [...parsedClaimedUids, finalAcc.uid];
            setClaimedGoogleUids(nextUids);
            safeLocalStorageSetItem(
              STORAGE_KEYS.CLAIMED_GOOGLE_UIDS,
              JSON.stringify(nextUids)
            );
          }

          restoreFromBackupPayload(
            finalCloudPayload,
            finalAcc.email,
            finalAcc.uid
          );

          if (
            (isAdminUser && !cloudProfile.isVip) ||
            didMergeGuestProgress ||
            shouldPushMergedUpToCloud
          ) {
            syncUserProfileToSupabase(finalAcc, finalCloudPayload)
              .then((res) => {
                if (
                  res.success &&
                  !cancelled &&
                  activeAccountUidRef.current === finalAcc.uid
                ) {
                  setCloudAccount((prev) =>
                    prev.uid === finalAcc.uid
                      ? { ...prev, lastSyncedAt: Date.now() }
                      : prev
                  );
                }
              })
              .catch(() => {});
          }

          setCloudAccount({
            ...finalAcc,
            lastSyncedAt: Date.now(),
            hasClaimedGoogleBindReward: true,
          });
          hydratedAccountUidRef.current = finalAcc.uid;
          isCloudProfileHydratedRef.current = true;
        } else if (
          fetchRes.status === 'error' ||
          (wasSameAccountSession &&
            ((Array.isArray(localIdbCol) && localIdbCol.length > 0) ||
              parsedClaimedUids.includes(finalAcc.uid)))
        ) {
          // 【情況 A-離線／讀取異常保底】：雲端查詢出錯或暫時離線時，嚴禁進入全新帳號洗白流程！完整保留本機角色並停用自動覆寫直到下次成功連線
          const deletedSet = new Set(loadDeletedCharacterIds(finalAcc.uid));
          const safeLocalChars =
            Array.isArray(localIdbCol) && localIdbCol.length > 0
              ? sanitizeCharacterCollectionList(
                  localIdbCol.filter(
                    (c) =>
                      c &&
                      (isOfficialOriginalCharacterId(c.id) ||
                        !deletedSet.has(c.id))
                  )
                )
              : collectionRef.current;
          const studyCharId = getSavedActiveStudyCharacterId();
          const prefId =
            studyCharId ||
            desiredActiveCharacterIdRef.current ||
            DEFAULT_OFFICIAL_OC.id;
          const offlineMatched =
            safeLocalChars.find((c) => c.id === prefId) ||
            safeLocalChars[0] ||
            DEFAULT_OFFICIAL_OC;

          isIdbCollectionHydratedRef.current = true;
          isIdbWallpapersHydratedRef.current = true;
          desiredActiveCharacterIdRef.current = offlineMatched.id;
          setCollection(safeLocalChars);
          setActiveCharacterId(offlineMatched.id);
          setCharacter(offlineMatched);
          setCloudAccount({
            ...finalAcc,
            hasClaimedGoogleBindReward: true,
          });
          if (fetchRes.status === 'error') {
            hydratedAccountUidRef.current = null;
            isCloudProfileHydratedRef.current = false;
            showFloatingRewardToast(
              '⚠️ 雲端存檔暫時連線失敗，已先保留本機角色與進度（不會覆蓋雲端）',
              undefined,
              false,
              5000
            );
          } else {
            hydratedAccountUidRef.current = finalAcc.uid;
            isCloudProfileHydratedRef.current = true;
          }
        } else {
          // 【情況 B：僅在 `fetchRes.status === 'not_found'`（確認雲端完全無紀錄）時，才視為第一次綁定】
          // 發放「首次綁定贈送的 2 張召喚券」，並在寫入 `user_profiles` 時強制將 `has_claimed_bind_bonus: true` 鎖死在雲端！
          // 【N10】同時將訪客狀態抽到的角色自動 Merge 保留至新帳號！
          const alreadyClaimedLocally = parsedClaimedUids.includes(
            finalAcc.uid
          );
          const firstBindTicketGrant = alreadyClaimedLocally ? 0 : 2;

          const nextUids = alreadyClaimedLocally
            ? parsedClaimedUids
            : [...parsedClaimedUids, finalAcc.uid];
          setClaimedGoogleUids(nextUids);
          safeLocalStorageSetItem(
            STORAGE_KEYS.CLAIMED_GOOGLE_UIDS,
            JSON.stringify(nextUids)
          );

          const baseNewAccountPayload = createCleanInitialBackupPayload({
            isAdmin: isAdminUser,
            summonTickets: firstBindTicketGrant + guestTicketsBeforeLogin,
            hasClaimedGoogleBindReward: true,
            fishCount: Math.max(30, guestFishBeforeLogin),
          });

          const mergedInitialCollection =
            guestCustomCharsToMerge.length > 0
              ? sanitizeCharacterCollectionList([
                  ...guestCustomCharsToMerge,
                  ...baseNewAccountPayload.collection,
                ])
              : baseNewAccountPayload.collection;

          const cleanNewAccountPayload: MochiBackupPayload = {
            ...baseNewAccountPayload,
            collection: mergedInitialCollection,
            activeCharacterId:
              guestCustomCharsToMerge.length > 0
                ? guestCustomCharsToMerge[0].id
                : baseNewAccountPayload.activeCharacterId,
          };

          if (
            guestCustomCharsToMerge.length > 0 ||
            guestFishBeforeLogin > 30 ||
            guestTicketsBeforeLogin > 0
          ) {
            clearAccountLocalStorage('guest-local');
            clearAccountDataFromIdb('guest-local').catch(() => {});
            if (guestCustomCharsToMerge.length > 0) {
              showFloatingRewardToast(
                '✅ 已將訪客期間獲得的角色合併至您的雲端帳號',
                undefined,
                false,
                5000
              );
            }
          }

          restoreFromBackupPayload(
            cleanNewAccountPayload,
            finalAcc.email,
            finalAcc.uid
          );
          if (!alreadyClaimedLocally) {
            setGoogleBindRewardModalOpen(true);
          }

          await syncUserProfileToSupabase(finalAcc, cleanNewAccountPayload);
          setCloudAccount({
            ...finalAcc,
            lastSyncedAt: Date.now(),
            hasClaimedGoogleBindReward: true,
          });
          hydratedAccountUidRef.current = finalAcc.uid;
          isCloudProfileHydratedRef.current = true;
        }
      } finally {
        verifyingAccountUidRef.current = null;
        isSwitchingAccountRef.current = false;
      }
    };

    const processIncomingDeepLinkUrl = async (rawUrl: string) => {
      if (!rawUrl || rawUrl === lastHandledDeepLinkUrl) return;
      lastHandledDeepLinkUrl = rawUrl;
      const ok = await handleSupabaseDeepLinkCallback(rawUrl);
      if (ok && !cancelled) {
        await handleVerifiedSession();
        showBubble(
          '🎉 Google 帳號授權成功！已自動載入並繼承雲端存檔✨',
          'HAPPY',
          false,
          6000
        );
      }
    };

    handleVerifiedSession();

    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        handleVerifiedSession();
      } else if (event === 'SIGNED_OUT') {
        // 若由玩家主動點擊「登出」或「永久刪除帳號」觸發，交由對應 handler 統一執行 guest-local 清理與狀態重置
        if (isExplicitUserSignOutRef.current) {
          return;
        }
        if (autoSyncDebounceTimerRef.current !== null) {
          window.clearTimeout(autoSyncDebounceTimerRef.current);
          autoSyncDebounceTimerRef.current = null;
        }
        const wasLoggedInNonGuest = Boolean(
          activeAccountUidRef.current &&
            activeAccountUidRef.current !== 'guest-local'
        );
        isCloudProfileHydratedRef.current = false;
        hydratedAccountUidRef.current = null;
        verifyingAccountUidRef.current = null;
        // 被動觸發之 SIGNED_OUT（如背景 Token 刷新失敗）：嚴禁清除 guest-local 本地訪客資料！
        // 若原本即處於 guest-local 訪客狀態，維持當前畫面與本地訪客資產不動；若原本為已登入雲端帳號被動失效，僅切換回訪客並還原 guest-local 本地數值。
        if (!wasLoggedInNonGuest) {
          return;
        }
        isSwitchingAccountRef.current = true;
        activeAccountUidRef.current = 'guest-local';
        let savedGuestFish = 30;
        let savedGuestTickets = 0;
        try {
          const rawFish = localStorage.getItem(
            getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, 'guest-local')
          );
          if (rawFish !== null) {
            const parsedFish = parseInt(rawFish, 10);
            if (!Number.isNaN(parsedFish)) {
              savedGuestFish = Math.max(0, parsedFish);
            }
          }
          const rawTickets = localStorage.getItem(
            getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, 'guest-local')
          );
          if (rawTickets !== null) {
            const parsedTickets = parseInt(rawTickets, 10);
            if (!Number.isNaN(parsedTickets)) {
              savedGuestTickets = Math.max(0, parsedTickets);
            }
          }
        } catch {
          // ignore
        }
        resetAllStateToCleanInitial({
          isAdmin: false,
          summonTickets: savedGuestTickets,
          hasClaimedBind: false,
          fishCount: savedGuestFish,
        });
        setCloudAccount({
          isLoggedIn: false,
          uid: 'guest-local',
          displayName: '遊客玩家',
          email: '',
          provider: 'guest',
          lastSyncedAt: null,
          hasClaimedGoogleBindReward: false,
          isAdmin: false,
        });
        isSwitchingAccountRef.current = false;
      }
    });

    // 監聽 Capacitor `appUrlOpen` 與 Android 原生 MainActivity.onNewIntent 攔截到的 `chibimate://auth-callback` Deep Link
    let capUrlListener: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('appUrlOpen', (event) => {
      if (event?.url) {
        processIncomingDeepLinkUrl(event.url);
      }
    })
      .then((handle) => {
        capUrlListener = handle;
      })
      .catch(() => {});

    const onNativeDeepLinkEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ url?: string }>).detail;
      if (detail?.url) {
        processIncomingDeepLinkUrl(detail.url);
      }
    };
    window.addEventListener('chibimate-deep-link', onNativeDeepLinkEvent);
    (
      window as unknown as { __chibimateHandleDeepLink?: (url: string) => void }
    ).__chibimateHandleDeepLink = (url: string) => {
      processIncomingDeepLinkUrl(url);
    };

    return () => {
      cancelled = true;
      authSub?.subscription?.unsubscribe();
      if (capUrlListener) {
        capUrlListener.remove().catch(() => {});
      }
      window.removeEventListener('chibimate-deep-link', onNativeDeepLinkEvent);
    };
  }, [resetAllStateToCleanInitial, restoreFromBackupPayload, showBubble]);

  // =========================================================================
  // 🎁 主頁頂部自選橫幅廣告 (BannerAd) ＋ 每日簽到小魚乾翻倍（×2）核心控制與即時補發差額
  // =========================================================================
  useEffect(() => {
    safeLocalStorageSetItem(BANNER_PREF_KEYS.ENABLED, String(bannerEnabled));
  }, [bannerEnabled]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.ENABLED_AT,
      String(topBannerEnabledAt)
    );
  }, [topBannerEnabledAt]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.BOOST_UNTIL,
      String(bannerBoostUntil)
    );
  }, [bannerBoostUntil]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.ELAPSED_MS,
      String(bannerElapsedMs)
    );
  }, [bannerElapsedMs]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.START_BOOT_MS,
      String(bannerStartBootMs)
    );
  }, [bannerStartBootMs]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.SERVER_UNLOCK_AT,
      String(bannerServerUnlockAt)
    );
  }, [bannerServerUnlockAt]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.DISMISSED_DATE,
      bannerDismissedDate
    );
  }, [bannerDismissedDate]);

  useEffect(() => {
    safeLocalStorageSetItem(
      BANNER_PREF_KEYS.SNOOZE_UNTIL,
      String(bannerPromptSnoozeUntil)
    );
  }, [bannerPromptSnoozeUntil]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, cloudAccount.uid),
      lastBannerDoubledDate
    );
  }, [lastBannerDoubledDate, cloudAccount.uid]);

  useEffect(() => {
    try {
      const savedDoubled =
        localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, cloudAccount.uid)
        ) || '';
      setLastBannerDoubledDate(savedDoubled);
    } catch {
      setLastBannerDoubledDate('');
    }
  }, [cloudAccount.uid]);

  // 定時刷新單調時間戳與監聽原生 AdMob Banner 高度事件（防快轉手機系統時間繞過 24h 鎖定）
  useEffect(() => {
    void verifyRealInternetAndServerTime(3500).then((res) => {
      if (res.serverTimeMs) {
        setBannerNowTick(res.serverTimeMs);
      }
    });
    let lastPerf =
      typeof performance !== 'undefined' ? performance.now() : 0;
    const tick = () => {
      const nowPerf =
        typeof performance !== 'undefined' ? performance.now() : lastPerf;
      const monoStep = Math.min(20000, Math.max(0, Math.round(nowPerf - lastPerf)));
      lastPerf = nowPerf;
      setBannerNowTick(getTrustedNowMs());
      setBannerElapsedMs((prev) => {
        if (!bannerEnabled && bannerBoostUntil <= 0) return prev;
        const bootNow = getNativeElapsedRealtimeMillis();
        const bootElapsed =
          bannerStartBootMs > 0 && bootNow >= bannerStartBootMs
            ? bootNow - bannerStartBootMs
            : 0;
        return Math.min(
          BANNER_LOCK_24H_MS,
          Math.max(prev + monoStep, bootElapsed)
        );
      });
    };
    const timer = window.setInterval(tick, 15000);
    const onBannerState = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ visible?: boolean; bannerBottomDp?: number }>
      ).detail;
      if (!detail) return;
      if (detail.visible && typeof detail.bannerBottomDp === 'number') {
        setNativeBannerBottomDp(Math.max(50, detail.bannerBottomDp));
      } else if (detail.visible === false) {
        setNativeBannerBottomDp(0);
      }
    };
    window.addEventListener('chibimate-admob-banner', onBannerState);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('chibimate-admob-banner', onBannerState);
    };
  }, [bannerEnabled, bannerBoostUntil, bannerStartBootMs]);

  // 僅在主畫面待機且處於 24h 應援加成生效中顯示頂部橫幅；打開全螢幕面板或彈窗時自動 hideBanner，回到主頁自動 resumeBanner！
  const hasOverlayHidingBanner =
    isStudyFullscreen ||
    adminModalOpen ||
    reincarnationStep !== 0 ||
    summon30sAdModalOpen ||
    adBlockedModalOpen ||
    Boolean(studySettlementModal) ||
    Boolean(redeemCelebrationModal) ||
    commercialModalOpen ||
    settingsModalOpen ||
    desktopPetModalOpen ||
    activeDrawer !== null ||
    magicWandModeOpen ||
    dailyCheckInModalOpen ||
    onboardingAuthModalOpen ||
    googleBindRewardModalOpen ||
    bannerInviteModalOpen;

  const isBannerVisible = !isAdmin && isTopBannerEnabled && !hasOverlayHidingBanner;

  const hasMountedBannerRef = useRef<boolean>(false);

  // 🚨 站長全域安全防護：只要目前使用者為站長（isAdmin === true），立即執行 removeBanner() 銷毀畫面上所有殘留橫條廣告，並同步設定 runtimeAdminFlag！
  useEffect(() => {
    setRuntimeAdminFlag(isAdmin);
    if (isAdmin) {
      removeBanner();
      hideBanner();
      hasMountedBannerRef.current = false;
      setNativeBannerBottomDp(0);
      setBannerInviteModalOpen(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin || !isTopBannerEnabled) {
      if (hasMountedBannerRef.current) {
        removeBanner();
        hasMountedBannerRef.current = false;
        setNativeBannerBottomDp(0);
      }
      return;
    }

    if (isBannerVisible) {
      if (!hasMountedBannerRef.current) {
        showBanner();
        hasMountedBannerRef.current = true;
      } else {
        resumeBanner();
      }
    } else if (hasMountedBannerRef.current) {
      hideBanner();
    }
  }, [isAdmin, isTopBannerEnabled, isBannerVisible]);

  useEffect(() => {
    return () => {
      if (hasMountedBannerRef.current) {
        removeBanner();
        hasMountedBannerRef.current = false;
      }
    };
  }, []);

  // 點擊「✨ 同意開啟」或從【💎 商店】/【⚙️ 系統設定】開啟頂端橫幅廣告：
  // 1. 立即開啟頂端橫幅廣告 (`bannerEnabled = true`)、記錄開啟時間 `topBannerEnabledAt = Date.now()`（24 小時冷卻鎖定），並解鎖簽到 2 倍小魚乾加成
  // 2. 若今日已經簽到領過單倍獎勵 (`hasCheckedInToday && lastBannerDoubledDate !== todayStr`)，當場立即補發今日翻倍差額 (+5🐟 / VIP +10🐟)！
  const handleEnableBannerBoost = (): string => {
    // 🚨 站長最高安全防禦：免廣告已自動享有最高 2x 加成，禁止啟用或載入橫幅廣告
    if (isAdmin) {
      removeBanner();
      hideBanner();
      return '👑 站長特權：免廣告已自動享有最高加成，已封鎖所有廣告載入！';
    }
    const trustedNow = getTrustedNowMs();
    const lockUntil = trustedNow + BANNER_LOCK_24H_MS;
    const bootNow = getNativeElapsedRealtimeMillis();
    setBannerNowTick(trustedNow);
    setBannerEnabled(true);
    setTopBannerEnabledAt(trustedNow);
    safeLocalStorageSetItem(BANNER_PREF_KEYS.ENABLED, 'true');
    safeLocalStorageSetItem(BANNER_PREF_KEYS.ENABLED_AT, String(trustedNow));
    setBannerBoostUntil(lockUntil);
    setBannerElapsedMs(0);
    setBannerStartBootMs(bootNow > 0 ? bootNow : 1);
    setBannerServerUnlockAt(0);
    setBannerDismissedDate('');
    setBannerPromptSnoozeUntil(0);
    setBannerInviteModalOpen(false);

    const activeCopy = getLocalizedBannerBoostCopy(getCurrentLanguage());
    const activeVip = isVipActiveNow(isVip, vipExpiresAt);

    if (hasCheckedInToday && lastBannerDoubledDate !== todayStr) {
      const diffFish = activeVip ? 10 : 5;
      const nextFish = fishCountRef.current + diffFish;
      fishCountRef.current = nextFish;
      setFishCount(nextFish);
      setLastBannerDoubledDate(todayStr);
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
        String(nextFish)
      );
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, cloudAccount.uid),
        todayStr
      );

      if (cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local') {
        syncProfileIfHydrated(
          cloudAccount,
          buildCurrentBackupPayload(
            summonTicketsRef.current,
            hasClaimedGoogleBindReward,
            {
              fishCount: nextFish,
            }
          )
        ).catch(() => {});
      }

      const retroMsg = activeCopy.toastRetroBonus(diffFish);
      showFloatingRewardToast(
        retroMsg,
        activeCopy.boostTagActive,
        true,
        5500
      );
      showBubble(retroMsg, 'HAPPY', true, 6500);
      return retroMsg;
    }

    const activatedMsg = activeCopy.toastActivated;
    showFloatingRewardToast(
      activatedMsg,
      activeCopy.boostTagActive,
      false,
      4800
    );
    showBubble(activatedMsg, 'HAPPY', true, 5800);
    return activatedMsg;
  };

  // 於【💎 商店】或【⚙️ 系統設定】關閉頂端橫幅廣告：
  // - 所有玩家（含 VIP）開啟後未滿 24 小時一律禁止關閉，回傳鎖定倒數提示
  // - 滿 24 小時後允許手動關閉，立即移除橫幅、主畫面頂部 UI 自動上移、並隱藏「⚡ 簽到x2」標籤
  const handleDisableBannerBoost = async (): Promise<string> => {
    // 🚨 站長最高安全防禦：站長恆為免廣告，直接確保銷毀橫幅
    if (isAdmin) {
      removeBanner();
      hideBanner();
      return '👑 站長特權：免廣告已自動享有最高加成，已封鎖所有廣告載入！';
    }
    const activeCopy = getLocalizedBannerBoostCopy(getCurrentLanguage());
    const trustedNow = getTrustedNowMs();
    setBannerNowTick(trustedNow);

    const currentEnabledAt =
      topBannerEnabledAt > 0
        ? topBannerEnabledAt
        : bannerBoostUntil > BANNER_LOCK_24H_MS
        ? bannerBoostUntil - BANNER_LOCK_24H_MS
        : 0;
    const remainingLockMs =
      isTopBannerEnabled && currentEnabledAt > 0
        ? Math.max(0, currentEnabledAt + BANNER_LOCK_24H_MS - trustedNow)
        : 0;

    if (remainingLockMs > 0) {
      const totalMins = Math.max(1, Math.ceil(remainingLockMs / 60000));
      const lockH = Math.floor(totalMins / 60);
      const lockM = totalMins % 60;
      const lockedMsg = activeCopy.shopLockedNotice(lockH, lockM);
      showFloatingRewardToast(lockedMsg, undefined, false, 4200);
      showBubble(lockedMsg, 'NORMAL', true, 4800);
      return lockedMsg;
    }

    setBannerEnabled(false);
    setTopBannerEnabledAt(0);
    safeLocalStorageSetItem(BANNER_PREF_KEYS.ENABLED, 'false');
    safeLocalStorageSetItem(BANNER_PREF_KEYS.ENABLED_AT, '0');
    setBannerBoostUntil(0);
    setBannerElapsedMs(0);
    setBannerStartBootMs(0);
    setBannerServerUnlockAt(0);
    setBannerDismissedDate(todayStr);
    removeBanner();
    hasMountedBannerRef.current = false;
    setNativeBannerBottomDp(0);

    const disabledMsg = activeCopy.toastDisabled;
    showFloatingRewardToast(disabledMsg, undefined, false, 3800);
    showBubble(disabledMsg, 'NORMAL', true, 4500);
    return disabledMsg;
  };

  const handleToggleTopBanner = async (nextEnabled: boolean): Promise<string> => {
    // 🚨 站長最高安全防禦：站長恆為免廣告，禁止任何橫幅開關切換觸發廣告載入
    if (isAdmin) {
      removeBanner();
      hideBanner();
      return '👑 站長特權：免廣告已自動享有最高加成，已封鎖所有廣告載入！';
    }
    if (nextEnabled) {
      return handleEnableBannerBoost();
    }
    return await handleDisableBannerBoost();
  };

  const handleDeclineBannerToday = () => {
    const activeCopy = getLocalizedBannerBoostCopy(getCurrentLanguage());
    setBannerDismissedDate(todayStr);
    setBannerInviteModalOpen(false);
    showBubble(activeCopy.toastDeclinedToday, 'NORMAL', true, 4200);
  };

  const handleSnoozeBanner30d = () => {
    const activeCopy = getLocalizedBannerBoostCopy(getCurrentLanguage());
    const snoozeUntil = getTrustedNowMs() + 30 * 24 * 60 * 60 * 1000;
    setBannerNowTick(getTrustedNowMs());
    setBannerPromptSnoozeUntil(snoozeUntil);
    setBannerInviteModalOpen(false);
    showBubble(activeCopy.toastSnoozed30d, 'NORMAL', true, 4500);
  };

  // 📅 執行每日登入簽到 ＆ 10 日累計里程碑獎勵發放（🛡️ 防連點 Mutex 鎖 ＋ 伺服器 UTC 時間校驗防快轉作弊！）
  const handleClaimDailyCheckIn = async (): Promise<string> => {
    if (dailyCheckInMutexRef.current) {
      return '';
    }
    dailyCheckInMutexRef.current = true;

    try {
      const secCopy = getLocalizedSecurityGuardCopy(getCurrentLanguage());
      const isDevWebmaster =
        import.meta.env.DEV &&
        isLocalhostWebmasterDevMode(cloudAccount.email, isAdmin);

      const netCheck = await verifyRealInternetAndServerTime(3800);
      if (!isDevWebmaster && !netCheck.online) {
        showFloatingRewardToast(secCopy.offlineRewardNotice, undefined, false, 4500);
        showBubble(secCopy.offlineRewardNotice, 'PANIC', true, 5000);
        return secCopy.offlineRewardNotice;
      }
      if (!isDevWebmaster && isSystemClockTampered(netCheck.serverTimeMs)) {
        showFloatingRewardToast(secCopy.clockTamperNotice, undefined, false, 5000);
        showBubble(secCopy.clockTamperNotice, 'PANIC', true, 5500);
        return secCopy.clockTamperNotice;
      }

      const verifiedMs = netCheck.serverTimeMs || getTrustedNowMs();
      const verifiedLocalDate = getLocalDateKey(new Date(verifiedMs));
      const verifiedUtcDate = getTrustedUtcDateKey(verifiedMs);

      if (
        lastCheckInDateRef.current === verifiedLocalDate ||
        (lastCheckInUtcDateRef.current &&
          lastCheckInUtcDateRef.current === verifiedUtcDate)
      ) {
        return tr('✅ 今日已簽到 (明日再來)');
      }

      // 毫秒級同步寫入 Ref，杜絕雙指連點重複領取
      lastCheckInDateRef.current = verifiedLocalDate;
      lastCheckInUtcDateRef.current = verifiedUtcDate;

      const activeVip = isVipActiveNow(isVip, vipExpiresAt);
      if (isVip && !activeVip) {
        setIsVip(false);
      }

      const boostActiveNow = isBannerBoostActive;
      const nextTotalDays = totalCheckInDays + 1;
      const isMilestone10 = nextTotalDays % 10 === 0;

      // 1. 平日簽到：一般玩家每日 +5 🐟（應援翻倍 ×2 為 +10 🐟）；Mochi VIP 玩家每日 +10 🐟（應援翻倍 ×2 為 +20 🐟）
      // 2. 第 10 / 20 / 30 天里程碑日：額外加贈里程碑寶箱（一般 +50 🐟 + 🎟️x1；VIP +100 🐟 + 🎟️x1）
      const baseDailyFish = activeVip ? 10 : 5;
      const dailyFishGranted = boostActiveNow ? baseDailyFish * 2 : baseDailyFish;
      const milestoneFish = isMilestone10 ? (activeVip ? 100 : 50) : 0;
      const totalFishEarned = dailyFishGranted + milestoneFish;
      const milestoneTickets = isMilestone10 ? 1 : 0;

      const nextFish = fishCountRef.current + totalFishEarned;
      const nextTickets = summonTicketsRef.current + milestoneTickets;

      fishCountRef.current = nextFish;
      setFishCount(nextFish);
      if (milestoneTickets > 0) {
        summonTicketsRef.current = nextTickets;
        setSummonTickets(nextTickets);
      }
      setLastCheckInDate(verifiedLocalDate);
      setLastCheckInUtcDate(verifiedUtcDate);
      setTotalCheckInDays(nextTotalDays);
      setLastVipDailyDate(verifiedLocalDate);
      if (boostActiveNow) {
        setLastBannerDoubledDate(verifiedLocalDate);
      }

      if (cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local') {
        syncProfileIfHydrated(
          cloudAccount,
          buildCurrentBackupPayload(nextTickets, hasClaimedGoogleBindReward, {
            fishCount: nextFish,
            lastCheckInDate: verifiedLocalDate,
            totalCheckInDays: nextTotalDays,
          })
        ).catch(() => {});
      }

      let summaryMsg = '';
      if (boostActiveNow) {
        if (isMilestone10 && activeVip) {
          summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！⚡ 應援翻倍生效中（×2）：已領取 VIP 今日 +20 🐟 ＋ VIP 里程碑加碼寶箱 +100 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +120 🐟 與 🎟️x1）！`;
        } else if (isMilestone10) {
          summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！⚡ 應援翻倍生效中（×2）：已領取今日 +10 🐟 ＋ 里程碑寶箱 +50 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +60 🐟 與 🎟️x1）！`;
        } else if (activeVip) {
          summaryMsg = `👑 每日簽到成功（累計第 ${nextTotalDays} 天）！⚡ 應援翻倍生效中（×2）：已領取 Mochi VIP 翻倍獎勵 +20 🐟 聊天小魚乾！`;
        } else {
          summaryMsg = `🎁 每日簽到成功（累計第 ${nextTotalDays} 天）！⚡ 應援翻倍生效中（×2）：已免費獲得 +10 🐟 聊天小魚乾！`;
        }
      } else if (isMilestone10 && activeVip) {
        summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！已領取 VIP 今日 +10 🐟 ＋ VIP 里程碑加碼寶箱 +100 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +110 🐟 與 🎟️x1）！`;
      } else if (isMilestone10) {
        summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！已領取今日 +5 🐟 ＋ 里程碑寶箱 +50 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +55 🐟 與 🎟️x1）！`;
      } else if (activeVip) {
        summaryMsg = `👑 每日簽到成功（累計第 ${nextTotalDays} 天）！已領取 Mochi VIP 專屬獎勵：+10 🐟 聊天小魚乾！`;
      } else {
        summaryMsg = `🎁 每日簽到成功（累計第 ${nextTotalDays} 天）！已免費獲得 +5 🐟 聊天小魚乾！`;
      }

      const localizedSummary = tr(summaryMsg);
      setCheckInCelebrationMsg(localizedSummary);
      showBubble(summaryMsg, 'HAPPY', false, 7000);
      return localizedSummary;
    } finally {
      dailyCheckInMutexRef.current = false;
    }
  };

  const handleClaim5SecAdFish = () => {
    // 嚴格區分 5 秒商城短廣告 (store_fish_5s) 與 60 秒 AI 召喚長廣告 (ai_summon_60s)：完成短廣告時強制歸零召喚廣告狀態，禁止狀態共用！
    setHasFreeAdRetry(false);
    const nextFish = fishCountRef.current + 10;
    fishCountRef.current = nextFish;
    setFishCount(nextFish);
    if (
      cloudAccount.isLoggedIn &&
      cloudAccount.uid &&
      cloudAccount.uid !== 'guest-local'
    ) {
      syncProfileIfHydrated(
        cloudAccount,
        buildCurrentBackupPayload(
          summonTicketsRef.current,
          hasClaimedGoogleBindReward,
          {
            fishCount: nextFish,
          }
        )
      ).catch(() => {});
    }
    showBubble(
      '🎉 觀看獎勵影片完成！已免費獲得 +10 條聊天小魚乾🐟！',
      'HAPPY'
    );
  };

  /**
   * 完成 Google Play Billing 驗證購買後，統一發放商品（月卡到期日 +31 天）並同步寫入 Supabase `user_profiles`
   */
  const completeVerifiedOrSandboxPurchase = useCallback(
    async (
      product: IapProductItem,
      verifyMeta?: { serverExpiresAt?: string | number | null; orderId?: string | null }
    ) => {
      const addedFish = Math.max(0, product.rewardFish || 0);
      const addedTickets = Math.max(0, product.rewardTickets || 0);
      const grantsVip = Boolean(
        product.grantsVip || product.sku === 'mochi_vip_monthly'
      );

      const nextFish = fishCountRef.current + addedFish;
      const nextTickets = summonTicketsRef.current + addedTickets;

      // 訂閱制月卡 (`mochi_vip_monthly`)：優先採納伺服器驗證回傳的權威 expiresAt，無則安全退回本地 +31 天
      const nextVipExpiresAt = grantsVip
        ? isAdmin && isAdminVipTimestamp(vipExpiresAt)
          ? ADMIN_PERMANENT_VIP_EXPIRES_AT
          : resolveAuthoritativeVipExpiryMs({
              currentVipExpiresAt: vipExpiresAt,
              serverExpiresAt: verifyMeta?.serverExpiresAt,
            })
        : vipExpiresAt;
      const nextGrantPeriodKey = grantsVip
        ? getLocalMonthKey()
        : lastVipMonthlyGrantMonth;

      if (addedFish > 0) {
        fishCountRef.current = nextFish;
        setFishCount(nextFish);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
          String(nextFish)
        );
      }
      if (addedTickets > 0) {
        summonTicketsRef.current = nextTickets;
        setSummonTickets(nextTickets);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, cloudAccount.uid),
          String(nextTickets)
        );
      }
      if (grantsVip && nextVipExpiresAt) {
        setLastVipMonthlyGrantMonth(nextGrantPeriodKey);
        setVipExpiresAt(nextVipExpiresAt);
        setIsVip(true);
        safeLocalStorageSetItem(
          getScopedStorageKey(
            STORAGE_KEYS.LAST_VIP_MONTHLY_GRANT_MONTH,
            cloudAccount.uid
          ),
          nextGrantPeriodKey
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, cloudAccount.uid),
          String(nextVipExpiresAt)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.IS_VIP, cloudAccount.uid),
          'true'
        );
      }

      if (
        cloudAccount.isLoggedIn &&
        cloudAccount.uid &&
        cloudAccount.uid !== 'guest-local'
      ) {
        const nextPayload = buildCurrentBackupPayload(
          nextTickets,
          hasClaimedGoogleBindReward,
          {
            fishCount: nextFish,
            lastVipMonthlyGrantMonth: nextGrantPeriodKey,
          }
        );
        if (grantsVip) {
          nextPayload.isVip = true;
          nextPayload.vipExpiresAt = nextVipExpiresAt;
        }
        await syncProfileIfHydrated(cloudAccount, nextPayload).catch(
          () => {}
        );
      }

      let successMsg = '';
      if (grantsVip) {
        successMsg = `👑 已成功開通【Mochi VIP 月卡】！首日贈送 +${addedTickets} 張 🎟️ 魔法召喚券已入帳，並已同步備份至雲端✨`;
      } else if (addedTickets > 0) {
        successMsg = `🎟️ 購買成功！已獲得 +${addedTickets} 張魔法召喚券（目前持有 ${nextTickets} 張）✨`;
      } else if (addedFish > 0) {
        successMsg = `🐟 購買成功！已入帳 +${addedFish} 條聊天小魚乾（目前持有 ${nextFish} 🐟）✨`;
      } else {
        successMsg = `🎉 已完成購買「${product.title}」！`;
      }

      showBubble(successMsg, 'HAPPY', false, 7000);
    },
    [
      isAdmin,
      vipExpiresAt,
      lastVipMonthlyGrantMonth,
      cloudAccount,
      hasClaimedGoogleBindReward,
      buildCurrentBackupPayload,
      showBubble,
    ]
  );

  /**
   * 串接真實 Google Play Billing (`BillingClient` 8.0.0) 內購與訂閱系統
   * - 任何環境不符、外掛未初始化、未查到商品或 Google Play 錯誤碼皆禁止靜默失敗，強制顯示高層級 Toast 與完整診斷彈窗
   */
  const handlePurchaseProduct = async (
    product: IapProductItem
  ): Promise<boolean> => {
    if (!product || !product.sku) {
      const msg =
        '找不到商品規格（product.sku 為空），無法發起 Google Play Billing';
      showHighZBillingToast(
        'error',
        '⚠️ 無法啟動結帳 (MISSING_PRODUCT_ID)',
        msg,
        6000
      );
      setBillingDiagnosticModal({
        productTitle: product?.title || '未知商品',
        productId: '(empty)',
        productType: 'inapp',
        stage: 'precheck',
        errorCodeName: 'MISSING_PRODUCT_ID',
        message: msg,
        env: readNativeBillingEnvDiagnostics(),
        hints: ['請檢查 IAP_PRODUCTS 商品設定與按鈕綁定的 product.sku。'],
      });
      return false;
    }

    if (purchaseMutexRef.current) {
      showHighZBillingToast(
        'info',
        '結帳進行中',
        tr('結帳流程進行中，請稍候...'),
        2800
      );
      return false;
    }

    purchaseMutexRef.current = true;
    setPurchasingProductSku(product.sku);

    try {
      const activeCopy = getLocalizedStoreComplianceCopy(getCurrentLanguage());
      const localizedTitle =
        activeCopy.skuTitle[product.sku] || tr(product.title);
      const productType: 'inapp' | 'subs' =
        product.sku === 'mochi_vip_monthly' || product.grantsVip
          ? 'subs'
          : 'inapp';
      const normalizedSku =
        product.sku === 'single_summon_ticket'
          ? 'summon_ticket_1'
          : product.sku;

      const hasNativeObj =
        typeof window !== 'undefined' && Boolean(window.DesktopPetNative);
      const hasPurchaseMethod = Boolean(
        hasNativeObj &&
          typeof window.DesktopPetNative?.purchaseProduct === 'function'
      );

      if (!hasNativeObj || !hasPurchaseMethod) {
        if (
          import.meta.env.DEV &&
          isLocalhostWebmasterDevMode(cloudAccount.email, isAdmin)
        ) {
          await completeVerifiedOrSandboxPurchase(product);
          showHighZBillingToast(
            'success',
            `🎉 ${localizedTitle}`,
            '已於 Localhost 站長開發沙盒模式完成測試發貨！',
            4500
          );
          return true;
        }

        const env = readNativeBillingEnvDiagnostics();
        const codeName = !hasNativeObj
          ? 'NOT_ANDROID_NATIVE_BRIDGE'
          : 'MISSING_PURCHASE_BRIDGE';
        const sandboxMsg = !hasNativeObj
          ? activeCopy.sandboxPurchaseNotice(localizedTitle, product.priceUsd)
          : 'Android 原生橋接介面缺少 purchaseProduct 方法，請重新同步並編譯 Android 安裝包';

        showHighZBillingToast(
          'warn',
          `⚠️ 無法喚醒商店 (${codeName})`,
          `${localizedTitle} [${normalizedSku}]: ${sandboxMsg}`,
          6500
        );
        setBillingDiagnosticModal({
          productTitle: localizedTitle,
          productId: normalizedSku,
          productType,
          stage: !hasNativeObj ? 'env_check' : 'bridge_check',
          errorCodeName: codeName,
          message: sandboxMsg,
          env,
          hints: buildBillingTroubleshootingHints({
            productId: normalizedSku,
            errorCodeName: codeName,
            env,
          }),
        });
        showFloatingRewardToast(localizedTitle, sandboxMsg, false, 5200);
        showBubble(sandboxMsg, 'NORMAL', true, 6000);
        return false;
      }

      showHighZBillingToast(
        'info',
        `⏳ ${localizedTitle}`,
        `正在連線 Google Play 查詢商品 [${normalizedSku}]...`,
        15000
      );

      const billingRes = await launchNativeGooglePlayBilling(product);

      if (billingRes.status === 'purchased') {
        const cleanPurchaseToken = (billingRes.purchaseToken || '').trim();
        if (!cleanPurchaseToken) {
          const missingTokenMsg =
            '未收到有效的 Google Play 購買憑證 (purchaseToken)，已阻擋發貨以確保交易安全。';
          showHighZBillingToast(
            'error',
            '⚠️ 憑證缺失 (MISSING_PURCHASE_TOKEN)',
            missingTokenMsg,
            7000
          );
          setBillingDiagnosticModal({
            productTitle: localizedTitle,
            productId: billingRes.productId || normalizedSku,
            productType: billingRes.productType || productType,
            stage: 'server_receipt_verify',
            errorCodeName: 'MISSING_PURCHASE_TOKEN',
            message: missingTokenMsg,
            env: billingRes.env,
            hints: [
              '正規 Google Play 結帳必定附帶 purchaseToken，若剛才確實扣款請點擊「🔄 恢復購買」重新向 Google Play 同步訂單。',
            ],
          });
          return false;
        }

        let accessToken: string | null = null;
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          accessToken = sessionData?.session?.access_token || null;
        } catch {
          accessToken = null;
        }
        const verifiedProductId = billingRes.productId || normalizedSku;
        const verifiedProductType = billingRes.productType || productType;
        const serverVerify = await verifyPlayPurchaseWithServer({
          productId: verifiedProductId,
          productType: verifiedProductType,
          purchaseToken: cleanPurchaseToken,
          accessToken,
        });
        if (!serverVerify.ok) {
          if (
            serverVerify.status === 'verify_unavailable' ||
            serverVerify.status === 'rate_limited'
          ) {
            enqueuePendingPlayReceipt({
              productId: verifiedProductId,
              productType: verifiedProductType,
              purchaseToken: cleanPurchaseToken,
            });
            const waitMsg =
              serverVerify.message ||
              '伺服器驗單暫時無法完成，已保留憑證佇列，請稍後點擊「🔄 恢復購買」補發！';
            showHighZBillingToast(
              'error',
              `⚠️ 伺服器驗單暫時無法完成 (${serverVerify.status.toUpperCase()})`,
              waitMsg,
              7000
            );
            setBillingDiagnosticModal({
              productTitle: localizedTitle,
              productId: verifiedProductId,
              productType: verifiedProductType,
              stage: 'server_receipt_verify',
              errorCodeName: serverVerify.status.toUpperCase(),
              message: waitMsg,
              env: billingRes.env,
              hints: [
                '交易安全機制（Fail-Closed）會待伺服器驗證通過後再入帳，不會遺失您的付款紀錄。',
                '請確認網路連線正常後，於商城或系統設定點擊「🔄 恢復購買」即可自動重新驗證並補發商品。',
              ],
            });
            return false;
          }

          removePendingPlayReceipt(cleanPurchaseToken);
          const rejectMsg =
            serverVerify.message ||
            '伺服器拒絕發放此購買憑證（重複或無效憑證）';
          showHighZBillingToast(
            'error',
            `⚠️ 憑證驗證失敗 (${serverVerify.status.toUpperCase()})`,
            rejectMsg,
            7000
          );
          setBillingDiagnosticModal({
            productTitle: localizedTitle,
            productId: verifiedProductId,
            productType: verifiedProductType,
            stage: 'server_receipt_verify',
            errorCodeName: serverVerify.status.toUpperCase(),
            message: rejectMsg,
            env: billingRes.env,
            hints: [
              serverVerify.status === 'already_claimed'
                ? '此訂單憑證已兌換過，請勿重複提交。'
                : 'Google Play Developer API 驗單未通過，請確認是否為合法授權結帳。',
            ],
          });
          return false;
        }

        removePendingPlayReceipt(cleanPurchaseToken);
        await completeVerifiedOrSandboxPurchase(product, {
          serverExpiresAt: serverVerify.expiresAt,
          orderId: serverVerify.orderId,
        });
        showHighZBillingToast(
          'success',
          `🎉 購買完成：${localizedTitle}`,
          `商品 [${verifiedProductId}] 已透過 Google Play 驗證並發貨完成！`,
          4500
        );
        return true;
      }

      if (billingRes.status === 'cancelled') {
        const cancelMsg = billingRes.message || '已取消 Google Play 結帳';
        showHighZBillingToast('info', '已取消結帳', cancelMsg, 3500);
        showBubble(cancelMsg, 'NORMAL', false, 3500);
        return false;
      }

      const codeBadge =
        billingRes.unfetchedReason ||
        billingRes.errorCodeName ||
        (typeof billingRes.errorCode === 'number'
          ? `CODE_${billingRes.errorCode}`
          : 'ITEM_UNAVAILABLE');
      const errMessage =
        billingRes.message ||
        `Google Play 無法取得或結帳商品 [${billingRes.productId || normalizedSku}]`;

      showHighZBillingToast(
        'error',
        `⚠️ 結帳失敗 (${codeBadge})`,
        `${localizedTitle}: ${errMessage}`,
        7000
      );
      setBillingDiagnosticModal({
        productTitle: localizedTitle,
        productId: billingRes.productId || normalizedSku,
        productType: billingRes.productType || productType,
        stage: billingRes.stage,
        errorCode: billingRes.errorCode,
        errorCodeName: billingRes.errorCodeName,
        unfetchedStatusCode: billingRes.unfetchedStatusCode,
        unfetchedReason: billingRes.unfetchedReason,
        message: errMessage,
        debugMessage: billingRes.debugMessage,
        env: billingRes.env,
        hints: buildBillingTroubleshootingHints({
          ...billingRes,
          productId: billingRes.productId || normalizedSku,
        }),
      });
      showBubble(`⚠️ 「${localizedTitle}」${errMessage}`, 'NORMAL', false, 6000);
      return false;
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : String(err || '未知錯誤');
      const env = readNativeBillingEnvDiagnostics();
      showHighZBillingToast('error', '⚠️ 結帳發生例外錯誤', errMsg, 7000);
      setBillingDiagnosticModal({
        productTitle: tr(product.title),
        productId: product.sku,
        productType: product.grantsVip ? 'subs' : 'inapp',
        stage: 'js_exception',
        errorCodeName: 'JS_EXCEPTION',
        message: errMsg,
        env,
        hints: buildBillingTroubleshootingHints({
          productId: product.sku,
          errorCodeName: 'JS_EXCEPTION',
          env,
        }),
      });
      return false;
    } finally {
      setPurchasingProductSku(null);
      purchaseMutexRef.current = false;
    }
  };

  /**
   * 啟動時與點擊「🔄 恢復購買」時：
   * 1. 優先呼叫 Android 原生 `billingClient.queryPurchasesAsync()` 檢查該 Google Play 帳號是否有有效中的 `mochi_vip_monthly` 訂閱
   * 2. 若原生查詢發生錯誤，明確回報錯誤碼與診斷訊息，絕不靜默吞錯
   * 3. 同時查詢 Supabase `user_profiles` 雲端紀錄，確保跨裝置換機不遺失 VIP 資格！
   */
  const handleRestorePurchases = async (): Promise<string> => {
    showHighZBillingToast(
      'info',
      '🔄 恢復購買',
      '正在向 Google Play 查詢購買與訂閱紀錄...',
      8000
    );
    const nativeRestore = await queryNativeGooglePlayPurchases();

    if (nativeRestore.success === false) {
      const codeBadge =
        nativeRestore.errorCodeName ||
        (typeof nativeRestore.errorCode === 'number'
          ? `CODE_${nativeRestore.errorCode}`
          : 'RESTORE_FAILED');
      const errText =
        nativeRestore.errorMessage ||
        `Google Play 查詢購買紀錄失敗 (${codeBadge})`;
      const isWebPreviewWithoutLogin =
        codeBadge === 'NOT_ANDROID_NATIVE_BRIDGE' &&
        (!cloudAccount.isLoggedIn ||
          !cloudAccount.uid ||
          cloudAccount.uid === 'guest-local');

      if (codeBadge !== 'NOT_ANDROID_NATIVE_BRIDGE' || isWebPreviewWithoutLogin) {
        showHighZBillingToast(
          codeBadge === 'NOT_ANDROID_NATIVE_BRIDGE' ? 'warn' : 'error',
          `⚠️ 恢復購買失敗 (${codeBadge})`,
          errText,
          7000
        );
        setBillingDiagnosticModal({
          productTitle: '恢復購買 / 查詢訂單紀錄',
          productId: 'mochi_vip_monthly (+ inapp)',
          productType: 'subs / inapp',
          stage: 'restore_purchases',
          errorCode: nativeRestore.errorCode,
          errorCodeName: codeBadge,
          message: errText,
          debugMessage: nativeRestore.debugMessage,
          env: nativeRestore.env,
          hints: buildBillingTroubleshootingHints({
            productId: 'mochi_vip_monthly',
            errorCode: nativeRestore.errorCode,
            errorCodeName: codeBadge,
            env: nativeRestore.env,
          }),
        });
        showBubble(`⚠️ ${errText}`, 'PANIC', false, 6000);
        return errText;
      }
    }

    let restoredFromNativePlay = false;

    const pendingReceipts = loadPendingPlayReceipts();
    if (pendingReceipts.length > 0) {
      let pendingAccessToken: string | null = null;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        pendingAccessToken = sessionData?.session?.access_token || null;
      } catch {
        pendingAccessToken = null;
      }
      for (const receipt of pendingReceipts) {
        const matchedPendingProduct = findIapProductBySku(receipt.productId);
        const verifyRes = await verifyPlayPurchaseWithServer({
          productId: receipt.productId,
          productType: receipt.productType,
          purchaseToken: receipt.purchaseToken,
          accessToken: pendingAccessToken,
        });
        if (verifyRes.ok) {
          removePendingPlayReceipt(receipt.purchaseToken);
          if (matchedPendingProduct) {
            await completeVerifiedOrSandboxPurchase(matchedPendingProduct, {
              serverExpiresAt: verifyRes.expiresAt,
              orderId: verifyRes.orderId,
            });
            restoredFromNativePlay = true;
          }
        } else if (
          verifyRes.status === 'rejected' ||
          verifyRes.status === 'already_claimed'
        ) {
          removePendingPlayReceipt(receipt.purchaseToken);
        }
      }
    }

    let recoveredTickets = 0;
    let recoveredFish = 0;
    if (Array.isArray(nativeRestore.restoredProducts)) {
      for (const sku of nativeRestore.restoredProducts) {
        if (sku === 'mochi_vip_monthly') continue;
        const matched = findIapProductBySku(sku);
        if (matched) {
          recoveredTickets += Math.max(0, matched.rewardTickets || 0);
          recoveredFish += Math.max(0, matched.rewardFish || 0);
        }
      }
    }

    if (recoveredTickets > 0 || recoveredFish > 0) {
      restoredFromNativePlay = true;
      if (recoveredTickets > 0) {
        const nextT = summonTicketsRef.current + recoveredTickets;
        summonTicketsRef.current = nextT;
        setSummonTickets(nextT);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, cloudAccount.uid),
          String(nextT)
        );
      }
      if (recoveredFish > 0) {
        const nextF = fishCountRef.current + recoveredFish;
        fishCountRef.current = nextF;
        setFishCount(nextF);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
          String(nextF)
        );
      }
    }

    if (nativeRestore.hasActiveVipSub) {
      restoredFromNativePlay = true;
      const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;
      const nextExp =
        vipExpiresAt &&
        Number(vipExpiresAt) > Date.now() &&
        !isAdminVipTimestamp(vipExpiresAt)
          ? Number(vipExpiresAt)
          : Date.now() + thirtyOneDaysMs;
      setIsVip(true);
      setVipExpiresAt(nextExp);
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.IS_VIP, cloudAccount.uid),
        'true'
      );
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, cloudAccount.uid),
        String(nextExp)
      );

      if (
        cloudAccount.isLoggedIn &&
        cloudAccount.uid &&
        cloudAccount.uid !== 'guest-local'
      ) {
        const payload = buildCurrentBackupPayload(
          summonTicketsRef.current,
          hasClaimedGoogleBindReward,
          { fishCount: fishCountRef.current }
        );
        payload.isVip = true;
        payload.vipExpiresAt = nextExp;
        await syncProfileIfHydrated(cloudAccount, payload).catch(() => {});
      }
    } else if (
      (recoveredTickets > 0 || recoveredFish > 0) &&
      cloudAccount.isLoggedIn &&
      cloudAccount.uid &&
      cloudAccount.uid !== 'guest-local'
    ) {
      const payload = buildCurrentBackupPayload(
        summonTicketsRef.current,
        hasClaimedGoogleBindReward,
        { fishCount: fishCountRef.current }
      );
      await syncProfileIfHydrated(cloudAccount, payload).catch(() => {});
    }

    if (
      !cloudAccount.isLoggedIn ||
      !cloudAccount.uid ||
      cloudAccount.uid === 'guest-local'
    ) {
      if (restoredFromNativePlay) {
        const msg =
          '🔄 已從 Google Play 商店成功恢復您的 👑 Mochi VIP 月卡訂閱資格！';
        showHighZBillingToast('success', '🎉 恢復購買成功', msg, 5500);
        showBubble(msg, 'HAPPY', false, 6500);
        return tr(msg);
      }
      const msg =
        '⚠️ Google Play 查無有效訂閱（若您曾以雲端帳號購買，請先使用 Google 登入綁定帳號）';
      showHighZBillingToast('warn', '查無購買紀錄', tr(msg), 5500);
      showBubble(msg, 'PANIC', false, 6000);
      return tr(msg);
    }

    const cloudProfile = await fetchUserProfileFromSupabase(
      cloudAccount.uid,
      cloudAccount.email
    );
    if (!cloudProfile && !restoredFromNativePlay) {
      const msg = '⚠️ Google Play 與雲端皆查無購買紀錄';
      showHighZBillingToast('warn', '查無購買紀錄', tr(msg), 5500);
      showBubble(msg, 'NORMAL', false, 5500);
      return tr(msg);
    }

    if (cloudProfile) {
      const mergedProfile: MochiBackupPayload = {
        ...cloudProfile,
        summonTickets: Math.max(
          cloudProfile.summonTickets || 0,
          summonTicketsRef.current
        ),
        fishCount: Math.max(cloudProfile.fishCount || 0, fishCountRef.current),
      };
      restoreFromBackupPayload(
        mergedProfile,
        cloudAccount.email,
        cloudAccount.uid
      );
    }

    const activeVip =
      restoredFromNativePlay ||
      (cloudProfile
        ? isVipActiveNow(Boolean(cloudProfile.isVip), cloudProfile.vipExpiresAt)
        : false);

    if (
      activeVip &&
      restoredFromNativePlay &&
      cloudProfile &&
      !cloudProfile.isVip
    ) {
      setIsVip(true);
    }

    const msg = activeVip
      ? '🔄 已從 Google Play 與雲端 user_profiles 驗證並恢復您的 👑 Mochi VIP 資格與雲端資產！'
      : '🔄 已同步 Google Play 與雲端 user_profiles 帳號紀錄（目前查無有效 VIP 訂閱）。';
    showHighZBillingToast(
      activeVip ? 'success' : 'info',
      activeVip ? '🎉 已恢復 VIP 資格' : '同步完成',
      tr(msg),
      5500
    );
    showBubble(msg, 'HAPPY', false, 6500);
    return tr(msg);
  };

  // 啟動時自動呼叫 `billingClient.queryPurchasesAsync()` 檢查該 Google Play 帳號是否有有效中的 `mochi_vip_monthly` 訂閱及未消耗商品
  useEffect(() => {
    let cancelled = false;
    queryNativeGooglePlayPurchases()
      .then((res) => {
        if (cancelled) return;
        if (Array.isArray(res.restoredProducts)) {
          let addT = 0;
          let addF = 0;
          for (const sku of res.restoredProducts) {
            if (sku === 'mochi_vip_monthly') continue;
            const matched = findIapProductBySku(sku);
            if (matched) {
              addT += Math.max(0, matched.rewardTickets || 0);
              addF += Math.max(0, matched.rewardFish || 0);
            }
          }
          if (addT > 0) {
            setSummonTickets((prev) => {
              const next = prev + addT;
              summonTicketsRef.current = next;
              safeLocalStorageSetItem(
                getScopedStorageKey(
                  STORAGE_KEYS.SUMMON_TICKETS,
                  activeAccountUidRef.current
                ),
                String(next)
              );
              return next;
            });
          }
          if (addF > 0) {
            setFishCount((prev) => {
              const next = prev + addF;
              fishCountRef.current = next;
              safeLocalStorageSetItem(
                getScopedStorageKey(
                  STORAGE_KEYS.FISH_COUNT,
                  activeAccountUidRef.current
                ),
                String(next)
              );
              return next;
            });
          }
        }
        if (res.hasActiveVipSub) {
          const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;
          setVipExpiresAt((prevExp) => {
            const existingMs =
              typeof prevExp === 'number' && !isAdminVipTimestamp(prevExp)
                ? prevExp
                : typeof prevExp === 'string' &&
                  prevExp &&
                  !isAdminVipTimestamp(prevExp)
                ? new Date(prevExp).getTime()
                : 0;
            const nextMs =
              existingMs > Date.now() ? existingMs : Date.now() + thirtyOneDaysMs;
            safeLocalStorageSetItem(
              getScopedStorageKey(
                STORAGE_KEYS.VIP_EXPIRES_AT,
                activeAccountUidRef.current
              ),
              String(nextMs)
            );
            return nextMs;
          });
          setIsVip(true);
          safeLocalStorageSetItem(
            getScopedStorageKey(
              STORAGE_KEYS.IS_VIP,
              activeAccountUidRef.current
            ),
            'true'
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * 🎁 玩家兌換親友禮包序號 (`redeem_codes` + `redeem_logs`)
   * - 自動驗證是否存在、未過期、`used_count < max_uses`、且該玩家 Email/UID/裝置尚未領取過
   * - 立即發放對應獎勵（如 `vip_30d` 延長 +30 天 Mochi VIP + 2 張魔法召喚券）並同步寫入雲端與彈出慶祝視窗！
   */
  const handleRedeemGiftCode = async (
    rawCode: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (redeemCodeMutexRef.current) {
      return { ok: false, message: '' };
    }
    const activeCopy = getLocalizedStoreComplianceCopy(getCurrentLanguage());
    const cleanCode = (rawCode || '').replace(/\s+/g, '').toUpperCase();
    if (!cleanCode) {
      return { ok: false, message: activeCopy.redeemErrEmpty };
    }

    redeemCodeMutexRef.current = true;
    try {
      const res = await redeemGiftCodeFromSupabase(cleanCode, cloudAccount);
      if (!res.ok || !res.record) {
        let errMsg = activeCopy.redeemErrNotFound;
        if (res.errorCode === 'EMPTY') errMsg = activeCopy.redeemErrEmpty;
        else if (res.errorCode === 'EXPIRED')
          errMsg = activeCopy.redeemErrExpired;
        else if (res.errorCode === 'QUOTA_EXHAUSTED')
          errMsg = activeCopy.redeemErrQuota;
        else if (res.errorCode === 'ALREADY_REDEEMED')
          errMsg = activeCopy.redeemErrAlreadyUsed;
        else if (res.errorCode === 'NETWORK_ERROR')
          errMsg = activeCopy.redeemErrNetwork;
        return { ok: false, message: errMsg };
      }

      const rec = res.record;
      const addVipDays = Math.max(0, rec.vip_days || 0);
      const addTickets = Math.max(0, rec.bonus_tickets || 0);
      const addFish = Math.max(0, rec.bonus_fish || 0);

      const nextFish = fishCountRef.current + addFish;
      const nextTickets = summonTicketsRef.current + addTickets;

      let nextIsVip = isVip;
      let nextVipExp: number | string | null = vipExpiresAt;
      let nextGrantKey = lastVipMonthlyGrantMonth;

      if (addVipDays > 0) {
        nextIsVip = true;
        if (isAdmin && isAdminVipTimestamp(vipExpiresAt)) {
          nextVipExp = ADMIN_PERMANENT_VIP_EXPIRES_AT;
        } else {
          const trustedNow = getTrustedNowMs();
          const currentExpMs =
            typeof vipExpiresAt === 'number'
              ? vipExpiresAt
              : typeof vipExpiresAt === 'string' && vipExpiresAt
              ? new Date(vipExpiresAt).getTime()
              : 0;
          const baseMs = currentExpMs > trustedNow ? currentExpMs : trustedNow;
          nextVipExp = baseMs + addVipDays * 24 * 60 * 60 * 1000;
        }
        nextGrantKey = getLocalMonthKey();

        setIsVip(true);
        setVipExpiresAt(nextVipExp);
        setLastVipMonthlyGrantMonth(nextGrantKey);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.IS_VIP, cloudAccount.uid),
          'true'
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, cloudAccount.uid),
          String(nextVipExp)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(
            STORAGE_KEYS.LAST_VIP_MONTHLY_GRANT_MONTH,
            cloudAccount.uid
          ),
          nextGrantKey
        );
      }

      if (addTickets > 0) {
        summonTicketsRef.current = nextTickets;
        setSummonTickets(nextTickets);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, cloudAccount.uid),
          String(nextTickets)
        );
      }

      if (addFish > 0) {
        fishCountRef.current = nextFish;
        setFishCount(nextFish);
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
          String(nextFish)
        );
      }

      if (
        cloudAccount.isLoggedIn &&
        cloudAccount.uid &&
        cloudAccount.uid !== 'guest-local'
      ) {
        const payload = buildCurrentBackupPayload(
          nextTickets,
          hasClaimedGoogleBindReward,
          {
            fishCount: nextFish,
            lastVipMonthlyGrantMonth: nextGrantKey,
          }
        );
        if (addVipDays > 0 && nextVipExp) {
          payload.isVip = nextIsVip;
          payload.vipExpiresAt = nextVipExp;
        }
        await syncProfileIfHydrated(cloudAccount, payload).catch(() => {});
      }

      let celebrationMsg = '';
      if (addVipDays > 0 && addTickets > 0) {
        celebrationMsg = activeCopy.redeemSuccessVipAndTickets(
          addVipDays,
          addTickets
        );
      } else if (addVipDays > 0) {
        celebrationMsg = activeCopy.redeemSuccessVipOnly(addVipDays);
      } else if (addTickets > 0) {
        celebrationMsg = activeCopy.redeemSuccessTickets(addTickets);
      } else {
        celebrationMsg = activeCopy.redeemSuccessFish(addFish || 50);
      }

      setRedeemCelebrationModal({ message: celebrationMsg });
      showBubble(celebrationMsg, 'HAPPY', true, 7500);
      return { ok: true, message: celebrationMsg };
    } finally {
      redeemCodeMutexRef.current = false;
    }
  };

  /**
   * 🗑️ Google Play 合規必備：永久刪除帳號與雲端資料
   * - 刪除 Supabase `user_profiles` 內該帳號所有角色、資產紀錄與個人雲端貼圖
   * - 絕不在登出前重新備份覆寫，徹底清除本機 `localStorage` 與 `IndexedDB` 後安全登出回到訪客狀態
   */
  const handleDeleteAccountPermanently = async () => {
    if (autoSyncDebounceTimerRef.current !== null) {
      window.clearTimeout(autoSyncDebounceTimerRef.current);
      autoSyncDebounceTimerRef.current = null;
    }
    isExplicitUserSignOutRef.current = true;
    isSwitchingAccountRef.current = true;
    isCloudProfileHydratedRef.current = false;

    const targetAccount: UserCloudAccount = { ...cloudAccount };
    try {
      hydratedAccountUidRef.current = null;
      verifyingAccountUidRef.current = null;

      await deleteUserAccountAndCloudData(targetAccount);

      if (targetAccount.uid && targetAccount.uid !== 'guest-local') {
        clearAccountLocalStorage(targetAccount.uid);
        await clearAccountDataFromIdb(targetAccount.uid).catch(() => {});
      }
      activeAccountUidRef.current = 'guest-local';
      clearAccountLocalStorage('guest-local');
      await clearAccountDataFromIdb('guest-local').catch(() => {});

      resetAllStateToCleanInitial({
        isAdmin: false,
        summonTickets: 0,
        hasClaimedBind: false,
        fishCount: 30,
      });

      setCloudAccount({
        isLoggedIn: false,
        uid: 'guest-local',
        displayName: '遊客玩家',
        email: '',
        provider: 'guest',
        lastSyncedAt: null,
        hasClaimedGoogleBindReward: false,
        isAdmin: false,
      });
      setSettingsModalOpen(false);

      const activeCopy = getLocalizedStoreComplianceCopy(getCurrentLanguage());
      showFloatingRewardToast(
        activeCopy.deleteAccSuccessToast,
        undefined,
        false,
        5500
      );
      showBubble(activeCopy.deleteAccSuccessToast, 'NORMAL', true, 6500);
    } finally {
      isExplicitUserSignOutRef.current = false;
      isSwitchingAccountRef.current = false;
    }
  };

  // H4: Android 原生環境呼叫 Native Google Sign-In (`signInWithIdToken`)；若遇非取消異常則自動無縫切換至 Chrome Custom Tabs (`signInWithOAuth`)
  const handleOpenGoogleBindModal = async (): Promise<string> => {
    const res = await signInWithSupabaseGoogleOAuth();
    if (res.cancelled) {
      return '已取消 Google 帳號選擇';
    }
    if (!res.started) {
      const errMsg = `⚠️ 無法啟動 Google 登入驗證：${
        res.error || '請確認網路連線'
      }`;
      showBubble(errMsg, 'PANIC', false, 6500);
      return errMsg;
    }
    if (res.completedNative) {
      const okMsg = '🎉 Google 原生帳號登入成功！已同步雲端存檔✨';
      showBubble(okMsg, 'HAPPY', false, 6000);
      return okMsg;
    }
    return '🌐 已開啟 Google 安全登入頁面，選擇帳號即可完成綁定✨';
  };

  /**
   * 2. 按下「🚪 登出 Google 雲端帳號」時，徹底清空當前記憶體狀態！
   * - 同時呼叫 `supabase.auth.signOut()` 與 Android 原生 `GoogleSignInClient.signOut()`
   * - 立即將記憶體中的 React State 全部重置回預設初始值（1 隻預設露娜、isVip: false、vipExpiresAt: null、isAdmin: false、小魚乾 30、召喚券 0）
   * - 同步通知 Android 原生懸浮窗／動態桌布切換回預設露娜或關閉懸浮窗，絕不殘留上一個帳號的角色或 VIP！
   */
  const handleGoogleLogout = async () => {
    if (autoSyncDebounceTimerRef.current !== null) {
      window.clearTimeout(autoSyncDebounceTimerRef.current);
      autoSyncDebounceTimerRef.current = null;
    }
    const canSafelySyncBeforeLogout =
      isCloudProfileHydratedRef.current &&
      isIdbCollectionHydratedRef.current &&
      hydratedAccountUidRef.current === cloudAccount.uid;
    isExplicitUserSignOutRef.current = true;
    isSwitchingAccountRef.current = true;
    isCloudProfileHydratedRef.current = false;
    try {
      // 3. 登出前強制安全備份：僅在已完成雙向 Hydration 時將最新狀態同步至雲端，防止未載入角色前登出洗白雲端
      if (
        canSafelySyncBeforeLogout &&
        cloudAccount.isLoggedIn &&
        cloudAccount.uid !== 'guest-local'
      ) {
        await syncUserProfileToSupabase(
          cloudAccount,
          latestBackupBuilderRef.current()
        ).catch(() => {});
      }
      hydratedAccountUidRef.current = null;
      verifyingAccountUidRef.current = null;
      await signOutSupabaseAccount();

      activeAccountUidRef.current = 'guest-local';
      clearAccountLocalStorage('guest-local');
      await clearAccountDataFromIdb('guest-local').catch(() => {});

      resetAllStateToCleanInitial({
        isAdmin: false,
        summonTickets: 0,
        hasClaimedBind: false,
        fishCount: 30,
      });

      setCloudAccount({
        isLoggedIn: false,
        uid: 'guest-local',
        displayName: '遊客玩家',
        email: '',
        provider: 'guest',
        lastSyncedAt: null,
        hasClaimedGoogleBindReward: false,
        isAdmin: false,
      });

      showBubble(
        '🚪 已完成雲端安全備份並登出 Google 帳號，當前畫面已重置回預設「水月澪 (Mio)」乾淨初始狀態✨',
        'NORMAL'
      );
    } finally {
      isExplicitUserSignOutRef.current = false;
      isSwitchingAccountRef.current = false;
    }
  };

  /**
   * 4. 「🔄 重置此帳號雲端存檔（測試用）」一鍵洗白被汙染的測試帳號
   */
  const handleResetCurrentAccountCloudSave = async (): Promise<string> => {
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      return '⚠️ 請先登入 Google 帳號後再重置雲端存檔';
    }
    isSwitchingAccountRef.current = true;
    try {
      clearAccountLocalStorage(cloudAccount.uid);
      await clearAccountDataFromIdb(cloudAccount.uid).catch(() => {});

      const res = await resetUserCloudProfileToCleanInitial(cloudAccount);
      restoreFromBackupPayload(
        res.cleanPayload,
        cloudAccount.email,
        cloudAccount.uid
      );

      const okMsg = `🔄 已將「${cloudAccount.email}」雲端與本地存檔徹底重置為全新狀態（預設初始角色陣營、30 🐟、2 張 🎟️）！`;
      showBubble(okMsg, 'HAPPY', false, 6500);
      return okMsg;
    } finally {
      isSwitchingAccountRef.current = false;
    }
  };

  const handleSyncCloudNow = async (): Promise<string> => {
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      return '⚠️ 請先使用 Google OAuth 綁定帳號後再同步雲端';
    }
    const backupPayload = buildCurrentBackupPayload();
    const res = await syncUserProfileToSupabase(cloudAccount, backupPayload);
    if (!res.success) {
      const msg = `⚠️ 雲端同步失敗：${res.error || '請稍後再試'}`;
      showBubble(msg, 'PANIC', false, 6000);
      return msg;
    }
    setCloudAccount((prev) => ({ ...prev, lastSyncedAt: Date.now() }));
    const okMsg = `✅ 雲端同步完成！已備份 ${collection.length} 位角色、${fishCount} 🐟 與 🎟️ ${summonTickets} 張召喚券✨`;
    showBubble(okMsg, 'HAPPY');
    return okMsg;
  };

  const handleRestoreCloudNow = async (): Promise<string> => {
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      return '⚠️ 請先使用 Google OAuth 綁定帳號';
    }
    const cloudProfile = await fetchUserProfileFromSupabase(
      cloudAccount.uid,
      cloudAccount.email
    );
    if (!cloudProfile) {
      return '⚠️ 雲端 user_profiles 尚無您的存檔紀錄';
    }
    restoreFromBackupPayload(
      cloudProfile,
      cloudAccount.email,
      cloudAccount.uid
    );
    const okMsg = `📥 已成功從雲端 user_profiles 讀回存檔（${cloudProfile.collection.length} 位角色、${cloudProfile.fishCount} 🐟）！`;
    showBubble(okMsg, 'HAPPY', false, 6500);
    return okMsg;
  };

  // Upload custom wallpaper image (🛡️ 強制壓縮邊長 <= 1024px 防止超大相片 OOM 閃退)
  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rawName =
      sliceByCodePoints(file.name.replace(/\.[^/.]+$/, ''), 12) || '自訂桌布';
    const reader = new FileReader();
    reader.onload = async () => {
      const safeUrl = await downscaleImageDataUrlMaxEdge(
        String(reader.result),
        1024,
        'image/webp',
        0.9
      );
      const newWp: WallpaperConfig = {
        id: `custom-wp-${Date.now()}`,
        name: rawName,
        type: 'custom',
        dataUrl: safeUrl,
      };
      isIdbWallpapersHydratedRef.current = true;
      setCustomWallpapers((prev) => [newWp, ...prev.slice(0, 5)]);
      setCurrentWallpaper(newWp);
      setActiveDrawer(null);
      showBubble('哇～換上新桌布了耶！感覺心情都變好了✨', 'HAPPY');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeleteCustomWallpaper = (
    wpId: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    isIdbWallpapersHydratedRef.current = true;
    setCustomWallpapers((prev) => prev.filter((w) => w.id !== wpId));
    if (currentWallpaper.id === wpId) {
      setCurrentWallpaper(DEFAULT_WALLPAPERS[0]);
    }
    showBubble('🗑️ 已移除該自訂房間背景', 'NORMAL');
  };

  // 點擊「上傳圖片召喚桌寵」按鈕：支援指定預設模式 ('ai_reincarnate' | 'direct_original') 並打開檔案選擇器
  const handleClickSummonButton = (
    initialMode: 'ai_reincarnate' | 'direct_original' = 'ai_reincarnate'
  ) => {
    pendingSummonModeRef.current = initialMode;
    summonFileInputRef.current?.click();
  };

  const applyVisionAnalysisToState = useCallback(
    (result: AnalyzedCharacterData) => {
      const inferredTitle = inferDefaultUserTitle(
        result.name,
        result.work,
        result.userTitle
      );
      const step1Res: SummonVisionResult = {
        isRecognized: Boolean(result.isRecognized),
        name: result.isRecognized
          ? sliceByCodePoints(String(result.name), 20)
          : '',
        real_character_name: result.real_character_name || result.name,
        work: result.isRecognized
          ? sliceByCodePoints(String(result.work || ''), 24)
          : '',
        romanizedName: String(result.romanizedName || ''),
        personalityTag: sliceByCodePoints(
          String(result.personalityTag || '元氣活潑'),
          16
        ),
        userTitle: inferredTitle,
        defaultUserTitle: inferredTitle,
        appearanceFeaturesZh: String(result.appearanceFeaturesZh || ''),
        appearancePrompt: String(result.appearancePrompt || ''),
        englishIdentityPrompt: String(
          result.englishIdentityPrompt || result.appearancePrompt || ''
        ),
        visual_tags: result.visual_tags,
        hasGreenElements: result.hasGreenElements,
        recommendedChromaKey: result.recommendedChromaKey,
        voicePack: adaptVoicePackToUserTitle(
          result.voicePack,
          inferredTitle,
          result.userTitle
        ),
        hairColor: '#ffffff',
        outfitColor: '#e11d48',
        eyeColor: '#f59e0b',
      };

      setVisionResult(step1Res);
      setDraftName((prev) =>
        summonMode === 'direct_original'
          ? prev
          : step1Res.isRecognized
          ? step1Res.name
          : ''
      );
      setDraftWork(step1Res.work);
      setDraftCustomTrait(step1Res.personalityTag);
      setDraftUserTitle(inferredTitle);
      setDraftFeaturesZh(
        step1Res.appearanceFeaturesZh || '純白短髮、明亮雙眸、精緻角色服裝'
      );
      setDraftVoicePack(step1Res.voicePack);

      if (step1Res.personalityTag.includes('傲嬌')) setDraftCapsule('傲嬌');
      else if (step1Res.personalityTag.includes('毒舌'))
        setDraftCapsule('毒舌');
      else if (
        step1Res.personalityTag.includes('呆') ||
        step1Res.personalityTag.includes('吃') ||
        step1Res.personalityTag.includes('慵懶')
      )
        setDraftCapsule('呆萌');
      else if (step1Res.personalityTag.includes('病嬌'))
        setDraftCapsule('病嬌');
      else setDraftCapsule('溫柔');
    },
    [summonMode]
  );

  const runStage1OfficialVision = async (
    rawDataUrl: string,
    originalFileName: string = ''
  ) => {
    setReincarnationStep(1);
    setIsAnalyzingStep1(true);
    setApiErrorMessage(null);
    setProgressStatusText('✨ 正在感應照片中的角色靈魂與外觀特徵...');

    try {
      const visionTask = analyzeCharacterImage(rawDataUrl, originalFileName);
      prestartedVisionPromiseRef.current = visionTask;
      const result = await visionTask;
      applyVisionAnalysisToState(result);
      setApiErrorMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '⚠️ 目前無法使用：連線失敗（請稍後再試）';
      // 識圖連線失敗時：誠實顯示錯誤狀態碼，並將所有輸入欄位留空讓玩家手動填寫，嚴禁冒用檔名或星野露娜特徵！
      setVisionResult(null);
      setDraftName('');
      setDraftWork('');
      setDraftCustomTrait('');
      setDraftUserTitle('');
      setDraftFeaturesZh('');
      setApiErrorMessage(msg);
      showBubble(msg, 'PANIC', false, 10000);
    } finally {
      setIsAnalyzingStep1(false);
    }
  };

  /**
   * 【階段一：上傳圖片】
   * - 若為 `direct_original`（🖼️ 原圖直出不重繪模式）：完全不呼叫任何 AI（0 API 消耗、0 審查），直接停在原圖直出設定面板！
   * - 若為 `ai_reincarnate`（✨ AI 魔法轉生模式）：進行階段一 AI 視覺辨識，停在確認畫面。
   */
  const handleSummonFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const originalFileName = file.name || '';
    const targetMode = pendingSummonModeRef.current;

    const reader = new FileReader();
    reader.onload = async () => {
      // 🛡️ 超大圖片 OOM 防閃退保護：上傳瞬間強制將邊長安全壓縮至 <= 1024px
      const rawDataUrl = await downscaleImageDataUrlMaxEdge(
        String(reader.result),
        1024,
        'image/png'
      );

      setActiveDrawer(null);
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      // 嚴格禁止廣告狀態共用：每次重新選取圖片開啟召喚流程時，強制重置廣告解鎖狀態歸零 (false)
      setHasFreeAdRetry(false);
      setUploadedOrigUrl(rawDataUrl);
      setSummonMode(targetMode);
      setDirectRemoveBg(false);
      setDirectProcessedUrl(rawDataUrl);
      setIsProcessingDirectBg(false);
      setDirectCustomLinesInput('');
      setFreeRerollsLeft(
        isAdmin ? 999 : isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
      );
      setSessionVersions([]);
      setSelectedVersionIdx(0);
      setGeneratedChibiPng(null);
      setGeneratedSpriteSheet(null);
      setVisionResult(null);
      setDraftName('');
      setDraftWork('');
      setDraftCustomTrait('');
      setDraftUserTitle('夥伴');
      setDraftFeaturesZh('');
      setPreviewPoseExpr('NORMAL');

      if (targetMode === 'direct_original') {
        // 🖼️ 原圖直出模式：100% 不呼叫 Gemini Vision、不自動取名、不審查！
        setReincarnationStep(1);
        setIsAnalyzingStep1(false);
        setApiErrorMessage(null);
        return;
      }

      await runStage1OfficialVision(rawDataUrl, originalFileName);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // 在步驟 1 頂部切換【✨ AI 魔法轉生】與【🖼️ 原圖直出不重繪】
  const handleSwitchSummonMode = (
    nextMode: 'ai_reincarnate' | 'direct_original'
  ) => {
    pendingSummonModeRef.current = nextMode;
    setSummonMode(nextMode);
    // 切換召喚模式時，強制重置廣告解鎖狀態歸零，避免 5 秒原圖直出與 60 秒 AI 轉生狀態混淆
    setHasFreeAdRetry(false);

    if (nextMode === 'direct_original') {
      // 切換至原圖直出模式：立即停止任何 AI 感應與報錯，並清除 AI 自動填入的名稱（讓空白時預設為「我的專屬夥伴」）
      setIsAnalyzingStep1(false);
      setApiErrorMessage(null);
      if (
        (visionResult?.name && draftName === visionResult.name) ||
        draftName.includes('療癒夥伴') ||
        draftName.includes('小夥伴')
      ) {
        setDraftName('');
      }
    } else if (
      nextMode === 'ai_reincarnate' &&
      uploadedOrigUrl &&
      !visionResult &&
      !isAnalyzingStep1
    ) {
      runStage1OfficialVision(uploadedOrigUrl);
    }
  };

  // 🖼️ 原圖直出模式：切換「🖼️ 保留原圖 (預設)」與「✂️ 純本地自動去背」（100% 本地 Canvas 演算法，0 雲端 AI）
  const handleToggleDirectRemoveBg = async (enableRemoveBg: boolean) => {
    if (!uploadedOrigUrl) return;
    setDirectRemoveBg(enableRemoveBg);
    if (!enableRemoveBg) {
      setDirectProcessedUrl(uploadedOrigUrl);
      return;
    }
    setIsProcessingDirectBg(true);
    try {
      const localSprites = await processDirectOriginalImageToSprites(
        uploadedOrigUrl
      );
      setDirectProcessedUrl(localSprites.idle);
    } catch {
      setDirectProcessedUrl(uploadedOrigUrl);
    } finally {
      setIsProcessingDirectBg(false);
    }
  };

  // 🖼️ 原圖直出模式：完成 5 秒快速通關（或 VIP/站長免廣告）後，0 AI 消耗直接將圖片與預設/自訂台詞放上桌面！
  const completeDirectOriginalToDesktop = useCallback(() => {
    if (!uploadedOrigUrl) return;
    // 嚴格區分 5 秒原圖直出與 60 秒 AI 轉生：完成原圖直出時強制將全域廣告解鎖狀態歸零 (false)
    setHasFreeAdRetry(false);
    const finalName = draftName.trim() || '我的專屬夥伴';
    const finalUserTitle = draftUserTitle.trim();
    const finalImgUrl =
      directRemoveBg && directProcessedUrl
        ? directProcessedUrl
        : uploadedOrigUrl;

    const finalSprites: ChibiSpriteSheet = {
      idle: finalImgUrl,
      happy: finalImgUrl,
      angry: finalImgUrl,
      panic: finalImgUrl,
    };

    const finalVoicePack = buildDirectOriginalVoicePack(
      finalName,
      finalUserTitle,
      directCustomLinesInput
    );

    const origDirectSprites: ChibiSpriteSheet = {
      idle: uploadedOrigUrl,
      happy: uploadedOrigUrl,
      angry: uploadedOrigUrl,
      panic: uploadedOrigUrl,
    };

    const newChar: CharacterProfile = {
      id: `direct-${Date.now()}`,
      name: finalName,
      sourceWork: '',
      personality: 'custom',
      personalityTag: '專屬直出夥伴',
      customPersonality: '專屬直出夥伴',
      userTitle: finalUserTitle,
      defaultUserTitle: finalUserTitle || '夥伴',
      customDailyLines: directCustomLinesInput.trim(),
      isDirectOriginal: true,
      appearanceFeaturesZh: '',
      visualPrompt: '',
      voicePack: finalVoicePack,
      avatarDataUrl: finalImgUrl,
      spriteSheet: finalSprites,
      originalImage: uploadedOrigUrl,
      originalSpriteSheet: origDirectSprites,
      undoStack: [],
      originalThumbUrl: uploadedOrigUrl,
      hairColor: '#ffffff',
      outfitColor: '#10b981',
      eyeColor: '#f59e0b',
      createdAt: Date.now(),
    };

    isIdbCollectionHydratedRef.current = true;
    desiredActiveCharacterIdRef.current = newChar.id;
    setActiveCharacterId(newChar.id);
    setCollection((prev) => [newChar, ...prev.slice(0, 14)]);
    setCharacter(newChar);
    setDesktopCharNameDraft(finalName);
    setDesktopCustomLinesDraft(directCustomLinesInput.trim());
    setNicknameInput(finalUserTitle);
    setReincarnationStep(0);
    setActiveDrawer(null);

    const welcomeLine =
      finalVoicePack.idle[0] || '今天也要一起加油喔✨';
    showBubble(
      `🖼️ 【${finalName}】已直接放上桌面囉！「${welcomeLine}」`,
      'HAPPY',
      false,
      6000
    );
  }, [
    uploadedOrigUrl,
    draftName,
    draftUserTitle,
    directRemoveBg,
    directProcessedUrl,
    directCustomLinesInput,
    showBubble,
  ]);

  // 🖼️ 通道 B（原圖直出模式）：點擊「🎬 觀看 5 秒短片立即放到桌面（免費直出）」
  // 1. 站長本人與 VIP 玩家 0 廣告直接放上桌面
  // 2. 一般玩家呼叫 AdMob Interstitial 插頁式廣告 (`VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID`)，監聽 `Dismissed` 後立即完成原圖直出匯入（與通道 A 0/2 狀態 100% 隔離！）
  const [direct5sCountdown, setDirect5sCountdown] = useState<number>(0);

  useEffect(() => {
    if (summon30sAdModalOpen) {
      setSummonAdWatchedCount(getSavedSummonRewardedProgress());
      if (!isAdmin) {
        prepareRewardVideoAd();
      }
    }
  }, [summon30sAdModalOpen, isAdmin]);

  useEffect(() => {
    if (
      reincarnationStep === 1 &&
      summonMode === 'direct_original' &&
      !isAdmin &&
      !isVipActiveNow(isVip, vipExpiresAt)
    ) {
      prepareInterstitial();
    }
  }, [reincarnationStep, summonMode, isAdmin, isVip, vipExpiresAt]);

  const handleStartDirect5sOrSummonNow = async () => {
    if (
      summonMutexRef.current ||
      !uploadedOrigUrl ||
      isLoadingAdMobVideo ||
      direct5sCountdown > 0
    ) {
      return;
    }
    summonMutexRef.current = true;
    try {
      // 🚨 最高優先級站長豁免（isAdmin）＆ VIP 免看廣告直接執行完成！
      if (
        isAdmin ||
        isVipActiveNow(isVip, vipExpiresAt) ||
        isLocalhostWebmasterDevMode(cloudAccount.email, isAdmin)
      ) {
        completeDirectOriginalToDesktop();
        return;
      }

      if (!isDeviceOnlineForAd()) {
        const secCopy = getLocalizedSecurityGuardCopy(getCurrentLanguage());
        showFloatingRewardToast(
          secCopy.offlineRewardNotice,
          undefined,
          false,
          4500
        );
        showBubble(secCopy.offlineRewardNotice, 'PANIC', true, 5000);
        return;
      }

      setIsLoadingAdMobVideo(true);
      setDirect5sCountdown(0);
      const res = await showInterstitialWithFallback(
        'direct_original_interstitial_5s',
        (secLeft) => setDirect5sCountdown(secLeft)
      );
      if (res.completed) {
        completeDirectOriginalToDesktop();
      } else if (res.failureReason === 'offline') {
        const secCopy = getLocalizedSecurityGuardCopy(getCurrentLanguage());
        showFloatingRewardToast(
          secCopy.offlineRewardNotice,
          undefined,
          false,
          4500
        );
        showBubble(secCopy.offlineRewardNotice, 'PANIC', true, 5000);
      } else {
        prepareInterstitial();
        showFloatingRewardToast(
          AD_PREPARING_RETRY_NOTICE,
          undefined,
          false,
          4500
        );
        showBubble(AD_PREPARING_RETRY_NOTICE, 'NORMAL', false, 5000);
      }
    } finally {
      setDirect5sCountdown(0);
      setIsLoadingAdMobVideo(false);
      summonMutexRef.current = false;
    }
  };

  const canUseRerollFeature = () =>
    Boolean(
      isAdmin ||
        hasCustomGeminiApiKey() ||
        isVipActiveNow(isVip, vipExpiresAt)
    );

  const notifyVipOnlyRerollAndOpenStore = () => {
    const vipOnlyMsg = tr(
      '👑 重新繪製造型為 Mochi VIP 專屬功能（包含商店加購的召喚券），免費玩家恕不支援！升級 VIP ($4.99/月) 立即解鎖 ✨'
    );
    showFloatingRewardToast(
      tr('👑 VIP 專屬重繪功能'),
      vipOnlyMsg,
      false,
      4500
    );
    showBubble(vipOnlyMsg, 'NORMAL', false, 5000);
    handleOpenRewardAd('store');
  };

  // 🎬 通道 A（AI 魔法轉生）：無召喚券時，需完整觀看 2 部獎勵廣告 (`REQUIRED_SUMMON_ADS = 2`) 即可立即召喚！
  // 0. 最高優先級站長豁免（isAdmin）：0 廣告、免扣召喚券直接秒通關生圖！
  // 1. 呼叫真實 Google AdMob Rewarded API (`prepareRewardVideoAd` / `showRewardVideoAd`) 載入 `VITE_ADMOB_REWARDED_AD_UNIT_ID`
  // 2. 第 1 部看完後持久化 `1/2` 進度並預載第 2 部廣告；第 2 部收到 `Rewarded` (`onUserEarnedReward`) 並在關閉廣告收到 `Dismissed`（含 400ms 防競態等待確認）後，立即 100% 進入 `gemini-proxy` 啟動 AI 生圖！
  const handleStartSummon60sRewardedAd = async () => {
    if (isLoadingAdMobVideo) return;
    const isRerollUnlock = pendingUnlockAction === 'extra_reroll';
    if (isRerollUnlock && !canUseRerollFeature()) {
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }
    if (isAdmin) {
      updateFreeAdRetryState(false);
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(999);
      executeStage2ConfirmedGeneration({
        forceRegenerate: isRerollUnlock,
        forceReroll: isRerollUnlock,
        paymentSource: 'byok',
      });
      return;
    }
    if (hasFreeAdRetry) {
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(
        !isRerollUnlock && isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
      );
      executeStage2ConfirmedGeneration({
        forceRegenerate: isRerollUnlock,
        forceReroll: isRerollUnlock,
        paymentSource: 'free_ad_retry',
      });
      return;
    }

    if (!isDeviceOnlineForAd()) {
      showFloatingRewardToast(
        OFFLINE_FREE_SUPPLY_NOTICE,
        undefined,
        false,
        4500
      );
      showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
      return;
    }

    setIsLoadingAdMobVideo(true);
    const adRes = await showRewardVideoAd('ai_summon_rewarded');
    setIsLoadingAdMobVideo(false);

    if (
      adRes.status === 'rewarded' &&
      adRes.earnedReward === true &&
      adRes.rewardType === 'ai_summon_rewarded'
    ) {
      const currentProgress = getSavedSummonRewardedProgress();
      const baseCount = Math.max(summonAdWatchedCount, currentProgress);
      const nextCount = baseCount + 1;

      if (nextCount < REQUIRED_SUMMON_ADS) {
        const saved = saveSummonRewardedProgress(nextCount);
        setSummonAdWatchedCount(saved);
        prepareRewardVideoAd();
        showFloatingRewardToast(
          '✅ 已完成第 1/2 部贊助廣告！',
          '再觀看最後 1 部廣告即可立即免費召喚專屬桌寵✨',
          true,
          5000
        );
        showBubble(
          '✅ 已看完第 1/2 部廣告！再看最後 1 部廣告就能免費召喚專屬桌寵囉✨',
          'HAPPY',
          false,
          5000
        );
        return;
      }

      // 達成 REQUIRED_SUMMON_ADS (= 2)：先持久化免重看廣告保護標記，再立即 100% 觸發進入 gemini-proxy AI 生圖流程！
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      updateFreeAdRetryState(true);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(
        !isRerollUnlock && isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
      );
      prepareRewardVideoAd();
      executeStage2ConfirmedGeneration({
        forceRegenerate: isRerollUnlock,
        forceReroll: isRerollUnlock,
        paymentSource: 'ad_reward',
      });
      return;
    }

    if (adRes.status === 'dismissed_early') {
      prepareRewardVideoAd();
      const persistedCount = Math.max(
        summonAdWatchedCount,
        getSavedSummonRewardedProgress()
      );
      showBubble(
        persistedCount > 0
          ? '⚠️ 本部廣告尚未看完（目前進度已保留 1/2），再完整看完 1 部廣告即可免費召喚喔！'
          : '⚠️ 激勵廣告尚未觀看完成，完整看完 2 部廣告即可免費召喚專屬桌寵喔！',
        'NORMAL',
        false,
        4500
      );
      return;
    }

    if (adRes.failureReason === 'offline') {
      showFloatingRewardToast(
        OFFLINE_FREE_SUPPLY_NOTICE,
        undefined,
        false,
        4500
      );
      showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
      return;
    }

    prepareRewardVideoAd();
    setAdBlockedModalOpen(true);
  };

  // 當使用者在【步驟 1：確認角色身分】自由輸入角色名稱時
  const handleDraftNameChangeInStep1 = (newNameInput: string) => {
    const parenMatch = newNameInput.match(/^(.+?)\s*[(（《](.+?)[)）》]\s*$/);
    const parsedName = parenMatch ? parenMatch[1].trim() : newNameInput;
    const parsedWork = parenMatch ? parenMatch[2].trim() : draftWork;

    setDraftName(parsedName);
    if (parenMatch && parsedWork) {
      setDraftWork(parsedWork);
    }

    const matched = findCanonicalCharacter(parsedName, parsedWork);
    const effectiveWork = matched ? matched.work : parsedWork;
    const nextCanonTitle = inferDefaultUserTitle(parsedName, effectiveWork);
    setDraftUserTitle(nextCanonTitle);
    setVisionResult((prev) =>
      prev
        ? {
            ...prev,
            userTitle: nextCanonTitle,
            defaultUserTitle: nextCanonTitle,
          }
        : prev
    );

    if (matched) {
      if (!parsedWork.trim() || parsedWork !== matched.work) {
        setDraftWork(matched.work);
      }
      setDraftCustomTrait(matched.personalityTag);
      setDraftFeaturesZh(matched.featuresZh);
    }
  };

  /**
   * 【1. 召喚前預先檢查連線（Pre-check before Summon）】
   * 當玩家點擊「使用 1 張魔法召喚券立即召喚」時，在進入生成動畫前，先確認網路與雲端 gemini-proxy / 快取池狀態。
   * 若完全斷網，直接跳出提示且絕對不可扣除召喚券！
   */
  const verifySummonPrecheckBeforeEnteringStage2 = async (
    forceReroll = false
  ): Promise<boolean> => {
    if (summonMode === 'direct_original') return true;
    setIsPrecheckingSummon(true);
    try {
      const targetCharName = draftName.trim() || visionResult?.name?.trim() || '';
      const canProceed = await precheckCanExecuteAiSummon(
        targetCharName,
        forceReroll
      );
      if (!canProceed) {
        const noServerMsg =
          '⚠️ 目前無法連線至魔法伺服器，尚未扣除您的召喚券，請檢查網路後再試！';
        setApiErrorMessage(noServerMsg);
        showBubble(noServerMsg, 'PANIC', false, 8000);
        showFloatingRewardToast(
          '⚠️ 無法連線至魔法伺服器',
          '尚未扣除您的召喚券，請檢查網路後再試！',
          false,
          5000
        );
        return false;
      }
      return true;
    } finally {
      setIsPrecheckingSummon(false);
    }
  };

  /**
   * 【階段二：檢查已審核雲端快取池 (`status = 'approved'`) 或 單次 2x2 四宮格生圖（零吃票保證：成功出圖才扣券 ＆ 失敗 100% 自動退還機制）】
   * - 情境 A（初次召喚 `forceRegenerate: false`）：優先查詢雲端 `status = 'approved'` (`is_approved = true`) 的已審核快取；若無快取則呼叫 AI 畫新圖並以 `status = 'pending'` 寫入後台待審。
   * - 情境 B（重新繪製 `forceRegenerate: true`）：強制略過所有雲端與本地快取，100% 呼叫 AI 重新繪製全新 4 動作圖，並以 `status = 'pending'` 寫入後台待審，同時立即更新前端 4 個動作預覽框！
   */
  const executeStage2ConfirmedGeneration = async (options?: {
    forceRegenerate?: boolean;
    forceReroll?: boolean;
    paymentSource?:
      | 'byok'
      | 'ticket'
      | 'free_reroll'
      | 'ad_reward'
      | 'free_ad_retry';
    ticketPreDeducted?: boolean;
  }) => {
    if (!uploadedOrigUrl || summonMutexRef.current) return;
    const isReroll = Boolean(options?.forceRegenerate || options?.forceReroll);
    if (isReroll && !canUseRerollFeature()) {
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }
    const isDirect = summonMode === 'direct_original';
    const paymentSource = options?.paymentSource || 'byok';
    if (
      paymentSource === 'ticket' &&
      !options?.ticketPreDeducted &&
      !isAdmin &&
      summonTicketsRef.current <= 0
    ) {
      return;
    }
    summonMutexRef.current = true;
    let ticketDeductedDuringRun = Boolean(options?.ticketPreDeducted);

    setSummon30sAdModalOpen(false);
    setApiErrorMessage(null);
    setPreviewPoseExpr('NORMAL');
    setReincarnationStep(2);
    setProgressStatusText(
      isReroll
        ? '🔄 已跳過雲端快取，正在為您重新繪製全新 4 動作造型...'
        : '✨ 正在注入靈魂繪製中...'
    );

    try {
      const ownedIdleUrls = Array.from(
        new Set(
          [
            ...collection.map((c) => c.spriteSheet?.idle || c.avatarDataUrl || ''),
            ...sessionVersions.map((v) => v.sprites?.idle || ''),
          ].filter(Boolean)
        )
      );
      const excludeVarIds = sessionVersions
        .map((v) => v.versionId)
        .filter(Boolean);

      const stage2Res = await generateConfirmedChibiStage2({
        base64Image: uploadedOrigUrl,
        confirmedName: draftName,
        confirmedWork: draftWork,
        confirmedPersonality: draftCustomTrait,
        confirmedUserTitle: draftUserTitle,
        confirmedFeaturesZh: draftFeaturesZh,
        initialVision: visionResult,
        forceRegenerate: isReroll,
        forceReroll: isReroll,
        directOriginalMode: isDirect,
        ownedSpriteUrls: ownedIdleUrls,
        excludeVariantIds: excludeVarIds,
        onProgress: (stepText) => setProgressStatusText(stepText),
      });

      if (!stage2Res?.sprites?.idle || !stage2Res.sprites.idle.trim()) {
        throw new Error('⚠️ 目前無法使用：AI 生圖未回傳有效角色圖片');
      }

      // ✅ 【2. 確認成功生成有效角色圖片後，才執行扣除召喚券或免費重抽次數！（站長本人免扣召喚券）】
      if (
        paymentSource === 'ticket' &&
        !ticketDeductedDuringRun &&
        !isAdmin
      ) {
        if (summonTicketsRef.current <= 0) {
          throw new Error('INSUFFICIENT_SUMMON_TICKETS');
        }
        const nextTickets = Math.max(0, summonTicketsRef.current - 1);
        summonTicketsRef.current = nextTickets;
        setSummonTickets(nextTickets);
        ticketDeductedDuringRun = true;
        if (
          cloudAccount.isLoggedIn &&
          cloudAccount.uid &&
          cloudAccount.uid !== 'guest-local'
        ) {
          syncProfileIfHydrated(
            cloudAccount,
            buildCurrentBackupPayload(nextTickets)
          ).catch(() => {});
        }
        showBubble(
          '🎟️ 已使用 1 張「魔法召喚券」，成功為您繪製專屬桌寵✨',
          'HAPPY'
        );
      } else if (
        paymentSource === 'free_reroll' &&
        !isAdmin
      ) {
        setFreeRerollsLeft((r) => Math.max(0, r - 1));
      } else if (
        paymentSource === 'ad_reward' ||
        paymentSource === 'free_ad_retry'
      ) {
        // 廣告召喚成功出圖後，清除免看廣告重試持久化標記
        updateFreeAdRetryState(false);
      }

      setDraftName(stage2Res.finalName);
      setDraftWork(stage2Res.finalWork);
      setDraftCustomTrait(stage2Res.finalPersonality);
      setDraftUserTitle(stage2Res.finalUserTitle);
      setDraftFeaturesZh(stage2Res.finalFeaturesZh);
      setDraftVoicePack(stage2Res.finalVoicePack);
      lastVoicePackKeyRef.current = `${stage2Res.finalName}::${stage2Res.finalPersonality}::${stage2Res.finalUserTitle}`;
      setVisionResult((prev) => ({
        isRecognized: true,
        name: stage2Res.finalName,
        real_character_name:
          stage2Res.realCharacterNameZhTW ||
          prev?.real_character_name ||
          stage2Res.finalName,
        work: stage2Res.finalWork,
        romanizedName: prev?.romanizedName,
        personalityTag: stage2Res.finalPersonality,
        userTitle: stage2Res.finalUserTitle,
        defaultUserTitle:
          prev?.defaultUserTitle ||
          inferDefaultUserTitle(stage2Res.finalName, stage2Res.finalWork),
        appearanceFeaturesZh: stage2Res.finalFeaturesZh,
        appearancePrompt: stage2Res.finalAppearancePrompt,
        englishIdentityPrompt: stage2Res.finalAppearancePrompt,
        voicePack: stage2Res.finalVoicePack,
        hairColor: prev?.hairColor || '#ffffff',
        outfitColor: prev?.outfitColor || '#e11d48',
        eyeColor: prev?.eyeColor || '#f59e0b',
      }));

      if (isReroll) {
        setSessionVersions((prev) => {
          const next = [...prev, stage2Res.activeVersion];
          setSelectedVersionIdx(next.length - 1);
          return next;
        });
      } else {
        setSessionVersions([stage2Res.activeVersion]);
        setSelectedVersionIdx(0);
        setFreeRerollsLeft(
          isAdmin ? 999 : isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
        );
      }

      // 強制複製全新物件參考並更新時間戳 Nonce，確保步驟 3 的 4 個動作預覽框 100% 立即刷新不殘留舊圖快取
      setSpriteRenderNonce(Date.now());
      setGeneratedSpriteSheet({ ...stage2Res.sprites });
      setGeneratedChibiPng(stage2Res.sprites.idle);
      setApiErrorMessage(null);
      setReincarnationStep(3);
    } catch (err) {
      // 🛡️ 【零吃票保證：若曾預扣召喚券，強制退還 1 張魔法召喚券並同步雲端存檔】
      if (ticketDeductedDuringRun) {
        const refundedTickets = summonTicketsRef.current + 1;
        summonTicketsRef.current = refundedTickets;
        setSummonTickets(refundedTickets);
        ticketDeductedDuringRun = false;
        if (
          cloudAccount.isLoggedIn &&
          cloudAccount.uid &&
          cloudAccount.uid !== 'guest-local'
        ) {
          syncProfileIfHydrated(
            cloudAccount,
            buildCurrentBackupPayload(refundedTickets)
          ).catch(() => {});
        }
      }

      // 🛡️ 【3. 看完獎勵廣告後若 API 生圖失敗：自動保留並持久化免看廣告重試標記 (`hasFreeAdRetry = true`)】
      if (paymentSource === 'ad_reward' || paymentSource === 'free_ad_retry') {
        updateFreeAdRetryState(true);
      }

      if (!isReroll) {
        setGeneratedSpriteSheet(null);
        setGeneratedChibiPng(null);
        setReincarnationStep(1);
      } else {
        setReincarnationStep(3);
      }

      if (paymentSource === 'ticket' || options?.ticketPreDeducted) {
        const ticketRefundMsg =
          '⚠️ 魔法召喚途中發生連線異常，已自動退還您的 1 張魔法召喚券（未消耗任何票券），請再試一次！';
        setApiErrorMessage(ticketRefundMsg);
        showBubble(ticketRefundMsg, 'PANIC', false, 10000);
        showFloatingRewardToast(
          '🎟️ 召喚券未消耗（100% 退還保護）',
          ticketRefundMsg,
          false,
          6000
        );
        return;
      }

      if (paymentSource === 'ad_reward' || paymentSource === 'free_ad_retry') {
        const adRetryMsg =
          '⚠️ 魔法召喚途中發生連線異常，已自動為您保留「免看廣告重試」資格！點擊下方按鈕即可直接免費重試，無需重看廣告！';
        setApiErrorMessage(adRetryMsg);
        showBubble(adRetryMsg, 'PANIC', false, 10000);
        showFloatingRewardToast(
          '🎬 已保留免看廣告重試資格',
          '點擊重試即可直接免費召喚，無需重看廣告！',
          false,
          6000
        );
        return;
      }

      const msg =
        err instanceof Error
          ? err.message
          : '⚠️ 目前無法使用：Google Gemini 模型連線失敗（錯誤原因：未知連線錯誤）';
      setApiErrorMessage(msg);
      showBubble(msg, 'PANIC', false, 10000);
    } finally {
      summonMutexRef.current = false;
    }
  };

  // 當使用者在【步驟 1：確認角色身分】按下確認開始捏製時（情境 A：初次召喚 `forceRegenerate: false`）：
  // 優先查詢雲端 `status = 'approved'` (`is_approved = true`) 的已審核快取圖；若無快取才呼叫 AI 繪製新圖並以 `status = 'pending'` 寫入後台待審。
  const handleConfirmStep1AndStartStage2 = async () => {
    if (!uploadedOrigUrl || isPrecheckingSummon || summonMutexRef.current) return;
    setPendingUnlockAction('initial_summon');
    if (isAdmin) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(false);
      if (!ok) return;
      updateFreeAdRetryState(false);
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(999);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: false,
        forceReroll: false,
        paymentSource: 'byok',
      });
      return;
    }
    if (hasFreeAdRetry) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(false);
      if (!ok) return;
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setFreeRerollsLeft(isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: false,
        forceReroll: false,
        paymentSource: 'free_ad_retry',
      });
      return;
    }
    if (hasCustomGeminiApiKey()) {
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setFreeRerollsLeft(isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: false,
        forceReroll: false,
        paymentSource: 'byok',
      });
      return;
    }
    if (summonTickets > 0) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(false);
      if (!ok) return;
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setFreeRerollsLeft(isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: false,
        forceReroll: false,
        paymentSource: 'ticket',
      });
      return;
    }
    setPendingUnlockAction('initial_summon');
    setSummon30sAdModalOpen(true);
  };

  // 在解鎖視窗中若已領取/擁有 🎟️ 魔法召喚券，點擊直接使用 1 張召喚券開始召喚（預檢通過才進入動畫，成功出圖才扣券；站長本人免扣券）
  const handleUseTicketDirectSummonUnlock = async () => {
    if (isPrecheckingSummon || summonMutexRef.current) return;
    const isRerollAction = pendingUnlockAction === 'extra_reroll';
    if (isRerollAction && !canUseRerollFeature()) {
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }
    if (isAdmin) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(isRerollAction);
      if (!ok) return;
      updateFreeAdRetryState(false);
      resetSummonRewardedProgress();
      setSummonAdWatchedCount(0);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(999);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: isRerollAction,
        forceReroll: isRerollAction,
        paymentSource: 'byok',
      });
      return;
    }
    if (summonTickets <= 0) return;
    const ok = await verifySummonPrecheckBeforeEnteringStage2(isRerollAction);
    if (!ok) return;
    updateFreeAdRetryState(false);
    resetSummonRewardedProgress();
    setSummonAdWatchedCount(0);
    setSummon30sAdModalOpen(false);
    setFreeRerollsLeft(
      !isRerollAction && isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
    );
    await executeStage2ConfirmedGeneration({
      forceRegenerate: isRerollAction,
      forceReroll: isRerollAction,
      paymentSource: 'ticket',
    });
  };

  // 在【步驟 3：靈魂確認】點擊「🔄 重新注入靈魂繪製」（VIP 專屬賣點：免費玩家鎖定為 VIP 專屬特權並引導開通；VIP 每次召喚享 1 次免費重繪）
  const handleRerollAppearanceInStep3 = async () => {
    if (isPrecheckingSummon || summonMutexRef.current) return;
    // 🚨 最高優先級站長豁免（isAdmin）：免扣召喚券、免看廣告直接強制重繪全新圖！
    if (isAdmin) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(true);
      if (!ok) return;
      updateFreeAdRetryState(false);
      setSummon30sAdModalOpen(false);
      setFreeRerollsLeft(999);
      await executeStage2ConfirmedGeneration({
        forceRegenerate: true,
        forceReroll: true,
        paymentSource: 'byok',
      });
      return;
    }
    if (hasCustomGeminiApiKey()) {
      await executeStage2ConfirmedGeneration({
        forceRegenerate: true,
        forceReroll: true,
        paymentSource: 'byok',
      });
      return;
    }
    const activeVip = isVipActiveNow(isVip, vipExpiresAt);
    if (!activeVip) {
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }
    if (hasFreeAdRetry) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(true);
      if (!ok) return;
      await executeStage2ConfirmedGeneration({
        forceRegenerate: true,
        forceReroll: true,
        paymentSource: 'free_ad_retry',
      });
      return;
    }
    if (freeRerollsLeft > 0) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(true);
      if (!ok) return;
      await executeStage2ConfirmedGeneration({
        forceRegenerate: true,
        forceReroll: true,
        paymentSource: 'free_reroll',
      });
      return;
    }
    // 當 VIP 每次召喚贈送的 1 次免費重抽用完後，若還想再抽新造型，優先使用轉生券（成功出圖才扣券）；若額度已用盡，需觀看激勵廣告或以 $0.99 單次加購！
    if (summonTickets > 0) {
      const ok = await verifySummonPrecheckBeforeEnteringStage2(true);
      if (!ok) return;
      await executeStage2ConfirmedGeneration({
        forceRegenerate: true,
        forceReroll: true,
        paymentSource: 'ticket',
      });
      return;
    }
    setPendingUnlockAction('extra_reroll');
    setSummon30sAdModalOpen(true);
  };

  // 在解鎖彈窗點擊【💎 購買單次魔法召喚券 ($0.99 USD)】時：
  // 1. 直接在原畫面發起 `summon_ticket_1` Google Play Billing 結帳流程（含 `consumeAsync` 支援無限重複購買）
  // 2. 購買完成後停留在原召喚畫面，並自動消耗剛入帳的 1 張召喚券繼續召喚該角色！
  const handlePay099DirectSummonUnlock = async () => {
    const isRerollAction = pendingUnlockAction === 'extra_reroll';
    if (isRerollAction && !canUseRerollFeature()) {
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }

    const singleTicketProduct =
      IAP_PRODUCTS.find((p) => p.sku === 'summon_ticket_1') || IAP_PRODUCTS[1];
    if (!singleTicketProduct) {
      setSummon30sAdModalOpen(false);
      setCommercialModalOpen(true);
      return;
    }

    const purchased = await handlePurchaseProduct(singleTicketProduct);
    if (!purchased) {
      return;
    }

    const canProceed = await verifySummonPrecheckBeforeEnteringStage2(
      isRerollAction
    );
    if (!canProceed) {
      return;
    }

    updateFreeAdRetryState(false);
    resetSummonRewardedProgress();
    setSummonAdWatchedCount(0);
    setSummon30sAdModalOpen(false);
    setFreeRerollsLeft(
      !isRerollAction && isVipActiveNow(isVip, vipExpiresAt) ? 1 : 0
    );
    await executeStage2ConfirmedGeneration({
      forceRegenerate: isRerollAction,
      forceReroll: isRerollAction,
      paymentSource: 'ticket',
    });
  };

  // 在【步驟 3：靈魂確認】點擊下方 4 個動作框時，即時切換動作與頭頂文字台詞氣泡！
  const handlePreviewPoseBubble = (expr: ChibiExpression) => {
    setPreviewPoseExpr(expr);
  };

  const lastVoicePackKeyRef = useRef<string>('');

  // 【階段三：最終預覽 ➔ 召喚到桌面！】
  const handleConfirmSummonToDesktop = async () => {
    if (!generatedChibiPng || isRegeneratingLines || summonMutexRef.current) {
      return;
    }
    summonMutexRef.current = true;
    try {
      const finalName =
        draftName.trim() || visionResult?.name?.trim() || '可愛新夥伴';
      const finalTag =
        draftCustomTrait.trim() ||
        visionResult?.personalityTag?.trim() ||
        `${draftCapsule}屬性`;
      const defaultCanonTitle =
        visionResult?.defaultUserTitle ||
        inferDefaultUserTitle(finalName, draftWork.trim());
      const finalUserTitle = draftUserTitle.trim();

      let finalVoicePack =
        draftVoicePack || visionResult?.voicePack || MIO_VOICE_PACK;

      const targetKey = `${finalName}::${finalTag}::${finalUserTitle}`;
      const wasModified =
        (!visionResult ||
          finalName !== visionResult.name ||
          finalTag !== visionResult.personalityTag) &&
        lastVoicePackKeyRef.current !== targetKey;

      if (wasModified) {
        setIsRegeneratingLines(true);
        try {
          finalVoicePack = await generateCharacterVoicePack(
            finalName,
            finalTag,
            draftWork.trim(),
            finalUserTitle
          );
          setDraftVoicePack(finalVoicePack);
          lastVoicePackKeyRef.current = targetKey;
          setApiErrorMessage(null);
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : '⚠️ 目前無法使用：Google Gemini 模型連線失敗（錯誤原因：未知連線錯誤）';
          setApiErrorMessage(msg);
          showBubble(msg, 'PANIC', false, 10000);
          setIsRegeneratingLines(false);
          return;
        } finally {
          setIsRegeneratingLines(false);
        }
      }

      // 強制將 30 句預設台詞綁定至使用者設定的稱呼（若非設定「主人」，嚴禁出現「主人」二字！）
      finalVoicePack = adaptVoicePackToUserTitle(
        finalVoicePack,
        finalUserTitle,
        visionResult?.userTitle
      );

      const resolvedSourceWork =
        draftWork.trim() || visionResult?.work?.trim() || '';
      const resolvedFeaturesZh =
        draftFeaturesZh.trim() ||
        visionResult?.appearanceFeaturesZh?.trim() ||
        visionResult?.visual_tags?.trim() ||
        '';

      const newChar: CharacterProfile = {
        id: `chibi-${Date.now()}`,
        name: finalName,
        real_character_name: visionResult?.real_character_name || finalName,
        visual_tags: resolvedFeaturesZh || visionResult?.visual_tags || '',
        sourceWork: resolvedSourceWork,
        personality: 'custom',
        personalityTag: finalTag,
        customPersonality: finalTag,
        userTitle: finalUserTitle,
        defaultUserTitle: defaultCanonTitle,
        appearanceFeaturesZh: resolvedFeaturesZh,
        visualPrompt: visionResult?.appearancePrompt || '',
        voicePack: finalVoicePack,
        avatarDataUrl: generatedChibiPng,
        spriteSheet: generatedSpriteSheet,
        originalImage: generatedChibiPng,
        originalSpriteSheet: generatedSpriteSheet
          ? { ...generatedSpriteSheet }
          : null,
        undoStack: [],
        originalThumbUrl: uploadedOrigUrl,
        hairColor: visionResult?.hairColor || '#ffffff',
        outfitColor: visionResult?.outfitColor || '#e11d48',
        eyeColor: visionResult?.eyeColor || '#f59e0b',
        createdAt: Date.now(),
      };

      // 🛡️ 人工審核制 (Moderation Queue)：
      // 新生成的角色已在 `generateConfirmedChibiStage2` 中以 `status: 'pending'` (`is_approved: false`) 寫入雲端待審佇列 (`submittedPendingRecordId`)；
      // 若因特殊離線重試尚未送出審核，且非來自已審核快取池 (`!selectedVer?.fromCachePool && !selectedVer?.submittedPendingRecordId`)，才在此補送一次 pending。
      const selectedVer = sessionVersions[selectedVersionIdx];
      if (
        summonMode === 'ai_reincarnate' &&
        generatedSpriteSheet &&
        !selectedVer?.fromCachePool &&
        !selectedVer?.submittedPendingRecordId
      ) {
        submitSelectedCharacterToPendingPool({
          characterName: visionResult?.real_character_name || finalName,
          sourceWork: draftWork.trim(),
          personalityTag: finalTag,
          userTitle: finalUserTitle,
          appearanceFeaturesZh: draftFeaturesZh.trim(),
          appearancePrompt: visionResult?.appearancePrompt || '',
          sprites: generatedSpriteSheet,
          voicePack: finalVoicePack,
        }).catch(() => {});
      }

      isIdbCollectionHydratedRef.current = true;
      desiredActiveCharacterIdRef.current = newChar.id;
      setActiveCharacterId(newChar.id);
      setCollection((prev) => [newChar, ...prev.slice(0, 14)]);
      setCharacter(newChar);
      setDesktopCharNameDraft(finalName);
      setDesktopCustomLinesDraft('');
      setNicknameInput(finalUserTitle);
      setHasFreeAdRetry(false);
      setReincarnationStep(0);
      setActiveDrawer(null);

      const welcomeLine =
        finalVoicePack.idle[0] ||
        `嗨！我是${finalName}，從今天開始住在你的桌面囉✨`;
      showBubble(welcomeLine, 'HAPPY', true);
    } finally {
      summonMutexRef.current = false;
    }
  };

  // Delete a character from the collection cabinet (保護內建 3 隻官方原創免費角色不可刪除；非官方角色先開啟二次確認防誤刪)
  const handleDeleteFromCollection = (
    targetChar: CharacterProfile,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (isOfficialOriginalCharacterId(targetChar.id)) return;
    setPendingDeleteChar(targetChar);
  };

  // 確認刪除角色：寫入刪除墓碑 -> 立即落盤 IndexedDB / localStorage -> 若已登入則略過防抖立即同步上雲，徹底防止重開 App 復活！
  const handleConfirmDeleteCharacter = async () => {
    if (!pendingDeleteChar || isDeletingChar) return;
    const id = pendingDeleteChar.id;
    const deletedName = pendingDeleteChar.name;
    if (isOfficialOriginalCharacterId(id)) {
      setPendingDeleteChar(null);
      return;
    }

    setIsDeletingChar(true);
    try {
      const updatedDeletedIds = saveDeletedCharacterIds(cloudAccount.uid, [
        ...loadDeletedCharacterIds(cloudAccount.uid),
        id,
      ]);

      const nextList = collection.filter((c) => c.id !== id);
      const safeList =
        nextList.length > 0
          ? nextList
          : buildOfficialOriginalCharacters(getCurrentLanguage());

      const needSwitchActive =
        activeCharacterId === id ||
        character.id === id ||
        desiredActiveCharacterIdRef.current === id;
      const nextActiveChar = needSwitchActive ? safeList[0] : character;

      isIdbCollectionHydratedRef.current = true;
      desiredActiveCharacterIdRef.current = nextActiveChar.id;
      setCollection(safeList);
      if (needSwitchActive) {
        setActiveCharacterId(nextActiveChar.id);
        setCharacter(nextActiveChar);
        setDesktopCharNameDraft(
          resolveCharacterDisplayName(nextActiveChar, cloudAccount.displayName)
        );
        setNicknameInput(getEffectiveUserTitle(nextActiveChar));
        setDesktopCustomLinesDraft(nextActiveChar.customDailyLines || '');
      }

      // 立即強制寫入 IndexedDB 與 localStorage，避免使用者刪除後 2 秒內關掉 App 來不及存檔
      await saveCollectionToIdb(safeList, cloudAccount.uid).catch(() => {});
      try {
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.CURRENT_CHAR, cloudAccount.uid),
          JSON.stringify(stripBase64FromCharacterForLocalStorage(nextActiveChar))
        );
        const snapRaw = localStorage.getItem(getAccountSaveKey(cloudAccount.uid));
        const prevSnap = snapRaw ? JSON.parse(snapRaw) : {};
        safeLocalStorageSetItem(
          getAccountSaveKey(cloudAccount.uid),
          JSON.stringify({
            ...prevSnap,
            activeCharacterId: nextActiveChar.id,
            characterIds: safeList.map((c) => c.id),
            updatedAt: Date.now(),
          })
        );
      } catch {
        // ignore
      }

      if (
        cloudAccount.isLoggedIn &&
        cloudAccount.uid &&
        cloudAccount.uid !== 'guest-local'
      ) {
        if (autoSyncDebounceTimerRef.current !== null) {
          window.clearTimeout(autoSyncDebounceTimerRef.current);
          autoSyncDebounceTimerRef.current = null;
        }
        const immediatePayload: MochiBackupPayload = {
          ...buildCurrentBackupPayload(),
          exportedAt: Date.now(),
          activeCharacterId: nextActiveChar.id,
          collection: safeList,
          deletedCharacterIds: updatedDeletedIds,
        };
        const syncRes = await syncUserProfileToSupabase(
          cloudAccount,
          immediatePayload
        ).catch(() => ({ success: false }));
        if (syncRes.success) {
          setCloudAccount((prev) =>
            prev.uid === cloudAccount.uid
              ? { ...prev, lastSyncedAt: Date.now() }
              : prev
          );
        }
      }

      setPendingDeleteChar(null);
      showBubble(`🗑️ 已刪除「${deletedName}」`, 'NORMAL', false, 3500);
    } finally {
      setIsDeletingChar(false);
    }
  };

  return (
    <div
      className="fixed inset-0 select-none overflow-hidden"
      style={{
        width: '100vw',
        height: '100dvh',
        border: 'none',
        borderRadius: 0,
        backgroundColor: '#090d16',
      }}
    >
      {/* Hidden File Input for 3-Step Character Summon */}
      <input
        ref={summonFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleSummonFileSelected}
        className="hidden"
        style={{ display: 'none' }}
      />

      {/* 100% 滿版全螢幕容器（已徹底拆除深灰色假手機外框與假狀態列） */}
      <div
        className="relative overflow-hidden flex flex-col justify-between"
        style={{
          width: '100vw',
          height: '100dvh',
          border: 'none',
          borderRadius: 0,
        }}
      >
        {/* 1. Background Layer (z-0) */}
        <WallpaperBackground wallpaper={currentWallpaper} />

        {/* 2. Top Status Bar & Glassmorphism Capsule Bar (z-20) OR Fullscreen Pomodoro Study Overlay */}
        {isStudyFullscreen ? (
          <Suspense fallback={null}>
            <PomodoroStudyOverlay
              fishCount={fishCount}
              characterName={character.name}
              preset={studyPreset}
              customMinutes={studyCustomMinutes}
              remainingSeconds={studyRemainingSeconds}
              totalSeconds={studyTotalSeconds}
              isRunning={isStudyRunning}
              isPaused={isStudyPaused}
              taskName={studyTaskName}
              ambientMode={ambientMode}
              completedReward={studyCompletedReward}
              showConfetti={false}
              onSelectPreset={handleSelectStudyPreset}
              onChangeTaskName={setStudyTaskName}
              onStart={handleStartStudy}
              onTogglePause={handleToggleStudyPause}
              onAbandon={handleAbandonStudy}
              onStartBreak={handleStartBreakMode}
              onChangeAmbient={handleChangeAmbient}
              onExitStudyMode={handleExitStudyMode}
            />
          </Suspense>
        ) : (
          <div
            className="relative z-20 flex flex-col gap-2 pointer-events-auto transition-[padding-top] duration-200"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              paddingTop:
                !isAdmin && isTopBannerEnabled && isBannerVisible
                  ? `max(${Math.max(
                      68,
                      nativeBannerBottomDp + 10
                    )}px, calc(env(safe-area-inset-top, 0px) + 62px))`
                  : 'calc(env(safe-area-inset-top, 0px) + 10px)',
              paddingLeft: '14px',
              paddingRight: '14px',
            }}
          >
            {/* 當開啟頂端橫幅廣告 (!isAdmin && isTopBannerEnabled && isBannerVisible) 時：原生 AdMob AdView 直接貼頂渲染；若原生尚未回傳高度或處於瀏覽器預覽，顯示頂端橫幅槽位 */}
            {!isAdmin &&
              isTopBannerEnabled &&
              isBannerVisible &&
              (typeof window === 'undefined' ||
                !window.DesktopPetNative ||
                nativeBannerBottomDp <= 0) && (
                <div
                  style={{
                    top: 'env(safe-area-inset-top, 0px)',
                  }}
                  className="pointer-events-none fixed inset-x-0 h-[50px] z-30 bg-slate-950/90 border-b border-amber-400/35 flex items-center justify-center text-[10px] font-bold text-amber-200/90 tracking-wide px-3 text-center"
                >
                  <span>{bannerCopy.boostTagActive}</span>
                </div>
              )}
            {/* 簡潔 2 排頂部懸浮毛玻璃列 */}
            {/* 第一排：角色膠囊 + 專注計時 + 選單鈕 */}
            <div
              className="flex items-center justify-between gap-2"
              style={{
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* 左側：角色狀態膠囊 */}
              {(() => {
                const activeAffection = getAffectionInfo(
                  activeCharacter.affectionExp
                );
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDrawer(null);
                      setShowScalePopover((prev) => !prev);
                    }}
                    title="調整角色大小與稱呼"
                    style={{ boxSizing: 'border-box' }}
                    className={`ui-glass-pill rounded-full pl-1.5 pr-3 py-1 text-white flex items-center gap-2 transition hover:bg-white/[0.10] active:scale-[0.98] min-w-0 flex-1 overflow-hidden ${
                      showScalePopover ? 'border-white/30 bg-white/[0.12]' : ''
                    }`}
                  >
                    <div
                      className="relative rounded-full shrink-0"
                      style={{ width: '34px', height: '34px' }}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-slate-900/90 border border-white/15 flex items-center justify-center">
                        {activeCharacter.avatarDataUrl ? (
                          <img
                            src={activeCharacter.avatarDataUrl}
                            alt={compactCharacterName}
                            className={
                              activeCharacter.avatarDataUrl.endsWith('/avatar.jpg') ||
                              activeCharacter.avatarDataUrl.endsWith('/avatar.png')
                                ? 'w-full h-full object-cover'
                                : 'w-full h-full object-contain scale-110'
                            }
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center scale-[1.15] translate-y-0.5">
                            <PhoebeChibiSvg
                              character={activeCharacter}
                              expression="HAPPY"
                              behaviorState="IDLE"
                              facing={1}
                              jellyScaleX={1}
                              jellyScaleY={1}
                              pendulumRad={0}
                              isTalking={false}
                            />
                          </div>
                        )}
                      </div>
                      <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0d1220]" />
                    </div>

                    <div className="flex flex-col items-start justify-center min-w-0 flex-1 overflow-hidden text-left">
                      <div className="w-full flex items-center gap-1.5 min-w-0">
                        <span className="text-[12px] leading-[14px] font-bold text-white truncate">
                          {compactCharacterName}
                        </span>
                        <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/30 text-[9px] leading-none font-semibold text-rose-200 whitespace-nowrap">
                          ❤️ {activeAffection.fullLabel}
                        </span>
                      </div>
                      <div className="w-full flex items-center gap-1.5 mt-1">
                        <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden min-w-[40px]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                8,
                                activeAffection.progressPercent
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="text-[9px] leading-none text-slate-300/90 shrink-0">
                          {activityMode === 'locked'
                            ? '🔒'
                            : activityMode === 'calm'
                            ? '🐢'
                            : '🐇'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })()}

              {/* 右側：專注計時按鈕 + 選單按鈕 */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleEnterStudyMode}
                  title={t('pocket.pomodoroTitle')}
                  className={`ui-glass-pill h-9 px-3 rounded-full text-white flex items-center justify-center gap-1.5 transition hover:bg-white/[0.12] active:scale-95 shrink-0 whitespace-nowrap ${
                    isStudyRunning
                      ? 'bg-rose-500/25 border-rose-400/45 text-rose-100'
                      : ''
                  }`}
                >
                  <Timer className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                  {isStudyRunning ? (
                    <span className="text-[11px] font-bold leading-none text-amber-200 tabular-nums">
                      {`${isStudyPaused ? '⏸ ' : ''}${String(Math.floor(studyRemainingSeconds / 60)).padStart(2, '0')}:${String(studyRemainingSeconds % 60).padStart(2, '0')}`}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold leading-none text-white/90">
                      {t('topBar.pomodoroBtn')}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowScalePopover(false);
                    setActiveDrawer((prev) =>
                      prev !== null ? null : 'menu'
                    );
                  }}
                  title={t('topBar.bagTitle')}
                  className={`ui-glass-pill w-9 h-9 rounded-full flex items-center justify-center text-white/90 transition hover:bg-white/[0.12] active:scale-95 shrink-0 ${
                    activeDrawer !== null
                      ? 'bg-indigo-500/35 border-indigo-400/45'
                      : ''
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 第二排：資產膠囊 + 應援翻倍徽章 + 精巧未登入領券膠囊 */}
            <div
              className="flex items-center justify-between gap-2"
              style={{
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowScalePopover(false);
                    setActiveDrawer(null);
                    handleOpenRewardAd('store');
                  }}
                  title={t('topBar.storeBtn')}
                  className="ui-glass-pill h-8 px-3 rounded-full text-white flex items-center gap-1.5 transition hover:bg-white/[0.12] active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <span className="text-[11px] leading-none">🐟</span>
                  <span
                    className={`text-[11px] font-bold leading-none tabular-nums ${
                      isVip ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {fishCount}
                  </span>
                  <span className="text-[10px] text-white/30 leading-none">·</span>
                  <span className="text-[11px] leading-none">🎟️</span>
                  <span className="text-[11px] font-bold leading-none text-rose-200 tabular-nums">
                    {summonTickets}
                  </span>
                  <Plus className="w-3 h-3 text-white/65 shrink-0" />
                </button>

                {!isAdmin && isTopBannerEnabled && isBannerVisible && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowScalePopover(false);
                      setActiveDrawer(null);
                      handleOpenRewardAd('store');
                    }}
                    title={bannerCopy.boostTagActive}
                    className="ui-glass-pill h-7 px-2.5 rounded-full bg-amber-400/15 border-amber-300/35 text-amber-200 text-[10px] font-bold flex items-center gap-1 transition hover:bg-amber-400/25 active:scale-95 shrink-0 whitespace-nowrap"
                  >
                    <span>{bannerCopy.badge2x}</span>
                  </button>
                )}
              </div>

              {!cloudAccount.isLoggedIn && (
                <button
                  type="button"
                  onClick={() => {
                    setShowScalePopover(false);
                    setActiveDrawer(null);
                    setOnboardingAuthModalOpen(true);
                  }}
                  className="ui-glass-pill h-8 px-3 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border-amber-300/35 text-amber-200 text-[11px] font-semibold flex items-center gap-1 transition active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <span>{tr('🎁 綁定領 2 券')}</span>
                </button>
              )}
            </div>

            {/* 角色快速微調面板 */}
            {showScalePopover && (
              <div className="ui-modal rounded-2xl p-3.5 text-white flex flex-col gap-3 animate-slide-up">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    {compactCharacterName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowScalePopover(false)}
                    className="w-6 h-6 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[10px] text-slate-300"
                  >
                    ✕
                  </button>
                </div>

                {/* 好感度進度 */}
                {(() => {
                  const popAffection = getAffectionInfo(activeCharacter.affectionExp);
                  return (
                    <div className="ui-card p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-rose-200">
                          ❤️ {popAffection.fullLabel}
                        </span>
                        <span className="text-[10px] text-slate-300 tabular-nums">
                          {popAffection.isMax
                            ? `MAX (${popAffection.totalExp})`
                            : `${popAffection.currentTierExp} / ${popAffection.nextTierNeed}`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-300"
                          style={{
                            width: `${Math.max(
                              6,
                              popAffection.progressPercent
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                        <span>{tr('摸頭 +2 EXP')}</span>
                        <span className="text-emerald-300/90 font-medium">
                          {tr(`今日驚喜 ${dailySurpriseGiftCount}/${MAX_DAILY_SURPRISE_GIFTS}`)}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* 對我的稱呼 */}
                <div className="space-y-1.5 pb-2 border-b border-white/[0.08]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-200">
                      {tr('對我的稱呼')}
                    </span>
                    <span className="text-[10px] text-emerald-300 font-medium">
                      {getEffectiveUserTitle(activeCharacter) || tr('自然對話')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={desktopUserTitleInputRef}
                      type="text"
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleUpdateActiveCharacterUserTitle(
                            nicknameInput,
                            true
                          );
                        }
                      }}
                      placeholder={tr('留空為自然對話')}
                      className="ui-input flex-1 px-2.5 py-1.5 text-xs font-medium select-text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateActiveCharacterUserTitle(
                          nicknameInput,
                          true
                        )
                      }
                      className="ui-btn-gold px-3 py-1.5 rounded-xl text-[11px] shrink-0"
                    >
                      {tr('套用')}
                    </button>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {getLocalizedNicknamePresets(
                      lang,
                      activeCharacter.defaultUserTitle ||
                        inferDefaultUserTitle(
                          activeCharDisplayName,
                          activeCharacter.sourceWork
                        )
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          if (preset.value === '__CUSTOM_NAME__') {
                            setNicknameInput('');
                            window.setTimeout(() => {
                              desktopUserTitleInputRef.current?.focus();
                            }, 20);
                            return;
                          }
                          handleUpdateActiveCharacterUserTitle(
                            preset.value,
                            true
                          );
                        }}
                        className="px-2 py-0.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-[10px] font-medium text-slate-300 hover:text-white transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 桌面活動狀態 (Segmented Control) */}
                <div className="p-1 rounded-xl bg-black/35 border border-white/[0.08] grid grid-cols-3 gap-1">
                  {(
                    [
                      {
                        mode: 'locked' as const,
                        icon: '🔒',
                        label: '定住',
                      },
                      {
                        mode: 'calm' as const,
                        icon: '🐢',
                        label: '散步',
                      },
                      {
                        mode: 'lively' as const,
                        icon: '🐇',
                        label: '活潑',
                      },
                    ]
                  ).map((item) => {
                    const active = activityMode === item.mode;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        onClick={() => {
                          setActivityMode(item.mode);
                          if (item.mode === 'locked') {
                            showBubble('我會乖乖坐在原地陪你喔 ✨', 'HAPPY');
                          } else if (item.mode === 'calm') {
                            showBubble('偶爾慢悠悠地走兩步～', 'NORMAL');
                          } else {
                            showBubble('我要開心地到處散步囉！', 'HAPPY');
                          }
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-white/[0.14] text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>{item.icon}</span>
                        <span>{tr(item.label)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 體型大小滑桿（最高支援 350% 以適應平板與摺疊機展開螢幕） */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">
                      {tr('體型大小')} · {Math.round(chibiScale * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setChibiScale(1.0)}
                      className="px-2 py-0.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-[10px] font-medium text-slate-300"
                    >
                      {tr('重置')}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={350}
                    step={5}
                    value={Math.round(chibiScale * 100)}
                    onChange={(e) =>
                      setChibiScale(Number(e.target.value) / 100)
                    }
                    className="w-full accent-indigo-400 cursor-pointer h-1.5"
                  />
                  <div className="grid grid-cols-5 gap-1 pt-0.5">
                    {[100, 150, 220, 300, 350].map((pct) => {
                      const activePct = Math.round(chibiScale * 100) === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setChibiScale(pct / 100)}
                          className={`py-0.5 rounded-lg text-[10px] font-semibold border transition ${
                            activePct
                              ? 'bg-indigo-500/30 border-indigo-400/60 text-white'
                              : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.07] text-slate-300'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 雙快捷入口：切換角色 / 桌布與懸浮寵 */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowScalePopover(false);
                      setActiveDrawer('collection');
                    }}
                    className="ui-card-interactive py-2 px-2.5 text-[11px] font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">{tr('切換角色')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowScalePopover(false);
                      setDesktopPetModalOpen(true);
                    }}
                    className="ui-card-interactive py-2 px-2.5 text-[11px] font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span className="truncate">{tr('桌布/懸浮寵')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Center Q-Version Chibi Jelly Physics Sandbox (z-10) */}
        <ChibiStage
          character={activeCharacter}
          activityMode={activityMode}
          speechBubble={speechBubble}
          forcedExpression={forcedExpression}
          onPhysicsEvent={handlePhysicsEvent}
          chibiScale={chibiScale}
          onChangeChibiScale={setChibiScale}
          isStudying={
            isStudyFullscreen &&
            isStudyRunning &&
            !isStudyPaused &&
            studyPreset !== '5m_break'
          }
          ambientMode={isStudyFullscreen ? ambientMode : 'off'}
          hasWalkingGiftBox={hasWalkingGiftBox}
          onClaimWalkingGiftBox={handleClaimWalkingGiftBox}
          floatingRewardToast={floatingRewardToast}
          isShakeDizzy={isShakeDizzy}
          celebrationTrigger={celebrationJumpTrigger}
        />

        {/* 4. Bottom Minimalist Glassmorphism Chat Capsule (z-20) */}
        {!isStudyFullscreen ? (
          <div className="relative z-20 px-4 pb-4 pt-1 pointer-events-auto">
            <form
              onSubmit={handleSendChat}
              className="ui-glass-pill rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={100}
                value={chatInput}
                onChange={(e) =>
                  setChatInput(sliceByCodePoints(e.target.value, 100))
                }
                onFocus={() => setIsChatInputFocused(true)}
                onBlur={() => setIsChatInputFocused(false)}
                disabled={isChatSending}
                placeholder={
                  isChatSending
                    ? `${compactCharacterName} ${t('chat.thinking')}`
                    : t('chat.placeholder', { name: compactCharacterName })
                }
                className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder-white/55 focus:outline-none select-text"
              />
              {chatInput.length > 0 && (
                <span
                  className={`text-[10px] font-semibold tabular-nums shrink-0 transition-colors ${
                    chatInput.length >= 90
                      ? 'text-orange-400 animate-pulse'
                      : 'text-white/40'
                  }`}
                >
                  {chatInput.length}/100
                </span>
              )}
              <button
                type="submit"
                disabled={!chatInput.trim() || isChatSending}
                className={`${
                  isChatSending ? 'px-3 h-8' : 'w-8 h-8'
                } rounded-full bg-gradient-to-tr from-indigo-500 to-rose-500 hover:brightness-110 disabled:opacity-40 flex items-center justify-center text-white text-[11px] font-bold transition shrink-0 shadow`}
                title={t('chat.send')}
              >
                {isChatSending ? (
                  <span className="whitespace-nowrap">{t('chat.thinking')}</span>
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="h-3 shrink-0" />
        )}

        {/* 5. Bottom Sheet Modal Drawer (z-40) */}
        {activeDrawer !== null && (
          <div
            onClick={() => setActiveDrawer(null)}
            className="absolute inset-0 z-40 bg-black/55 backdrop-blur-xs flex flex-col justify-end"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-slide-up ui-sheet w-full rounded-t-[28px] p-4 text-white max-h-[82%] flex flex-col"
            >
              {/* Drawer Handle Pill */}
              <div className="w-9 h-1 rounded-full bg-white/20 mx-auto mb-3 shrink-0" />

              {activeDrawer === 'menu' ? (
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] shrink-0">
                    <span className="text-[15px] font-bold text-white tracking-tight">
                      {t('pocket.title')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer(null)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3.5 space-y-2.5 pb-2 overflow-y-auto drawer-scroll pr-0.5">
                    {/* 雙主打 Bento 卡片：角色召喚 & 角色收藏 */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('summon')}
                        className="ui-card-highlight p-3.5 hover:brightness-110 active:scale-[0.98] flex flex-col justify-between gap-2.5 text-left transition"
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-300/25 flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4 text-rose-300" />
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.08] text-rose-200 font-semibold">
                            {summonTickets > 0
                              ? `🎟️ ${summonTickets}`
                              : 'AI / PNG'}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-white">
                            {t('pocket.summonTitle')}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-snug">
                            {t('pocket.summonSub')}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveDrawer('collection')}
                        className="ui-card-interactive p-3.5 flex flex-col justify-between gap-2.5 text-left"
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-emerald-300" />
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.07] text-emerald-200 font-semibold tabular-nums">
                            {collection.length}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-white">
                            {t('pocket.collectionTitle')}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-snug">
                            {t('pocket.collectionSub')}
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* 功能清單列 */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDrawer(null);
                        handleEnterStudyMode();
                      }}
                      className="ui-card-interactive w-full p-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/25 flex items-center justify-center shrink-0">
                          <Timer className="w-4 h-4 text-rose-300" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>{t('pocket.pomodoroTitle')}</span>
                            {isStudyRunning && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 font-semibold tabular-nums">
                                {`${String(Math.floor(studyRemainingSeconds / 60)).padStart(2, '0')}:${String(studyRemainingSeconds % 60).padStart(2, '0')}`}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {t('pocket.pomodoroSub')}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveDrawer(null);
                        setDesktopPetModalOpen(true);
                      }}
                      className="ui-card-interactive w-full p-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center shrink-0">
                          <Smartphone className="w-4 h-4 text-indigo-300" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-white">
                            {t('pocket.desktopPetTitle')}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {t('pocket.desktopPetSub')}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveDrawer('wallpaper')}
                      className="ui-card-interactive w-full p-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center shrink-0">
                          <ImageIcon className="w-4 h-4 text-amber-300" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>{t('pocket.wallpaperTitle')}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/[0.07] text-slate-300 font-medium">
                              {currentWallpaper.name}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {t('pocket.wallpaperSub')}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveDrawer(null);
                        setSettingsModalOpen(true);
                      }}
                      className="ui-card-interactive w-full p-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center shrink-0">
                          <Settings className="w-4 h-4 text-sky-300" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-white">
                            {t('pocket.settingsTitle')}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {t('pocket.settingsSub')}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </button>
                  </div>
                </>
              ) : activeDrawer === 'wallpaper' ? (
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('menu')}
                        className="ui-btn-ghost px-2.5 py-1 text-[11px] flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>{tr('返回')}</span>
                      </button>
                      <span className="text-sm font-bold text-white">
                        {t('pocket.wallpaperTitle')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer(null)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 overflow-y-auto drawer-scroll space-y-4 pr-1">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400 mb-2">
                        {tr('選擇主題房間')}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {DEFAULT_WALLPAPERS.map((wp) => {
                          const isSelected = currentWallpaper.id === wp.id;
                          const previewBg =
                            wp.sceneKey === 'sakura_sky'
                              ? 'linear-gradient(180deg,#f9a8d4,#fef3c7)'
                              : wp.sceneKey === 'neon_lofi'
                              ? 'linear-gradient(180deg,#090d16,#6b21a8)'
                              : 'linear-gradient(180deg,#0f0c29,#302b63)';
                          return (
                            <button
                              key={wp.id}
                              type="button"
                              onClick={() => {
                                setCurrentWallpaper(wp);
                                setActiveDrawer(null);
                              }}
                              className={`relative h-24 rounded-2xl overflow-hidden border p-2 flex flex-col justify-end text-left transition ${
                                isSelected
                                  ? 'border-indigo-400 ring-1 ring-indigo-400/60 shadow-lg'
                                  : 'border-white/15 hover:border-white/35'
                              }`}
                              style={{ background: previewBg }}
                            >
                              <div className="w-full bg-black/55 backdrop-blur-xs rounded-lg px-2 py-1 flex items-center justify-between">
                                <span className="text-[10px] font-bold truncate">
                                  {wp.name}
                                </span>
                                {isSelected && (
                                  <Check className="w-3 h-3 text-indigo-300 shrink-0" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => wpFileInputRef.current?.click()}
                        className="ui-btn-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{tr('上傳自訂圖片')}</span>
                      </button>
                      <input
                        ref={wpFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleWallpaperUpload}
                        className="hidden"
                        style={{ display: 'none' }}
                      />

                      {customWallpapers.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-2.5">
                          {customWallpapers.map((wp) => {
                            const isSelected = currentWallpaper.id === wp.id;
                            return (
                              <div
                                key={wp.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => {
                                  setCurrentWallpaper(wp);
                                  setActiveDrawer(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setCurrentWallpaper(wp);
                                    setActiveDrawer(null);
                                  }
                                }}
                                className={`relative h-20 rounded-xl overflow-hidden border cursor-pointer ${
                                  isSelected
                                    ? 'border-indigo-400 ring-1 ring-indigo-400/60'
                                    : 'border-white/15'
                                }`}
                              >
                                {wp.dataUrl && (
                                  <img
                                    src={wp.dataUrl}
                                    alt={wp.name}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleDeleteCustomWallpaper(wp.id, e)
                                  }
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-500 text-slate-200 hover:text-white flex items-center justify-center transition"
                                  title={tr('移除房間背景')}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : activeDrawer === 'summon' ? (
                /* 面板 A：角色召喚 */
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('menu')}
                        className="ui-btn-ghost px-2.5 py-1 text-[11px] flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>{tr('返回')}</span>
                      </button>
                      <span className="text-sm font-bold text-white">
                        {t('pocket.summonTitle')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer(null)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 分段切換器 */}
                  <div className="p-1 rounded-xl bg-black/35 border border-white/[0.08] grid grid-cols-2 gap-1 mt-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('summon')}
                      className="py-1.5 px-3 rounded-lg bg-white/[0.14] text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>{t('pocket.summonTitle')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('collection')}
                      className="py-1.5 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition"
                    >
                      <span>{t('pocket.collectionTitle')} ({collection.length})</span>
                    </button>
                  </div>

                  <div className="mt-3 overflow-y-auto drawer-scroll space-y-3 pr-1">
                    {!cloudAccount.isLoggedIn && (
                      <div className="ui-card-highlight p-3 flex items-center justify-between gap-2.5">
                        <div className="text-[11px] font-semibold text-amber-100 leading-snug">
                          {tr('🎁 首次綁定 Google 帳號贈 2 張召喚券')}
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenGoogleBindModal}
                          className="ui-btn-gold px-3 py-1.5 rounded-xl text-[11px] shrink-0"
                        >
                          {tr('立即綁定')}
                        </button>
                      </div>
                    )}

                    {/* 模式 1：AI Q版重繪 */}
                    <div className="ui-card p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-rose-300" />
                          <span>{tr('✨ AI Q版重繪')}</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/25 text-rose-200 font-semibold">
                          {summonTickets > 0
                            ? `🎟️ ${summonTickets}`
                            : tr('4 動作 + 台詞')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug m-0">
                        {tr('辨識角色特徵，重繪為 1.5 頭身 Q 版桌寵與專屬台詞。')}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleClickSummonButton('ai_reincarnate')
                        }
                        className="ui-btn-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{tr('上傳圖片 · AI 重繪')}</span>
                      </button>
                    </div>

                    {/* 模式 2：原圖直出 */}
                    <div className="ui-card p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-emerald-300" />
                          <span>{tr('🖼️ 原圖直出')}</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 font-semibold">
                          {tr('免費直出')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug m-0">
                        {tr('原圖不經 AI 重繪，可選自動去背直接設為桌寵。')}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleClickSummonButton('direct_original')
                        }
                        className="w-full py-2.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-xs font-bold text-slate-950 flex items-center justify-center gap-2 transition"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{tr('上傳圖片 · 原圖直出')}</span>
                      </button>
                    </div>

                    <p className="text-[10px] text-slate-500 leading-snug text-center m-0 pt-0.5">
                      {tr('🔒 圖片僅存於本機與個人雲端備份，刪除角色時一併移除。')}
                    </p>
                  </div>
                </>
              ) : (
                /* 面板 B：角色收藏 */
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('menu')}
                        className="ui-btn-ghost px-2.5 py-1 text-[11px] flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>{tr('返回')}</span>
                      </button>
                      <span className="text-sm font-bold text-white">
                        {t('pocket.collectionTitle')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer(null)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 分段切換器 */}
                  <div className="p-1 rounded-xl bg-black/35 border border-white/[0.08] grid grid-cols-2 gap-1 mt-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('summon')}
                      className="py-1.5 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition"
                    >
                      <span>{t('pocket.summonTitle')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('collection')}
                      className="py-1.5 px-3 rounded-lg bg-white/[0.14] text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>{t('pocket.collectionTitle')} ({collection.length})</span>
                    </button>
                  </div>

                  <div className="mt-3 overflow-y-auto drawer-scroll space-y-3 pr-1">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-medium text-slate-400">
                          {tr('已擁有')} ({collection.length})
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {tr('點擊切換角色')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {collection.map((item) => {
                          const isCurrent = character.id === item.id;
                          const isOfficialOc = isOfficialOriginalCharacterId(
                            item.id
                          );
                          const itemAffection = getAffectionInfo(
                            isCurrent
                              ? character.affectionExp
                              : item.affectionExp
                          );
                          return (
                            <div
                              key={item.id}
                              onClick={() =>
                                handleSelectCharacterFromCollection(item, {
                                  keepDrawerOpen: true,
                                })
                              }
                              className={`cursor-pointer relative p-2.5 rounded-2xl border transition flex items-center gap-2.5 ${
                                isCurrent
                                  ? 'border-indigo-400/70 bg-indigo-500/[0.15] shadow-md'
                                  : 'border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08]'
                              }`}
                            >
                              <div className="w-11 h-11 rounded-xl bg-black/35 border border-white/[0.08] flex items-center justify-center overflow-hidden shrink-0">
                                {item.avatarDataUrl ? (
                                  <img
                                    src={item.avatarDataUrl}
                                    alt={item.name}
                                    className={
                                      item.avatarDataUrl.endsWith('/avatar.jpg') ||
                                      item.avatarDataUrl.endsWith('/avatar.png')
                                        ? 'w-full h-full object-cover'
                                        : 'w-full h-full object-contain'
                                    }
                                  />
                                ) : (
                                  <div className="w-10 h-10 flex items-center justify-center">
                                    <PhoebeChibiSvg
                                      character={item}
                                      expression="NORMAL"
                                      behaviorState="IDLE"
                                      facing={1}
                                      jellyScaleX={1}
                                      jellyScaleY={1}
                                      pendulumRad={0}
                                      isTalking={false}
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <div className="text-xs font-bold text-white truncate">
                                    {item.name}
                                  </div>
                                  {!isOfficialOc && (
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        handleDeleteFromCollection(item, e)
                                      }
                                      className="p-1 rounded-full bg-black/35 hover:bg-rose-500/85 text-slate-400 hover:text-white transition shrink-0"
                                      title={tr('刪除角色')}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>

                                <div className="flex items-center gap-1">
                                  <span className="shrink-0 text-[9px] font-semibold text-rose-200 whitespace-nowrap">
                                    ❤️ {itemAffection.fullLabel}
                                  </span>
                                  <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden min-w-[20px]">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300"
                                      style={{
                                        width: `${Math.max(
                                          8,
                                          itemAffection.progressPercent
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>

                                {isCurrent && (
                                  <div className="pt-0.5">
                                    <span className="inline-block px-1.5 py-0.5 rounded-md bg-indigo-500/25 border border-indigo-400/40 text-[9px] font-bold text-indigo-200">
                                      ✓ {tr('使用中')}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 角色資料設定與去背工具箱 */}
                    <div className="ui-card p-3.5 space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          setIsCollectionEditorExpanded((prev) => !prev)
                        }
                        className="w-full flex items-center justify-between text-left"
                      >
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          ⚙️ {character.name} · {tr('角色設定與去背')}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-lg bg-white/[0.07] text-slate-300 font-semibold">
                          {isCollectionEditorExpanded ? '▲' : '▼'}
                        </span>
                      </button>

                      {isCollectionEditorExpanded && (
                        <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-semibold text-slate-300">
                                  {tr('角色名稱')}
                                </label>
                                <input
                                  type="text"
                                  value={desktopCharNameDraft}
                                  onChange={(e) =>
                                    setDesktopCharNameDraft(e.target.value)
                                  }
                                  placeholder="我的專屬夥伴"
                                  className="ui-input w-full px-2.5 py-1.5 text-xs font-semibold select-text"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[10px] font-semibold text-slate-300">
                                  {tr('對我的稱呼')}
                                </label>
                                <input
                                  type="text"
                                  value={nicknameInput}
                                  onChange={(e) =>
                                    setNicknameInput(e.target.value)
                                  }
                                  placeholder={tr('留空為自然對話')}
                                  className="ui-input w-full px-2.5 py-1.5 text-xs font-semibold select-text"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="block text-[10px] font-semibold text-slate-300">
                                  {tr('專屬台詞')}
                                </label>
                                <span
                                  className={`text-[10px] font-semibold tabular-nums ${
                                    desktopCustomLinesDraft.length >= 90
                                      ? 'text-orange-400'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {desktopCustomLinesDraft.length}/100
                                </span>
                              </div>
                              <textarea
                                rows={2}
                                maxLength={100}
                                value={desktopCustomLinesDraft}
                                onChange={(e) =>
                                  setDesktopCustomLinesDraft(
                                    sliceByCodePoints(e.target.value, 100)
                                  )
                                }
                                placeholder="輸入專屬台詞，多句以換行或逗號分隔..."
                                className="ui-input w-full px-2.5 py-1.5 text-[11px] select-text resize-none leading-relaxed"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={handleUpdateActiveCharacterNameAndLines}
                              className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition active:scale-[0.99]"
                            >
                              {tr('儲存設定')}
                            </button>
                          </div>

                          {character.spriteSheet && (
                            <div className="pt-2.5 border-t border-white/[0.08] space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-slate-200">
                                  {tr('去背修圖')}
                                </span>
                                {(character.undoStack?.length || 0) > 0 && (
                                  <span className="text-[10px] text-amber-300 font-medium">
                                    可復原 {character.undoStack?.length} 步
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  disabled={isCleaningCharacterBg}
                                  onClick={handleDeepCleanActiveCharacterBg}
                                  className="ui-btn-ghost py-2 px-2.5 text-[11px] text-rose-200 disabled:opacity-50"
                                >
                                  {isCleaningCharacterBg
                                    ? '⏳ 處理中'
                                    : '🪄 自動去毛邊'}
                                </button>

                                <button
                                  type="button"
                                  disabled={isCleaningCharacterBg}
                                  onClick={handleOpenMagicWandModal}
                                  className="ui-btn-ghost py-2 px-2.5 text-[11px] text-amber-200 disabled:opacity-50"
                                >
                                  ✂️ 手動修圖
                                </button>

                                <button
                                  type="button"
                                  disabled={
                                    isCleaningCharacterBg ||
                                    !(
                                      character.undoStack &&
                                      character.undoStack.length > 0
                                    )
                                  }
                                  onClick={handleUndoCharacterBg}
                                  className="ui-btn-ghost py-2 px-2.5 text-[11px] disabled:opacity-35"
                                >
                                  ↩️ 上一步
                                </button>

                                <button
                                  type="button"
                                  disabled={isCleaningCharacterBg}
                                  onClick={handleResetCharacterOriginalBg}
                                  className="ui-btn-ghost py-2 px-2.5 text-[11px] text-sky-200 disabled:opacity-50"
                                >
                                  🔄 還原原圖
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* 6. TWO-STAGE CONFIRMATION REINCARNATION MODAL (z-50) */}
        {reincarnationStep > 0 && (
          <div className="absolute inset-0 z-50 bg-[#080b14]/95 backdrop-blur-xl flex flex-col justify-between p-4 text-white overflow-y-auto drawer-scroll">
            {/* Top Step Progress Header */}
            <div className="shrink-0">
              <div className="flex items-center justify-between mb-3 gap-1.5">
                <span className="text-sm font-bold text-white flex items-center gap-1.5 min-w-0 truncate">
                  <Sparkles className="w-4 h-4 shrink-0 text-rose-300" />
                  <span className="truncate">{tr('角色召喚')}</span>
                </span>

                {(summonMode === 'direct_original' ||
                  (!isAnalyzingStep1 && reincarnationStep !== 2)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setHasFreeAdRetry(false);
                      setReincarnationStep(0);
                    }}
                    className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {summonMode === 'ai_reincarnate' && (
                <div className="grid grid-cols-3 gap-1.5 mb-3">
                  {[
                    { step: 1, label: '1. 設定' },
                    { step: 2, label: '2. 生成' },
                    { step: 3, label: '3. 完成' },
                  ].map((s) => {
                    const active = reincarnationStep >= s.step;
                    const current = reincarnationStep === s.step;
                    return (
                      <div key={s.step} className="space-y-1">
                        <div
                          className={`h-1 rounded-full transition-all ${
                            active
                              ? 'bg-gradient-to-r from-indigo-400 to-rose-400'
                              : 'bg-white/10'
                          }`}
                        />
                        <div
                          className={`text-[10px] text-center ${
                            current
                              ? 'text-white font-bold'
                              : active
                              ? 'text-slate-300 font-medium'
                              : 'text-slate-500 font-medium'
                          }`}
                        >
                          {tr(s.label)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 階段一：模式選擇與設定 */}
            {reincarnationStep === 1 && (
              <div className="my-auto space-y-2.5 py-1">
                {/* 雙模式分段選擇器 */}
                <div className="p-1 rounded-xl bg-black/40 border border-white/[0.08] grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchSummonMode('ai_reincarnate')}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                      summonMode === 'ai_reincarnate'
                        ? 'bg-white/[0.14] text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{tr('✨ AI Q版重繪')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchSummonMode('direct_original')}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                      summonMode === 'direct_original'
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{tr('🖼️ 原圖直出')}</span>
                  </button>
                </div>

                {summonMode === 'direct_original' ? (
                  /* 原圖直出模式面板 */
                  <div className="space-y-2.5">
                    <div className="ui-card px-3 py-2 text-emerald-200 text-[11px] font-medium flex items-center justify-between gap-2">
                      <span>{tr('原圖不經 AI 重繪，直接設為桌寵。')}</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleClickSummonButton('direct_original')
                        }
                        className="ui-btn-ghost px-2 py-1 text-[10px] shrink-0"
                      >
                        🔄 {tr('換圖')}
                      </button>
                    </div>

                    <div className="ui-card p-3 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-[106px] shrink-0 flex flex-col gap-1.5">
                          <div
                            className="relative w-[106px] h-[106px] rounded-2xl border border-white/[0.12] flex items-center justify-center overflow-hidden"
                            style={{
                              backgroundImage:
                                'linear-gradient(45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.05) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.05) 75%)',
                              backgroundSize: '12px 12px',
                              backgroundPosition:
                                '0 0, 0 6px, 6px -6px, -6px 0',
                              backgroundColor: '#0b0f1c',
                            }}
                          >
                            {uploadedOrigUrl && (
                              <img
                                src={
                                  directRemoveBg && directProcessedUrl
                                    ? directProcessedUrl
                                    : uploadedOrigUrl
                                }
                                alt="Direct Original Preview"
                                className="w-full h-full object-contain p-1"
                              />
                            )}
                            {isProcessingDirectBg && (
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                <Loader2 className="w-5 h-5 text-emerald-300 animate-spin" />
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleDirectRemoveBg(false)}
                              className={`py-1 px-1 rounded-lg text-[9px] font-bold border transition ${
                                !directRemoveBg
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-white/[0.05] text-slate-300 border-white/[0.08]'
                              }`}
                            >
                              {tr('保留原圖')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleDirectRemoveBg(true)}
                              className={`py-1 px-1 rounded-lg text-[9px] font-bold border transition ${
                                directRemoveBg
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-white/[0.05] text-slate-300 border-white/[0.08]'
                              }`}
                            >
                              {tr('自動去背')}
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-semibold text-slate-300">
                              {tr('角色名稱')}
                            </label>
                            <input
                              type="text"
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              placeholder="我的專屬夥伴"
                              className="ui-input w-full px-2.5 py-1.5 text-xs font-semibold select-text"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-semibold text-slate-300">
                              {tr('對你的稱呼')}
                            </label>
                            <input
                              type="text"
                              value={draftUserTitle}
                              onChange={(e) =>
                                setDraftUserTitle(e.target.value)
                              }
                              placeholder="夥伴"
                              className="ui-input w-full px-2.5 py-1.5 text-xs font-medium select-text"
                            />
                            <div className="flex items-center gap-1 flex-wrap">
                              {getLocalizedNicknamePresets(lang, '夥伴')
                                .filter((p) => p.id !== 'canon' && p.id !== 'custom_name')
                                .map((preset) => (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => setDraftUserTitle(preset.value)}
                                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold border transition ${
                                      draftUserTitle.trim() === preset.value
                                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                        : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-semibold text-slate-300">
                            {tr('專屬台詞')}
                          </label>
                          <span
                            className={`text-[10px] font-semibold tabular-nums ${
                              directCustomLinesInput.length >= 90
                                ? 'text-orange-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {directCustomLinesInput.length}/100
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          maxLength={100}
                          value={directCustomLinesInput}
                          onChange={(e) =>
                            setDirectCustomLinesInput(
                              sliceByCodePoints(e.target.value, 100)
                            )
                          }
                          placeholder="輸入專屬台詞，多句可用換行或逗號分隔..."
                          className="ui-input w-full px-2.5 py-1.5 text-xs select-text resize-none leading-relaxed"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isLoadingAdMobVideo}
                      onClick={handleStartDirect5sOrSummonNow}
                      className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 active:scale-[0.98] text-xs font-bold text-slate-950 flex items-center justify-center gap-2 transition"
                    >
                      {isLoadingAdMobVideo ? (
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isLoadingAdMobVideo
                          ? direct5sCountdown > 0
                            ? tr(`⏳ 倒數 ${direct5sCountdown} 秒...`)
                            : tr('⏳ 處理中...')
                          : isAdmin
                          ? '👑 站長免廣告召喚'
                          : isVipActiveNow(isVip, vipExpiresAt)
                          ? '👑 VIP 免廣告召喚'
                          : import.meta.env.DEV &&
                            isLocalhostWebmasterDevMode(
                              cloudAccount.email,
                              isAdmin
                            )
                          ? '🧪 Localhost 直接召喚'
                          : tr('🎬 看 5 秒短片召喚')}
                      </span>
                    </button>

                    <p className="text-[10px] text-slate-500 leading-snug text-center m-0">
                      {tr('🔒 圖片僅存於本機與個人雲端備份，刪除角色時一併移除。')}
                    </p>
                  </div>
                ) : isAnalyzingStep1 ? (
                  <div className="my-auto flex flex-col items-center text-center space-y-4 py-6">
                    <div className="relative w-32 h-32 rounded-3xl p-1 bg-gradient-to-tr from-indigo-500 to-rose-500 shadow-[0_0_32px_rgba(139,92,246,0.35)]">
                      {uploadedOrigUrl && (
                        <img
                          src={uploadedOrigUrl}
                          alt="Uploaded"
                          className="w-full h-full object-contain rounded-[20px] bg-[#0b0f1c]"
                        />
                      )}
                      <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#0e1322] border border-white/20 flex items-center justify-center shadow-lg">
                        <Loader2 className="w-4 h-4 text-rose-300 animate-spin" />
                      </div>
                    </div>

                    <div className="space-y-1.5 max-w-[270px]">
                      <h3 className="text-sm font-bold text-white">
                        {progressStatusText || tr('正在感應角色特徵...')}
                      </h3>
                      <p className="text-[11px] text-slate-400 leading-relaxed m-0">
                        {tr('辨識角色外觀與個性細節中，完成後可自由微調。')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {apiErrorMessage && (
                      <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-100 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[11px] font-semibold leading-relaxed break-words select-text">
                            {apiErrorMessage}
                          </div>
                          <button
                            type="button"
                            onClick={() => setApiErrorMessage(null)}
                            className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] text-white shrink-0"
                          >
                            ✕
                          </button>
                        </div>
                        {uploadedOrigUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              runStage1OfficialVision(uploadedOrigUrl)
                            }
                            className="ui-btn-ghost w-full py-1.5 px-3 text-[11px] text-amber-200 flex items-center justify-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>🔄 {tr('重新辨識')}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Top Banner: AI 辨識結果 */}
                    <div className="ui-card px-3 py-2 text-[11px] font-medium flex items-center justify-between gap-2 text-slate-200">
                      <span className="truncate">
                        {visionResult?.isRecognized && draftName.trim()
                          ? `✓ ${draftName}${draftWork ? ` (${draftWork})` : ''}`
                          : tr('請確認角色名稱與特徵')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleClickSummonButton('ai_reincarnate')
                        }
                        className="ui-btn-ghost px-2 py-1 text-[10px] shrink-0"
                      >
                        🔄 {tr('換圖')}
                      </button>
                    </div>

                    {/* 主設定卡片 */}
                    <div className="ui-card p-3 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-[100px] shrink-0">
                          <div
                            className="relative w-[100px] h-[100px] rounded-2xl border border-white/[0.12] flex items-center justify-center overflow-hidden"
                            style={{
                              backgroundImage:
                                'linear-gradient(45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.05) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.05) 75%)',
                              backgroundSize: '12px 12px',
                              backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                              backgroundColor: '#0b0f1c',
                            }}
                          >
                            {uploadedOrigUrl && (
                              <img
                                src={uploadedOrigUrl}
                                alt="Original Preview"
                                className="w-full h-full object-contain p-1"
                              />
                            )}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-semibold text-slate-300">
                              {tr('角色名稱')}
                            </label>
                            <div className="grid grid-cols-5 gap-1.5">
                              <input
                                type="text"
                                value={draftName}
                                onChange={(e) =>
                                  handleDraftNameChangeInStep1(e.target.value)
                                }
                                placeholder="名稱"
                                className="ui-input col-span-3 px-2.5 py-1.5 text-xs font-semibold select-text"
                              />
                              <input
                                type="text"
                                value={draftWork}
                                onChange={(e) => {
                                  const nextWork = e.target.value;
                                  setDraftWork(nextWork);
                                  const inferred = inferDefaultUserTitle(
                                    draftName,
                                    nextWork
                                  );
                                  setDraftUserTitle(inferred);
                                  setVisionResult((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          defaultUserTitle: inferred,
                                        }
                                      : prev
                                  );
                                }}
                                placeholder={tr('作品 (選填)')}
                                className="ui-input col-span-2 px-2 py-1.5 text-[11px] select-text"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-semibold text-slate-300">
                              {tr('個性')}
                            </label>
                            <input
                              type="text"
                              value={draftCustomTrait}
                              onChange={(e) => {
                                setDraftCustomTrait(e.target.value);
                                setDraftCapsule('自訂');
                              }}
                              placeholder="元氣活潑、傲嬌、溫柔..."
                              className="ui-input w-full px-2.5 py-1.5 text-xs font-medium select-text"
                            />
                            <div className="flex items-center gap-1 flex-wrap">
                              {getLocalizedPersonalityPresets(lang)
                                .slice(0, 6)
                                .map((preset) => (
                                  <button
                                    key={preset.value}
                                    type="button"
                                    onClick={() =>
                                      setDraftCustomTrait(preset.value)
                                    }
                                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold border transition ${
                                      draftCustomTrait === preset.value
                                        ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
                                        : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                        <label className="block text-[10px] font-semibold text-slate-300">
                          {tr('對你的稱呼')}
                        </label>
                        <input
                          ref={draftUserTitleInputRef}
                          type="text"
                          value={draftUserTitle}
                          onChange={(e) => setDraftUserTitle(e.target.value)}
                          placeholder="留空為自然對話"
                          className="ui-input w-full px-2.5 py-1.5 text-xs font-medium select-text"
                        />
                        <div className="flex items-center gap-1 flex-wrap">
                          {getLocalizedNicknamePresets(
                            lang,
                            visionResult?.defaultUserTitle ||
                              inferDefaultUserTitle(draftName, draftWork)
                          ).map((preset) => {
                            const isActive =
                              preset.value !== '__CUSTOM_NAME__' &&
                              draftUserTitle.trim() === preset.value;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  if (preset.value === '__CUSTOM_NAME__') {
                                    setDraftUserTitle('');
                                    window.setTimeout(() => {
                                      draftUserTitleInputRef.current?.focus();
                                    }, 20);
                                    return;
                                  }
                                  setDraftUserTitle(preset.value);
                                }}
                                className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold border transition ${
                                  isActive
                                    ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                        <label className="block text-[10px] font-semibold text-slate-300">
                          {tr('外觀特徵')}
                        </label>
                        <textarea
                          rows={2}
                          value={draftFeaturesZh}
                          onChange={(e) => setDraftFeaturesZh(e.target.value)}
                          placeholder="髮色、眼睛、服裝細節..."
                          className="ui-input w-full px-2.5 py-1.5 text-xs select-text resize-none leading-relaxed"
                        />
                        <div className="flex items-center gap-1 flex-wrap">
                          {getLocalizedFeaturePresets(lang)
                            .slice(0, 8)
                            .map((preset) => (
                              <button
                                key={preset.value}
                                type="button"
                                onClick={() => {
                                  if (!draftFeaturesZh.includes(preset.value)) {
                                    setDraftFeaturesZh((prev) =>
                                      prev.trim()
                                        ? `${prev.trim()}、${preset.value}`
                                        : preset.value
                                    );
                                  }
                                }}
                                className="px-1.5 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[9px] font-semibold text-slate-300 transition"
                              >
                                {preset.label}
                              </button>
                            ))}
                        </div>
                      </div>
                    </div>

                    {!cloudAccount.isLoggedIn && summonTickets === 0 && (
                      <div className="ui-card-highlight p-2.5 flex items-center justify-between gap-2">
                        <div className="text-[11px] font-semibold text-amber-100">
                          {tr('🎁 綁定 Google 免費領 2 張召喚券')}
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenGoogleBindModal}
                          className="ui-btn-gold px-2.5 py-1 rounded-xl text-[10px] shrink-0"
                        >
                          {tr('一鍵綁定')}
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isPrecheckingSummon}
                      onClick={handleConfirmStep1AndStartStage2}
                      className="ui-btn-primary w-full py-3 px-4 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isPrecheckingSummon ? (
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isPrecheckingSummon
                          ? tr('正在檢查連線...')
                          : isAdmin
                          ? '👑 站長免券召喚'
                          : hasFreeAdRetry
                          ? '🔄 免費重試召喚'
                          : hasCustomGeminiApiKey()
                          ? '🔑 自備金鑰立即召喚'
                          : summonTickets > 0
                          ? `🎟️ 用 1 張召喚券召喚 (剩 ${summonTickets})`
                          : summonAdWatchedCount > 0
                          ? '✨ 繼續召喚 (1/2 廣告)'
                          : '✨ 開始生成 (2部廣告 / $0.99)'}
                      </span>
                    </button>

                    <p className="text-[10px] text-slate-500 leading-snug text-center m-0">
                      {tr('🔒 圖片僅存於本機與個人雲端備份，刪除角色時一併移除。')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 階段二：生成中 */}
            {reincarnationStep === 2 && (
              <div className="my-auto flex flex-col items-center text-center space-y-4 py-5">
                <div className="relative w-32 h-32 rounded-full bg-white/[0.04] border border-white/[0.12] flex flex-col items-center justify-center shadow-[0_0_40px_rgba(139,92,246,0.28)]">
                  <div className="text-4xl animate-bounce">🍡</div>
                  <Loader2 className="w-5 h-5 text-indigo-300 animate-spin mt-2" />
                </div>

                <div className="ui-card w-full max-w-[300px] p-3 text-left space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {draftName || '自訂角色'}
                      {draftWork ? ` (${draftWork})` : ''}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 font-semibold shrink-0">
                      {draftCustomTrait || '元氣活潑'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug line-clamp-2">
                    {draftFeaturesZh}
                  </div>
                </div>

                <div className="space-y-1 max-w-[280px]">
                  <h3 className="text-sm font-bold text-white">
                    {progressStatusText || tr('正在生成 Q 版角色與台詞...')}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {tr('正在繪製 4 種表情動作與專屬台詞，請稍候...')}
                  </p>
                </div>
              </div>
            )}

            {/* 階段三：靈魂確認 */}
            {reincarnationStep === 3 && visionResult && (
              <div className="my-auto space-y-2.5 py-1">
                {apiErrorMessage && (
                  <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-100 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-semibold leading-relaxed break-words select-text">
                        {apiErrorMessage}
                      </div>
                      <button
                        type="button"
                        onClick={() => setApiErrorMessage(null)}
                        className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] text-white shrink-0"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}

                {/* Preview Comparison Card */}
                <div
                  className="relative h-48 rounded-3xl border border-white/[0.12] flex flex-col items-center justify-end pb-2 overflow-hidden"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 50% 65%, rgba(99, 102, 241, 0.25), rgba(11, 15, 28, 0.96))',
                  }}
                >
                  {/* 頭頂柔白雲朵氣泡 */}
                  <div className="z-10 max-w-[260px] px-3.5 py-1.5 mb-0.5 rounded-[18px] bg-white/92 backdrop-blur-xl text-slate-800 text-[11px] font-semibold leading-snug shadow-[0_8px_20px_rgba(15,23,42,0.2)] relative text-center">
                    <span>
                      {previewPoseExpr === 'HAPPY'
                        ? draftVoicePack?.pet?.[0] ||
                          draftVoicePack?.idle?.[0]
                        : previewPoseExpr === 'ANGRY'
                        ? draftVoicePack?.poke?.[0] ||
                          draftVoicePack?.idle?.[0]
                        : previewPoseExpr === 'PANIC'
                        ? draftVoicePack?.drag?.[0] ||
                          draftVoicePack?.drop?.[0] ||
                          draftVoicePack?.idle?.[0]
                        : draftVoicePack?.idle?.[0] ||
                          `嗨！我是${draftName}，今天也要一起加油喔！`}
                    </span>
                    <div className="w-2.5 h-2.5 bg-white/92 rotate-45 absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-[1px]" />
                  </div>

                  {generatedChibiPng && (
                    <div className="w-[128px] h-[128px] flex items-center justify-center">
                      <PhoebeChibiSvg
                        key={`step3-chibi-${
                          sessionVersions[selectedVersionIdx]?.versionId || 'v0'
                        }-${spriteRenderNonce}-${previewPoseExpr}`}
                        character={{
                          ...DEFAULT_OFFICIAL_OC,
                          name: draftName || visionResult.name,
                          avatarDataUrl: generatedChibiPng,
                          spriteSheet: generatedSpriteSheet,
                        }}
                        expression={previewPoseExpr}
                        behaviorState="IDLE"
                        facing={1}
                        jellyScaleX={1}
                        jellyScaleY={1}
                        pendulumRad={0}
                        isTalking={false}
                      />
                    </div>
                  )}

                  {sessionVersions[selectedVersionIdx] && (
                    <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-md border border-white/10 text-[9px] font-semibold text-slate-200">
                      {sessionVersions[selectedVersionIdx]?.fromCachePool
                        ? '⚡ 雲端快取'
                        : '🎨 AI 繪製'}
                    </div>
                  )}

                  {uploadedOrigUrl && (
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 bg-black/55 backdrop-blur-md p-1 rounded-xl border border-white/15">
                      <img
                        src={uploadedOrigUrl}
                        alt="Original"
                        className="w-8 h-8 rounded-lg object-contain bg-slate-900"
                      />
                    </div>
                  )}
                </div>

                {sessionVersions.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {sessionVersions.map((ver, idx) => {
                      const isSel = idx === selectedVersionIdx;
                      return (
                        <button
                          key={ver.versionId}
                          type="button"
                          onClick={() => {
                            setSelectedVersionIdx(idx);
                            setGeneratedSpriteSheet({ ...ver.sprites });
                            setGeneratedChibiPng(ver.sprites.idle);
                            setSpriteRenderNonce(Date.now());
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border shrink-0 transition ${
                            isSel
                              ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
                              : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                          }`}
                        >
                          {idx === 0 ? '造型 1' : `造型 ${idx + 1}`}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 操作列 */}
                <div className="grid grid-cols-12 gap-1.5">
                  {(() => {
                    const hasVipRerollAccess = canUseRerollFeature();
                    return (
                      <button
                        type="button"
                        disabled={isPrecheckingSummon}
                        onClick={handleRerollAppearanceInStep3}
                        title={
                          hasVipRerollAccess
                            ? tr('重新繪製全新 4 動作')
                            : tr('升級 Mochi VIP 解鎖重新繪製造型')
                        }
                        className={`col-span-6 py-2 px-2 text-[10px] font-bold flex items-center justify-center gap-1 disabled:opacity-60 ${
                          hasVipRerollAccess
                            ? 'ui-btn-ghost text-white'
                            : 'ui-btn-ghost border-amber-400/35 text-amber-200'
                        }`}
                      >
                        <RefreshCw
                          className={`w-3 h-3 shrink-0 ${
                            isPrecheckingSummon ? 'animate-spin' : ''
                          }`}
                        />
                        <span className="truncate">
                          {isPrecheckingSummon
                            ? tr('檢查中...')
                            : isAdmin
                            ? tr('👑 站長重繪')
                            : !hasVipRerollAccess
                            ? tr('👑 VIP 專屬重繪')
                            : hasFreeAdRetry
                            ? tr('🔄 免費重試')
                            : freeRerollsLeft > 0
                            ? tr('🔄 免費重繪 (VIP)')
                            : summonTickets > 0
                            ? `🎟️ 用 1 券重繪 (${summonTickets})`
                            : summonAdWatchedCount > 0
                            ? tr('🔄 重繪 (1/2 廣告)')
                            : tr('🔄 重繪 (2廣告/$0.99)')}
                        </span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    disabled={!generatedSpriteSheet}
                    onClick={handleOpenSummonStep3SpriteEditor}
                    className="ui-btn-ghost col-span-3 py-2 px-1.5 text-sky-200 text-[10px] font-bold flex items-center justify-center gap-1 disabled:opacity-40"
                  >
                    <Scissors className="w-3 h-3 shrink-0" />
                    <span className="truncate">修圖</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReincarnationStep(1)}
                    className="ui-btn-ghost col-span-3 py-2 px-1.5 text-slate-200 text-[10px] font-bold flex items-center justify-center gap-1"
                  >
                    <span className="truncate">✏️ 修改</span>
                  </button>
                </div>

                {/* 4-Pose Interactive Switcher Strip */}
                {generatedSpriteSheet && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        {
                          expr: 'NORMAL' as const,
                          label: '坐姿',
                          src: generatedSpriteSheet.idle,
                        },
                        {
                          expr: 'HAPPY' as const,
                          label: '開心',
                          src: generatedSpriteSheet.happy,
                        },
                        {
                          expr: 'ANGRY' as const,
                          label: '生氣',
                          src: generatedSpriteSheet.angry,
                        },
                        {
                          expr: 'PANIC' as const,
                          label: '驚慌',
                          src: generatedSpriteSheet.panic,
                        },
                      ]
                    ).map((pose) => {
                      const active = previewPoseExpr === pose.expr;
                      const activeVer = sessionVersions[selectedVersionIdx];
                      const cacheBustToken =
                        activeVer?.versionId || String(spriteRenderNonce);
                      const resolvedPoseSrc =
                        pose.src && /^https?:\/\//i.test(pose.src)
                          ? `${pose.src}${
                              pose.src.includes('?') ? '&' : '?'
                            }v=${encodeURIComponent(cacheBustToken)}`
                          : pose.src;
                      return (
                        <button
                          key={`${pose.expr}-${cacheBustToken}`}
                          type="button"
                          onClick={() => handlePreviewPoseBubble(pose.expr)}
                          className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition ${
                            active
                              ? 'border-indigo-400/60 bg-indigo-500/20 text-white'
                              : 'border-white/[0.08] bg-white/[0.04] text-slate-400 hover:bg-white/[0.08]'
                          }`}
                        >
                          {resolvedPoseSrc && (
                            <img
                              key={`img-${pose.expr}-${cacheBustToken}`}
                              src={resolvedPoseSrc}
                              alt={pose.label}
                              className="w-8 h-8 object-contain"
                            />
                          )}
                          <span className="text-[10px] font-semibold">
                            {tr(pose.label)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Confirm Summon CTA */}
                <button
                  type="button"
                  disabled={isRegeneratingLines}
                  onClick={handleConfirmSummonToDesktop}
                  className="ui-btn-primary w-full py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isRegeneratingLines ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{tr('正在生成專屬台詞...')}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{tr('✨ 召喚到桌面')}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 6B. ✂️ 互動式多動作修圖與去背畫布彈窗（雙指縮放平移 / 魔術棒 / 橡皮擦 / 還原筆刷 / 裁切 / 智慧去背） */}
        {Boolean(magicWandModeOpen && wandPreviewSprites) && (
          <Suspense fallback={null}>
            <SpriteImageEditorModal
              isOpen={true}
              mode="client_multi_pose"
              title={
                clientSpriteEditorSource === 'summon_step3'
                  ? `${draftName.trim() || '新召喚角色'} · 四動作精修/去背`
                  : `${character.name} · 四動作精修/去背`
              }
              subtitle="支援雙指縮放平移、魔術棒、橡皮擦、還原筆刷、裁切與智慧去背"
              initialPoseKey={wandActivePose}
              initialSprites={wandPreviewSprites || undefined}
              onClose={() => setMagicWandModeOpen(false)}
              onSaveAllPoses={handleSaveClientEditedSprites}
            />
          </Suspense>
        )}

        {/* 7. 💎 COMMERCIAL IAP STORE, VIP & DAILY CHECK-IN MODAL */}
        {commercialModalOpen && (
          <Suspense fallback={null}>
            <CommercialStoreAndBackupModal
              isOpen={true}
              initialTab={commercialModalTab}
              fishCount={fishCount}
              summonTickets={summonTickets}
              hasClaimedGoogleBindReward={hasClaimedGoogleBindReward}
              isVip={isVipActiveNow(isVip, vipExpiresAt)}
              vipExpiresAt={vipExpiresAt}
              lastCheckInDate={lastCheckInDate}
              totalCheckInDays={totalCheckInDays}
              hasCheckedInToday={hasCheckedInToday}
              isBannerBoostActive={isBannerBoostActive}
              isTopBannerEnabled={isTopBannerEnabled}
              bannerLockRemainingMs={bannerLockRemainingMs}
              onToggleTopBanner={handleToggleTopBanner}
              onClaimDailyCheckIn={handleClaimDailyCheckIn}
              collectionCount={collection.length}
              cloudAccount={cloudAccount}
              onClose={() => {
                setWatchingStore5sAd(false);
                setCommercialModalOpen(false);
              }}
              onClaim5SecAdFish={handleClaim5SecAdFish}
              onPurchaseProduct={handlePurchaseProduct}
              onRestorePurchases={handleRestorePurchases}
              onRedeemGiftCode={handleRedeemGiftCode}
              purchasingSku={purchasingProductSku}
              watching5sAd={watchingStore5sAd}
              onWatching5sAdChange={setWatchingStore5sAd}
            />
          </Suspense>
        )}

        {/* 7B. 🛡️ WEBMASTER ADMIN CLOUD MODERATION CENTER (站長專屬雲端審核中心，僅限 `isAdmin` 登入時渲染) */}
        {isAdmin && adminModalOpen && (
          <Suspense fallback={null}>
            <AdminModerationModal
              isOpen={adminModalOpen}
              isAdmin={true}
              onClose={() => setAdminModalOpen(false)}
              onNotifyBubble={(msg) => showBubble(msg, 'HAPPY', false, 6500)}
            />
          </Suspense>
        )}

        {/* 7C. 📱 桌面伴遊與動態桌布面板（卡片 A：免費手機動態桌布 / 卡片 B：👑 VIP 專屬跨 App 桌面懸浮隨行） */}
        {desktopPetModalOpen && (
          <Suspense fallback={null}>
            <DesktopPetAndWallpaperModal
              isOpen={true}
              activeCharacter={character}
              isVip={isVipActiveNow(isVip, vipExpiresAt)}
              userEmail={cloudAccount.isLoggedIn ? cloudAccount.email : null}
              onClose={() => setDesktopPetModalOpen(false)}
              onUpgradeVipClick={() => {
                setDesktopPetModalOpen(false);
                handleOpenRewardAd('store');
              }}
            />
          </Suspense>
        )}

        {/* 7D. ⚙️ 獨立清爽系統設定面板（語言、站長管理、VIP 進度、Google 帳號與雲端同步/還原、自備 API Key、購買管理） */}
        {settingsModalOpen && (
          <Suspense fallback={null}>
            <SystemSettingsModal
              isOpen={true}
              isVip={isVipActiveNow(isVip, vipExpiresAt)}
              vipExpiresAt={vipExpiresAt}
              totalCheckInDays={totalCheckInDays}
              cloudAccount={cloudAccount}
              collectionCount={collection.length}
              onClose={() => setSettingsModalOpen(false)}
              onSignInGoogleOAuth={handleOpenGoogleBindModal}
              onGoogleLogout={handleGoogleLogout}
              onSyncCloudNow={handleSyncCloudNow}
              onRestoreCloudNow={handleRestoreCloudNow}
              onResetAccountCloudSave={handleResetCurrentAccountCloudSave}
              onDeleteAccountPermanently={handleDeleteAccountPermanently}
              onRestorePurchases={handleRestorePurchases}
              onUpgradeVipClick={() => {
                setSettingsModalOpen(false);
                handleOpenRewardAd('store');
              }}
              onOpenAdminPanel={() => {
                setSettingsModalOpen(false);
                setAdminModalOpen(true);
              }}
            />
          </Suspense>
        )}

        {/* 7E. 🗑️ 刪除角色二次確認彈窗（防止誤觸手滑刪除，確認後立即更新墓碑與雲端） */}
        {pendingDeleteChar && (
          <div
            onClick={() => !isDeletingChar && setPendingDeleteChar(null)}
            className="fixed inset-0 z-[135] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[340px] p-5 text-white space-y-4 animate-slide-up"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center overflow-hidden shrink-0">
                  {pendingDeleteChar.avatarDataUrl ? (
                    <img
                      src={pendingDeleteChar.avatarDataUrl}
                      alt={pendingDeleteChar.name}
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    <Trash2 className="w-5 h-5 text-rose-300" />
                  )}
                </div>
                <div className="min-w-0 text-left space-y-0.5">
                  <h3 className="text-sm font-bold text-white truncate m-0">
                    {tr(`確定要刪除「${pendingDeleteChar.name}」嗎？`)}
                  </h3>
                  <p className="text-[11px] text-rose-200/85 m-0 leading-snug">
                    {tr('刪除後將從本機與雲端備份中永久移除，無法復原。')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isDeletingChar}
                  onClick={() => setPendingDeleteChar(null)}
                  className="ui-btn-ghost py-2.5 px-3 text-xs font-semibold disabled:opacity-50"
                >
                  {tr('取消')}
                </button>
                <button
                  type="button"
                  disabled={isDeletingChar}
                  onClick={handleConfirmDeleteCharacter}
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                >
                  {isDeletingChar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isDeletingChar ? tr('刪除中...') : tr('確定刪除')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 8. COMMERCIAL SUMMON UNLOCK MODAL */}
        {summon30sAdModalOpen && (
          <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3.5">
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-h-[92%] overflow-y-auto drawer-scroll p-4 text-center text-white space-y-3"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">
                  {pendingUnlockAction === 'extra_reroll'
                    ? `為 ${draftName || '角色'} 重新生成造型`
                    : `解鎖並召喚 ${draftName || '角色'}`}
                </h3>
                <p className="text-[11px] text-slate-400 m-0">
                  {summonMode === 'direct_original' &&
                  pendingUnlockAction === 'initial_summon'
                    ? tr('原圖直出模式 · 選擇解鎖方式')
                    : tr('含 4 種表情動作與 30 句專屬台詞')}
                </p>
              </div>

              {summonTickets > 0 && (
                <button
                  type="button"
                  disabled={isPrecheckingSummon}
                  onClick={handleUseTicketDirectSummonUnlock}
                  className="ui-btn-primary w-full py-3 px-4 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isPrecheckingSummon && (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  )}
                  <span>
                    {isPrecheckingSummon
                      ? tr('正在檢查連線...')
                      : `🎟️ 使用 1 張召喚券 (剩 ${summonTickets})`}
                  </span>
                </button>
              )}

              {summonTickets === 0 && !cloudAccount.isLoggedIn && (
                <div className="ui-card-highlight p-3 space-y-2 text-left">
                  <div className="text-[11px] font-semibold text-amber-100 leading-snug">
                    {tr('🎁 綁定 Google 免費贈 2 張召喚券 ＋ 雲端備份')}
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenGoogleBindModal}
                    className="ui-btn-gold w-full py-2 px-3 rounded-xl text-xs flex items-center justify-center"
                  >
                    <span>{tr('綁定領 2 張召喚券')}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(purchasingProductSku)}
                onClick={handlePay099DirectSummonUnlock}
                className="ui-btn-gold w-full py-3 px-4 disabled:opacity-60 disabled:cursor-wait text-xs flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5">
                  {purchasingProductSku === 'summon_ticket_1' ? (
                    <>
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                      <span>{tr('連線商店...')}</span>
                    </>
                  ) : (
                    <span>💎 購買單張召喚券 ($0.99)</span>
                  )}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-950/80 text-amber-200 font-bold shrink-0">
                  {storeCopy.instantCheckoutBadge}
                </span>
              </button>

              <div className="space-y-2.5">
                <MascotApologyDialogBox compact />

                {!hasFreeAdRetry && (
                  <div className="ui-card px-3 py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-slate-300">
                        {tr('免費看廣告解鎖進度')}
                      </span>
                      <span
                        className={
                          summonAdWatchedCount >= 1
                            ? 'text-emerald-300 font-bold'
                            : 'text-rose-200 font-bold'
                        }
                      >
                        {summonAdWatchedCount}/{REQUIRED_SUMMON_ADS}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          summonAdWatchedCount >= 1
                            ? 'bg-emerald-400'
                            : 'bg-white/10'
                        }`}
                      />
                      <div
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          summonAdWatchedCount >= REQUIRED_SUMMON_ADS
                            ? 'bg-emerald-400'
                            : 'bg-white/10'
                        }`}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isLoadingAdMobVideo || isPrecheckingSummon}
                  onClick={handleStartSummon60sRewardedAd}
                  className={`w-full py-3 px-4 rounded-2xl hover:brightness-110 disabled:opacity-60 active:scale-[0.98] text-xs font-bold flex items-center justify-center gap-2 transition ${
                    hasFreeAdRetry
                      ? 'bg-emerald-500 text-slate-950'
                      : 'ui-btn-primary'
                  }`}
                >
                  {(isLoadingAdMobVideo || isPrecheckingSummon) && (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  )}
                  <span>
                    {isPrecheckingSummon
                      ? tr('正在檢查連線...')
                      : isLoadingAdMobVideo
                      ? tr('正在載入廣告...')
                      : hasFreeAdRetry
                      ? tr('🔄 免費重試召喚')
                      : summonAdWatchedCount >= 1
                      ? tr('觀看第 2/2 部廣告立即召喚')
                      : tr('觀看 2 部廣告免費召喚')}
                  </span>
                </button>

                {import.meta.env.DEV &&
                  isLocalhostWebmasterDevMode(cloudAccount.email, isAdmin) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSummon30sAdModalOpen(false);
                        setFreeRerollsLeft(
                          pendingUnlockAction !== 'extra_reroll' &&
                            (isAdmin || isVipActiveNow(isVip, vipExpiresAt))
                            ? 1
                            : 0
                        );
                        if (pendingUnlockAction === 'extra_reroll') {
                          executeStage2ConfirmedGeneration({
                            forceRegenerate: true,
                            forceReroll: true,
                          });
                        } else {
                          executeStage2ConfirmedGeneration({
                            forceRegenerate: false,
                            forceReroll: false,
                          });
                        }
                      }}
                      className="ui-btn-ghost w-full py-2 px-3 text-amber-200 text-[11px]"
                    >
                      🧪 站長 Localhost 跳過廣告召喚
                    </button>
                  )}
              </div>

              {!isVip && !isVipActiveNow(isVip, vipExpiresAt) && (
                <button
                  type="button"
                  onClick={() => {
                    setSummon30sAdModalOpen(false);
                    handleOpenRewardAd('store');
                  }}
                  className="ui-btn-ghost w-full py-2 px-3 text-amber-200 text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('升級 VIP ($4.99/月)')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSummon30sAdModalOpen(false);
                  setPendingUnlockAction('initial_summon');
                }}
                className="w-full py-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
              >
                {tr('返回')}
              </button>
            </div>
          </div>
        )}

        {/* 9. 開局 Google 登入引導歡迎彈窗 (Onboarding) */}
        {onboardingAuthModalOpen && !cloudAccount.isLoggedIn && (
          <div
            onClick={() => {
              hasDismissedOnboardingThisSessionRef.current = true;
              setOnboardingAuthModalOpen(false);
            }}
            className="absolute inset-0 z-[72] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal relative w-full max-w-[360px] p-5 text-white space-y-3.5 animate-slide-up"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.09] text-[10px] font-bold text-slate-300 tracking-wider">
                  {t('onboarding.badge')}
                </span>
                <div className="flex items-center gap-1 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] rounded-xl px-2 py-1">
                  <span className="text-xs leading-none">🌐</span>
                  <select
                    value={lang}
                    onChange={(e) =>
                      setLang(e.target.value as typeof lang)
                    }
                    className="bg-transparent text-[11px] font-semibold text-slate-200 focus:outline-none cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.map((item) => (
                      <option
                        key={item.code}
                        value={item.code}
                        className="bg-slate-900 text-white"
                      >
                        {item.flag} {item.nativeName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-18 h-18 rounded-3xl bg-white/[0.05] border border-white/[0.12] flex items-center justify-center overflow-hidden">
                  <img
                    src={MIO_DEFAULT_SPRITES.happy}
                    alt={character.name}
                    className="w-16 h-16 object-contain"
                  />
                </div>

                <div className="pt-0.5 space-y-1">
                  <h3 className="text-[15px] font-bold text-white m-0">
                    {t('onboarding.title')}
                  </h3>
                  <p className="text-[11px] text-slate-400 m-0">
                    {t('onboarding.subtitle')}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-left">
                <div className="ui-card-highlight p-3 space-y-0.5">
                  <div className="text-xs font-bold text-amber-200">
                    {t('onboarding.card1Title')}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug m-0">
                    {t('onboarding.card1Desc')}
                  </p>
                </div>

                <div className="ui-card p-3 space-y-0.5">
                  <div className="text-xs font-bold text-sky-200">
                    {t('onboarding.card2Title')}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug m-0">
                    {t('onboarding.card2Desc')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSigningInOnboarding}
                onClick={async () => {
                  setIsSigningInOnboarding(true);
                  try {
                    await handleOpenGoogleBindModal();
                  } finally {
                    setIsSigningInOnboarding(false);
                  }
                }}
                className="ui-btn-primary w-full py-3 px-4 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSigningInOnboarding ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Google Auth...</span>
                  </>
                ) : (
                  <span>{t('onboarding.googleBtn')}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  hasDismissedOnboardingThisSessionRef.current = true;
                  setOnboardingAuthModalOpen(false);
                }}
                className="w-full py-1.5 text-[11px] font-medium text-slate-400 hover:text-white transition"
              >
                {t('onboarding.guestBtn')}
              </button>
            </div>
          </div>
        )}

        {/* 10. 首次綁定 Google 帳號慶祝提示窗 */}
        {googleBindRewardModalOpen && (
          <div
            onClick={() => setGoogleBindRewardModalOpen(false)}
            className="absolute inset-0 z-[70] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[350px] p-5 text-center text-white space-y-4 animate-slide-up"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center mx-auto text-2xl">
                🎉
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-white m-0">
                  {tr('帳號綁定成功！已獲贈 2 張召喚券')}
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed m-0">
                  <b className="text-emerald-300">{cloudAccount.email || cloudAccount.displayName}</b>
                  <br />
                  {tr(`目前擁有 🎟️ ${summonTickets} 張召喚券`)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setGoogleBindRewardModalOpen(false)}
                className="ui-btn-gold w-full py-2.5 px-4 text-xs"
              >
                {tr('收下獎勵')}
              </button>
            </div>
          </div>
        )}

        {/* 11. 每日簽到彈窗 */}
        {dailyCheckInModalOpen && (
          <div
            onClick={() => setDailyCheckInModalOpen(false)}
            className="absolute inset-0 z-[55] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            {(() => {
              const activeVip = isVipActiveNow(isVip, vipExpiresAt);
              const daysRemainingToMilestone = 10 - (totalCheckInDays % 10);
              const filledStamps =
                totalCheckInDays > 0 &&
                totalCheckInDays % 10 === 0 &&
                hasCheckedInToday
                  ? 10
                  : totalCheckInDays % 10;

              return (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="ui-modal w-full max-w-[360px] p-4 text-white space-y-3 animate-slide-up"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                    <div className="text-left">
                      <div className="text-sm font-bold text-white flex items-center gap-1.5 flex-wrap">
                        <span>{tr(`每日簽到 (${filledStamps}/10)`)}</span>
                        {isBannerBoostActive && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-[10px] font-bold text-amber-200">
                            {bannerCopy.boostTagActive}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {tr(`再簽到 ${daysRemainingToMilestone} 天領 10 日寶箱`)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDailyCheckInModalOpen(false)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 10 格進度圓點 */}
                  <div className="space-y-2 py-1">
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      {Array.from({ length: 10 }, (_, i) => i + 1).map(
                        (stepNum) => {
                          const isStamped = stepNum <= filledStamps;
                          const isTodayTarget =
                            !hasCheckedInToday && stepNum === filledStamps + 1;
                          const isMilestone10 = stepNum === 10;

                          if (isMilestone10) {
                            return (
                              <div
                                key={stepNum}
                                className={`px-2 py-1 rounded-xl border flex items-center gap-1 text-[10px] font-bold transition ${
                                  isStamped
                                    ? 'bg-amber-400/25 border-amber-300/50 text-amber-100'
                                    : isTodayTarget
                                    ? 'bg-amber-400/20 border-amber-300 text-amber-200 animate-pulse'
                                    : 'bg-amber-500/10 border-amber-400/25 text-amber-200'
                                }`}
                              >
                                <span className="text-xs leading-none">🎁</span>
                                <span>{isStamped ? '已領' : '10日'}</span>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={stepNum}
                              className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-bold transition ${
                                isStamped
                                  ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                                  : isTodayTarget
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 animate-pulse'
                                  : 'bg-white/[0.05] border-white/[0.1] text-slate-400'
                              }`}
                            >
                              {isStamped ? '✓' : stepNum}
                            </div>
                          );
                        }
                      )}
                    </div>

                    <div className="ui-card px-3 py-2 space-y-1 text-left text-[10px] text-slate-300 leading-snug">
                      <div>
                        {tr('每日獎勵：')}
                        <span className="text-emerald-300 font-semibold">
                          {isBannerBoostActive
                            ? tr('+10🐟 (VIP +20🐟 · ×2)')
                            : tr('+5🐟 (VIP +10🐟)')}
                        </span>
                      </div>
                      <div>
                        {tr('第 10 天寶箱：')}
                        <span className="text-amber-200 font-semibold">
                          {tr('+50🐟 + 🎟️×1 (VIP +100🐟 + 🎟️×1)')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {checkInCelebrationMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-100 text-[11px] font-semibold leading-snug text-left">
                      {checkInCelebrationMsg}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={hasCheckedInToday}
                    onClick={() => {
                      handleClaimDailyCheckIn();
                    }}
                    className={`w-full py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                      hasCheckedInToday
                        ? 'bg-white/[0.06] border border-white/[0.08] text-emerald-300 cursor-default'
                        : 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950'
                    }`}
                  >
                    <span>
                      {hasCheckedInToday
                        ? tr('✅ 今日已簽到')
                        : isBannerBoostActive
                        ? tr(`領取獎勵 (${activeVip ? '+20🐟 ⚡×2' : '+10🐟 ⚡×2'})`)
                        : tr(`領取獎勵 (${activeVip ? '+10🐟' : '+5🐟'})`)}
                    </span>
                  </button>

                  <div className="flex gap-2">
                    {!activeVip && (
                      <button
                        type="button"
                        onClick={() => {
                          setDailyCheckInModalOpen(false);
                          handleOpenRewardAd('store');
                        }}
                        className="ui-btn-ghost flex-1 py-2 px-3 text-amber-200 text-[11px] flex items-center justify-center gap-1"
                      >
                        <Crown className="w-3.5 h-3.5 shrink-0" />
                        <span>{tr('升級 VIP (每日 +10🐟)')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDailyCheckInModalOpen(false)}
                      className={`ui-btn-ghost ${
                        activeVip ? 'w-full' : 'px-4'
                      } py-2 text-xs text-slate-300`}
                    >
                      {hasCheckedInToday ? tr('開始使用') : tr('稍後')}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* 11B. 右下禮物盒：頂端橫幅簽到 ×2 邀請彈窗 */}
        {bannerInviteModalOpen && (
          <div
            onClick={() => setBannerInviteModalOpen(false)}
            className="absolute inset-0 z-[75] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            {(() => {
              const activeVip = isVipActiveNow(isVip, vipExpiresAt);
              const diffFish = activeVip ? 50 : 10;
              const canClaimRetroNow =
                hasCheckedInToday && lastBannerDoubledDate !== todayStr;

              return (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="ui-modal w-full max-w-[355px] p-5 text-white space-y-3.5 animate-slide-up"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-[10px] font-bold text-amber-200">
                      🎁 ×2
                    </span>
                    <button
                      type="button"
                      onClick={() => setBannerInviteModalOpen(false)}
                      className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-center space-y-1.5">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/25 flex items-center justify-center mx-auto text-2xl">
                      🎁
                    </div>
                    <h3 className="text-sm font-bold text-white m-0">
                      {bannerCopy.modalTitle}
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed m-0">
                      {bannerCopy.modalDesc}
                    </p>
                  </div>

                  {canClaimRetroNow && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-100 text-[11px] font-semibold text-left">
                      {bannerCopy.modalRetroNotice(diffFish)}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleEnableBannerBoost();
                      }}
                      className="ui-btn-gold w-full py-2.5 px-3.5 text-xs"
                    >
                      {bannerCopy.btnAccept}
                    </button>

                    <button
                      type="button"
                      onClick={handleDeclineBannerToday}
                      className="ui-btn-ghost w-full py-2 px-3 text-xs text-slate-300"
                    >
                      {bannerCopy.btnDeclineToday}
                    </button>

                    <button
                      type="button"
                      onClick={handleSnoozeBanner30d}
                      className="w-full py-1 text-[11px] font-medium text-slate-400 hover:text-white transition"
                    >
                      {bannerCopy.btnSnooze30d}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* 11C. 贊助廣告準備中友善提示視窗 */}
        {adBlockedModalOpen && (
          <div
            onClick={() => setAdBlockedModalOpen(false)}
            className="absolute inset-0 z-[85] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[350px] p-5 text-white space-y-3.5 animate-slide-up"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                <span className="text-sm font-bold text-white">
                  ⏳ {tr('廣告準備中')}
                </span>
                <button
                  type="button"
                  onClick={() => setAdBlockedModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="ui-card p-3 text-xs text-slate-300 leading-relaxed text-left">
                {STRICT_AD_BLOCKED_ERROR_MESSAGE}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdBlockedModalOpen(false);
                    setSummon30sAdModalOpen(false);
                    setSettingsModalOpen(true);
                  }}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition"
                >
                  {tr('前往設定')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdBlockedModalOpen(false);
                    setSummon30sAdModalOpen(false);
                    handleOpenRewardAd('store');
                  }}
                  className="ui-btn-gold w-full py-2.5 px-3.5 rounded-xl text-xs"
                >
                  {tr('購買召喚券')}
                </button>
                <button
                  type="button"
                  onClick={() => setAdBlockedModalOpen(false)}
                  className="ui-btn-ghost w-full py-2 px-3 text-xs text-slate-300"
                >
                  {tr('我知道了')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 11D. 親友禮包兌換碼領取成功彈窗 */}
        {redeemCelebrationModal && (
          <div
            onClick={() => setRedeemCelebrationModal(null)}
            className="absolute inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[350px] p-5 text-center text-white space-y-4 animate-slide-up"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center mx-auto text-2xl">
                🎁
              </div>

              <div className="space-y-1.5">
                <div className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-200">
                  {storeCopy.redeemSuccessBadge}
                </div>
                <h3 className="text-sm font-bold text-white leading-relaxed m-0">
                  {redeemCelebrationModal.message}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setRedeemCelebrationModal(null)}
                className="ui-btn-gold w-full py-2.5 px-4 text-xs"
              >
                {storeCopy.redeemSuccessConfirmBtn}
              </button>
            </div>
          </div>
        )}

        {/* 11E. 番茄鐘完成結算獎勵卡 */}
        {studySettlementModal && (
          <div
            onClick={() => {
              setStudySettlementModal(null);
              setCelebrationJumpTrigger((n) => n + 1);
              if (!isStudyFullscreen && !isStudyRunning && ambientMode !== 'off') {
                setAmbientMode('off');
                setAmbientSound('off');
              }
            }}
            className="absolute inset-0 z-[92] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[355px] p-5 text-center text-white space-y-4 animate-slide-up"
            >
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-[10px] font-bold text-amber-200">
                {polishCopy.settlementBadge}
              </div>

              <div className="w-20 h-20 rounded-3xl bg-white/[0.05] border border-white/[0.12] flex items-center justify-center mx-auto overflow-hidden animate-bounce">
                {character.spriteSheet?.happy || character.avatarDataUrl ? (
                  <img
                    src={
                      character.spriteSheet?.happy ||
                      character.avatarDataUrl ||
                      undefined
                    }
                    alt={character.name}
                    className="w-18 h-18 object-contain scale-110"
                  />
                ) : (
                  <span className="text-4xl">🎉</span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-white m-0">
                  {polishCopy.settlementTitle}
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed m-0">
                  {polishCopy.settlementSubtitle(studySettlementModal.mins)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="ui-card py-2.5 px-2 text-amber-200 text-xs font-bold flex items-center justify-center">
                  <span>
                    {polishCopy.settlementFishPill(studySettlementModal.fish)}
                  </span>
                </div>
                <div className="ui-card py-2.5 px-2 text-rose-200 text-xs font-bold flex items-center justify-center">
                  <span>
                    {polishCopy.settlementExpPill(studySettlementModal.exp)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStudySettlementModal(null);
                    setCelebrationJumpTrigger((n) => n + 1);
                    if (
                      !isStudyFullscreen &&
                      !isStudyRunning &&
                      ambientMode !== 'off'
                    ) {
                      setAmbientMode('off');
                      setAmbientSound('off');
                    }
                  }}
                  className="ui-btn-primary w-full py-2.5 px-4 text-xs"
                >
                  {polishCopy.settlementClaimBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudySettlementModal(null);
                    setIsStudyFullscreen(true);
                    handleStartBreakMode();
                  }}
                  className="ui-btn-ghost w-full py-2 px-3 text-emerald-200 text-xs"
                >
                  {polishCopy.settlementBreakBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 11F. 🎉 全螢幕慶祝彩帶粒子特效層（無論在番茄鐘伴讀室或返回主畫面皆能華麗噴發） */}
        {showStudyConfetti && (
          <div className="pointer-events-none fixed inset-0 z-[95] overflow-hidden">
            {Array.from({ length: 56 }).map((_, i) => {
              const left = (i * 17.3) % 99;
              const delay = (i % 9) * 0.14;
              const duration = 2.1 + (i % 6) * 0.32;
              const colors = [
                '#fb7185',
                '#fbbf24',
                '#34d399',
                '#60a5fa',
                '#c084fc',
                '#f472b6',
                '#fcd34d',
                '#2dd4bf',
              ];
              const color = colors[i % colors.length];
              const isCircle = i % 4 === 0;
              return (
                <div
                  key={`global-confetti-${i}`}
                  style={{
                    left: `${left}%`,
                    top: '-8%',
                    backgroundColor: color,
                    animation: `confettiRibbonFall ${duration}s ease-in-out ${delay}s infinite`,
                  }}
                  className={`absolute shadow-sm ${
                    isCircle
                      ? 'w-2.5 h-2.5 rounded-full'
                      : i % 2 === 0
                      ? 'w-2.5 h-4 rounded-xs'
                      : 'w-2 h-5 rounded-xs'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* 12. 🔙 主畫面防誤觸連按兩下退出輕量提示 Toast */}
        {backExitToastVisible && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-[80] flex justify-center px-4 animate-slide-up">
            <div className="ui-glass-pill px-4 py-2 rounded-full text-white text-xs font-semibold flex items-center gap-1.5">
              <span>{t('exit.toast')}</span>
            </div>
          </div>
        )}

        {/* 13 & 14. 💳 高層級 Google Play Billing 狀態 Toast 與失敗診斷彈窗（動態懶載入） */}
        {(billingToastBanner || billingDiagnosticModal) && (
          <Suspense fallback={null}>
            <BillingFeedbackOverlay
              toastBanner={billingToastBanner}
              diagnosticModal={billingDiagnosticModal}
              onDismissToast={() => setBillingToastBanner(null)}
              onCloseDiagnostic={() => setBillingDiagnosticModal(null)}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default App;
