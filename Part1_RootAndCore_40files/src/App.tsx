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
  getCurrentLanguageOption,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  getLocalizedLunaProfile,
  getLocalizedMioProfile,
  getLocalizedMomoProfile,
  getLocalizedFallbackVoicePack,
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
  IapProductSku,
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
import { OboIntruderEventOverlay } from './components/OboIntruderEventOverlay';
import type { PomodoroPresetType } from './components/PomodoroStudyOverlay';
import type { SpriteEditorPoseKey } from './components/SpriteImageEditorModal';
import {
  AD_PREPARING_RETRY_NOTICE,
  IAP_PRODUCTS,
  NativeBillingEnvDiagnostics,
  NativeBillingPurchaseResult,
  OFFLINE_FREE_SUPPLY_NOTICE,
  clearPendingPlayReceipts,
  enqueuePendingPlayReceipt,
  findIapProductBySku,
  finishVerifiedNativePurchase,
  getAdMobInterstitialAdUnitId,
  getAdMobRewardedAdUnitId,
  getSavedFreeAdRetryFlag,
  getSavedSummonRewardedProgress,
  hideBanner,
  isDeviceOnlineForAd,
  isLocalhostWebmasterDevMode,
  isPaidCharacterAuthorizedByServer,
  launchNativeGooglePlayBilling,
  loadPendingPlayReceipts,
  prepareInterstitial,
  prepareRewardVideoAd,
  prepareRewardedInterstitialAd,
  queryNativeGooglePlayProductPrices,
  queryNativeGooglePlayPurchases,
  readNativeBillingEnvDiagnostics,
  removeBanner,
  removePendingPlayReceipt,
  resetSummonRewardedProgress,
  resolveAuthoritativeVipExpiryMs,
  resumeBanner,
  saveFreeAdRetryFlag,
  setRuntimeAdminFlag,
  showBanner,
  showInterstitialWithFallback,
  showRewardVideoAd,
  showRewardedInterstitialAd,
  syncAdMobSsvUserId,
  verifyPlayPurchaseWithServer,
} from './services/backupAndBillingService';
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
  resetDesktopPetToDefaultOnLogout,
  scheduleNativeFocusNotification,
  setActiveDesktopPetSettingsScope,
  syncCharacterToDesktopNative,
  syncFocusModeToDesktopNative,
  syncVipExpiryToDesktopNative,
  toggleFloatingOverlayPet,
  triggerNativeFocusCompleteFeedback,
} from './services/desktopPetService';
import {
  ADMIN_PERMANENT_VIP_EXPIRES_AT,
  CharacterVariantPoolRow,
  SUPER_VVVVVIP_UNLOCK_FLAG,
  buildCharacterProfileFromCloudVariant,
  clearDeletedCharacterIds,
  createCleanInitialBackupPayload,
  deleteUserAccountAndCloudData,
  fetchAllSupabaseCharactersForSuperVip,
  fetchUserProfileWithStatusFromSupabase,
  getVerifiedSupabaseAccount,
  handleSupabaseDeepLinkCallback,
  hasSuperVvvvvipPass,
  isAdminEmail,
  isAdminVipTimestamp,
  loadDeletedCharacterIds,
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
  AiChatEmotionTag,
  AnalyzedCharacterData,
  FREE_CHAT_MEMORY_LIMIT,
  GeminiProxyError,
  VIP_CHAT_MEMORY_LIMIT,
  analyzeCharacterImage,
  chatWithChibi,
  cleanSpriteSheetBorders,
  clearCustomGeminiApiKeyForAccount,
  findCanonicalCharacter,
  generateCharacterVoicePack,
  generateConfirmedChibiStage2,
  generateFourConsistentChibiSprites,
  getConfiguredGeminiApiKey,
  hasCustomGeminiApiKey,
  inferCharacterVoicePackLanguage,
  precheckCanExecuteAiSummon,
  processDirectOriginalImageToSprites,
  setActiveByokAccountScope,
  translateCharacterProfileToLanguage,
  truncateBubbleReply,
} from './services/aiService';
import {
  AD_REWARD_COOLDOWN_SECONDS,
  AuthoritativeQuotaState,
  CHAT_REFILL_FISH_PER_AD,
  ENERGY_ORBS_PER_TICKET,
  FREE_DAILY_CHAT_BASE_LIMIT,
  HUMOROUS_IMAGE_PAUSED_IOU_COPY,
  MAX_DAILY_CHAT_REFILL_ADS,
  MAX_DAILY_ENERGY_ADS,
  PublicRuntimeConfig,
  claimActivityFishServer,
  claimChatFishAdServer,
  claimDailyCheckInServer,
  claimEnergyAdServer,
  claimGoogleBindBonusServer,
  consumeCacheSummonTicketServer,
  fetchAuthoritativeQuotaState,
  fetchPublicRuntimeStatus,
  markRecoveryBroadcastSeen,
  redeemGiftCodeServer,
  shouldShowRecoveryBroadcast,
} from './services/economyService';
import {
  buildChatLimitBannerModel,
  buildEnergyCraftedGuideModel,
  buildGoogleBindGuideModel,
  buildSummonEmptyGuideModel,
  canShowMonetizationGuide,
  markGuideDismissedToday,
  resolveSummonWallAction,
} from './services/monetizationGuideService';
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
  OBO_OWL_AVATAR_URL,
  OBO_OWL_CHARACTER_ID,
  OBO_OWL_DEFAULT_SPRITES,
  OBO_OWL_UNLOCK_SKU,
  OBO_OWL_VOICE_PACK,
  OFFICIAL_ORIGINAL_CHARACTERS,
  adaptVoicePackToUserTitle,
  buildLocalizedDefaultLunaCharacter,
  buildLocalizedDefaultMioCharacter,
  buildLocalizedDefaultMomoCharacter,
  buildLocalizedOboOwlCharacter,
  buildOfficialOriginalCharacters,
  getCachedCharacterVersionsFromPool,
  inferDefaultUserTitle,
  isDefaultOboName,
  isOboOwlCharacter,
  isOfficialOriginalCharacterId,
  isProtectedCharacterId,
  saveCharacterVersionToPool,
} from './services/characterCachePoolService';
import {
  getLocalizedOboIntruderScripts,
  getOboAffectionLevelUpLine,
  getOboAffectionLines,
  getOboLocalizedMeta,
  pickOboAfkScenario,
  pickOboAutonomousMoodReaction,
  pickOboHeadphoneRegretFollowup,
  pickOboPetReaction,
  pickOboPokeWarnReaction,
  pickOboPomodoroReaction,
  pickOboReturnFromAwayReaction,
  pickOboScaleReaction,
  pickOboShakeReaction,
  pickOboSurpriseGiftLine,
  pickOboTapReaction,
  pickOboTeleportReaction,
  pickOboWallpaperReaction,
  shouldTriggerOboIntruderEvent,
} from './services/oboOwlContent';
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
  setActiveAffectionAccountScope,
  syncDailySurpriseGiftCountFromServer,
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
  UNLOCKED_CHARACTERS: 'chibimate_unlocked_chars_v1',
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

function clearLocalUnlockedCharactersCache(uid?: string | null): void {
  try {
    if (uid && uid.trim()) {
      localStorage.removeItem(
        getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, uid)
      );
    }
    localStorage.removeItem(
      getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, 'guest-local')
    );
    localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CHARACTERS);
  } catch {
    // ignore
  }
  clearPendingPlayReceipts();
}

function clearAccountLocalStorage(uid?: string | null): void {
  try {
    clearDeletedCharacterIds(uid);
    clearCustomGeminiApiKeyForAccount(uid);
    const scope = getAccountScope(uid);
    const scopePrefix = getAccountSaveKey(uid);
    localStorage.removeItem(scopePrefix);
    Object.values(STORAGE_KEYS).forEach((baseKey) => {
      // P1-5 FIX: Never remove global CLOUD_ACCOUNT or CLAIMED_GOOGLE_UIDS when clearing a specific account's save!
      if (
        baseKey === STORAGE_KEYS.CLAIMED_GOOGLE_UIDS ||
        baseKey === STORAGE_KEYS.CLOUD_ACCOUNT
      ) {
        return;
      }
      localStorage.removeItem(`${scopePrefix}_${baseKey}`);
      // 僅對非全域系統鍵清理舊版未分帳號殘留，絕不誤刪其他帳號的資料
      if (scope === 'guest') {
        localStorage.removeItem(baseKey);
      }
    });
    Object.values(BANNER_PREF_KEYS).forEach((baseKey) => {
      localStorage.removeItem(`${scopePrefix}_${baseKey}`);
      if (scope === 'guest') {
        localStorage.removeItem(baseKey);
      }
    });
    // 同步清理該帳號的聊天紀錄、雲端鏡像與各項分帳號設定鍵
    const uidForChat = (uid || '').trim() || 'guest';
    const chatPrefixes = Array.from(
      new Set([
        `chibimate_chat_history_${uidForChat}_`,
        `chibimate_chat_history_${scope}_`,
      ])
    );
    const scopedExactKeys = new Set([
      `chibimate_cloud_profile_mirror_${uidForChat}`,
      `chibimate_cloud_profile_mirror_${scope}`,
      `chibimate_daily_surprise_gifts_v1_${scope}`,
      `chibimate_summon_rewarded_progress_v1_${scope}`,
      `chibimate_summon_free_ad_retry_v1_${scope}`,
      `chibimate_obo_intruder_last_at_v1_${scope}`,
      `chibimate_last_time_greeting_v1_${scope}`,
      `chibimate_desktop_pet_settings_v1_${scope}`,
      `chibimate_seen_broadcast_id_v1_${scope}`,
    ]);
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        scopedExactKeys.has(k) ||
        chatPrefixes.some((prefix) => k.startsWith(prefix))
      ) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      localStorage.removeItem(k);
    }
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

function getSavedActiveStudyCharacterId(uid?: string | null): string | null {
  try {
    const scopeUid = uid || 'guest-local';
    const rawEndAt =
      localStorage.getItem(getScopedStorageKey(STORAGE_KEYS.STUDY_END_AT, scopeUid)) ||
      (scopeUid === 'guest-local'
        ? localStorage.getItem(STORAGE_KEYS.STUDY_END_AT)
        : null);
    const rawPaused =
      localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.STUDY_PAUSED_REMAINING, scopeUid)
      ) ||
      (scopeUid === 'guest-local'
        ? localStorage.getItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING)
        : null);
    if (!rawEndAt && !rawPaused) return null;
    const rawMeta =
      localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.STUDY_SESSION_META, scopeUid)
      ) ||
      (scopeUid === 'guest-local'
        ? localStorage.getItem(STORAGE_KEYS.STUDY_SESSION_META)
        : null);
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
  if (shouldMigrateMio && !getSavedActiveStudyCharacterId(uid)) {
    return { activeId: mioFallback.id, initialChar: mioFallback };
  }
  const studyCharId = getSavedActiveStudyCharacterId(uid);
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

  if (
    item.id === OBO_OWL_CHARACTER_ID ||
    item.unlockSku === OBO_OWL_UNLOCK_SKU ||
    isDefaultOboName(item.name)
  ) {
    // 3. 自動修復並依當前語言同步付費限定角色「歐波鷹 (Obo Owl)」與 12 表情 Live2D 圖檔！
    const localizedObo = buildLocalizedOboOwlCharacter(getCurrentLanguage());
    const rawSavedTitle =
      typeof item.userTitle === 'string' ? item.userTitle.trim() : undefined;
    const savedOboTitle =
      rawSavedTitle === ''
        ? ''
        : !rawSavedTitle || isDefaultUserTitle(rawSavedTitle)
        ? localizedObo.defaultUserTitle || '老友'
        : rawSavedTitle;
    const savedCustomName =
      item.name && !isDefaultOboName(item.name)
        ? item.name.trim()
        : localizedObo.name;
    return {
      ...localizedObo,
      id: OBO_OWL_CHARACTER_ID,
      name: savedCustomName,
      affectionExp: normalizedExp,
      affectionLevel: normalizedLevel,
      customDailyLines: item.customDailyLines || '',
      userTitle: savedOboTitle,
      defaultUserTitle: localizedObo.defaultUserTitle,
      isPaidCharacter: true,
      unlockSku: OBO_OWL_UNLOCK_SKU,
      hasLive2DRig: true,
      avatarDataUrl: OBO_OWL_AVATAR_URL,
      spriteSheet: { ...OBO_OWL_DEFAULT_SPRITES },
      originalImage: OBO_OWL_DEFAULT_SPRITES.idle,
      originalSpriteSheet: { ...OBO_OWL_DEFAULT_SPRITES },
      originalThumbUrl: OBO_OWL_AVATAR_URL,
      undoStack: [],
      voicePack: adaptVoicePackToUserTitle(
        localizedObo.voicePack || OBO_OWL_VOICE_PACK,
        savedOboTitle,
        localizedObo.defaultUserTitle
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
  customLinesRaw?: string,
  lang: LanguageCode = getCurrentLanguage()
): VoicePack {
  const safeName =
    charName.trim() ||
    (lang === 'zh-TW' || lang === 'zh-CN'
      ? tr('我的專屬夥伴', lang)
      : 'My Partner');
  const rawTitle = (userTitle ?? '').trim();
  const safeTitle = rawTitle || (lang === 'zh-TW' ? '你' : lang === 'zh-CN' ? '你' : 'you');
  const parsedCustom = (customLinesRaw || '')
    .split(/[\r\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const activeDailyPool =
    parsedCustom.length >= 3
      ? parsedCustom
      : parsedCustom.length === 2
      ? [...parsedCustom, parsedCustom[0]]
      : parsedCustom.length === 1
      ? [parsedCustom[0], parsedCustom[0], parsedCustom[0]]
      : null;

  // P1-15 FIX: Non-Chinese locales use localized fallback voice pack instead of hardcoded zh-TW strings
  if (lang !== 'zh-TW' && lang !== 'zh-CN') {
    const localizedBase = getLocalizedFallbackVoicePack(lang, safeName, rawTitle);
    return {
      ...localizedBase,
      idle: activeDailyPool || localizedBase.idle,
      pet: activeDailyPool || localizedBase.pet,
      poke: activeDailyPool || localizedBase.poke,
    };
  }

  const localizeZh = (line: string) => (lang === 'zh-CN' ? tr(line, 'zh-CN') : line);

  const defaultGenericLines = [
    '今天也要一起加油喔✨',
    '點我幹嘛呀～嘿嘿！',
    '休息一下喝口水吧！',
    rawTitle
      ? `${rawTitle}～我會在桌面上乖乖陪著你喔✨`
      : '我會在桌面上乖乖陪著你喔✨',
    `看到${safeTitle}認真的模樣，${safeName}也覺得超有精神！`,
  ].map(localizeZh);

  const effectivePool = activeDailyPool || defaultGenericLines;

  return {
    idle: effectivePool,
    pet:
      parsedCustom.length > 0
        ? effectivePool
        : [
            '點我幹嘛呀～嘿嘿！',
            '今天也要一起加油喔✨',
            '休息一下喝口水吧！',
            `嘿嘿～被${safeTitle}摸頭好開心喔💕`,
            `有${safeTitle}在身邊真好✨`,
          ].map(localizeZh),
    poke:
      parsedCustom.length > 0
        ? effectivePool
        : [
            '點我幹嘛呀～嘿嘿！',
            '休息一下喝口水吧！',
            '今天也要一起加油喔✨',
            `呀！${safeTitle}再戳我就要變Q彈麻糬囉～`,
            `${safeTitle}是不是想找我聊天呀？✨`,
          ].map(localizeZh),
    drag: [
      '哇～飛起來啦！要帶我去哪裡呀？✨',
      '嘿咻嘿咻～換個新位置看風景！',
      `${safeTitle}慢一點嘛，頭有點暈暈的～`,
    ].map(localizeZh),
    drop: [
      '安全著陸！這個位置視野超棒呢✨',
      '嘿嘿，穩穩落地囉！',
      '從這裡可以清楚看到你喔！',
    ].map(localizeZh),
    studyTap: [
      `欸～現在還在番茄鐘專注時間喔！先別摸我，等響鈴再陪${safeTitle}玩✨`,
      `${safeTitle}專心專心！我就在這裡乖乖陪你讀書喔📖`,
    ].map(localizeZh),
    studyDrag: [
      `哇啊～番茄鐘還在倒數耶！${safeTitle}快放我下來繼續專心啦！`,
      `頭好暈喔～先把這段專注目標完成嘛！`,
    ].map(localizeZh),
    studyIdle: [
      '今天也要一起加油喔✨',
      `看著${safeTitle}專注的樣子真好看，繼續保持喔！`,
    ].map(localizeZh),
    studyComplete: [
      `太棒了！${safeTitle}成功完成專注目標囉，休息一下喝口水吧！🎉`,
    ].map(localizeZh),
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
  const cloudSyncRetryTimerRef = useRef<number | null>(null);
  const cloudSyncRetryCountRef = useRef<number>(0);
  const hasPendingCloudSyncRef = useRef<boolean>(false);
  // 雲端水合世代計數器：每當 handleVerifiedSession 完成雲端還原時遞增，防止落後的 async IndexedDB 讀取覆寫雲端剛還原的角色！
  const cloudHydrationEpochRef = useRef<number>(0);
  // ⏳ IndexedDB 水合保護鎖：在 async loadCollectionFromIdb / loadCustomWallpapersFromIdb 完成前，嚴禁覆寫 activeCharacterId 或覆蓋 IndexedDB！
  const isIdbCollectionHydratedRef = useRef<boolean>(false);
  const isIdbWallpapersHydratedRef = useRef<boolean>(false);

  // 1. Dried Fish (🐟 小魚乾) Commercial Stamina State (Default display cache: 20, synced with server)
  const [fishCount, setFishCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(
        getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, initialAccountUid)
      );
      return saved !== null ? Math.max(0, parseInt(saved, 10)) : 20;
    } catch {
      return 20;
    }
  });

  // 🛡️ 後端權威經濟狀態快取（能量球、每日廣告次數、聊天每日配額、全域生圖暫停與恢復廣播）
  const [adEnergyCount, setAdEnergyCount] = useState<number>(0);
  const [dailyAdWatchCount, setDailyAdWatchCount] = useState<number>(0);
  const [energyAdCooldownSec, setEnergyAdCooldownSec] = useState<number>(0);
  const [dailyChatCount, setDailyChatCount] = useState<number>(0);
  const [dailyChatEffectiveLimit, setDailyChatEffectiveLimit] = useState<number>(
    FREE_DAILY_CHAT_BASE_LIMIT
  );
  const [dailyChatAdWatchCount, setDailyChatAdWatchCount] = useState<number>(0);
  const [chatAdCooldownSec, setChatAdCooldownSec] = useState<number>(0);
  const [enableGoogleBindBonus, setEnableGoogleBindBonus] =
    useState<boolean>(true);
  const [isImageGenPaused, setIsImageGenPaused] = useState<boolean>(false);
  const [imageGenPausedIouModalOpen, setImageGenPausedIouModalOpen] =
    useState<boolean>(false);
  const [recoveryBroadcastModal, setRecoveryBroadcastModal] = useState<{
    broadcastId: string;
    message: string;
  } | null>(null);
  const [chatLimitBanner, setChatLimitBanner] = useState<{
    reason: 'daily_limit' | 'insufficient_fish';
  } | null>(null);
  const [isWatchingEnergyAd, setIsWatchingEnergyAd] = useState<boolean>(false);
  const [isWatchingChatAd, setIsWatchingChatAd] = useState<boolean>(false);

  // 指引規格四觸發點狀態：
  // 1) summon30sAdModalOpen：券 = 0 底部彈窗（免費路先講、付費路後講）
  // 2) googleBindGuideModalOpen：生圖額度 = 0 且未綁 Google（先跳綁定送 1 次，不先跳課金）
  // 3) chatLimitBanner：聊天框上方非阻斷提示條
  // 4) energyCraftCelebrationModalOpen：集滿 6 顆能量合成 1 張召喚券慶祝彈窗
  const [summon30sAdModalOpen, setSummon30sAdModalOpen] = useState(false);
  const [googleBindGuideModalOpen, setGoogleBindGuideModalOpen] =
    useState(false);
  const [energyCraftCelebrationModalOpen, setEnergyCraftCelebrationModalOpen] =
    useState(false);
  const [pendingUnlockAction, setPendingUnlockAction] = useState<
    'initial_summon' | 'extra_reroll'
  >('initial_summon');

  // 🌐 切換語言時提醒並透過通道 D（插頁式獎勵廣告 5354046379）翻譯自訂角色預設台詞
  const [charLangTranslatePrompt, setCharLangTranslatePrompt] = useState<{
    characterId: string;
    characterName: string;
    sourceLang: LanguageCode;
    targetLang: LanguageCode;
    freeRetryAfterAd?: boolean;
  } | null>(null);
  const [isTranslatingCharLang, setIsTranslatingCharLang] =
    useState<boolean>(false);
  const [charLangTranslateError, setCharLangTranslateError] = useState<
    string | null
  >(null);
  const charLangTranslateMutexRef = useRef<boolean>(false);

  // 💎 Commercial IAP Store & VIP & Cloud Backup States
  const [commercialModalOpen, setCommercialModalOpen] = useState(false);
  const [nativeProductPrices, setNativeProductPrices] = useState<
    Record<string, string>
  >({});
  useEffect(() => {
    if (!commercialModalOpen && Object.keys(nativeProductPrices).length > 0) {
      return;
    }
    if (Object.keys(nativeProductPrices).length > 0) return;
    let cancelled = false;
    void queryNativeGooglePlayProductPrices().then((prices) => {
      if (!cancelled && prices && Object.keys(prices).length > 0) {
        setNativeProductPrices(prices);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [commercialModalOpen, nativeProductPrices]);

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

  // 每日首次開啟自動簽到彈窗：訪客不自動彈無法簽到的視窗 (P2-7)，已登入用戶嚴格依 UTC 換日判斷 (P0-8)
  const [dailyCheckInModalOpen, setDailyCheckInModalOpen] = useState<boolean>(
    () => {
      if (!initialAccountUid || initialAccountUid === 'guest-local') {
        return false;
      }
      try {
        const savedUtcDate =
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.LAST_CHECK_IN_UTC_DATE,
              initialAccountUid
            )
          ) || '';
        const currentUtcDay = getTrustedUtcDateKey();
        if (savedUtcDate) {
          return savedUtcDate !== currentUtcDay;
        }
        const savedDate =
          localStorage.getItem(
            getScopedStorageKey(
              STORAGE_KEYS.LAST_CHECK_IN_DATE,
              initialAccountUid
            )
          ) || '';
        return savedDate !== getLocalDateKey();
      } catch {
        return false;
      }
    }
  );
  const [checkInCelebrationMsg, setCheckInCelebrationMsg] = useState<
    string | null
  >(null);
  const [hasCheckInBannerBoostToday, setHasCheckInBannerBoostToday] =
    useState<boolean>(false);
  const [hasServerSuperVvvvvip, setHasServerSuperVvvvvip] =
    useState<boolean>(false);

  // 🎁 主頁頂部自選橫幅廣告 (BannerAd) ＋ 每日簽到小魚乾 ×2 應援加成狀態 & 禮包兌換碼慶祝視窗
  const bannerCopy = getLocalizedBannerBoostCopy(lang);
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  const [redeemCelebrationModal, setRedeemCelebrationModal] = useState<{
    message: string;
    openCloudRosterCta?: boolean;
  } | null>(null);
  const [bannerEnabled, setBannerEnabled] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.ENABLED, initialAccountUid)
        ) === 'true'
      );
    } catch {
      return false;
    }
  });
  const [topBannerEnabledAt, setTopBannerEnabledAt] = useState<number>(() => {
    try {
      const saved = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.ENABLED_AT, initialAccountUid)
        )
      );
      if (Number.isFinite(saved) && saved > 0) return saved;
      const savedUntil = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.BOOST_UNTIL, initialAccountUid)
        )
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
      const saved = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.BOOST_UNTIL, initialAccountUid)
        )
      );
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [bannerElapsedMs, setBannerElapsedMs] = useState<number>(() => {
    try {
      const saved = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.ELAPSED_MS, initialAccountUid)
        )
      );
      return Number.isFinite(saved) && saved >= 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [bannerStartBootMs, setBannerStartBootMs] = useState<number>(() => {
    try {
      const saved = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.START_BOOT_MS, initialAccountUid)
        )
      );
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [bannerServerUnlockAt, setBannerServerUnlockAt] = useState<number>(
    () => {
      try {
        const saved = Number(
          localStorage.getItem(
            getScopedStorageKey(
              BANNER_PREF_KEYS.SERVER_UNLOCK_AT,
              initialAccountUid
            )
          )
        );
        return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
      } catch {
        return 0;
      }
    }
  );
  const [bannerDismissedDate, setBannerDismissedDate] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.DISMISSED_DATE, initialAccountUid)
        ) || ''
      );
    } catch {
      return '';
    }
  });
  const [bannerPromptSnoozeUntil, setBannerPromptSnoozeUntil] =
    useState<number>(() => {
      try {
        const saved = Number(
          localStorage.getItem(
            getScopedStorageKey(BANNER_PREF_KEYS.SNOOZE_UNTIL, initialAccountUid)
          )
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
  // P1-7 FIX: Combine trusted wall-clock lock, server unlock timestamp, and monotonic elapsed ms so clock tampering + restart cannot break 24h lock!
  const bannerLockRemainingMs = (() => {
    if (isAdmin || !isTopBannerEnabled) return 0;
    const wallRem =
      effectiveBannerEnabledAt > 0
        ? Math.max(0, effectiveBannerEnabledAt + BANNER_LOCK_24H_MS - bannerNowTick)
        : 0;
    const serverRem =
      bannerServerUnlockAt > 0
        ? Math.max(0, bannerServerUnlockAt - bannerNowTick)
        : 0;
    const monoRem =
      effectiveBannerEnabledAt > 0 && bannerStartBootMs > 0
        ? Math.max(0, BANNER_LOCK_24H_MS - bannerElapsedMs)
        : 0;
    return Math.max(wallRem, serverRem, wallRem > 0 ? monoRem : 0);
  })();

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
  const summonPrecheckMutexRef = useRef<boolean>(false);
  const dailyCheckInMutexRef = useRef<boolean>(false);
  const redeemCodeMutexRef = useRef<boolean>(false);
  const purchaseMutexRef = useRef<boolean>(false);
  const chatSendMutexRef = useRef<boolean>(false);
  const energyAdMutexRef = useRef<boolean>(false);
  const chatFishAdMutexRef = useRef<boolean>(false);

  const dailyChatCountRef = useRef<number>(dailyChatCount);
  const dailyChatEffectiveLimitRef = useRef<number>(dailyChatEffectiveLimit);
  const dailyChatAdWatchCountRef = useRef<number>(dailyChatAdWatchCount);
  const isImageGenPausedRef = useRef<boolean>(isImageGenPaused);
  const authSessionGenerationRef = useRef<number>(0);
  const pendingSwitchUnlockRef = useRef<boolean>(false);
  const quotaLastUtcDateRef = useRef<string>(getTrustedUtcDateKey());
  const rehydrateSessionRef = useRef<((forceReload?: boolean) => Promise<void>) | null>(
    null
  );
  const visionEpochRef = useRef<number>(0);

  // Keep per-account scopes in sync for BYOK key, affection surprise counter & desktop settings
  useEffect(() => {
    setActiveByokAccountScope(cloudAccount.uid);
    setActiveAffectionAccountScope(cloudAccount.uid);
    setActiveDesktopPetSettingsScope(cloudAccount.uid);
    // P1-4 FIX: Release account-switch guard only AFTER React commits the new cloudAccount.uid
    if (pendingSwitchUnlockRef.current) {
      pendingSwitchUnlockRef.current = false;
      isSwitchingAccountRef.current = false;
    }
  }, [cloudAccount.uid]);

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
  useEffect(() => {
    dailyChatCountRef.current = dailyChatCount;
  }, [dailyChatCount]);
  useEffect(() => {
    dailyChatEffectiveLimitRef.current = dailyChatEffectiveLimit;
  }, [dailyChatEffectiveLimit]);
  useEffect(() => {
    dailyChatAdWatchCountRef.current = dailyChatAdWatchCount;
  }, [dailyChatAdWatchCount]);
  useEffect(() => {
    isImageGenPausedRef.current = isImageGenPaused;
  }, [isImageGenPaused]);

  // ⏱️ 廣告獎勵 30 秒前端冷卻倒數計時器（與後端 30 秒冷卻雙重防護）
  useEffect(() => {
    if (energyAdCooldownSec <= 0 && chatAdCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setEnergyAdCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
      setChatAdCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [energyAdCooldownSec > 0, chatAdCooldownSec > 0]);

  const applyRuntimeConfig = useCallback((cfg?: PublicRuntimeConfig | null) => {
    if (!cfg) return;
    if (typeof cfg.enableGoogleBindBonus === 'boolean') {
      setEnableGoogleBindBonus(cfg.enableGoogleBindBonus);
    }
    if (typeof cfg.isImageGenPaused === 'boolean') {
      setIsImageGenPaused(cfg.isImageGenPaused);
      isImageGenPausedRef.current = cfg.isImageGenPaused;
    }
    const bId = (cfg.broadcastId || '').trim();
    const bMsg = (cfg.broadcastMessage || '').trim();
    if (bId && bMsg && shouldShowRecoveryBroadcast(bId, activeAccountUidRef.current)) {
      markRecoveryBroadcastSeen(bId, activeAccountUidRef.current);
      setRecoveryBroadcastModal({ broadcastId: bId, message: bMsg });
    }
  }, []);

  const isDevPreviewOboMode = Boolean(
    import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      !window.DesktopPetNative &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1') &&
      new URLSearchParams(window.location.search).get('devPreviewObo') === '1'
  );

  const [unlockedCharacters, setUnlockedCharacters] = useState<string[]>(() => {
    const out = new Set<string>();
    try {
      // 僅對已登入非訪客帳號先讀回同帳號快取避免閃爍；啟動與登入後一律以後端 user_quota_state.unlocked_characters 權威覆蓋！
      if (initialAccountUid && initialAccountUid !== 'guest-local') {
        const raw = localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, initialAccountUid)
        );
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const s of parsed) {
              if (typeof s === 'string' && s.trim().length > 0) out.add(s.trim());
            }
          }
        }
      }
      if (isDevPreviewOboMode) {
        out.add(OBO_OWL_CHARACTER_ID);
      }
    } catch {
      // ignore
    }
    return Array.from(out);
  });
  const unlockedCharactersRef = useRef<string[]>(unlockedCharacters);
  unlockedCharactersRef.current = unlockedCharacters;

  const pruneUnauthorizedPaidCharacters = useCallback(
    (authorizedIds: string[], uid?: string | null) => {
      const isLoggedInUid = Boolean(uid && uid.trim() && uid !== 'guest-local');
      const oboAuthorized =
        isDevPreviewOboMode ||
        isPaidCharacterAuthorizedByServer(
          OBO_OWL_CHARACTER_ID,
          authorizedIds,
          isLoggedInUid
        );
      if (oboAuthorized) return;

      const currentCol = collectionRef.current;
      if (!currentCol.some((c) => c.id === OBO_OWL_CHARACTER_ID)) return;

      const pruned = currentCol.filter((c) => c.id !== OBO_OWL_CHARACTER_ID);
      const safeList =
        pruned.length > 0
          ? pruned
          : buildOfficialOriginalCharacters(getCurrentLanguage());
      collectionRef.current = safeList;
      setCollection(safeList);
      if (uid) {
        saveCollectionToIdb(safeList, uid).catch(() => {});
      }
      if (
        desiredActiveCharacterIdRef.current === OBO_OWL_CHARACTER_ID ||
        characterRef.current?.id === OBO_OWL_CHARACTER_ID
      ) {
        const fallbackChar = safeList[0];
        if (fallbackChar) {
          desiredActiveCharacterIdRef.current = fallbackChar.id;
          setActiveCharacterId(fallbackChar.id);
          setCharacter(fallbackChar);
          setDesktopCharNameDraft(fallbackChar.name);
          setNicknameInput(getEffectiveUserTitle(fallbackChar));
          setDesktopCustomLinesDraft(fallbackChar.customDailyLines || '');
          syncCharacterToDesktopNative(fallbackChar).catch(() => {});
        }
      }
    },
    [isDevPreviewOboMode]
  );

  // 🔒 權威覆蓋解鎖清單：一律以登入帳號的後端 user_quota_state.unlocked_characters 為準（含空陣列 []！）
  const replaceAuthoritativeUnlockedCharacters = useCallback(
    (serverUnlockedIds: string[], uid?: string | null) => {
      const targetScopeUid = uid || activeAccountUidRef.current || 'guest-local';
      // P0-12 FIX: Ignore late async responses from a previous account or while switching accounts
      if (
        isSwitchingAccountRef.current ||
        (uid && activeAccountUidRef.current !== uid)
      ) {
        return;
      }
      const cleanSet = new Set<string>();
      for (const s of serverUnlockedIds) {
        const clean = String(s || '').trim();
        if (clean.length > 0) cleanSet.add(clean);
      }
      if (isDevPreviewOboMode) {
        cleanSet.add(OBO_OWL_CHARACTER_ID);
      }
      const nextList = Array.from(cleanSet);
      unlockedCharactersRef.current = nextList;
      setUnlockedCharacters(nextList);

      try {
        if (targetScopeUid && targetScopeUid !== 'guest-local' && nextList.length > 0) {
          safeLocalStorageSetItem(
            getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, targetScopeUid),
            JSON.stringify(nextList)
          );
        } else {
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, targetScopeUid)
          );
        }
        localStorage.removeItem(
          getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, 'guest-local')
        );
        localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CHARACTERS);
      } catch {
        // ignore
      }
      pruneUnauthorizedPaidCharacters(nextList, targetScopeUid);
    },
    [isDevPreviewOboMode, pruneUnauthorizedPaidCharacters]
  );

  const mergeUnlockedCharacterIds = useCallback(
    (incomingIds: string[], uid?: string | null) => {
      const targetScopeUid = uid || activeAccountUidRef.current || 'guest-local';
      if (
        isSwitchingAccountRef.current ||
        (uid && activeAccountUidRef.current !== uid)
      ) {
        return;
      }
      const cleanIncoming = incomingIds
        .map((s) => String(s || '').trim())
        .filter((s) => s.length > 0);
      if (cleanIncoming.length === 0) return;
      const merged = Array.from(
        new Set([...unlockedCharactersRef.current, ...cleanIncoming])
      );
      unlockedCharactersRef.current = merged;
      setUnlockedCharacters(merged);
      if (merged.includes(SUPER_VVVVVIP_UNLOCK_FLAG)) {
        setHasServerSuperVvvvvip(true);
      }
      if (targetScopeUid && targetScopeUid !== 'guest-local') {
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.UNLOCKED_CHARACTERS, targetScopeUid),
          JSON.stringify(merged)
        );
      }
    },
    []
  );

  const applyAuthoritativeQuotaState = useCallback(
    (state?: AuthoritativeQuotaState | null, targetUid?: string) => {
      if (!state || !state.ok) return;
      const uid =
        targetUid || state.userId || activeAccountUidRef.current || 'guest-local';
      // P0-12 FIX: Drop stale async quota responses belonging to a previous account or during account switch
      if (
        !uid ||
        uid === 'guest-local' ||
        isSwitchingAccountRef.current ||
        activeAccountUidRef.current !== uid
      ) {
        return;
      }
      const nextTickets = Math.max(0, Math.floor(Number(state.summonTickets) || 0));
      const nextFish = Math.max(0, Math.floor(Number(state.fishCount) || 0));
      const nextVipExp =
        typeof state.vipExpiresAt === 'number' && Number.isFinite(state.vipExpiresAt)
          ? state.vipExpiresAt
          : null;
      const isWebmasterNow = isAdminEmail(cloudAccountRef.current.email);
      const nextVip =
        isWebmasterNow || (Boolean(state.isVip) && isVipActiveNow(true, nextVipExp));

      summonTicketsRef.current = nextTickets;
      setSummonTickets(nextTickets);
      fishCountRef.current = nextFish;
      setFishCount(nextFish);
      setIsVip(nextVip);
      setVipExpiresAt(isWebmasterNow ? ADMIN_PERMANENT_VIP_EXPIRES_AT : nextVipExp);
      syncVipExpiryToDesktopNative(
        nextVip ? (isWebmasterNow ? ADMIN_PERMANENT_VIP_EXPIRES_AT : nextVipExp) : 0,
        isWebmasterNow
      );
      if (typeof state.lastVipMonthlyGrantMonth === 'string') {
        setLastVipMonthlyGrantMonth(state.lastVipMonthlyGrantMonth);
      }
      setAdEnergyCount(Math.max(0, Math.floor(Number(state.adEnergyCount) || 0)));
      setDailyAdWatchCount(
        Math.max(0, Math.floor(Number(state.dailyAdWatchCount) || 0))
      );
      if (typeof state.energyAdCooldownRemainingSec === 'number') {
        setEnergyAdCooldownSec(
          Math.max(0, Math.ceil(state.energyAdCooldownRemainingSec))
        );
      }
      const nextDailyChat = Math.max(
        0,
        Math.floor(Number(state.dailyChatCount) || 0)
      );
      const nextChatLimit = Math.max(
        1,
        Math.floor(
          Number(state.dailyChatEffectiveLimit) || FREE_DAILY_CHAT_BASE_LIMIT
        )
      );
      const nextChatAdCount = Math.max(
        0,
        Math.floor(Number(state.dailyChatAdWatchCount) || 0)
      );
      dailyChatCountRef.current = nextDailyChat;
      setDailyChatCount(nextDailyChat);
      dailyChatEffectiveLimitRef.current = nextChatLimit;
      setDailyChatEffectiveLimit(nextChatLimit);
      dailyChatAdWatchCountRef.current = nextChatAdCount;
      setDailyChatAdWatchCount(nextChatAdCount);
      if (typeof state.chatAdCooldownRemainingSec === 'number') {
        setChatAdCooldownSec(
          Math.max(0, Math.ceil(state.chatAdCooldownRemainingSec))
        );
      }
      if (typeof state.hasClaimedGoogleBindReward === 'boolean') {
        setHasClaimedGoogleBindReward(state.hasClaimedGoogleBindReward);
      }
      if (typeof state.totalCheckInDays === 'number') {
        setTotalCheckInDays(Math.max(0, Math.floor(state.totalCheckInDays)));
      }
      if (typeof state.hasCheckInBannerBoostToday === 'boolean') {
        setHasCheckInBannerBoostToday(state.hasCheckInBannerBoostToday);
      }
      if (typeof state.dailySurpriseGiftCount === 'number') {
        syncDailySurpriseGiftCountFromServer(state.dailySurpriseGiftCount, uid);
      }
      if (typeof state.vipFreeRerollCredits === 'number') {
        setFreeRerollsLeft(
          isWebmasterNow
            ? 999
            : nextVip
            ? Math.max(0, Math.floor(state.vipFreeRerollCredits))
            : 0
        );
      }
      const serverUtcDate =
        (state.serverDateUtc || '').trim() || getTrustedUtcDateKey();
      quotaLastUtcDateRef.current = serverUtcDate;

      // P0-8 FIX: Authoritative server UTC check-in state! Clear local lastCheckInDate when server says NOT checked in today (fixes 16h UTC+8 lockout!)
      if (state.hasCheckedInToday === true) {
        const checkedUtc = (state.lastCheckInDate || '').trim() || serverUtcDate;
        lastCheckInUtcDateRef.current = checkedUtc;
        setLastCheckInUtcDate(checkedUtc);
        const todayLocal = getLocalDateKey();
        lastCheckInDateRef.current = todayLocal;
        setLastCheckInDate(todayLocal);
      } else {
        const prevUtc = (state.lastCheckInDate || '').trim();
        lastCheckInUtcDateRef.current = prevUtc;
        setLastCheckInUtcDate(prevUtc);
        lastCheckInDateRef.current = '';
        setLastCheckInDate('');
      }

      if (uid && uid !== 'guest-local') {
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.SUMMON_TICKETS, uid),
          String(nextTickets)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, uid),
          String(nextFish)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.IS_VIP, uid),
          nextVip ? 'true' : 'false'
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.VIP_EXPIRES_AT, uid),
          nextVipExp ? String(nextVipExp) : ''
        );
      }

      if (Array.isArray(state.unlockedCharacters)) {
        const serverHasSuperVvip =
          Boolean(state.hasSuperVvvvvip) ||
          state.unlockedCharacters.includes(SUPER_VVVVVIP_UNLOCK_FLAG);
        setHasServerSuperVvvvvip(serverHasSuperVvip);
        replaceAuthoritativeUnlockedCharacters(state.unlockedCharacters, uid);
      } else if (typeof state.hasSuperVvvvvip === 'boolean') {
        setHasServerSuperVvvvvip(state.hasSuperVvvvvip);
      }

      // P1-12 FIX: Flush any cold-start Pomodoro fish queued before verified session finished hydrating
      if (pendingStartupPomodoroFishRef.current.length > 0) {
        const queuedRewards = pendingStartupPomodoroFishRef.current.splice(0);
        for (const item of queuedRewards) {
          claimActivityFishServer(item.kind, item.amount)
            .then((res) => {
              if (res.state && activeAccountUidRef.current === uid && !isSwitchingAccountRef.current) {
                const updatedFish = Math.max(0, Math.floor(Number(res.state.fishCount) || 0));
                fishCountRef.current = updatedFish;
                setFishCount(updatedFish);
              }
            })
            .catch(() => {});
        }
      }

      if (state.runtimeConfig) {
        applyRuntimeConfig(state.runtimeConfig);
      }
    },
    [applyRuntimeConfig, replaceAuthoritativeUnlockedCharacters]
  );

  // 📡 App 啟動即同步全域營運開關、生圖暫停狀態與一次性「刷卡復活恢復廣播」（未登入也可收到）
  useEffect(() => {
    let cancelled = false;
    fetchPublicRuntimeStatus()
      .then((cfg) => {
        if (!cancelled && cfg) {
          applyRuntimeConfig(cfg);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [applyRuntimeConfig]);

  // 🐟 合法互動小魚乾獎勵（散步禮物 / 好感升級 / 番茄鐘達成）：登入時同步入帳至後端 user_quota_state；若達每日上限或失敗則依伺服器權威 state 回滾杜絕幽靈小魚乾 (P0-8)
  const creditActivityFish = useCallback(
    (kind: 'surprise_gift' | 'level_up' | 'pomodoro', amount: number) => {
      const safeAmt = Math.max(0, Math.floor(amount));
      if (safeAmt <= 0) return;
      const nextFish = fishCountRef.current + safeAmt;
      fishCountRef.current = nextFish;
      setFishCount(nextFish);
      const uid = activeAccountUidRef.current;
      if (uid && uid !== 'guest-local') {
        claimActivityFishServer(kind, safeAmt)
          .then((res) => {
            if (activeAccountUidRef.current !== uid || isSwitchingAccountRef.current) {
              return;
            }
            if (res.state) {
              applyAuthoritativeQuotaState(res.state, uid);
            } else if (!res.ok) {
              const rolledBack = Math.max(0, fishCountRef.current - safeAmt);
              fishCountRef.current = rolledBack;
              setFishCount(rolledBack);
            }
          })
          .catch(() => {
            if (activeAccountUidRef.current !== uid || isSwitchingAccountRef.current) {
              return;
            }
            const rolledBack = Math.max(0, fishCountRef.current - safeAmt);
            fishCountRef.current = rolledBack;
            setFishCount(rolledBack);
          });
      }
    },
    [applyAuthoritativeQuotaState]
  );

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
  const characterRef = useRef<CharacterProfile>(activeCharacter);
  characterRef.current = activeCharacter;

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
        character.affectionExp !== activeCharacter.affectionExp ||
        character.spriteSheet !== activeCharacter.spriteSheet ||
        character.voicePack !== activeCharacter.voicePack ||
        character.voicePackLang !== activeCharacter.voicePackLang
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
          c.userTitle === undefined || c.userTitle === null || isDefaultUserTitle(c.userTitle)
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
          c.userTitle === undefined || c.userTitle === null || isDefaultUserTitle(c.userTitle)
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
          c.userTitle === undefined || c.userTitle === null || isDefaultUserTitle(c.userTitle)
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
      if (c.id === OBO_OWL_CHARACTER_ID && isDefaultOboName(c.name)) {
        const oboLocalized = buildLocalizedOboOwlCharacter(lang);
        const nextUserTitle =
          c.userTitle === undefined || c.userTitle === null || isDefaultUserTitle(c.userTitle)
            ? oboLocalized.defaultUserTitle || '老友'
            : c.userTitle;
        const adaptedPack = adaptVoicePackToUserTitle(
          oboLocalized.voicePack || OBO_OWL_VOICE_PACK,
          nextUserTitle,
          oboLocalized.defaultUserTitle
        );
        return {
          ...c,
          name: oboLocalized.name,
          sourceWork: oboLocalized.sourceWork,
          personalityTag: oboLocalized.personalityTag,
          customPersonality: oboLocalized.customPersonality,
          userTitle: nextUserTitle,
          defaultUserTitle: oboLocalized.defaultUserTitle,
          appearanceFeaturesZh: oboLocalized.appearanceFeaturesZh,
          isPaidCharacter: true,
          unlockSku: OBO_OWL_UNLOCK_SKU,
          hasLive2DRig: true,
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
  // 🎬 通道 A 專屬：AI 魔法轉生觀看獎勵廣告門檻（與通道 B/D 100% 隔離）
  const [, setSummonAdWatchedCount] = useState<number>(() =>
    getSavedSummonRewardedProgress()
  );
  // 🎬 看完獎勵廣告後若雲端生圖失敗的持久化保護標記（免重看廣告直接免費重試，直到該次召喚成功為止）
  const [, setHasFreeAdRetry] = useState<boolean>(() =>
    getSavedFreeAdRetryFlag()
  );
  const [magicWandModeOpen, setMagicWandModeOpen] = useState<boolean>(false);
  const triggerImmediateCollectionSyncRef = useRef<
    ((nextCol: CharacterProfile[], nextActiveChar: CharacterProfile) => void) | null
  >(null);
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
      const verLabel = env?.versionName
        ? `v${env.versionName} / code ${env.versionCode}`
        : 'Android Release';
      hints.push(
        `請確認已在 Play Console 上架並啟用「${res.productId}」，且此版本 (${verLabel}) 已發布到內部測試或封閉測試軌道。`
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
  const [forcedExpressionSeq, setForcedExpressionSeq] = useState<number>(0);
  const [teleportTrigger, setTeleportTrigger] = useState<number>(0);
  const lastOboInteractionTimeRef = useRef<number>(Date.now());
  const oboAfkStageRef = useRef<number>(0);
  const oboHeadphoneRegretTimerRef = useRef<number | null>(null);
  const oboLastHiddenAtRef = useRef<number>(0);
  const oboPrevWallpaperIdRef = useRef<string | null>(null);
  const oboScaleZoneRef = useRef<'tiny' | 'normal' | 'giant'>('normal');
  const consecutiveOboPetRef = useRef<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });

  // 🦉 歐波鷹「桌面奧客強行推銷禮包」小事件狀態（把原角色擠走 → 用貓咪咖啡廳方式 3 擊打飛上天 或 跳轉商城 $2.99 買斷）
  const [oboIntruderEventOpen, setOboIntruderEventOpen] =
    useState<boolean>(false);
  const [storeFocusSku, setStoreFocusSku] = useState<IapProductSku | null>(null);
  const oboIntruderTriggeredThisSessionRef = useRef<boolean>(false);

  // 🔒 歐波鷹解鎖狀態嚴格以登入帳號的後端權威 `unlockedCharacters` 為唯一準則，絕不看本地收藏櫃或跨帳號殘留快取！
  const hasUnlockedOboOwl = Boolean(
    isDevPreviewOboMode ||
      isPaidCharacterAuthorizedByServer(
        OBO_OWL_CHARACTER_ID,
        unlockedCharacters,
        cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local'
      )
  );

  // 👑 超級 VVVVVIP（P0-15 FIX：必須經本次 Session 後端權威驗證 hasServerSuperVvvvvip 或站長身分，絕不盲信本機快取！）
  const isSuperVvvvvip = Boolean(
    isAdmin ||
      (cloudAccount.isLoggedIn &&
        cloudAccount.uid !== 'guest-local' &&
        hasServerSuperVvvvvip &&
        hasSuperVvvvvipPass(unlockedCharacters, false))
  );
  const [superVipCloudPool, setSuperVipCloudPool] = useState<
    CharacterVariantPoolRow[]
  >([]);
  const [superVipPoolLoading, setSuperVipPoolLoading] =
    useState<boolean>(false);
  const [superVipPoolError, setSuperVipPoolError] = useState<string | null>(
    null
  );
  const [superVipSearchQuery, setSuperVipSearchQuery] = useState<string>('');
  const [superVipVariantIdxMap, setSuperVipVariantIdxMap] = useState<
    Record<string, number>
  >({});

  const refreshSuperVipCloudPool = useCallback(async () => {
    setSuperVipPoolLoading(true);
    setSuperVipPoolError(null);
    try {
      const res = await fetchAllSupabaseCharactersForSuperVip();
      if (res.error) {
        setSuperVipPoolError(res.error);
      } else {
        setSuperVipCloudPool(res.items);
      }
    } finally {
      setSuperVipPoolLoading(false);
    }
  }, []);

  // 當超級 VVVVVIP 打開「收藏櫃」時自動撈取最新 Supabase 雲端全角色庫
  useEffect(() => {
    if (!isSuperVvvvvip || activeDrawer !== 'collection') return;
    if (superVipCloudPool.length === 0 && !superVipPoolLoading) {
      void refreshSuperVipCloudPool();
    }
  }, [
    isSuperVvvvvip,
    activeDrawer,
    superVipCloudPool.length,
    superVipPoolLoading,
    refreshSuperVipCloudPool,
  ]);

  // 當帳號已通過後端權威解鎖付費限定角色（paid-obo-owl 或超級 VVVVVIP）時，自動確保歐波鷹存在於收藏清單；
  // 未登入或已登入但未獲後端授權時，嚴格從收藏清單移除未授權的歐波鷹，絕不反向寫入 unlockedCharacters！
  useEffect(() => {
    if (hasUnlockedOboOwl) {
      setCollection((prev) => {
        if (prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)) return prev;
        const oboChar = buildLocalizedOboOwlCharacter(getCurrentLanguage());
        return [...prev, oboChar];
      });
      return;
    }
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      pruneUnauthorizedPaidCharacters([], 'guest-local');
    } else if (
      isCloudProfileHydratedRef.current &&
      hydratedAccountUidRef.current === cloudAccount.uid &&
      !isSwitchingAccountRef.current
    ) {
      pruneUnauthorizedPaidCharacters(unlockedCharacters, cloudAccount.uid);
    }
  }, [
    hasUnlockedOboOwl,
    unlockedCharacters,
    cloudAccount.isLoggedIn,
    cloudAccount.uid,
    pruneUnauthorizedPaidCharacters,
  ]);

  // 切換到歐波鷹時重置冷落計時；切換離開時清理待執行的二段耳機彩蛋計時器
  useEffect(() => {
    if (oboHeadphoneRegretTimerRef.current !== null) {
      window.clearTimeout(oboHeadphoneRegretTimerRef.current);
      oboHeadphoneRegretTimerRef.current = null;
    }
    if (isOboOwlCharacter(character)) {
      lastOboInteractionTimeRef.current = Date.now();
      oboAfkStageRef.current = 0;
    }
  }, [character.id]);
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

  // P2-5 FIX: Track which chatKey is currently loaded in chatHistory so switching character/account never writes the old history into the new key!
  const loadedChatKeyRef = useRef<string>(
    `chibimate_chat_history_${cloudAccount.uid || 'guest'}_${character.id || 'oc-mio'}`
  );

  // 切換角色或帳號時，載入該角色專屬的最近 24 句對話歷史（確保免費玩家中途升級 VIP 也能立即銜接前 20 句記憶！）
  useEffect(() => {
    const key = `chibimate_chat_history_${cloudAccount.uid || 'guest'}_${character.id || 'oc-mio'}`;
    loadedChatKeyRef.current = key;
    try {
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
    if (loadedChatKeyRef.current !== key) return;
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
  const pendingStartupPomodoroFishRef = useRef<
    Array<{ kind: 'pomodoro' | 'level_up'; amount: number }>
  >([]);

  // M3: 當對應帳號 (`cloudAccount.uid`) 啟動或切換時，從該帳號專屬的 IndexedDB 載入完整收藏角色與自訂桌布（並過濾已刪除角色墓碑）
  useEffect(() => {
    let cancelled = false;
    const scopeUid = cloudAccount.uid;
    // P1-1 FIX: If cloud hydration ALREADY finished for this exact account, keep IDB flags TRUE so saves/native sync never deadlock!
    if (scopeUid !== 'guest-local' && hydratedAccountUidRef.current === scopeUid) {
      isIdbCollectionHydratedRef.current = true;
      isIdbWallpapersHydratedRef.current = true;
      return;
    }
    const startEpoch = cloudHydrationEpochRef.current;
    isIdbCollectionHydratedRef.current = false;
    isIdbWallpapersHydratedRef.current = false;

    loadCollectionFromIdb(scopeUid)
      .then((idbCol) => {
        if (
          cancelled ||
          isSwitchingAccountRef.current ||
          activeAccountUidRef.current !== scopeUid ||
          cloudHydrationEpochRef.current !== startEpoch ||
          (scopeUid !== 'guest-local' && hydratedAccountUidRef.current === scopeUid)
        ) {
          if (
            !cancelled &&
            activeAccountUidRef.current === scopeUid &&
            scopeUid !== 'guest-local' &&
            hydratedAccountUidRef.current === scopeUid
          ) {
            isIdbCollectionHydratedRef.current = true;
          }
          return;
        }
        const deletedSet = new Set(loadDeletedCharacterIds(scopeUid));
        if (Array.isArray(idbCol) && idbCol.length > 0) {
          let sanitizedCol = sanitizeCharacterCollectionList(
            idbCol.filter(
              (c) =>
                c &&
                (isProtectedCharacterId(c.id) || !deletedSet.has(c.id))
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
          const studyCharId = getSavedActiveStudyCharacterId(scopeUid);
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
          activeAccountUidRef.current !== scopeUid ||
          cloudHydrationEpochRef.current !== startEpoch ||
          (scopeUid !== 'guest-local' && hydratedAccountUidRef.current === scopeUid)
        ) {
          if (
            !cancelled &&
            activeAccountUidRef.current === scopeUid &&
            scopeUid !== 'guest-local' &&
            hydratedAccountUidRef.current === scopeUid
          ) {
            isIdbWallpapersHydratedRef.current = true;
          }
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

  // H3 + 嚴格鎖定 2099/12/31 站長 VIP 權限 + P1-10 FIX：排程到期計時器，過期即停止 VIP 懸浮寵與同步原生狀態
  useEffect(() => {
    const isWebmaster =
      cloudAccount.isLoggedIn && isAdminEmail(cloudAccount.email);
    if (!isWebmaster && isAdminVipTimestamp(vipExpiresAt)) {
      setIsVip(false);
      setVipExpiresAt(null);
      setLastVipMonthlyGrantMonth('');
      syncVipExpiryToDesktopNative(0, false);
      toggleFloatingOverlayPet(
        false,
        character,
        loadDesktopPetSettings()
      ).catch(() => {});
      return;
    }
    if (isWebmaster) {
      syncVipExpiryToDesktopNative(ADMIN_PERMANENT_VIP_EXPIRES_AT, true);
      return;
    }
    if (!isVip) {
      syncVipExpiryToDesktopNative(0, false);
      return;
    }
    if (!isVipActiveNow(isVip, vipExpiresAt)) {
      setIsVip(false);
      syncVipExpiryToDesktopNative(0, false);
      toggleFloatingOverlayPet(
        false,
        character,
        loadDesktopPetSettings()
      ).catch(() => {});
      return;
    }
    const expMs =
      typeof vipExpiresAt === 'number'
        ? vipExpiresAt
        : vipExpiresAt
        ? new Date(vipExpiresAt).getTime()
        : 0;
    syncVipExpiryToDesktopNative(expMs, false);
    if (Number.isFinite(expMs) && expMs > 0) {
      const remainingMs = Math.max(1000, expMs - getTrustedNowMs());
      const timer = window.setTimeout(() => {
        if (!isVipActiveNow(true, expMs)) {
          setIsVip(false);
          syncVipExpiryToDesktopNative(0, false);
          toggleFloatingOverlayPet(
            false,
            characterRef.current,
            loadDesktopPetSettings()
          ).catch(() => {});
        }
      }, Math.min(remainingMs + 1000, 2147483000));
      return () => window.clearTimeout(timer);
    }
  }, [isVip, vipExpiresAt, character, cloudAccount.isLoggedIn, cloudAccount.email]);

  // 👑 Mochi VIP 月卡首月／續訂召喚券入帳由後端 `grant_verified_play_purchase` 權威核發，前端嚴禁自動憑本地時間或快取印票！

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

  const handleOpenRewardAd = (_tab?: string) => {
    setCommercialModalOpen(true);
  };

  // Display overhead text bubble (durationMs = 0 keeps the bubble visible while waiting for AI response)
  const showBubble = useCallback(
    (
      text: string,
      expression?: ChibiExpression,
      isAiGenerated: boolean = false,
      durationMs: number = 5500,
      isThinking: boolean = false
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
        isThinking,
        timestamp: Date.now(),
      });
      if (expression) {
        setForcedExpression(expression);
        setForcedExpressionSeq((s) => s + 1);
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
        if (isOboOwlCharacter(character)) {
          showBubble(
            activeTitle
              ? `🎁 喂 ${activeTitle}，本鷹剛才在屋頂散步順腳踢到一個驚喜禮物盒，免費給你算你賺到，快點開！`
              : `🎁 喂，本鷹剛才在屋頂散步順腳踢到一個驚喜禮物盒，免費給你算你賺到，快點開！`,
            'PEACE',
            false,
            6500
          );
        } else {
          showBubble(
            activeTitle
              ? `🎁 ${activeTitle}快看！我剛剛在桌面上散步時撿到一個閃亮亮的驚喜禮物盒耶，快點開領取吧✨`
              : `🎁 快看！我剛剛在桌面上散步時撿到一個閃亮亮的驚喜禮物盒耶，快點開領取吧✨`,
            'HAPPY',
            false,
            6500
          );
        }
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

    const updatedChar: CharacterProfile = {
      ...character,
      affectionExp: nextExp,
      affectionLevel: nextInfo.level,
    };
    setCharacter(updatedChar);
    setCollection((prev) =>
      prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
    );
    if (didLevelUp) {
      creditActivityFish('surprise_gift', giftFish);
      creditActivityFish('level_up', LEVEL_UP_BONUS_FISH);
    } else {
      creditActivityFish('surprise_gift', giftFish);
    }

    if (didLevelUp) {
      showFloatingRewardToast(
        `🎉 好感度提升至 ${nextInfo.fullLabel}！`,
        `🎁 散步禮物 +${giftFish} 🐟 ＆ 升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟`,
        true,
        6000
      );
      showBubble(
        isOboOwlCharacter(character)
          ? getOboAffectionLevelUpLine(nextInfo.level, nextInfo.title, activeUserTitle)
          : getAffectionLevelUpDialogueLine(
              nextInfo.level,
              nextInfo.title,
              character.name,
              activeUserTitle
            ),
        isOboOwlCharacter(character) ? 'SHY' : 'HAPPY',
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
        isOboOwlCharacter(character)
          ? pickOboSurpriseGiftLine(true)
          : pickSurpriseGiftDialogueLine(character.name, activeUserTitle, true),
        isOboOwlCharacter(character) ? 'PEACE' : 'HAPPY',
        false,
        6000
      );
    }
  }, [character, showBubble, showFloatingRewardToast]);

  // Map AI emotion tag (4 standard + 13 extended Live2D expressions) to ChibiExpression
  const mapAiEmotionToExpression = (
    emotion: AiChatEmotionTag
  ): ChibiExpression => {
    if (emotion === 'happy') return 'HAPPY';
    if (emotion === 'angry') return 'ANGRY';
    if (emotion === 'panic') return 'PANIC';
    if (emotion === 'dizzy') return 'DIZZY';
    if (emotion === 'smug') return 'SMUG';
    if (emotion === 'confused') return 'CONFUSED';
    if (emotion === 'sad') return 'SAD';
    if (emotion === 'shy') return 'SHY';
    if (emotion === 'sleepy') return 'SLEEPY';
    if (emotion === 'peace') return 'PEACE';
    if (emotion === 'music') return 'MUSIC';
    if (emotion === 'speechless') return 'SPEECHLESS';
    if (emotion === 'dismissive') return 'DISMISSIVE';
    if (emotion === 'grumpy') return 'GRUMPY';
    if (emotion === 'sigh') return 'SIGH';
    if (emotion === 'sweat') return 'SWEAT';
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
          : eventType === 'POKE_WARN' || eventType === 'POKE_SPEECHLESS'
          ? 500
          : eventType === 'OBO_AUTONOMOUS_MOOD'
          ? 6000
          : eventType === 'TELEPORT_MOVE'
          ? 1200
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
      const isPassiveOboEvent =
        eventType === 'TELEPORT_MOVE' || eventType === 'OBO_AUTONOMOUS_MOOD';
      if (isOboOwlCharacter(character) && !isPassiveOboEvent) {
        lastOboInteractionTimeRef.current = now;
        oboAfkStageRef.current = 0;
        if (oboHeadphoneRegretTimerRef.current !== null) {
          window.clearTimeout(oboHeadphoneRegretTimerRef.current);
          oboHeadphoneRegretTimerRef.current = null;
        }
      }

      const activeUserTitle = getEffectiveUserTitle(character);
      const addr = activeUserTitle || '你';

      // 🦉 歐波鷹自主生活循環（免點擊自動切換聽歌、嘆氣、無言、打盹或低調彩蛋自言自語）
      if (eventType === 'OBO_AUTONOMOUS_MOOD') {
        if (
          isOboOwlCharacter(character) &&
          activeDrawer === null &&
          !commercialModalOpen &&
          !settingsModalOpen &&
          !desktopPetModalOpen &&
          !isChatInputFocused
        ) {
          const autoMood = pickOboAutonomousMoodReaction({
            wallpaperSceneKey:
              currentWallpaper.type === 'custom'
                ? 'custom'
                : currentWallpaper.sceneKey,
            fishCount: fishCountRef.current,
          });
          if (autoMood.triggersTeleport) {
            setTeleportTrigger((n) => n + 1);
          }
          if (autoMood.text) {
            showBubble(autoMood.text, autoMood.expression, false, 5400);
          } else {
            // 安靜自然換表情，不跳氣泡打擾
            setForcedExpression(autoMood.expression);
            setForcedExpressionSeq((n) => n + 1);
          }
        }
        return;
      }

      // ⚡ 歐波鷹神出鬼沒「瞬移」事件（不認真飛，常直接瞬移！）
      if (eventType === 'TELEPORT_MOVE') {
        if (isOboOwlCharacter(character)) {
          const tp = pickOboTeleportReaction();
          showBubble(tp.text, tp.expression, false, 4800);
        }
        return;
      }

      // 😠 歐波鷹第 3 下連戳警告（日常生氣叉腰瞪人 GRUMPY）
      if (eventType === 'POKE_WARN') {
        if (isOboOwlCharacter(character)) {
          const warn = pickOboPokeWarnReaction('grumpy');
          showBubble(warn.text, warn.expression, false, 4000);
          return;
        }
      }

      // 🙄 歐波鷹第 4 下連戳警告（極致無言翻白眼 SPEECHLESS）
      if (eventType === 'POKE_SPEECHLESS') {
        if (isOboOwlCharacter(character)) {
          const warn = pickOboPokeWarnReaction('speechless');
          showBubble(warn.text, warn.expression, false, 4200);
          return;
        }
      }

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
        const dropExpr: ChibiExpression =
          isOboOwlCharacter(character) && line.includes('我難過')
            ? 'SAD'
            : 'DIZZY';
        showBubble(line, dropExpr, false, 5500);
        return;
      }

      if (eventType === 'POKE_SPAM') {
        const pokePool =
          Array.isArray(character.voicePack?.poke) &&
          character.voicePack!.poke.length > 0
            ? character.voicePack!.poke
            : currentStarterPack.poke;
        const line = pickNonRepeatingLine(pokePool, 'poke_spam');
        showBubble(line, 'ANGRY', false, 3400);

        // 🎧 彩蛋 #2：歐波鷹摔完耳機 3.2 秒後自動接續「心痛 OvOy 絕版耳機買不到新的」二段彩蛋！
        if (isOboOwlCharacter(character)) {
          if (oboHeadphoneRegretTimerRef.current !== null) {
            window.clearTimeout(oboHeadphoneRegretTimerRef.current);
          }
          oboHeadphoneRegretTimerRef.current = window.setTimeout(() => {
            oboHeadphoneRegretTimerRef.current = null;
            const regret = pickOboHeadphoneRegretFollowup();
            showBubble(regret.text, regret.expression, false, 5200);
          }, 3200);
        }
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
            creditActivityFish('level_up', LEVEL_UP_BONUS_FISH);
            showFloatingRewardToast(
              `🎉 好感度提升至 ${nextAffection.fullLabel}！`,
              `🎁 獲得升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟 小魚乾 ＆ 解鎖親密台詞✨`,
              true,
              5800
            );
            showBubble(
              isOboOwlCharacter(character)
                ? getOboAffectionLevelUpLine(
                    nextAffection.level,
                    nextAffection.title,
                    activeUserTitle
                  )
                : getAffectionLevelUpDialogueLine(
                    nextAffection.level,
                    nextAffection.title,
                    character.name,
                    activeUserTitle
                  ),
              isOboOwlCharacter(character) ? 'SHY' : 'HAPPY',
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
            creditActivityFish('surprise_gift', giftFish);

            showFloatingRewardToast(
              `🎁 驚喜送禮！獲得 🐟 小魚乾 x${giftFish}`,
              `❤️ 好感 +${AFFECTION_EXP_PER_PET} EXP · 今日送禮 ${nextUsed}/${MAX_DAILY_SURPRISE_GIFTS}`,
              false,
              4500
            );
            showBubble(
              isOboOwlCharacter(character)
                ? pickOboSurpriseGiftLine(false)
                : pickSurpriseGiftDialogueLine(
                    character.name,
                    activeUserTitle,
                    false
                  ),
              isOboOwlCharacter(character) ? 'PEACE' : 'HAPPY',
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

        const unlockedIntimateLines = isOboOwlCharacter(character)
          ? getOboAffectionLines(activeLevel, activeUserTitle)
          : getUnlockedAffectionLines(
              activeLevel,
              character.name,
              activeUserTitle
            );

        if (eventType === 'PETTING_LOVE') {
          if (isOboOwlCharacter(character)) {
            const petRec = consecutiveOboPetRef.current;
            const nextPetCount =
              now - petRec.lastAt < 9000 ? petRec.count + 1 : 1;
            consecutiveOboPetRef.current = { count: nextPetCount, lastAt: now };
            if (activeLevel >= 3 && Math.random() < 0.32) {
              const affLine = pickNonRepeatingLine(
                unlockedIntimateLines,
                'obo_pet_affection'
              );
              showBubble(affLine, 'SHY', false, 5200);
            } else {
              const petReaction = pickOboPetReaction(nextPetCount);
              showBubble(petReaction.text, petReaction.expression, false, 5200);
            }
            return;
          }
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

        if (isOboOwlCharacter(character)) {
          if (
            character.customDailyLines &&
            character.customDailyLines.trim() &&
            Math.random() < 0.45
          ) {
            const customArr = character.customDailyLines
              .split(/[\r\n,，]+/)
              .map((s) => s.trim())
              .filter(Boolean);
            if (customArr.length > 0) {
              const customLine = pickNonRepeatingLine(
                customArr,
                'obo_custom_tap'
              );
              showBubble(customLine, 'PEACE', false, 4800);
              return;
            }
          }
          if (activeLevel >= 2 && Math.random() < 0.22) {
            const affLine = pickNonRepeatingLine(
              unlockedIntimateLines,
              'obo_tap_affection'
            );
            showBubble(affLine, 'SHY', false, 5000);
            return;
          }
          const oboTap = pickOboTapReaction({
            userTitle: activeUserTitle,
            fishCount: fishCountRef.current,
            ambientMode: isStudyFullscreen ? ambientMode : 'off',
            wallpaperSceneKey:
              currentWallpaper.type === 'custom'
                ? 'custom'
                : currentWallpaper.sceneKey,
          });
          if (oboTap.triggersTeleport) {
            setTeleportTrigger((n) => n + 1);
          }
          showBubble(oboTap.text, oboTap.expression, false, 5200);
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
      isStudyFullscreen,
      ambientMode,
      activeDrawer,
      commercialModalOpen,
      settingsModalOpen,
      desktopPetModalOpen,
      isChatInputFocused,
      currentWallpaper,
      showBubble,
      showFloatingRewardToast,
    ]
  );

  // 🦉 歐波鷹日常自然融入 Hook A：切換桌布自動觸發場景彩蛋（粉櫻茶屋=貓咪咖啡廳PTSD/千本櫻、電競房=OvOy耳機共鳴、星空=屋頂吹風）
  useEffect(() => {
    const wpId = currentWallpaper?.id || '';
    if (oboPrevWallpaperIdRef.current === null) {
      oboPrevWallpaperIdRef.current = wpId;
      return;
    }
    if (oboPrevWallpaperIdRef.current === wpId) return;
    oboPrevWallpaperIdRef.current = wpId;
    if (!isOboOwlCharacter(character) || isStudyFullscreen) return;
    const wpReact = pickOboWallpaperReaction(currentWallpaper);
    lastOboInteractionTimeRef.current = Date.now();
    oboAfkStageRef.current = 0;
    showBubble(wpReact.text, wpReact.expression, false, 5800);
  }, [currentWallpaper, character, isStudyFullscreen, showBubble]);

  // 🦉 歐波鷹日常自然融入 Hook B：調整體型大小（調超大得意 / 縮超小無言吐槽）
  useEffect(() => {
    if (!isOboOwlCharacter(character) || isStudyFullscreen) return;
    const nextZone: 'tiny' | 'normal' | 'giant' =
      chibiScale >= 2.15 ? 'giant' : chibiScale <= 0.8 ? 'tiny' : 'normal';
    if (nextZone === oboScaleZoneRef.current) return;
    const timer = window.setTimeout(() => {
      oboScaleZoneRef.current = nextZone;
      const scaleReact = pickOboScaleReaction(chibiScale);
      if (scaleReact) {
        lastOboInteractionTimeRef.current = Date.now();
        oboAfkStageRef.current = 0;
        showBubble(scaleReact.text, scaleReact.expression, false, 5200);
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [chibiScale, character, isStudyFullscreen, showBubble]);

  // 🦉 歐波鷹日常自然融入 Hook C：切出 App / 分頁後再回來觸發回歸彩蛋（已讀不回 / 以為跟 OvOy 一樣倒了）
  useEffect(() => {
    const onOboVisibilityChange = () => {
      if (document.hidden) {
        oboLastHiddenAtRef.current = Date.now();
        return;
      }
      if (
        !isOboOwlCharacter(character) ||
        isStudyFullscreen ||
        !oboLastHiddenAtRef.current
      ) {
        return;
      }
      const awayMs = Date.now() - oboLastHiddenAtRef.current;
      oboLastHiddenAtRef.current = 0;
      const retReact = pickOboReturnFromAwayReaction(awayMs);
      if (retReact) {
        lastOboInteractionTimeRef.current = Date.now();
        oboAfkStageRef.current = 0;
        showBubble(retReact.text, retReact.expression, false, 5600);
      }
    };
    document.addEventListener('visibilitychange', onOboVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onOboVisibilityChange);
    };
  }, [character, isStudyFullscreen, showBubble]);

  // 🦉 歐波鷹桌面奧客強行推銷事件控制：觸發把原本角色擠走 / 跳去課金買斷 / 貓咪咖啡廳方式轟飛上天
  const handleTriggerOboIntruderEvent = useCallback(() => {
    setActiveDrawer(null);
    setShowScalePopover(false);
    setCommercialModalOpen(false);
    setOboIntruderEventOpen(true);
    oboIntruderTriggeredThisSessionRef.current = true;
    // P1-22 FIX: Persist 3-day cooldown immediately upon trigger (scoped per account) so dismissing/force-closing app cannot immediately re-trigger!
    try {
      localStorage.setItem(
        `chibimate_obo_intruder_last_at_v1_${getAccountScope(activeAccountUidRef.current)}`,
        String(Date.now())
      );
    } catch {
      // ignore storage failures
    }
    showBubble(
      getLocalizedOboIntruderScripts(getCurrentLanguage()).originalCharProtest(
        character.name
      ),
      'PANIC',
      false,
      7800
    );
  }, [character.name, showBubble]);

  const handleJumpToOboStorePurchase = useCallback(() => {
    setOboIntruderEventOpen(false);
    try {
      localStorage.setItem(
        `chibimate_obo_intruder_last_at_v1_${getAccountScope(activeAccountUidRef.current)}`,
        String(Date.now())
      );
    } catch {
      // ignore storage failures
    }
    setActiveDrawer(null);
    setShowScalePopover(false);
    setStoreFocusSku(OBO_OWL_UNLOCK_SKU);
    setCommercialModalOpen(true);
  }, []);

  const handleOboIntruderBlastedAway = useCallback(() => {
    setOboIntruderEventOpen(false);
    try {
      localStorage.setItem(
        `chibimate_obo_intruder_last_at_v1_${getAccountScope(activeAccountUidRef.current)}`,
        String(Date.now())
      );
    } catch {
      // ignore storage failures
    }
    showBubble(
      getLocalizedOboIntruderScripts(getCurrentLanguage()).originalCharVictory(
        character.name
      ),
      'HAPPY',
      false,
      5800
    );
  }, [character.name, showBubble]);

  // 未擁有歐波鷹的玩家在桌面停留一段時間後，自動觸發「歐波鷹奧客強行推銷禮包」小事件（3 天冷卻、每次會話最多 1 次，且避開所有彈窗與番茄鐘）
  useEffect(() => {
    if (
      oboIntruderEventOpen ||
      oboIntruderTriggeredThisSessionRef.current ||
      isStudyFullscreen ||
      isStudyRunning ||
      activeDrawer !== null ||
      reincarnationStep !== 0 ||
      summon30sAdModalOpen ||
      googleBindGuideModalOpen ||
      energyCraftCelebrationModalOpen ||
      magicWandModeOpen ||
      dailyCheckInModalOpen ||
      googleBindRewardModalOpen ||
      Boolean(charLangTranslatePrompt) ||
      Boolean(studySettlementModal) ||
      Boolean(redeemCelebrationModal) ||
      Boolean(chatLimitBanner) ||
      isImageGenPaused ||
      imageGenPausedIouModalOpen ||
      Boolean(recoveryBroadcastModal) ||
      Boolean(billingDiagnosticModal) ||
      Boolean(pendingDeleteChar) ||
      commercialModalOpen ||
      settingsModalOpen ||
      desktopPetModalOpen ||
      adminModalOpen ||
      onboardingAuthModalOpen ||
      isChatSending ||
      isChatInputFocused ||
      isOboOwlCharacter(character)
    ) {
      return;
    }

    const isDevIntruderPreview =
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('devIntruderObo') === '1';

    let lastTriggeredAtMs = 0;
    try {
      const scopedKey = `chibimate_obo_intruder_last_at_v1_${getAccountScope(activeAccountUidRef.current)}`;
      lastTriggeredAtMs =
        Number(localStorage.getItem(scopedKey)) ||
        Number(localStorage.getItem('chibimate_obo_intruder_last_at_v1')) ||
        0;
    } catch {
      lastTriggeredAtMs = 0;
    }

    const allowed =
      isDevIntruderPreview ||
      shouldTriggerOboIntruderEvent({
        hasUnlockedObo: hasUnlockedOboOwl,
        isAdmin,
        lastTriggeredAtMs,
      });
    if (!allowed) return;

    const delayMs = isDevIntruderPreview ? 1800 : 15000;
    const timer = window.setTimeout(() => {
      handleTriggerOboIntruderEvent();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    oboIntruderEventOpen,
    hasUnlockedOboOwl,
    isAdmin,
    isStudyFullscreen,
    activeDrawer,
    commercialModalOpen,
    settingsModalOpen,
    desktopPetModalOpen,
    adminModalOpen,
    onboardingAuthModalOpen,
    isChatSending,
    isChatInputFocused,
    character,
    handleTriggerOboIntruderEvent,
  ]);

  // 🦉 歐波鷹專屬「被晾在一旁（AFK 冷落三階段）」自動演戲小劇場（28s 疑惑 → 68s 倒地我難過 → 115s 戴耳機聽費玉清配千本櫻 / 屋頂打盹）
  useEffect(() => {
    if (
      !isOboOwlCharacter(character) ||
      isStudyFullscreen ||
      activeDrawer !== null ||
      commercialModalOpen ||
      settingsModalOpen ||
      desktopPetModalOpen ||
      isChatSending ||
      isChatInputFocused
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      const idleSec = (Date.now() - lastOboInteractionTimeRef.current) / 1000;
      if (idleSec >= 115 && oboAfkStageRef.current < 3) {
        oboAfkStageRef.current = 3;
        const s3 = pickOboAfkScenario(3);
        showBubble(s3.text, s3.expression, false, 6500);
      } else if (idleSec >= 68 && oboAfkStageRef.current < 2) {
        oboAfkStageRef.current = 2;
        const s2 = pickOboAfkScenario(2);
        showBubble(s2.text, s2.expression, false, 6200);
      } else if (idleSec >= 28 && oboAfkStageRef.current < 1) {
        oboAfkStageRef.current = 1;
        const s1 = pickOboAfkScenario(1);
        showBubble(s1.text, s1.expression, false, 5800);
      }
    }, 4500);

    return () => window.clearInterval(timer);
  }, [
    character,
    isStudyFullscreen,
    activeDrawer,
    commercialModalOpen,
    settingsModalOpen,
    desktopPetModalOpen,
    isChatSending,
    isChatInputFocused,
    showBubble,
  ]);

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
    !googleBindGuideModalOpen &&
    !energyCraftCelebrationModalOpen &&
    !charLangTranslatePrompt &&
    !googleBindRewardModalOpen &&
    !redeemCelebrationModal &&
    !studySettlementModal &&
    !dailyCheckInModalOpen &&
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

    // 3A. 番茄鐘伴讀進行中：顯示 12 國語言番茄鐘專屬督促台詞（歐波鷹使用專屬毒舌搖晃反應）
    if (isPomodoroFocusing) {
      if (isOboOwlCharacter(character)) {
        const oboStudyShake = pickOboShakeReaction(true);
        showBubble(oboStudyShake.text, oboStudyShake.expression, false, 4600);
        return;
      }
      const studyScoldPool = getLocalizedStudyShakeScoldLines(
        currentLang,
        activeUserTitle
      );
      const scoldLine = pickNonRepeatingLine(studyScoldPool, 'study_shake_scold');
      showBubble(scoldLine, 'DIZZY', true, 4200);
      return;
    }

    // 3B. 一般主畫面模式：隨機彈出 12 國語言頭暈氣泡台詞 + 獨立冷卻 (30s) 給予 +1 EXP 好感度
    if (isOboOwlCharacter(character)) {
      const oboShake = pickOboShakeReaction(false);
      showBubble(oboShake.text, oboShake.expression, false, 4500);
    } else {
      const dizzyPool = getLocalizedShakeDizzyLines(currentLang, activeUserTitle);
      const dizzyLine = pickNonRepeatingLine(dizzyPool, 'shake_dizzy_line');
      showBubble(dizzyLine, 'DIZZY', true, 3800);
    }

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
        creditActivityFish('level_up', LEVEL_UP_BONUS_FISH);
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
        const studyScopeUid = activeAccountUidRef.current || 'guest-local';
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_END_AT, studyScopeUid),
          String(endAtMs)
        );
        try {
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_PAUSED_REMAINING, studyScopeUid)
          );
          localStorage.removeItem(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
        } catch {
          // ignore
        }
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_MODE, studyScopeUid),
          activeMode
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_DURATION, studyScopeUid),
          String(activeDurationMinutes)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_SESSION_META, studyScopeUid),
          JSON.stringify({
            mode: activeMode,
            durationMinutes: activeDurationMinutes,
            taskName: activeTaskName,
            characterId: activeCharForStudy,
          })
        );
      } else {
        const studyScopeUid = activeAccountUidRef.current || 'guest-local';
        try {
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_END_AT, studyScopeUid)
          );
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_PAUSED_REMAINING, studyScopeUid)
          );
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_MODE, studyScopeUid)
          );
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_DURATION, studyScopeUid)
          );
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_SESSION_META, studyScopeUid)
          );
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
      const studyScopeUid = activeAccountUidRef.current || 'guest-local';
      if (remainingSec !== null && remainingSec > 0) {
        studyEndAtRef.current = null;
        try {
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_END_AT, studyScopeUid)
          );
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
          getScopedStorageKey(STORAGE_KEYS.STUDY_PAUSED_REMAINING, studyScopeUid),
          String(Math.max(1, Math.round(remainingSec)))
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_MODE, studyScopeUid),
          activeMode
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_DURATION, studyScopeUid),
          String(activeDurationMinutes)
        );
        safeLocalStorageSetItem(
          getScopedStorageKey(STORAGE_KEYS.STUDY_SESSION_META, studyScopeUid),
          JSON.stringify({
            mode: activeMode,
            durationMinutes: activeDurationMinutes,
            taskName: activeTaskName,
            characterId: activeCharForStudy,
          })
        );
      } else {
        try {
          localStorage.removeItem(
            getScopedStorageKey(STORAGE_KEYS.STUDY_PAUSED_REMAINING, studyScopeUid)
          );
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
      const studyScopeUid = activeAccountUidRef.current || 'guest-local';
      const metaKey = getScopedStorageKey(
        STORAGE_KEYS.STUDY_SESSION_META,
        studyScopeUid
      );
      const rawMeta = localStorage.getItem(metaKey);
      const prevMeta = rawMeta ? JSON.parse(rawMeta) : {};
      safeLocalStorageSetItem(
        metaKey,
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
    if (billingDiagnosticModal) {
      setBillingDiagnosticModal(null);
      return;
    }
    if (pendingDeleteChar) {
      if (!isDeletingChar) {
        setPendingDeleteChar(null);
      }
      return;
    }
    if (magicWandModeOpen) {
      setMagicWandModeOpen(false);
      return;
    }
    if (oboIntruderEventOpen) {
      setOboIntruderEventOpen(false);
      return;
    }
    if (recoveryBroadcastModal) {
      setRecoveryBroadcastModal(null);
      return;
    }
    if (imageGenPausedIouModalOpen) {
      setImageGenPausedIouModalOpen(false);
      return;
    }
    if (energyCraftCelebrationModalOpen) {
      setEnergyCraftCelebrationModalOpen(false);
      return;
    }
    if (chatLimitBanner) {
      if (!isWatchingChatAd) {
        markGuideDismissedToday('chat_limit', cloudAccount.uid);
        setChatLimitBanner(null);
      }
      return;
    }
    if (studySettlementModal) {
      setStudySettlementModal(null);
      return;
    }
    if (redeemCelebrationModal) {
      setRedeemCelebrationModal(null);
      return;
    }
    if (charLangTranslatePrompt) {
      if (!isTranslatingCharLang) {
        setCharLangTranslatePrompt(null);
        setCharLangTranslateError(null);
      }
      return;
    }
    if (googleBindRewardModalOpen) {
      setGoogleBindRewardModalOpen(false);
      return;
    }
    if (googleBindGuideModalOpen) {
      markGuideDismissedToday('google_bind_bonus', cloudAccount.uid);
      setGoogleBindGuideModalOpen(false);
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
    if (summon30sAdModalOpen) {
      if (!isWatchingEnergyAd && !purchasingProductSku) {
        markGuideDismissedToday('summon_empty', cloudAccount.uid);
        setSummon30sAdModalOpen(false);
      }
      return;
    }
    if (commercialModalOpen && watchingStore5sAd) {
      setWatchingStore5sAd(false);
      return;
    }
    // P2-1 FIX: Do not abandon Step 2 AI image generation mid-flight on accidental back swipe
    if (reincarnationStep === 2) {
      showBubble(
        '✨ 角色正在繪製中，請稍候片刻不要離開喔！',
        'NORMAL',
        false,
        3000
      );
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

    window.DesktopPetNative?.showToast?.(tr('再按一次返回鍵即可離開 ChibiMate 🐾'));
    showBubble('咦？要離開了嗎？再按一次我就去休息囉～', 'PANIC', false, 2500);
  }, [
    billingDiagnosticModal,
    pendingDeleteChar,
    isDeletingChar,
    magicWandModeOpen,
    oboIntruderEventOpen,
    recoveryBroadcastModal,
    imageGenPausedIouModalOpen,
    energyCraftCelebrationModalOpen,
    chatLimitBanner,
    isWatchingChatAd,
    studySettlementModal,
    redeemCelebrationModal,
    charLangTranslatePrompt,
    isTranslatingCharLang,
    googleBindRewardModalOpen,
    googleBindGuideModalOpen,
    onboardingAuthModalOpen,
    adminModalOpen,
    dailyCheckInModalOpen,
    summon30sAdModalOpen,
    cloudAccount.uid,
    isWatchingEnergyAd,
    purchasingProductSku,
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
      Boolean(recoveryBroadcastModal) ||
      imageGenPausedIouModalOpen ||
      energyCraftCelebrationModalOpen ||
      Boolean(chatLimitBanner) ||
      Boolean(studySettlementModal) ||
      Boolean(redeemCelebrationModal) ||
      Boolean(charLangTranslatePrompt) ||
      googleBindRewardModalOpen ||
      googleBindGuideModalOpen ||
      onboardingAuthModalOpen ||
      adminModalOpen ||
      dailyCheckInModalOpen ||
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
    recoveryBroadcastModal,
    imageGenPausedIouModalOpen,
    energyCraftCelebrationModalOpen,
    chatLimitBanner,
    studySettlementModal,
    redeemCelebrationModal,
    charLangTranslatePrompt,
    googleBindRewardModalOpen,
    googleBindGuideModalOpen,
    onboardingAuthModalOpen,
    adminModalOpen,
    dailyCheckInModalOpen,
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
    // P1-23 FIX: Do not start playing audio when switching ambient sound while timer is paused
    if (mode === 'off') {
      setAmbientSound('off');
    } else if (isStudyRunning && isStudyPaused) {
      syncAmbientMediaSessionMetadata(mode, character.name);
    } else {
      setAmbientSound(mode, character.name);
    }
    if (isOboOwlCharacter(character)) {
      if (mode === 'rain') {
        const r = pickOboPomodoroReaction('ambient_rain');
        showBubble(r.text, r.expression, false, 5200);
      } else if (mode === 'campfire') {
        const c = pickOboPomodoroReaction('ambient_campfire');
        showBubble(c.text, c.expression, false, 5200);
      }
    }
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
      // P1-23 FIX: Keep study white noise playing when screen locks during active focus; only pause if not actively focusing
      const cur = pomodoroLifecycleRef.current;
      if (!(cur.isStudyRunning && !cur.isStudyPaused)) {
        pauseAmbientAudioTemporarily();
      }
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
        setAmbientSound(ambientMode, character.name, {
          respectMediaSessionPause: true,
        });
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
    const nowTrusted = getTrustedNowMs();
    const endAtMs = nowTrusted + initialRemaining * 1000;
    const wallEndAtMs = Date.now() + initialRemaining * 1000;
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
      wallEndAtMs,
      activePolish.notifTitle,
      activePolish.notifBody(expectedFish, expectedExp)
    );

    if (isOboOwlCharacter(character)) {
      const startReact = pickOboPomodoroReaction('start');
      showBubble(startReact.text, startReact.expression, false, 6000);
      return;
    }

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
          Math.ceil((studyEndAtRef.current - getTrustedNowMs()) / 1000)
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
      if (isOboOwlCharacter(character)) {
        const pauseReact = pickOboPomodoroReaction('pause');
        showBubble(pauseReact.text, pauseReact.expression, false, 5400);
      } else {
        showBubble('⏸ 計時已暫停，處理完事情記得回來繼續專注喔！', 'NORMAL');
      }
      return;
    }

    // 繼續時重新設定目標結束時間戳 endAt = Date.now() + remainingSeconds * 1000
    wasDistractionAutoPausedRef.current = false;
    persistPausedStudySession(null);
    const durationMinutes = Math.max(1, Math.round(studyTotalSeconds / 60));
    const safeRem = Math.max(1, studyRemainingSeconds);
    const endAtMs = getTrustedNowMs() + safeRem * 1000;
    const wallEndAtMs = Date.now() + safeRem * 1000;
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
        wallEndAtMs,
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
    // P1-23 FIX: Stop ambient white noise when abandoning focus session
    setAmbientMode('off');
    setAmbientSound('off');
    pendingWakeCelebrationRef.current = false;
    setStudyRemainingSeconds(studyTotalSeconds);
    setStudyCompletedReward(null);

    if (isOboOwlCharacter(character)) {
      const abandonReact = pickOboPomodoroReaction('abandon');
      setForcedExpression(abandonReact.expression);
      showBubble(abandonReact.text, abandonReact.expression, false, 6000);
      return;
    }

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
    persistStudyEndAt(getTrustedNowMs() + 5 * 60 * 1000, {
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

  // M5 / R4-5 / N20: 啟動時讀回依帳號隔離的 STUDY_END_AT / STUDY_PAUSED_REMAINING 與 STUDY_SESSION_META
  useEffect(() => {
    try {
      const studyScopeUid = activeAccountUidRef.current || 'guest-local';
      const readScopedStudy = (baseKey: string) =>
        localStorage.getItem(getScopedStorageKey(baseKey, studyScopeUid)) ||
        (studyScopeUid === 'guest-local' ? localStorage.getItem(baseKey) : null);
      const rawEndAt = readScopedStudy(STORAGE_KEYS.STUDY_END_AT);
      const rawPausedRem = readScopedStudy(STORAGE_KEYS.STUDY_PAUSED_REMAINING);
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
        const rawMeta = readScopedStudy(STORAGE_KEYS.STUDY_SESSION_META);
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
          const rawMode = readScopedStudy(STORAGE_KEYS.STUDY_MODE);
          if (
            rawMode === '25m' ||
            rawMode === '50m' ||
            rawMode === '5m_break' ||
            rawMode === 'custom'
          ) {
            savedMode = rawMode;
          }
          const rawDur = Number(readScopedStudy(STORAGE_KEYS.STUDY_DURATION));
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

      const now = getTrustedNowMs();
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
            getEffectiveUserTitle(characterRef.current),
            characterRef.current.name
          );
          scheduleNativeFocusNotification(
            Date.now() + remainingSec * 1000,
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

          const targetCharId =
            savedStudyCharId ||
            desiredActiveCharacterIdRef.current ||
            activeCharacterId ||
            characterRef.current.id;
          const existingChar =
            collectionRef.current.find((c) => c.id === targetCharId) ||
            (characterRef.current.id === targetCharId
              ? characterRef.current
              : null);
          const prevInfo = getAffectionInfo(existingChar?.affectionExp || 0);
          const nextInfo = getAffectionInfo(
            prevInfo.totalExp + rewardAffectionExp
          );
          const didLevelUp = Boolean(existingChar) && nextInfo.level > prevInfo.level;

          // P1-12 FIX: If logged-in account hasn't hydrated authoritative quota yet, queue cold-start fish for flush after quota sync
          const scopeUidNow = activeAccountUidRef.current;
          const shouldDeferServerFish =
            Boolean(scopeUidNow && scopeUidNow !== 'guest-local') &&
            !isCloudProfileHydratedRef.current;
          if (shouldDeferServerFish) {
            pendingStartupPomodoroFishRef.current.push({
              kind: 'pomodoro',
              amount: rewardFish,
            });
            if (didLevelUp) {
              pendingStartupPomodoroFishRef.current.push({
                kind: 'level_up',
                amount: LEVEL_UP_BONUS_FISH,
              });
            }
          } else {
            creditActivityFish('pomodoro', rewardFish);
            if (didLevelUp) {
              creditActivityFish('level_up', LEVEL_UP_BONUS_FISH);
            }
          }

          const totalShownFish =
            rewardFish + (didLevelUp ? LEVEL_UP_BONUS_FISH : 0);
          setStudyCompletedReward(totalShownFish);
          playPomodoroCompleteChime();
          triggerNativeFocusCompleteFeedback('', '', false);
          triggerPomodoroCelebrationBurst();
          setStudySettlementModal({
            fish: totalShownFish,
            exp: rewardAffectionExp,
            mins: savedDurationMinutes,
          });

          // Only queue pendingStartupPomodoroExpRef if IDB hydration has NOT finished yet (avoids double EXP!)
          if (!isIdbCollectionHydratedRef.current) {
            pendingStartupPomodoroExpRef.current = {
              charId: targetCharId,
              addExp: rewardAffectionExp,
            };
          }

          setCharacter((prev) => {
            if (prev.id !== targetCharId) return prev;
            const prevInfoLocal = getAffectionInfo(prev.affectionExp);
            const nextExpLocal = prevInfoLocal.totalExp + rewardAffectionExp;
            const nextInfoLocal = getAffectionInfo(nextExpLocal);
            return {
              ...prev,
              affectionExp: nextExpLocal,
              affectionLevel: nextInfoLocal.level,
            };
          });
          setCollection((prev) =>
            prev.map((c) => {
              if (c.id !== targetCharId) return c;
              const prevInfoLocal = getAffectionInfo(c.affectionExp);
              const nextExpLocal = prevInfoLocal.totalExp + rewardAffectionExp;
              const nextInfoLocal = getAffectionInfo(nextExpLocal);
              return {
                ...c,
                affectionExp: nextExpLocal,
                affectionLevel: nextInfoLocal.level,
              };
            })
          );

          showFloatingRewardToast(
            `🍅 上次番茄鐘已完成！獲得 +${totalShownFish} 🐟 小魚乾`,
            didLevelUp
              ? `❤️ 親密好感度 +${rewardAffectionExp} EXP ＆ 升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟✨`
              : `❤️ 親密好感度 +${rewardAffectionExp} EXP · 專注伴讀獎勵已入帳✨`,
            didLevelUp,
            5500
          );
          showBubble(
            `🎉 上次的專注伴讀順利完成囉！為你送上 +${totalShownFish} 🐟 小魚乾與 ❤️ +${rewardAffectionExp} 好感度 EXP✨`,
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

  // M5: 番茄鐘防休眠時間戳倒數 (`targetEndTime - getTrustedNowMs()`) 與鎖屏喚醒 0 延遲重算
  useEffect(() => {
    if (!isStudyRunning || isStudyPaused) return;

    if (!studyEndAtRef.current) {
      persistStudyEndAt(getTrustedNowMs() + studyRemainingSeconds * 1000);
    }

    const tickFromTimestamp = () => {
      const endAt = studyEndAtRef.current;
      if (!endAt) return;
      const curChar = characterRef.current;
      const nextRemaining = Math.max(
        0,
        Math.ceil((endAt - getTrustedNowMs()) / 1000)
      );

      if (nextRemaining <= 0) {
        persistStudyEndAt(null);
        setIsStudyRunning(false);
        setIsStudyPaused(false);
        playPomodoroCompleteChime();

        if (studyPreset === '5m_break') {
          cancelNativeFocusNotification();
          // P1-23 FIX: Stop ambient audio when 5-min break ends
          setAmbientMode('off');
          setAmbientSound('off');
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

        const activeUserTitle = getEffectiveUserTitle(curChar);
        const activePolish = getLocalizedExperiencePolishCopy(
          getCurrentLanguage(),
          activeUserTitle,
          curChar.name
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

        const prevInfo = getAffectionInfo(curChar.affectionExp);
        const nextExp = prevInfo.totalExp + rewardAffectionExp;
        const nextInfo = getAffectionInfo(nextExp);
        const didLevelUp = nextInfo.level > prevInfo.level;

        const updatedChar: CharacterProfile = {
          ...curChar,
          affectionExp: nextExp,
          affectionLevel: nextInfo.level,
        };
        setCharacter(updatedChar);
        setCollection((prev) =>
          prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
        );

        creditActivityFish('pomodoro', rewardFish);
        // P2-12 FIX: Also grant level-up fish bonus when Pomodoro EXP levels up affection!
        if (didLevelUp) {
          creditActivityFish('level_up', LEVEL_UP_BONUS_FISH);
        }
        const totalShownFish =
          rewardFish + (didLevelUp ? LEVEL_UP_BONUS_FISH : 0);
        setStudyCompletedReward(totalShownFish);
        triggerPomodoroCelebrationBurst();
        setStudySettlementModal({
          fish: totalShownFish,
          exp: rewardAffectionExp,
          mins: completedMins,
        });

        showFloatingRewardToast(
          `🎉 專注達成！獲得 +${totalShownFish} 🐟 小魚乾`,
          didLevelUp
            ? `❤️ ${curChar.name} 親密好感度 +${rewardAffectionExp} EXP (${nextInfo.fullLabel}) · 升級禮包 +${LEVEL_UP_BONUS_FISH} 🐟`
            : `❤️ ${curChar.name} 親密好感度 +${rewardAffectionExp} EXP (${nextInfo.fullLabel})`,
          didLevelUp,
          5800
        );

        const addr = activeUserTitle || '你';

        const completePool = curChar.voicePack?.studyComplete;
        const defaultCompleteLine = `太棒啦！${addr}剛剛超級專心，這輪番茄鐘完美達成！現在可以摸摸我、好好休息一下囉！`;
        const chosenCompleteLine =
          Array.isArray(completePool) && completePool.length > 0
            ? pickNonRepeatingLine(completePool, 'study_complete')
            : defaultCompleteLine;

        showBubble(
          `${chosenCompleteLine} (獲得 +${totalShownFish} 🐟 ＆ ❤️ +${rewardAffectionExp} EXP)`,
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
        const activeUserTitle = getEffectiveUserTitle(curChar);
        const addr = activeUserTitle || '你';
        const idleStudyPool = curChar.voicePack?.studyIdle;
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
    character.id,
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
      const TIME_GREET_KEY = `chibimate_last_time_greeting_v1_${getAccountScope(activeAccountUidRef.current)}`;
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
      (character.id === 'oc-momo' || isDefaultMomoName(character.name));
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
          item.id === 'oc-momo' || isDefaultMomoName(item.name)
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
            false,
            4500
          );
        } else {
          showBubble(
            '好喔！之後我們就自然對話，不加特定稱呼囉✨',
            'HAPPY',
            false,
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

    const currentLang = getCurrentLanguage();
    const mioInfo = getLocalizedMioProfile(currentLang);
    const momoInfo = getLocalizedMomoProfile(currentLang);
    const lunaInfo = getLocalizedLunaProfile(currentLang);
    let nextVoicePack = character.voicePack || mioInfo.voicePack;
    if (character.isDirectOriginal) {
      // P1-15 FIX: Preserve existing translated voicePack lines on direct-original characters instead of wiping all 30 lines!
      const existingDirectPack =
        character.voicePack && Array.isArray(character.voicePack.idle) && character.voicePack.idle.length > 0
          ? adaptVoicePackToUserTitle(character.voicePack, cleanTitle, prevTitle)
          : buildDirectOriginalVoicePack(cleanName, cleanTitle, cleanCustomLines, currentLang);
      if (cleanCustomLines.length > 0) {
        const parsedCustom = cleanCustomLines
          .split(/[\r\n,，]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        const dailyPool =
          parsedCustom.length >= 3
            ? parsedCustom
            : parsedCustom.length === 2
            ? [...parsedCustom, parsedCustom[0]]
            : parsedCustom.length === 1
            ? [parsedCustom[0], parsedCustom[0], parsedCustom[0]]
            : null;
        nextVoicePack = dailyPool
          ? {
              ...existingDirectPack,
              idle: dailyPool,
              pet: dailyPool,
              poke: dailyPool,
            }
          : existingDirectPack;
      } else {
        nextVoicePack = existingDirectPack;
      }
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
      const adaptedBase = adaptVoicePackToUserTitle(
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
      // P1-15 FIX: For non-direct-original characters, custom daily lines ONLY merge into idle so translated pet/poke/drag/drop/study lines are preserved!
      if (cleanCustomLines.length > 0) {
        const parsedCustom = cleanCustomLines
          .split(/[\r\n,，]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0);
        nextVoicePack = {
          ...adaptedBase,
          idle:
            parsedCustom.length > 0
              ? [...parsedCustom, ...(adaptedBase.idle || []).slice(0, 3)]
              : adaptedBase.idle,
        };
      } else {
        nextVoicePack = adaptedBase;
      }
    }

    setDesktopCharNameDraft(cleanName);
    setNicknameInput(cleanTitle);
    const updatedChar: CharacterProfile = {
      ...character,
      name: cleanName,
      userTitle: cleanTitle,
      customDailyLines: cleanCustomLines,
      voicePack: nextVoicePack,
    };
    const nextCol = collectionRef.current.map((item) =>
      item.id === character.id ? updatedChar : item
    );
    setCharacter(updatedChar);
    setCollection(nextCol);
    triggerImmediateCollectionSyncRef.current?.(nextCol, updatedChar);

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
      (character.id === 'oc-momo' || isDefaultMomoName(character.name));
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
    // P1-18 FIX: Built-in official characters use static bundled HD PNGs that reset on restart; warn instead of discarding user edits
    if (isProtectedCharacterId(character.id)) {
      showBubble(
        '✨ 官方原創角色已由繪師完成高畫質專業去背，不需手動修圖喔（僅自訂與召喚角色支援手動精修）！',
        'NORMAL',
        false,
        5000
      );
      return;
    }
    const fallbackSprites = MIO_DEFAULT_SPRITES;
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
  }, [character, showBubble]);

  // 4B. 召喚步驟 3 預覽時開啟立繪精修/去背工具
  const handleOpenSummonStep3SpriteEditor = useCallback(() => {
    if (!generatedSpriteSheet) return;
    const exprToPose: Record<ChibiExpression, SpriteEditorPoseKey> = {
      NORMAL: 'idle',
      HAPPY: 'happy',
      ANGRY: 'angry',
      PANIC: 'panic',
      DIZZY: 'panic',
      SMUG: 'idle',
      CONFUSED: 'idle',
      SAD: 'panic',
      SHY: 'happy',
      SLEEPY: 'idle',
      PEACE: 'happy',
      MUSIC: 'happy',
      SPEECHLESS: 'idle',
      DISMISSIVE: 'idle',
      GRUMPY: 'angry',
      SIGH: 'idle',
      SWEAT: 'panic',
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

      // P1-18 FIX: Direct-original characters share one photo across all 4 poses; propagate edited idle so taps never flash un-edited photo
      const finalSprites: ChibiSpriteSheet =
        character.isDirectOriginal && editedPoses.includes('idle')
          ? {
              ...sprites,
              idle: sprites.idle,
              happy: editedPoses.includes('happy') ? sprites.happy : sprites.idle,
              angry: editedPoses.includes('angry') ? sprites.angry : sprites.idle,
              panic: editedPoses.includes('panic') ? sprites.panic : sprites.idle,
            }
          : character.id === 'oc-momo' && editedPoses.includes('panic')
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

      const updatedChar: CharacterProfile = {
        ...character,
        avatarDataUrl: shouldPreserveDedicatedAvatar
          ? character.avatarDataUrl
          : finalSprites.idle,
        spriteSheet: { ...finalSprites },
        originalImage: character.originalImage || ensuredOrigImage,
        originalSpriteSheet:
          character.originalSpriteSheet || ensuredOrigSprites,
        undoStack: nextUndoStack,
      };
      const nextCol = collectionRef.current.map((item) =>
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
      );
      setCharacter(updatedChar);
      setCollection(nextCol);
      triggerImmediateCollectionSyncRef.current?.(nextCol, updatedChar);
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
    showBubble(greet, isOboOwlCharacter(adaptedItem) ? 'PEACE' : 'HAPPY');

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
  //    - 一般免費玩家（非 VIP）：強制 Flash-Lite 模型、最近 6 句（3 輪）、基礎上限 20 則/日（看補聊廣告每次 +10 則，最高 40 則/日）
  //    - Mochi VIP 玩家（含站長）：進階聊天模型、最近 10 句（5 輪）、每日上限 40 則
  //    - 【小魚乾計費鐵則】：無論免費或 VIP，每則 AI 對話皆由後端預扣 1 🐟 小魚乾（失敗全額退還），不存在免魚乾免費聊天！
  // 3. 收到 AI 回覆後強制執行 80 字安全截斷保護（truncateBubbleReply）
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const inputText = sliceByCodePoints(chatInput.trim(), 100);
    if (!inputText || isChatSending || chatSendMutexRef.current) return;

    // 【小魚乾計費鐵則】：即使填寫自備 API Key，聊天互動一律走官方配額與扣 1 🐟 小魚乾（自備 Key 僅用於生圖／辨識／台詞翻譯）
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      showBubble(
        '請先登入綁定 Google 帳號後即可和桌寵聊天喔（每則消耗 1 🐟 小魚乾）！',
        'NORMAL',
        false,
        6000
      );
      setOnboardingAuthModalOpen(true);
      return;
    }

    if (!isAdmin) {
      if (dailyChatCountRef.current >= dailyChatEffectiveLimitRef.current) {
        const guideGuard = canShowMonetizationGuide({
          guideId: 'chat_limit',
          isUserInitiatedAction: true,
          isApiPaused: false,
          isPomodoroActive: isStudyRunning || isStudyFullscreen,
          accountUid: cloudAccount.uid,
        });
        if (guideGuard.allowed) {
          setChatLimitBanner({ reason: 'daily_limit' });
        }
        return;
      }

      if (fishCountRef.current < 1) {
        const guideGuard = canShowMonetizationGuide({
          guideId: 'chat_limit',
          isUserInitiatedAction: true,
          isApiPaused: false,
          isPomodoroActive: isStudyRunning || isStudyFullscreen,
          accountUid: cloudAccount.uid,
        });
        if (guideGuard.allowed) {
          setChatLimitBanner({ reason: 'insufficient_fish' });
        }
        return;
      }
    }

    // 小魚乾與聊天額度都足夠：不跳任何提示條，直接扣小魚乾並在角落顯示剩餘條數
    setChatLimitBanner(null);

    // 毫秒級同步鎖定並樂觀顯示預扣 1 🐟（實際扣款與失敗退還由後端 gemini-proxy 原子控管）
    chatSendMutexRef.current = true;
    const shouldOptimisticallyDeduct = !isAdmin;
    const prevFishBeforeSend = fishCountRef.current;
    if (shouldOptimisticallyDeduct) {
      const deductedFish = Math.max(0, fishCountRef.current - 1);
      fishCountRef.current = deductedFish;
      setFishCount(deductedFish);
    }
    setChatInput('');
    setIsChatSending(true);
    showBubble(tr('💭 思考中...'), 'NORMAL', false, 0, true);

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

      // 依 VIP 狀態動態截取歷史對話：免費玩家最近 6 句（3 輪），Mochi VIP 玩家最近 10 句（5 輪），每則最多取前 120 字
      const slimHistoryForApi = chatHistory
        .slice(-contextWindowLimit)
        .map((m) => ({
          role: m.role,
          content: sliceByCodePoints(String(m.content || '').trim(), 120),
        }));

      const { reply, emotion, quotaMeta } = await chatWithChibi(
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

      // 以伺服器回傳的權威剩餘小魚乾與今日聊天次數為唯一真相
      if (quotaMeta) {
        if (typeof quotaMeta.remainingFish === 'number') {
          fishCountRef.current = quotaMeta.remainingFish;
          setFishCount(quotaMeta.remainingFish);
        }
        if (typeof quotaMeta.dailyChatCount === 'number') {
          dailyChatCountRef.current = quotaMeta.dailyChatCount;
          setDailyChatCount(quotaMeta.dailyChatCount);
        }
        if (typeof quotaMeta.dailyChatLimit === 'number') {
          dailyChatEffectiveLimitRef.current = quotaMeta.dailyChatLimit;
          setDailyChatEffectiveLimit(quotaMeta.dailyChatLimit);
        }
      }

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
        safeReply =
          truncateBubbleReply(
            pickNonRepeatingLine(fallbackPool, 'chat_empty_fallback'),
            80
          ).trim() || '今天也要一起加油喔✨';
      }

      // 本地與 State 保留最近 16 句（覆蓋 VIP 5 輪 10 句上限）
      setChatHistory((prev) =>
        [
          ...prev,
          { role: 'user', content: sliceByCodePoints(inputText, 120) },
          { role: 'assistant', content: sliceByCodePoints(safeReply, 120) },
        ].slice(-16)
      );

      const expr = mapAiEmotionToExpression(emotion);
      setApiErrorMessage(null);
      showBubble(safeReply, expr, true, 6500);
    } catch (err) {
      // 還原本地樂觀扣款顯示，並向伺服器同步權威餘額
      if (shouldOptimisticallyDeduct) {
        fishCountRef.current = prevFishBeforeSend;
        setFishCount(prevFishBeforeSend);
      }
      if (cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local') {
        fetchAuthoritativeQuotaState()
          .then((s) => s && applyAuthoritativeQuotaState(s))
          .catch(() => {});
      }

      if (err instanceof GeminiProxyError) {
        if (err.code === 'DAILY_CHAT_LIMIT_REACHED') {
          const guideGuard = canShowMonetizationGuide({
            guideId: 'chat_limit',
            isUserInitiatedAction: true,
            isApiPaused: false,
            isPomodoroActive: isStudyRunning || isStudyFullscreen,
            accountUid: cloudAccount.uid,
          });
          if (guideGuard.allowed) {
            setChatLimitBanner({ reason: 'daily_limit' });
          }
          return;
        }
        if (err.code === 'INSUFFICIENT_FISH') {
          const guideGuard = canShowMonetizationGuide({
            guideId: 'chat_limit',
            isUserInitiatedAction: true,
            isApiPaused: false,
            isPomodoroActive: isStudyRunning || isStudyFullscreen,
            accountUid: cloudAccount.uid,
          });
          if (guideGuard.allowed) {
            setChatLimitBanner({ reason: 'insufficient_fish' });
          }
          return;
        }
        if (err.code === 'AUTH_REQUIRED') {
          setChatLimitBanner(null);
          showBubble(
            '登入狀態已過期，請重新登入 Google 帳號後再聊天喔！',
            'PANIC',
            false,
            6000
          );
          setOnboardingAuthModalOpen(true);
          return;
        }
        if (err.code === 'TRANSIENT_429') {
          showBubble('系統忙碌中，請 10 秒後再試', 'PANIC', false, 6000);
          return;
        }
      }

      // 其他網路超時或上游異常：後端已自動退還 1 🐟，以角色內建台詞優雅回應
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
  // P0-8 FIX: Logged-in users check in strictly by server UTC date (fixes 16h Taiwan UTC+8 lockout!); guests fall back to local date
  const hasCheckedInToday =
    cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local'
      ? Boolean(lastCheckInUtcDate) && lastCheckInUtcDate === todayUtcStr
      : lastCheckInDate === todayStr ||
        (Boolean(lastCheckInUtcDate) && lastCheckInUtcDate === todayUtcStr);

  /**
   * 徹底清空當前記憶體中的所有角色、貨幣、VIP、橫幅、番茄鐘、配額與原生懸浮窗（P1-3 FIX：補齊 35+ 狀態與 Ref）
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
      const nextFishVal =
        typeof options?.fishCount === 'number' ? options.fishCount : 20;
      const nextTicketsVal =
        typeof options?.summonTickets === 'number' ? options.summonTickets : 0;

      desiredActiveCharacterIdRef.current = cleanMio.id;
      setActiveCharacterId(cleanMio.id);
      collectionRef.current = starterChars;
      setCollection(starterChars);
      setCharacter(cleanMio);
      setDesktopCharNameDraft(cleanMio.name);
      setNicknameInput(getEffectiveUserTitle(cleanMio));
      setDesktopCustomLinesDraft('');

      // 🔒 登出／切換帳號時徹底清空本機已解鎖付費角色與超級 VVVVVIP 狀態
      unlockedCharactersRef.current = isDevPreviewOboMode
        ? [OBO_OWL_CHARACTER_ID]
        : [];
      setUnlockedCharacters(unlockedCharactersRef.current);
      setHasServerSuperVvvvvip(false);
      setSuperVipCloudPool([]);
      setSuperVipSearchQuery('');
      setSuperVipVariantIdxMap({});
      clearLocalUnlockedCharactersCache(activeAccountUidRef.current);

      // 重置經濟貨幣與所有同步 Ref
      fishCountRef.current = nextFishVal;
      setFishCount(nextFishVal);
      summonTicketsRef.current = nextTicketsVal;
      setSummonTickets(nextTicketsVal);
      setHasClaimedGoogleBindReward(Boolean(options?.hasClaimedBind));
      setIsVip(adminFlag ? true : false);
      setVipExpiresAt(adminFlag ? ADMIN_PERMANENT_VIP_EXPIRES_AT : null);
      setLastVipMonthlyGrantMonth(adminFlag ? getLocalMonthKey() : '');
      setLastVipDailyDate('');
      lastCheckInDateRef.current = '';
      setLastCheckInDate('');
      lastCheckInUtcDateRef.current = '';
      setLastCheckInUtcDate('');
      setHasCheckInBannerBoostToday(false);
      setLastBannerDoubledDate('');
      setTotalCheckInDays(0);

      // 重置廣告／聊天／重繪配額與 Ref
      setAdEnergyCount(0);
      setDailyAdWatchCount(0);
      setEnergyAdCooldownSec(0);
      dailyChatCountRef.current = 0;
      setDailyChatCount(0);
      const cleanChatLimit = adminFlag ? 999999 : FREE_DAILY_CHAT_BASE_LIMIT;
      dailyChatEffectiveLimitRef.current = cleanChatLimit;
      setDailyChatEffectiveLimit(cleanChatLimit);
      dailyChatAdWatchCountRef.current = 0;
      setDailyChatAdWatchCount(0);
      setChatAdCooldownSec(0);
      setFreeRerollsLeft(adminFlag ? 999 : 0);

      // 重置橫幅廣告狀態並移除原生橫幅
      setBannerEnabled(false);
      setTopBannerEnabledAt(0);
      setBannerBoostUntil(0);
      setBannerElapsedMs(0);
      setBannerStartBootMs(0);
      setBannerServerUnlockAt(0);
      setBannerDismissedDate('');
      setBannerPromptSnoozeUntil(0);
      setNativeBannerBottomDp(0);
      removeBanner();
      hasMountedBannerRef.current = false;

      // 重置番茄鐘伴讀與白噪音狀態
      studyEndAtRef.current = null;
      setIsStudyFullscreen(false);
      setIsStudyRunning(false);
      setIsStudyPaused(false);
      setStudySettlementModal(null);
      setStudyTaskName('');
      setAmbientMode('off');
      setAmbientSound('off');
      cancelNativeFocusNotification();

      // 重置召喚／翻譯／互動／彈窗狀態
      setActivityMode('calm');
      setCustomWallpapers([]);
      setCurrentWallpaper(DEFAULT_WALLPAPERS[0]);
      setChibiScale(1.0);
      setChatInput('');
      setChatHistory([]);
      setReincarnationStep(0);
      setSummon30sAdModalOpen(false);
      setGoogleBindGuideModalOpen(false);
      setEnergyCraftCelebrationModalOpen(false);
      setCharLangTranslatePrompt(null);
      setDailyCheckInModalOpen(false);
      setGoogleBindRewardModalOpen(false);
      setRedeemCelebrationModal(null);
      setCommercialModalOpen(false);
      setDesktopPetModalOpen(false);
      setAdminModalOpen(false);
      setChatLimitBanner(null);
      setImageGenPausedIouModalOpen(false);
      setOboIntruderEventOpen(false);
      oboIntruderTriggeredThisSessionRef.current = false;
      setRuntimeAdminFlag(adminFlag);

      // 同步重設 Android 原生懸浮窗／動態桌布回預設水月澪，絕不殘留前帳號的付費角或私照 (P2-14)
      resetDesktopPetToDefaultOnLogout().catch(() => {});
    },
    [isDevPreviewOboMode]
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
        unlockedCharacters: unlockedCharactersRef.current,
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
      unlockedCharacters,
      customWallpapers,
      currentWallpaper,
      chibiScale,
    ]
  );

  const restoreFromBackupPayload = useCallback(
    (
      payload: MochiBackupPayload,
      accountEmail?: string,
      accountUid?: string,
      authoritativeUnlockedIds?: string[] | null
    ) => {
      const normalizedEmail = (accountEmail || '').trim().toLowerCase();
      const isWebmaster = isAdminEmail(normalizedEmail);
      const isLoggedInUid = Boolean(
        accountUid && accountUid.trim() && accountUid !== 'guest-local'
      );
      const hasAuthoritativeList = Array.isArray(authoritativeUnlockedIds);
      const effectiveUnlockedIds = hasAuthoritativeList
        ? authoritativeUnlockedIds
        : [];
      const oboAuthorized =
        isDevPreviewOboMode ||
        (hasAuthoritativeList
          ? isPaidCharacterAuthorizedByServer(
              OBO_OWL_CHARACTER_ID,
              effectiveUnlockedIds,
              isLoggedInUid
            )
          : isPaidCharacterAuthorizedByServer(
              OBO_OWL_CHARACTER_ID,
              unlockedCharactersRef.current,
              isLoggedInUid
            ));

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
      // 🔒 嚴格以後端 user_quota_state.unlocked_characters 為準：絕不因 client 可寫的 user_profiles.characters / unlockedCharacters 放行未授權付費角色
      const rawCollection = Array.isArray(payload.collection)
        ? payload.collection.filter((c) => {
            if (!c) return false;
            if (c.id === OBO_OWL_CHARACTER_ID && !oboAuthorized) {
              return false;
            }
            return isProtectedCharacterId(c.id) || !deletedSet.has(c.id);
          })
        : [];
      if (hasAuthoritativeList) {
        replaceAuthoritativeUnlockedCharacters(effectiveUnlockedIds, accountUid);
      }
      const mergedCol =
        rawCollection.length > 0
          ? sanitizeCharacterCollectionList(rawCollection)
          : starterCharsNow;

      const studyCharId = getSavedActiveStudyCharacterId(accountUid);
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
          : 20;
      setFishCount(nextFish);

      const rawExp =
        typeof payload.vipExpiresAt === 'number'
          ? payload.vipExpiresAt
          : typeof payload.vipExpiresAt === 'string' && payload.vipExpiresAt
          ? new Date(payload.vipExpiresAt).getTime()
          : null;

      // 嚴格鎖定 2099/12/31 站長 VIP 權限：非 admin@example.com 帳號若出現 2099/12/31，強制修正回 isVip: false, vipExpiresAt: null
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
    [isDevPreviewOboMode, replaceAuthoritativeUnlockedCharacters]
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

  const cloudAccountRef = useRef<UserCloudAccount>(cloudAccount);
  cloudAccountRef.current = cloudAccount;

  const clearCloudSyncRetryTimer = useCallback(() => {
    if (cloudSyncRetryTimerRef.current !== null) {
      window.clearTimeout(cloudSyncRetryTimerRef.current);
      cloudSyncRetryTimerRef.current = null;
    }
  }, []);

  const scheduleCloudSyncRetry = useCallback(
    (targetAccount: UserCloudAccount) => {
      if (
        !targetAccount.isLoggedIn ||
        !targetAccount.uid ||
        targetAccount.uid === 'guest-local'
      ) {
        return;
      }
      hasPendingCloudSyncRef.current = true;
      const attempt = cloudSyncRetryCountRef.current;
      if (attempt >= 3) {
        // 已達自動退避次數上限；保留 hasPendingCloudSyncRef 旗標，待恢復連線或切回前景時自動補傳
        return;
      }
      const delayMs = [5000, 15000, 35000][attempt] ?? 35000;
      cloudSyncRetryCountRef.current = attempt + 1;
      clearCloudSyncRetryTimer();
      cloudSyncRetryTimerRef.current = window.setTimeout(async () => {
        cloudSyncRetryTimerRef.current = null;
        if (
          isSwitchingAccountRef.current ||
          !isCloudProfileHydratedRef.current ||
          activeAccountUidRef.current !== targetAccount.uid ||
          hydratedAccountUidRef.current !== targetAccount.uid
        ) {
          return;
        }
        const retryRes = await syncUserProfileToSupabase(
          targetAccount,
          latestBackupBuilderRef.current()
        ).catch(() => ({ success: false }));
        if (
          retryRes.success &&
          !isSwitchingAccountRef.current &&
          activeAccountUidRef.current === targetAccount.uid
        ) {
          hasPendingCloudSyncRef.current = false;
          cloudSyncRetryCountRef.current = 0;
          setCloudAccount((prev) =>
            prev.uid === targetAccount.uid
              ? { ...prev, lastSyncedAt: Date.now() }
              : prev
          );
        } else {
          scheduleCloudSyncRetry(targetAccount);
        }
      }, delayMs);
    },
    [clearCloudSyncRetryTimer]
  );

  // 🛡️ 新角色落盤與立即上雲：召喚／原圖直出／VVVVVIP 新增角色後，立即寫入 IndexedDB 並略過 2 秒防抖直接同步至 Supabase（失敗自動重試），徹底避免重裝掉角！
  const triggerImmediateCollectionSync = useCallback(
    (nextList: CharacterProfile[], nextActiveChar: CharacterProfile) => {
      const targetAcc = cloudAccountRef.current;
      const scopeUid = targetAcc.uid || activeAccountUidRef.current || 'guest-local';
      void saveCollectionToIdb(nextList, scopeUid).catch(() => {});
      if (
        !targetAcc.isLoggedIn ||
        !targetAcc.uid ||
        targetAcc.uid === 'guest-local' ||
        isSwitchingAccountRef.current ||
        !isCloudProfileHydratedRef.current ||
        activeAccountUidRef.current !== targetAcc.uid ||
        hydratedAccountUidRef.current !== targetAcc.uid
      ) {
        return;
      }
      if (autoSyncDebounceTimerRef.current !== null) {
        window.clearTimeout(autoSyncDebounceTimerRef.current);
        autoSyncDebounceTimerRef.current = null;
      }
      const immediatePayload: MochiBackupPayload = {
        ...latestBackupBuilderRef.current(),
        exportedAt: Date.now(),
        activeCharacterId: nextActiveChar.id,
        collection: nextList,
      };
      void syncUserProfileToSupabase(targetAcc, immediatePayload)
        .catch(() => ({ success: false }))
        .then((res) => {
          if (
            res.success &&
            !isSwitchingAccountRef.current &&
            activeAccountUidRef.current === targetAcc.uid
          ) {
            hasPendingCloudSyncRef.current = false;
            cloudSyncRetryCountRef.current = 0;
            clearCloudSyncRetryTimer();
            setCloudAccount((prev) =>
              prev.uid === targetAcc.uid
                ? { ...prev, lastSyncedAt: Date.now() }
                : prev
            );
          } else if (activeAccountUidRef.current === targetAcc.uid) {
            scheduleCloudSyncRetry(targetAcc);
          }
        });
    },
    [clearCloudSyncRetryTimer, scheduleCloudSyncRetry]
  );
  triggerImmediateCollectionSyncRef.current = triggerImmediateCollectionSync;

  // 網路恢復或從背景返回前景時：
  // 1. P1-2 FIX：若先前因離線啟動而尚未完成雲端讀檔 (isCloudProfileHydratedRef === false)，自動重新觸發 handleVerifiedSession() 補同步！
  // 2. P1-9 FIX：若已跨 UTC 00:00 午夜換日，自動歸零本地每日廣告/聊天次數並向伺服器重拉權威配額！
  // 3. 若先前有同步失敗的變更（如新召喚角色待補傳），立即自動重試同步。
  useEffect(() => {
    const flushPendingSync = () => {
      const targetAcc = cloudAccountRef.current;
      const isLoggedInReal = Boolean(
        targetAcc.isLoggedIn &&
          targetAcc.uid &&
          targetAcc.uid !== 'guest-local'
      );

      // P1-2 FIX: Recover offline startup automatically when network returns or app resumes
      if (
        isLoggedInReal &&
        !isSwitchingAccountRef.current &&
        !isCloudProfileHydratedRef.current
      ) {
        void rehydrateSessionRef.current?.(true);
        return;
      }

      // P1-9 FIX: Automatically reset daily counters & refresh quota across UTC midnight
      const nowUtcDate = getTrustedUtcDateKey();
      if (nowUtcDate !== quotaLastUtcDateRef.current) {
        quotaLastUtcDateRef.current = nowUtcDate;
        dailyChatCountRef.current = 0;
        setDailyChatCount(0);
        dailyChatAdWatchCountRef.current = 0;
        setDailyChatAdWatchCount(0);
        setDailyAdWatchCount(0);
        setHasCheckInBannerBoostToday(false);
        if (isLoggedInReal && !isSwitchingAccountRef.current) {
          void fetchAuthoritativeQuotaState()
            .then((st) => {
              if (st) applyAuthoritativeQuotaState(st, targetAcc.uid);
            })
            .catch(() => {});
        }
      }

      if (!hasPendingCloudSyncRef.current) return;
      if (
        !isLoggedInReal ||
        isSwitchingAccountRef.current ||
        !isCloudProfileHydratedRef.current ||
        activeAccountUidRef.current !== targetAcc.uid ||
        hydratedAccountUidRef.current !== targetAcc.uid
      ) {
        return;
      }
      cloudSyncRetryCountRef.current = 0;
      clearCloudSyncRetryTimer();
      void syncUserProfileToSupabase(
        targetAcc,
        latestBackupBuilderRef.current()
      )
        .catch(() => ({ success: false }))
        .then((res) => {
          if (
            res.success &&
            !isSwitchingAccountRef.current &&
            activeAccountUidRef.current === targetAcc.uid
          ) {
            hasPendingCloudSyncRef.current = false;
            setCloudAccount((prev) =>
              prev.uid === targetAcc.uid
                ? { ...prev, lastSyncedAt: Date.now() }
                : prev
            );
          } else if (activeAccountUidRef.current === targetAcc.uid) {
            scheduleCloudSyncRetry(targetAcc);
          }
        });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', flushPendingSync);
      window.addEventListener('chibimate-native-resume', flushPendingSync);
    }
    return () => {
      clearCloudSyncRetryTimer();
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', flushPendingSync);
        window.removeEventListener('chibimate-native-resume', flushPendingSync);
      }
    };
  }, [applyAuthoritativeQuotaState, clearCloudSyncRetryTimer, scheduleCloudSyncRetry]);

  // ☁️ 日常遊玩全自動背景存檔（2 秒 Debounce Auto-Sync to Supabase `user_profiles`，失敗自動重試）：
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
        hasPendingCloudSyncRef.current = false;
        cloudSyncRetryCountRef.current = 0;
        clearCloudSyncRetryTimer();
        setCloudAccount((prev) =>
          prev.uid === targetAccount.uid
            ? { ...prev, lastSyncedAt: Date.now() }
            : prev
        );
      } else if (activeAccountUidRef.current === targetAccount.uid) {
        scheduleCloudSyncRetry(targetAccount);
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
    clearCloudSyncRetryTimer,
    scheduleCloudSyncRetry,
  ]);

  // H4 + H5 + M6: 啟動時與 Auth 狀態變更時透過真實 `supabase.auth.getSession()` 驗證身分，並執行嚴格帳號隔離的雲端同步
  useEffect(() => {
    let cancelled = false;
    let lastHandledDeepLinkUrl = '';

    const handleVerifiedSession = async (forceReload = false) => {
      const myGen = ++authSessionGenerationRef.current;
      const isStaleGen = () =>
        cancelled || authSessionGenerationRef.current !== myGen;
      const verifiedAcc = await getVerifiedSupabaseAccount();
      if (isStaleGen()) return;
      if (!verifiedAcc) {
        const prevUid = activeAccountUidRef.current;
        const wasPreviousLoggedInAccount = Boolean(
          prevUid && prevUid !== 'guest-local'
        );
        isCloudProfileHydratedRef.current = false;
        hydratedAccountUidRef.current = null;
        verifyingAccountUidRef.current = null;
        // P0-10 FIX: If a previous logged-in account's session expired on boot, lock switch guard & wipe ALL memory/VIP/BYOK/SSV state before degrading to guest-local!
        if (wasPreviousLoggedInAccount) {
          isSwitchingAccountRef.current = true;
          pendingSwitchUnlockRef.current = true;
          clearLocalUnlockedCharactersCache(prevUid);
          clearCustomGeminiApiKeyForAccount(prevUid);
          syncAdMobSsvUserId('');
          setRuntimeAdminFlag(false);
          activeAccountUidRef.current = 'guest-local';
          resetAllStateToCleanInitial({
            isAdmin: false,
            summonTickets: 0,
            hasClaimedBind: false,
            fishCount: 20,
          });
        } else {
          activeAccountUidRef.current = 'guest-local';
          unlockedCharactersRef.current = isDevPreviewOboMode
            ? [OBO_OWL_CHARACTER_ID]
            : [];
          setUnlockedCharacters(unlockedCharactersRef.current);
          setHasServerSuperVvvvvip(false);
          clearLocalUnlockedCharactersCache(prevUid);
          pruneUnauthorizedPaidCharacters([], 'guest-local');
          syncAdMobSsvUserId('');
          setRuntimeAdminFlag(false);
        }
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
        // 指引原則：不開 App 就主動跳登入／課金彈窗，等用戶主動碰到牆（例如額度 = 0 按召喚）才跳觸發點 2
        return;
      }

      setOnboardingAuthModalOpen(false);
      setGoogleBindGuideModalOpen(false);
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
      setRuntimeAdminFlag(isAdminUser);

      const finalAcc: UserCloudAccount = {
        ...verifiedAcc,
        email: normalizedEmail,
        isAdmin: isAdminUser,
      };

      // 【N10 訪客角色合併】保留訪客期間的自訂角色（含 await IDB 避免剛開 App 登入漏併），但所有貨幣與配額嚴格以後端 `user_quota_state` 為唯一真相！
      const prevUidBeforeSwitch = activeAccountUidRef.current;
      const wasGuestBeforeLogin =
        prevUidBeforeSwitch === 'guest-local' ||
        !prevUidBeforeSwitch;
      const wasSameAccountSession =
        !wasGuestBeforeLogin && prevUidBeforeSwitch === finalAcc.uid;
      let guestIdbChars: CharacterProfile[] = [];
      let guestIdbWallpapers: WallpaperConfig[] = [];
      if (wasGuestBeforeLogin) {
        const [gCol, gWps] = await Promise.all([
          loadCollectionFromIdb('guest-local').catch(() => null),
          loadCustomWallpapersFromIdb('guest-local').catch(() => null),
        ]);
        if (isStaleGen()) return;
        guestIdbChars = Array.isArray(gCol) ? gCol : [];
        guestIdbWallpapers = Array.isArray(gWps) ? gWps : [];
      }
      const combinedGuestCandidates =
        guestIdbChars.length > 0 ? guestIdbChars : collectionRef.current;
      const guestCustomCharsToMerge: CharacterProfile[] = wasGuestBeforeLogin
        ? combinedGuestCandidates.filter(
            (c) =>
              !isOfficialOriginalCharacterId(c.id) &&
              c.id !== OBO_OWL_CHARACTER_ID &&
              !c.isPaidCharacter
          )
        : [];

      // 同步通知 Android 原生 AdMob SSV 使用者識別碼
      syncAdMobSsvUserId(finalAcc.uid);

      // 只有在「切換帳號（guest -> Google 或 A 帳號 -> B 帳號）」時才鎖旗標、清除前一個帳號本地已解鎖快取並重置記憶體狀態；同帳號重開 App 絕不洗白回預設水月澪！
      if (!wasSameAccountSession) {
        clearLocalUnlockedCharactersCache(prevUidBeforeSwitch);
        clearLocalUnlockedCharactersCache(finalAcc.uid);
        activeAccountUidRef.current = finalAcc.uid;
        isSwitchingAccountRef.current = true;
        resetAllStateToCleanInitial({
          isAdmin: isAdminUser,
          summonTickets: 0,
          hasClaimedBind: false,
          fishCount: 20,
        });
      } else {
        activeAccountUidRef.current = finalAcc.uid;
      }
      setCloudAccount(finalAcc);

      try {
        // 3. 同步向後端領取「Google 綁定獎勵 (+1 張，終身單一 Google ID + IP 頻率限制 + 後台開關)」並讀取權威配額狀態
        const [bindBonusRes, initialFetchRes, localIdbCol, localIdbWps] =
          await Promise.all([
            claimGoogleBindBonusServer().catch(() => ({
              ok: false,
              granted: false,
              reason: 'network_error',
              state: undefined,
            })),
            fetchUserProfileWithStatusFromSupabase(finalAcc.uid, finalAcc.email),
            loadCollectionFromIdb(finalAcc.uid).catch(() => null),
            wasSameAccountSession
              ? loadCustomWallpapersFromIdb(finalAcc.uid).catch(() => null)
              : Promise.resolve(null),
          ]);
        if (isStaleGen()) return;
        const authoritativeState =
          bindBonusRes.state || (await fetchAuthoritativeQuotaState());
        if (isStaleGen()) return;

        // 🛡️ 防重裝誤判全新帳號保底：若後端配額表已證明此 Google 帳號為老玩家（已領過首綁禮或已有紀錄），但 user_profiles 首次查詢回傳 not_found，
        // 強制刷新一次 Supabase JWT 並重查 user_profiles，避免剛登入瞬間 Session 尚未掛載好而誤入「全新帳號洗白」分支！
        let fetchRes = initialFetchRes;
        const isConfirmedExistingAccount = Boolean(
          authoritativeState?.hasClaimedGoogleBindReward ||
            bindBonusRes.reason === 'already_claimed'
        );
        if (fetchRes.status === 'not_found' && isConfirmedExistingAccount) {
          await supabase.auth.refreshSession().catch(() => {});
          if (isStaleGen()) return;
          fetchRes = await fetchUserProfileWithStatusFromSupabase(
            finalAcc.uid,
            finalAcc.email
          );
          if (isStaleGen()) return;
        }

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

        // P0-11 FIX: ONLY enter Branch A when fetchRes.status === 'found'! Offline/error local mirror must NEVER unlock auto-sync or restore stale VIP/balances!
        if (fetchRes.status === 'found' && cloudProfile) {
          // 【情況 A：該 Google 帳號在雲端已有紀錄】
          cloudHydrationEpochRef.current += 1;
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
              (isProtectedCharacterId(c.id) || !deletedSet.has(c.id))
          );

          let mergedCloudCollection: CharacterProfile[] = cloudCharsFiltered;
          let finalActiveCharId = cloudProfile.activeCharacterId;
          let finalFishCount =
            typeof authoritativeState?.fishCount === 'number'
              ? authoritativeState.fishCount
              : typeof cloudProfile.fishCount === 'number'
              ? Math.max(0, Math.floor(cloudProfile.fishCount))
              : 20;
          let finalSummonTickets =
            typeof authoritativeState?.summonTickets === 'number'
              ? authoritativeState.summonTickets
              : typeof cloudProfile.summonTickets === 'number'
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
            // P2-4 FIX: Also merge guest custom wallpapers so logging in doesn't wipe custom room wallpapers
            if (guestIdbWallpapers.length > 0) {
              const existingWpIds = new Set(finalCustomWallpapers.map((w) => w.id));
              const newGuestWps = guestIdbWallpapers.filter(
                (w) => w?.id && !existingWpIds.has(w.id)
              );
              if (newGuestWps.length > 0) {
                finalCustomWallpapers = [...newGuestWps, ...finalCustomWallpapers];
              }
            }
            didMergeGuestProgress =
              newGuestChars.length > 0 || guestIdbWallpapers.length > 0;
            if (newGuestChars.length > 0) {
              finalActiveCharId = newGuestChars[0].id;
            }
          } else if (wasSameAccountSession) {
            // 同帳號重開 App（如番茄鐘倒數時關掉重開／上次離線或雲端同步失敗）：智慧合併本機與雲端，絕不退回預設水月澪或復活已刪角色！
            const studyCharId = getSavedActiveStudyCharacterId(finalAcc.uid);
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
            finalAcc.uid,
            authoritativeState?.unlockedCharacters
          );
          if (authoritativeState) {
            applyAuthoritativeQuotaState(authoritativeState, finalAcc.uid);
          }
          if (bindBonusRes.granted) {
            setGoogleBindRewardModalOpen(true);
          } else if (
            bindBonusRes.reason === 'ip_hourly_limit' ||
            bindBonusRes.reason === 'ip_daily_limit'
          ) {
            showFloatingRewardToast(
              '✅ Google 帳號已完成綁定',
              '同網路近期已領取過新手綁定禮，本次不重複發放召喚券',
              false,
              5000
            );
          }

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
          cloudHydrationEpochRef.current += 1;
          const deletedSet = new Set(loadDeletedCharacterIds(finalAcc.uid));
          const safeLocalChars =
            Array.isArray(localIdbCol) && localIdbCol.length > 0
              ? sanitizeCharacterCollectionList(
                  localIdbCol.filter(
                    (c) =>
                      c &&
                      (isProtectedCharacterId(c.id) ||
                        !deletedSet.has(c.id))
                  )
                )
              : collectionRef.current;
          const studyCharId = getSavedActiveStudyCharacterId(finalAcc.uid);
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
            hasClaimedGoogleBindReward: Boolean(
              authoritativeState?.hasClaimedGoogleBindReward
            ),
          });
          if (authoritativeState) {
            applyAuthoritativeQuotaState(authoritativeState, finalAcc.uid);
          }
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
          // 【情況 B：首次建立雲端角色存檔 — 綁定獎勵 (+1 券) 嚴格由後端 `claimGoogleBindBonusServer` 核發，前端絕不自行給票！】
          cloudHydrationEpochRef.current += 1;
          const nextUids = parsedClaimedUids.includes(finalAcc.uid)
            ? parsedClaimedUids
            : [...parsedClaimedUids, finalAcc.uid];
          setClaimedGoogleUids(nextUids);
          safeLocalStorageSetItem(
            STORAGE_KEYS.CLAIMED_GOOGLE_UIDS,
            JSON.stringify(nextUids)
          );

          const baseNewAccountPayload = createCleanInitialBackupPayload({
            isAdmin: isAdminUser,
            summonTickets: authoritativeState?.summonTickets ?? 0,
            hasClaimedGoogleBindReward: Boolean(
              authoritativeState?.hasClaimedGoogleBindReward || bindBonusRes.granted
            ),
            fishCount: authoritativeState?.fishCount ?? 20,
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

          if (guestCustomCharsToMerge.length > 0) {
            clearAccountLocalStorage('guest-local');
            clearAccountDataFromIdb('guest-local').catch(() => {});
            showFloatingRewardToast(
              '✅ 已將訪客期間獲得的角色合併至您的雲端帳號',
              undefined,
              false,
              5000
            );
          }

          restoreFromBackupPayload(
            cleanNewAccountPayload,
            finalAcc.email,
            finalAcc.uid,
            authoritativeState?.unlockedCharacters ?? []
          );
          if (authoritativeState) {
            applyAuthoritativeQuotaState(authoritativeState, finalAcc.uid);
          }
          if (bindBonusRes.granted) {
            setGoogleBindRewardModalOpen(true);
          } else if (
            bindBonusRes.reason === 'ip_hourly_limit' ||
            bindBonusRes.reason === 'ip_daily_limit'
          ) {
            showFloatingRewardToast(
              '✅ Google 帳號已完成綁定',
              '同網路近期已領取過新手綁定禮，本次不重複發放召喚券',
              false,
              5000
            );
          }

          const initSyncRes = await syncUserProfileToSupabase(
            finalAcc,
            cleanNewAccountPayload
          ).catch(() => ({ success: false }));
          if (isStaleGen()) return;
          setCloudAccount({
            ...finalAcc,
            lastSyncedAt: initSyncRes.success ? Date.now() : finalAcc.lastSyncedAt,
            hasClaimedGoogleBindReward: Boolean(
              authoritativeState?.hasClaimedGoogleBindReward || bindBonusRes.granted
            ),
          });
          hydratedAccountUidRef.current = finalAcc.uid;
          isCloudProfileHydratedRef.current = true;
          if (!initSyncRes.success) {
            scheduleCloudSyncRetry(finalAcc);
          }
        }
      } finally {
        if (authSessionGenerationRef.current === myGen) {
          verifyingAccountUidRef.current = null;
          isSwitchingAccountRef.current = false;
        }
      }
    };

    rehydrateSessionRef.current = handleVerifiedSession;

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
        hasPendingCloudSyncRef.current = false;
        cloudSyncRetryCountRef.current = 0;
        clearCloudSyncRetryTimer();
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
        const prevSignedOutUid = activeAccountUidRef.current;
        authSessionGenerationRef.current += 1;
        isSwitchingAccountRef.current = true;
        pendingSwitchUnlockRef.current = true;
        clearLocalUnlockedCharactersCache(prevSignedOutUid);
        clearCustomGeminiApiKeyForAccount(prevSignedOutUid);
        syncAdMobSsvUserId('');
        setRuntimeAdminFlag(false);
        activeAccountUidRef.current = 'guest-local';
        let savedGuestFish = 20;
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
  }, [
    clearCloudSyncRetryTimer,
    resetAllStateToCleanInitial,
    restoreFromBackupPayload,
    scheduleCloudSyncRetry,
    showBubble,
  ]);

  // =========================================================================
  // 🎁 主頁頂部自選橫幅廣告 (BannerAd) ＋ 每日簽到小魚乾翻倍（×2）核心控制與即時補發差額（P1-7 FIX：依帳號隔離）
  // =========================================================================
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED, cloudAccount.uid),
      String(bannerEnabled)
    );
  }, [bannerEnabled, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED_AT, cloudAccount.uid),
      String(topBannerEnabledAt)
    );
  }, [topBannerEnabledAt, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.BOOST_UNTIL, cloudAccount.uid),
      String(bannerBoostUntil)
    );
  }, [bannerBoostUntil, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ELAPSED_MS, cloudAccount.uid),
      String(bannerElapsedMs)
    );
  }, [bannerElapsedMs, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.START_BOOT_MS, cloudAccount.uid),
      String(bannerStartBootMs)
    );
  }, [bannerStartBootMs, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.SERVER_UNLOCK_AT, cloudAccount.uid),
      String(bannerServerUnlockAt)
    );
  }, [bannerServerUnlockAt, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.DISMISSED_DATE, cloudAccount.uid),
      bannerDismissedDate
    );
  }, [bannerDismissedDate, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.SNOOZE_UNTIL, cloudAccount.uid),
      String(bannerPromptSnoozeUntil)
    );
  }, [bannerPromptSnoozeUntil, cloudAccount.uid]);

  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    safeLocalStorageSetItem(
      getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, cloudAccount.uid),
      lastBannerDoubledDate
    );
  }, [lastBannerDoubledDate, cloudAccount.uid]);

  useEffect(() => {
    try {
      const uid = cloudAccount.uid;
      setBannerEnabled(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.ENABLED, uid)) ===
          'true'
      );
      const savedEnabledAt = Number(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.ENABLED_AT, uid))
      );
      const savedUntil = Number(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.BOOST_UNTIL, uid))
      );
      setTopBannerEnabledAt(
        Number.isFinite(savedEnabledAt) && savedEnabledAt > 0
          ? savedEnabledAt
          : Number.isFinite(savedUntil) && savedUntil > BANNER_LOCK_24H_MS
          ? savedUntil - BANNER_LOCK_24H_MS
          : 0
      );
      setBannerBoostUntil(
        Number.isFinite(savedUntil) && savedUntil > 0 ? savedUntil : 0
      );
      const savedElapsed = Number(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.ELAPSED_MS, uid))
      );
      setBannerElapsedMs(
        Number.isFinite(savedElapsed) && savedElapsed >= 0
          ? Math.floor(savedElapsed)
          : 0
      );
      const savedStartBoot = Number(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.START_BOOT_MS, uid))
      );
      setBannerStartBootMs(
        Number.isFinite(savedStartBoot) && savedStartBoot > 0
          ? Math.floor(savedStartBoot)
          : 0
      );
      const savedSrvUnlock = Number(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.SERVER_UNLOCK_AT, uid)
        )
      );
      setBannerServerUnlockAt(
        Number.isFinite(savedSrvUnlock) && savedSrvUnlock > 0
          ? Math.floor(savedSrvUnlock)
          : 0
      );
      setBannerDismissedDate(
        localStorage.getItem(
          getScopedStorageKey(BANNER_PREF_KEYS.DISMISSED_DATE, uid)
        ) || ''
      );
      const savedSnooze = Number(
        localStorage.getItem(getScopedStorageKey(BANNER_PREF_KEYS.SNOOZE_UNTIL, uid))
      );
      setBannerPromptSnoozeUntil(
        Number.isFinite(savedSnooze) && savedSnooze > 0 ? savedSnooze : 0
      );
      const savedDoubled =
        localStorage.getItem(
          getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, uid)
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

  // 🛡️ 指引護欄：番茄鐘進行中或 API 暫停（開發者破產欠條）期間，自動收起課金／綁定指引，絕不打擾或誘導付費
  useEffect(() => {
    if (isStudyRunning || isStudyFullscreen) {
      setSummon30sAdModalOpen(false);
      setGoogleBindGuideModalOpen(false);
      setChatLimitBanner(null);
      setEnergyCraftCelebrationModalOpen(false);
    }
  }, [isStudyRunning, isStudyFullscreen]);

  useEffect(() => {
    if (isImageGenPaused) {
      setSummon30sAdModalOpen(false);
      setGoogleBindGuideModalOpen(false);
    }
  }, [isImageGenPaused]);

  // 僅在主畫面待機且處於 24h 應援加成生效中顯示頂部橫幅；打開任何全螢幕面板或彈窗時自動 hideBanner，回到主頁自動 resumeBanner！(P2-3 FIX)
  const hasOverlayHidingBanner =
    isStudyFullscreen ||
    adminModalOpen ||
    reincarnationStep !== 0 ||
    summon30sAdModalOpen ||
    googleBindGuideModalOpen ||
    energyCraftCelebrationModalOpen ||
    Boolean(charLangTranslatePrompt) ||
    Boolean(studySettlementModal) ||
    Boolean(redeemCelebrationModal) ||
    imageGenPausedIouModalOpen ||
    Boolean(recoveryBroadcastModal) ||
    Boolean(billingDiagnosticModal) ||
    Boolean(pendingDeleteChar) ||
    oboIntruderEventOpen ||
    commercialModalOpen ||
    settingsModalOpen ||
    desktopPetModalOpen ||
    activeDrawer !== null ||
    magicWandModeOpen ||
    dailyCheckInModalOpen ||
    onboardingAuthModalOpen ||
    googleBindRewardModalOpen;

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
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED, cloudAccount.uid),
      'true'
    );
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED_AT, cloudAccount.uid),
      String(trustedNow)
    );
    setBannerBoostUntil(lockUntil);
    setBannerElapsedMs(0);
    setBannerStartBootMs(bootNow > 0 ? bootNow : 1);
    setBannerServerUnlockAt(lockUntil);
    setBannerDismissedDate('');
    setBannerPromptSnoozeUntil(0);

    const activeCopy = getLocalizedBannerBoostCopy(getCurrentLanguage());
    const activeVip = isVipActiveNow(isVip, vipExpiresAt);
    const bannerRetroDateKey =
      cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local'
        ? todayUtcStr
        : todayStr;

    if (
      hasCheckedInToday &&
      !hasCheckInBannerBoostToday &&
      lastBannerDoubledDate !== bannerRetroDateKey
    ) {
      const diffFish = activeVip ? 10 : 5;
      const nextFish = fishCountRef.current + diffFish;
      fishCountRef.current = nextFish;
      setFishCount(nextFish);
      setHasCheckInBannerBoostToday(true);
      setLastBannerDoubledDate(bannerRetroDateKey);
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.FISH_COUNT, cloudAccount.uid),
        String(nextFish)
      );
      safeLocalStorageSetItem(
        getScopedStorageKey(STORAGE_KEYS.BANNER_DOUBLED_DATE, cloudAccount.uid),
        bannerRetroDateKey
      );

      if (cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local') {
        const retroUid = cloudAccount.uid;
        void claimActivityFishServer('banner_retro', diffFish)
          .then((res) => {
            if (activeAccountUidRef.current !== retroUid || isSwitchingAccountRef.current) {
              return;
            }
            if (res.state) {
              applyAuthoritativeQuotaState(res.state, retroUid);
            } else if (!res.ok) {
              const rolledBack = Math.max(0, fishCountRef.current - diffFish);
              fishCountRef.current = rolledBack;
              setFishCount(rolledBack);
              setHasCheckInBannerBoostToday(false);
            }
          })
          .catch(() => {
            if (activeAccountUidRef.current !== retroUid || isSwitchingAccountRef.current) {
              return;
            }
            const rolledBack = Math.max(0, fishCountRef.current - diffFish);
            fishCountRef.current = rolledBack;
            setFishCount(rolledBack);
            setHasCheckInBannerBoostToday(false);
          });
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
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED, cloudAccount.uid),
      'false'
    );
    safeLocalStorageSetItem(
      getScopedStorageKey(BANNER_PREF_KEYS.ENABLED_AT, cloudAccount.uid),
      '0'
    );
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

  // 📅 執行每日登入簽到 ＆ 10 日累計里程碑獎勵發放（完全後端權威 UTC 校驗，杜絕清快取/改時鐘刷簽到！）
  const handleClaimDailyCheckIn = async (): Promise<string> => {
    if (dailyCheckInMutexRef.current) {
      return '';
    }
    dailyCheckInMutexRef.current = true;

    try {
      if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
        const loginMsg = '請先登入綁定 Google 帳號再進行每日簽到領獎喔！';
        showBubble(loginMsg, 'NORMAL', false, 5000);
        setOnboardingAuthModalOpen(true);
        return loginMsg;
      }

      const secCopy = getLocalizedSecurityGuardCopy(getCurrentLanguage());
      if (!isDeviceOnlineForAd()) {
        showFloatingRewardToast(secCopy.offlineRewardNotice, undefined, false, 4500);
        showBubble(secCopy.offlineRewardNotice, 'PANIC', true, 5000);
        return secCopy.offlineRewardNotice;
      }

      const boostActiveNow = isBannerBoostActive;
      const serverRes = await claimDailyCheckInServer(boostActiveNow);
      if (serverRes.state) {
        applyAuthoritativeQuotaState(serverRes.state, cloudAccount.uid);
      }

      if (!serverRes.ok) {
        if (
          serverRes.error === 'ALREADY_CHECKED_IN' ||
          serverRes.error === 'ALREADY_CHECKED_IN_TODAY'
        ) {
          const todayLocal = getLocalDateKey();
          lastCheckInDateRef.current = todayLocal;
          setLastCheckInDate(todayLocal);
          return tr('✅ 今日已簽到 (明日再來)');
        }
        const errMsg =
          serverRes.error === 'AUTH_REQUIRED'
            ? '請先重新登入 Google 帳號後再簽到！'
            : secCopy.offlineRewardNotice;
        showBubble(errMsg, 'PANIC', false, 5000);
        return errMsg;
      }

      const nextTotalDays = serverRes.totalCheckInDays || totalCheckInDays + 1;
      const isMilestone10 = Boolean(serverRes.isMilestone10);
      const activeVip = Boolean(serverRes.isVip);
      const grantedFish = serverRes.grantedFish || 5;
      const todayLocal = getLocalDateKey();
      lastCheckInDateRef.current = todayLocal;
      setLastCheckInDate(todayLocal);
      setLastVipDailyDate(todayLocal);
      if (boostActiveNow) {
        setLastBannerDoubledDate(todayLocal);
      }

      let summaryMsg = '';
      if (boostActiveNow) {
        if (isMilestone10 && activeVip) {
          summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！⚡ 應援翻倍生效中（×2）：已領取 VIP 今日 +20 🐟 ＋ VIP 里程碑加碼寶箱 +100 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +${grantedFish} 🐟 與 🎟️x1）！`;
        } else if (isMilestone10) {
          summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！⚡ 應援翻倍生效中（×2）：已領取今日 +10 🐟 ＋ 里程碑寶箱 +50 🐟（當日共得 +${grantedFish} 🐟）！`;
        } else if (activeVip) {
          summaryMsg = `👑 每日簽到成功（累計第 ${nextTotalDays} 天）！⚡ 應援翻倍生效中（×2）：已領取 Mochi VIP 翻倍獎勵 +${grantedFish} 🐟 聊天小魚乾！`;
        } else {
          summaryMsg = `🎁 每日簽到成功（累計第 ${nextTotalDays} 天）！⚡ 應援翻倍生效中（×2）：已免費獲得 +${grantedFish} 🐟 聊天小魚乾！`;
        }
      } else if (isMilestone10 && activeVip) {
        summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！已領取 VIP 今日 +10 🐟 ＋ VIP 里程碑加碼寶箱 +100 🐟 ＋【🎟️ 魔法召喚券 x 1 張】（當日共得 +${grantedFish} 🐟 與 🎟️x1）！`;
      } else if (isMilestone10) {
        summaryMsg = `🎉 恭喜累計簽到滿 ${nextTotalDays} 天里程碑！已領取今日 +5 🐟 ＋ 里程碑寶箱 +50 🐟（當日共得 +${grantedFish} 🐟）！`;
      } else if (activeVip) {
        summaryMsg = `👑 每日簽到成功（累計第 ${nextTotalDays} 天）！已領取 Mochi VIP 專屬獎勵：+${grantedFish} 🐟 聊天小魚乾！`;
      } else {
        summaryMsg = `🎁 每日簽到成功（累計第 ${nextTotalDays} 天）！已免費獲得 +${grantedFish} 🐟 聊天小魚乾！`;
      }

      const localizedSummary = tr(summaryMsg);
      setCheckInCelebrationMsg(localizedSummary);
      showBubble(summaryMsg, 'HAPPY', false, 7000);
      return localizedSummary;
    } finally {
      dailyCheckInMutexRef.current = false;
    }
  };

  /**
   * ⚡ 【激勵廣告集能量換召喚券】
   * 每日上限 2 次（UTC 重置）、6 顆能量（3 天）自動合成 1 張召喚券、前後端 30 秒冷卻 + Loading 鎖定 + AdMob SSV 連動；
   * 即使全服生圖暫停 (`isImageGenPaused`) 期間，仍可正常看廣告累積能量與合成召喚券！
   */
  const handleWatchEnergyAd = async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (energyAdMutexRef.current || isWatchingEnergyAd) {
      return { ok: false, message: '廣告載入中，請稍候...' };
    }
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      setOnboardingAuthModalOpen(true);
      const msg = '請先登入綁定 Google 帳號，才能安全累積能量並合成召喚券！';
      showBubble(msg, 'NORMAL', false, 5000);
      return { ok: false, message: msg };
    }
    if (!isAdmin && dailyAdWatchCount >= MAX_DAILY_ENERGY_ADS) {
      const msg = `今日已集滿 ${MAX_DAILY_ENERGY_ADS}/${MAX_DAILY_ENERGY_ADS} 次能量（每日 UTC 00:00 重置），明天再來集氣吧！`;
      showBubble(msg, 'NORMAL', false, 5000);
      return { ok: false, message: msg };
    }
    if (!isAdmin && energyAdCooldownSec > 0) {
      return {
        ok: false,
        message: `⏳ 請等待 ${energyAdCooldownSec} 秒冷卻後再觀看下一支廣告`,
      };
    }
    if (!isAdmin && !isDeviceOnlineForAd()) {
      showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
      return { ok: false, message: OFFLINE_FREE_SUPPLY_NOTICE };
    }

    energyAdMutexRef.current = true;
    setIsWatchingEnergyAd(true);
    try {
      // P0-7 FIX: Generate clientNonce before showing Rewarded Ad and pass it into both AdMob SSV customData and server claim
      const clientTxId = `energy_${cloudAccount.uid.slice(0, 8)}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      if (!isAdmin) {
        syncAdMobSsvUserId(cloudAccount.uid);
        const adRes = await showRewardVideoAd('energy_orb_rewarded', clientTxId);
        if (adRes.status === 'dismissed_early') {
          prepareRewardVideoAd();
          const msg = '⚠️ 獎勵影片尚未看完，完整觀看即可獲得 +1 顆召喚能量⚡！';
          showBubble(msg, 'NORMAL', false, 4500);
          return { ok: false, message: msg };
        }
        if (adRes.failureReason === 'offline') {
          showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
          return { ok: false, message: OFFLINE_FREE_SUPPLY_NOTICE };
        }
        if (adRes.status !== 'rewarded' || adRes.earnedReward !== true) {
          prepareRewardVideoAd();
          showBubble(AD_PREPARING_RETRY_NOTICE, 'NORMAL', false, 4500);
          return { ok: false, message: AD_PREPARING_RETRY_NOTICE };
        }
      }

      const claimRes = await claimEnergyAdServer({
        txId: clientTxId,
        adUnitId: getAdMobRewardedAdUnitId(),
      });

      if (claimRes.state) {
        applyAuthoritativeQuotaState(claimRes.state, cloudAccount.uid);
      }

      if (!claimRes.ok) {
        if (
          claimRes.error === 'SSV_PENDING' ||
          claimRes.error === 'SSV_REQUIRED'
        ) {
          await new Promise((r) => window.setTimeout(r, 1800));
          const refreshed = await fetchAuthoritativeQuotaState();
          if (refreshed) {
            applyAuthoritativeQuotaState(refreshed, cloudAccount.uid);
          }
          const msg = '⏳ 正在等待 Google AdMob 伺服器核發回調，請稍候 2 秒確認能量入帳！';
          showBubble(msg, 'NORMAL', false, 5000);
          return { ok: true, message: msg };
        }
        if (claimRes.error === 'COOLDOWN_ACTIVE') {
          const waitSec =
            claimRes.retryAfterSeconds || AD_REWARD_COOLDOWN_SECONDS;
          setEnergyAdCooldownSec(waitSec);
          return {
            ok: false,
            message: `⏳ 請等待 ${waitSec} 秒冷卻後再觀看下一支廣告`,
          };
        }
        if (claimRes.error === 'DAILY_ENERGY_AD_LIMIT_REACHED') {
          return {
            ok: false,
            message: `今日已集滿 ${MAX_DAILY_ENERGY_ADS}/${MAX_DAILY_ENERGY_ADS} 次能量（明日 UTC 00:00 重置）！`,
          };
        }
        return {
          ok: false,
          message: '⚠️ 伺服器暫時無法入帳能量，請檢查網路連線後再試',
        };
      }

      prepareRewardVideoAd();
      if (!isAdmin) {
        setEnergyAdCooldownSec(
          Math.max(
            AD_REWARD_COOLDOWN_SECONDS,
            claimRes.state?.energyAdCooldownRemainingSec || 0
          )
        );
      }

      if (claimRes.craftedTicket) {
        const msg = `🎉 能量集滿 ${ENERGY_ORBS_PER_TICKET} 顆！已自動合成 +1 張 🎟️ 魔法召喚券（目前持有 ${claimRes.state?.summonTickets ?? summonTicketsRef.current} 張）！`;
        setSummon30sAdModalOpen(false);
        const celebGuard = canShowMonetizationGuide({
          guideId: 'energy_crafted',
          isUserInitiatedAction: true,
          isApiPaused: false,
          isPomodoroActive: isStudyRunning || isStudyFullscreen,
          accountUid: cloudAccount.uid,
        });
        if (celebGuard.allowed) {
          setEnergyCraftCelebrationModalOpen(true);
        } else {
          showFloatingRewardToast('🎟️ 能量合成成功！', msg, true, 6500);
        }
        showBubble(msg, 'HAPPY', false, 7000);
        return { ok: true, message: msg };
      }

      const orbs = claimRes.state?.adEnergyCount ?? 0;
      const watched = claimRes.state?.dailyAdWatchCount ?? 0;
      const msg = `⚡ 已收集 +1 顆召喚能量！（進度 ${orbs}/${ENERGY_ORBS_PER_TICKET} 顆 · 今日 ${watched}/${MAX_DAILY_ENERGY_ADS} 次）`;
      showFloatingRewardToast('⚡ 獲得召喚能量 +1', msg, false, 4500);
      showBubble(msg, 'HAPPY', false, 5000);
      return { ok: true, message: msg };
    } finally {
      setIsWatchingEnergyAd(false);
      energyAdMutexRef.current = false;
    }
  };

  /**
   * 🐟 【看廣告補小魚乾繼續聊 (+10🐟，每日上限 2 次，與集能量分開計次)】
   * 小魚乾可跨日保留，並同步提高免費用戶當日聊天上限 +10 則（20 → 30 → 40），前後端 30 秒冷卻 + Loading 鎖定！
   */
  const handleWatchChatFishAd = async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (chatFishAdMutexRef.current || isWatchingChatAd) {
      return { ok: false, message: '廣告載入中，請稍候...' };
    }
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      setChatLimitBanner(null);
      setOnboardingAuthModalOpen(true);
      const msg = '請先登入綁定 Google 帳號，再看廣告領取小魚乾喔！';
      showBubble(msg, 'NORMAL', false, 5000);
      return { ok: false, message: msg };
    }
    if (!isAdmin && dailyChatAdWatchCount >= MAX_DAILY_CHAT_REFILL_ADS) {
      const msg = `今日小魚乾補聊廣告已達上限（${MAX_DAILY_CHAT_REFILL_ADS}/${MAX_DAILY_CHAT_REFILL_ADS} 次，明日 UTC 00:00 重置），或升級月卡享每日 40 則！`;
      showBubble(msg, 'NORMAL', false, 5500);
      return { ok: false, message: msg };
    }
    if (!isAdmin && chatAdCooldownSec > 0) {
      return {
        ok: false,
        message: `⏳ 請等待 ${chatAdCooldownSec} 秒冷卻後再觀看下一支廣告`,
      };
    }
    if (!isAdmin && !isDeviceOnlineForAd()) {
      showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
      return { ok: false, message: OFFLINE_FREE_SUPPLY_NOTICE };
    }

    chatFishAdMutexRef.current = true;
    setIsWatchingChatAd(true);
    try {
      if (!isAdmin) {
        const adRes = await showInterstitialWithFallback(
          'store_fish_interstitial_5s'
        );
        if (adRes.failureReason === 'offline') {
          showBubble(OFFLINE_FREE_SUPPLY_NOTICE, 'PANIC', false, 4500);
          return { ok: false, message: OFFLINE_FREE_SUPPLY_NOTICE };
        }
        if (!adRes.completed) {
          prepareInterstitial();
          showBubble(AD_PREPARING_RETRY_NOTICE, 'NORMAL', false, 4500);
          return { ok: false, message: AD_PREPARING_RETRY_NOTICE };
        }
      }

      const clientTxId = `chatfish_${cloudAccount.uid}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      const claimRes = await claimChatFishAdServer({
        txId: clientTxId,
        adUnitId: getAdMobInterstitialAdUnitId(),
      });

      if (claimRes.state) {
        applyAuthoritativeQuotaState(claimRes.state, cloudAccount.uid);
      }

      if (!claimRes.ok) {
        if (
          claimRes.error === 'SSV_PENDING' ||
          claimRes.error === 'SSV_REQUIRED'
        ) {
          await new Promise((r) => window.setTimeout(r, 1800));
          const refreshed = await fetchAuthoritativeQuotaState();
          if (refreshed) {
            applyAuthoritativeQuotaState(refreshed, cloudAccount.uid);
          }
          const msg = '⏳ 正在等待 AdMob 伺服器驗證回調，請稍候 2 秒確認小魚乾入帳！';
          showBubble(msg, 'NORMAL', false, 5000);
          return { ok: true, message: msg };
        }
        if (claimRes.error === 'COOLDOWN_ACTIVE') {
          const waitSec =
            claimRes.retryAfterSeconds || AD_REWARD_COOLDOWN_SECONDS;
          setChatAdCooldownSec(waitSec);
          return {
            ok: false,
            message: `⏳ 請等待 ${waitSec} 秒冷卻後再觀看下一支廣告`,
          };
        }
        if (claimRes.error === 'DAILY_CHAT_AD_LIMIT_REACHED') {
          return {
            ok: false,
            message: `今日補聊廣告已達上限（${MAX_DAILY_CHAT_REFILL_ADS}/${MAX_DAILY_CHAT_REFILL_ADS} 次），明天再來或升級月卡！`,
          };
        }
        return {
          ok: false,
          message: '⚠️ 伺服器暫時無法發放小魚乾，請檢查網路連線後再試',
        };
      }

      prepareInterstitial();
      setChatLimitBanner(null);
      if (!isAdmin) {
        setChatAdCooldownSec(
          Math.max(
            AD_REWARD_COOLDOWN_SECONDS,
            claimRes.state?.chatAdCooldownRemainingSec || 0
          )
        );
      }

      const used = claimRes.state?.dailyChatAdWatchCount ?? 0;
      const msg = `🎉 已獲得 +${CHAT_REFILL_FISH_PER_AD} 🐟 小魚乾（可跨日保留，今日補聊廣告 ${used}/${MAX_DAILY_CHAT_REFILL_ADS} 次）！繼續來聊天吧✨`;
      showFloatingRewardToast('🐟 小魚乾補聊成功！', msg, false, 4800);
      showBubble(msg, 'HAPPY', false, 5500);
      return { ok: true, message: msg };
    } finally {
      setIsWatchingChatAd(false);
      chatFishAdMutexRef.current = false;
    }
  };

  const handleClaim5SecAdFish = () => {
    void handleWatchChatFishAd();
  };

  // 🌐 判斷角色是否為「自訂／AI 生成／原圖直出」角色（官方 4 位角色會自動切換多國語言，不需看廣告翻譯）
  const isCustomTranslatableCharacter = useCallback(
    (c?: CharacterProfile | null): boolean => {
      if (!c) return false;
      return !isProtectedCharacterId(c.id) && !isOboOwlCharacter(c);
    },
    []
  );

  // 🌐 切換語言時或點擊角色設定「翻譯台詞」時，詢問是否以通道 D 插頁式獎勵廣告 (5354046379) 翻譯自訂角色預設台詞
  const openCharacterLanguageTranslatePrompt = useCallback(
    (targetChar: CharacterProfile, targetLang: LanguageCode) => {
      if (!isCustomTranslatableCharacter(targetChar)) return;
      const sourceLang = inferCharacterVoicePackLanguage(targetChar);
      if (sourceLang === targetLang) return;
      if (!isAdmin && !hasCustomGeminiApiKey() && !isVipActiveNow(isVip, vipExpiresAt)) {
        prepareRewardedInterstitialAd();
      }
      setCharLangTranslateError(null);
      setCharLangTranslatePrompt({
        characterId: targetChar.id,
        characterName: targetChar.name,
        sourceLang,
        targetLang,
        freeRetryAfterAd: false,
      });
    },
    [isCustomTranslatableCharacter, isAdmin, isVip, vipExpiresAt]
  );

  const handleLanguageSelectedByUser = useCallback(
    (nextLang: LanguageCode, prevLang: LanguageCode) => {
      if (nextLang === prevLang) return;
      const activeChar = characterRef.current;
      if (!isCustomTranslatableCharacter(activeChar)) return;
      const currentCharLang = inferCharacterVoicePackLanguage(activeChar);
      if (currentCharLang !== nextLang) {
        openCharacterLanguageTranslatePrompt(activeChar, nextLang);
      }
    },
    [isCustomTranslatableCharacter, openCharacterLanguageTranslatePrompt]
  );

  // 🌐 執行通道 D 插頁式獎勵廣告 (5354046379) 並翻譯自訂角色預設台詞包
  const handleExecuteCharacterLanguageTranslation = async () => {
    if (!charLangTranslatePrompt || charLangTranslateMutexRef.current) return;
    const targetCharId = charLangTranslatePrompt.characterId;
    const targetLang = charLangTranslatePrompt.targetLang;
    const startAccountUid = activeAccountUidRef.current;
    const targetChar = collectionRef.current.find((c) => c.id === targetCharId);
    if (!targetChar) {
      setCharLangTranslatePrompt(null);
      setCharLangTranslateError(null);
      return;
    }

    const usingByok = hasCustomGeminiApiKey();
    if (!usingByok && (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local')) {
      setCharLangTranslatePrompt(null);
      setOnboardingAuthModalOpen(true);
      showBubble(
        '請先登入綁定 Google 帳號後，即可免費看短廣告將角色台詞翻譯成新語言！',
        'NORMAL',
        false,
        5500
      );
      return;
    }

    if (!isAdmin && !isDeviceOnlineForAd()) {
      setCharLangTranslateError(tr(OFFLINE_FREE_SUPPLY_NOTICE));
      return;
    }

    const isVipNow = isVipActiveNow(isVip, vipExpiresAt);
    const skipAd =
      isAdmin ||
      usingByok ||
      isVipNow ||
      Boolean(charLangTranslatePrompt.freeRetryAfterAd);

    charLangTranslateMutexRef.current = true;
    setCharLangTranslateError(null);
    setIsTranslatingCharLang(true);

    try {
      if (!skipAd) {
        const adRes = await showRewardedInterstitialAd('translate_character_lang');
        if (adRes.status === 'dismissed_early') {
          prepareRewardedInterstitialAd();
          setCharLangTranslateError(
            tr('⚠️ 短廣告尚未看完，完整觀看即可免費翻譯角色預設台詞！')
          );
          return;
        }
        if (adRes.failureReason === 'offline') {
          setCharLangTranslateError(tr(OFFLINE_FREE_SUPPLY_NOTICE));
          return;
        }
        if (adRes.status !== 'rewarded' || adRes.earnedReward !== true) {
          prepareRewardedInterstitialAd();
          setCharLangTranslateError(tr(AD_PREPARING_RETRY_NOTICE));
          return;
        }
        // 看完廣告立即標記免重看保護：萬一後續網路抖動翻譯失敗，可免費重試不白看廣告！
        setCharLangTranslatePrompt((prev) =>
          prev ? { ...prev, freeRetryAfterAd: true } : prev
        );
        prepareRewardedInterstitialAd();
      }

      const translated = await translateCharacterProfileToLanguage(
        targetChar,
        targetLang
      );

      // P1-16 FIX: Re-verify account & character existence after async awaits, preserving latest affection/sprites
      if (
        activeAccountUidRef.current !== startAccountUid ||
        isSwitchingAccountRef.current
      ) {
        setCharLangTranslatePrompt(null);
        setCharLangTranslateError(null);
        return;
      }
      const latestTargetChar = collectionRef.current.find(
        (c) => c.id === targetCharId
      );
      if (!latestTargetChar) {
        setCharLangTranslatePrompt(null);
        setCharLangTranslateError(null);
        return;
      }

      const updatedChar: CharacterProfile = {
        ...latestTargetChar,
        personalityTag:
          translated.personalityTag ?? latestTargetChar.personalityTag,
        customPersonality:
          translated.customPersonality ?? latestTargetChar.customPersonality,
        userTitle:
          translated.userTitle !== undefined
            ? translated.userTitle
            : latestTargetChar.userTitle,
        customDailyLines:
          translated.customDailyLines !== undefined
            ? translated.customDailyLines
            : latestTargetChar.customDailyLines,
        voicePack: translated.voicePack,
        voicePackLang: translated.voicePackLang,
      };

      const nextCollection = collectionRef.current.map((item) =>
        item.id === updatedChar.id ? updatedChar : item
      );
      setCollection(nextCollection);
      const isStillActiveChar = characterRef.current.id === updatedChar.id;
      if (isStillActiveChar) {
        setCharacter(updatedChar);
        if (updatedChar.userTitle !== undefined) {
          setNicknameInput(updatedChar.userTitle);
        }
        if (updatedChar.customDailyLines !== undefined) {
          setDesktopCustomLinesDraft(updatedChar.customDailyLines);
        }
      }
      triggerImmediateCollectionSync(
        nextCollection,
        isStillActiveChar ? updatedChar : characterRef.current
      );
      if (isStillActiveChar) {
        void syncCharacterToDesktopNative(
          updatedChar,
          loadDesktopPetSettings()
        ).catch(() => {});
      }

      setCharLangTranslatePrompt(null);
      setCharLangTranslateError(null);
      const targetLangLabel = getCurrentLanguageOption(targetLang).nativeName;
      showFloatingRewardToast(
        tr('🌐 角色台詞翻譯完成！'),
        tr(`已將「${updatedChar.name}」的預設台詞更新為 ${targetLangLabel} ✨`),
        true,
        5200
      );
      if (isStillActiveChar) {
        const firstLine =
          updatedChar.voicePack?.pet?.[0] ||
          updatedChar.voicePack?.idle?.[0] ||
          '✨';
        showBubble(firstLine, 'HAPPY', false, 6000);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : tr('⚠️ 翻譯伺服器暫時忙碌，原本台詞已完整保留，請點按鈕免費重試！');
      setCharLangTranslateError(msg);
    } finally {
      setIsTranslatingCharLang(false);
      charLangTranslateMutexRef.current = false;
    }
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
      const unlockCharId =
        product.unlockCharacterId ||
        (product.sku === OBO_OWL_UNLOCK_SKU ? OBO_OWL_CHARACTER_ID : '');

      const nextFish = fishCountRef.current + addedFish;
      const nextTickets = summonTicketsRef.current + addedTickets;

      if (unlockCharId) {
        mergeUnlockedCharacterIds([unlockCharId], cloudAccount.uid);
        if (unlockCharId === OBO_OWL_CHARACTER_ID) {
          const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
          setCollection((prev) =>
            prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
              ? prev
              : [...prev, oboProfile]
          );
          desiredActiveCharacterIdRef.current = oboProfile.id;
          setActiveCharacterId(oboProfile.id);
          setCharacter(oboProfile);
          setDesktopCharNameDraft(oboProfile.name);
          setNicknameInput(getEffectiveUserTitle(oboProfile));
          setDesktopCustomLinesDraft('');
        }
      }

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
      if (unlockCharId === OBO_OWL_CHARACTER_ID) {
        successMsg =
          '🦉 歐波鷹已永久解鎖報到！✌️「唉，老東家 OvOy 倒了沒辦法，看在 $2.99 的份上大叔就來陪你打工啦，平常多互動會挖出很多彩蛋喔！」';
      } else if (grantsVip) {
        successMsg = `👑 已成功開通【Mochi VIP 月卡】！首日贈送 +${addedTickets} 張 🎟️ 魔法召喚券已入帳，並已同步備份至雲端✨`;
      } else if (addedTickets > 0) {
        successMsg = `🎟️ 購買成功！已獲得 +${addedTickets} 張魔法召喚券（目前持有 ${nextTickets} 張）✨`;
      } else if (addedFish > 0) {
        successMsg = `🐟 購買成功！已入帳 +${addedFish} 條聊天小魚乾（目前持有 ${nextFish} 🐟）✨`;
      } else {
        successMsg = `🎉 已完成購買「${product.title}」！`;
      }

      showBubble(
        successMsg,
        unlockCharId === OBO_OWL_CHARACTER_ID ? 'PEACE' : 'HAPPY',
        false,
        7500
      );
    },
    [
      isAdmin,
      vipExpiresAt,
      lastVipMonthlyGrantMonth,
      cloudAccount,
      hasClaimedGoogleBindReward,
      buildCurrentBackupPayload,
      mergeUnlockedCharacterIds,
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

    const isDevLocalWebmaster =
      import.meta.env.DEV &&
      isLocalhostWebmasterDevMode(cloudAccount.email, isAdmin);
    if (
      !isDevLocalWebmaster &&
      (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local')
    ) {
      const loginFirstMsg =
        '為確保購買的召喚券與 VIP 永久綁定並受伺服器安全驗證，請先登入 Google 帳號後再結帳！';
      showHighZBillingToast(
        'warn',
        '請先登入 Google 帳號',
        loginFirstMsg,
        5500
      );
      showBubble(loginFirstMsg, 'NORMAL', false, 5500);
      setOnboardingAuthModalOpen(true);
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

      const billingRes = await launchNativeGooglePlayBilling(
        product,
        cloudAccount.uid
      );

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
              ownerUid: cloudAccount.uid,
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
          if (serverVerify.status === 'already_claimed') {
            // 僅在同帳號重複送出消耗型憑證時才補完成原生確認；若該憑證已綁定其他帳號，絕不消耗/操作原購買者的 Google Play 憑證！
            if (!serverVerify.boundToOtherAccount) {
              finishVerifiedNativePurchase(
                verifiedProductType,
                cleanPurchaseToken,
                verifiedProductId
              );
            }
            fetchAuthoritativeQuotaState()
              .then(
                (s) => s && applyAuthoritativeQuotaState(s, cloudAccount.uid)
              )
              .catch(() => {});
          }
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

        // ✅ 後端已原子入帳至 user_quota_state：先消耗/確認原生憑證（限定角色走 inapp_ack 永久確認），再直接套用後端權威狀態（絕不前端重複加票！）
        removePendingPlayReceipt(cleanPurchaseToken);
        finishVerifiedNativePurchase(
          verifiedProductType,
          cleanPurchaseToken,
          verifiedProductId
        );
        const unlockedCharFromPurchase =
          serverVerify.unlockedCharacterId ||
          product.unlockCharacterId ||
          (verifiedProductId === OBO_OWL_UNLOCK_SKU ? OBO_OWL_CHARACTER_ID : '');
        if (unlockedCharFromPurchase) {
          mergeUnlockedCharacterIds([unlockedCharFromPurchase], cloudAccount.uid);
          if (unlockedCharFromPurchase === OBO_OWL_CHARACTER_ID) {
            const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
            setCollection((prev) =>
              prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
                ? prev
                : [...prev, oboProfile]
            );
            desiredActiveCharacterIdRef.current = oboProfile.id;
            setActiveCharacterId(oboProfile.id);
            setCharacter(oboProfile);
            setDesktopCharNameDraft(oboProfile.name);
            setNicknameInput(getEffectiveUserTitle(oboProfile));
            setDesktopCustomLinesDraft('');
            setCommercialModalOpen(false);
            setActiveDrawer(null);
          }
        }
        if (serverVerify.state) {
          applyAuthoritativeQuotaState(
            serverVerify.state as unknown as AuthoritativeQuotaState,
            cloudAccount.uid
          );
          const grantsVip =
            product.grantsVip || product.sku === 'mochi_vip_monthly';
          const grantedTickets =
            typeof serverVerify.grantedTickets === 'number'
              ? serverVerify.grantedTickets
              : product.rewardTickets || 0;
          const grantedFish =
            typeof serverVerify.grantedFish === 'number'
              ? serverVerify.grantedFish
              : product.rewardFish || 0;
          const successMsg =
            unlockedCharFromPurchase === OBO_OWL_CHARACTER_ID
              ? '🦉 伺服器驗單成功！限定 Live2D 角色【歐波鷹】已永久解鎖報到✌️「好啦，看在 $2.99 的份上大叔勉為其難下來陪你！」'
              : grantsVip
              ? `👑 已通過伺服器驗證開通【Mochi VIP 月卡】！${
                  grantedTickets > 0
                    ? `首期 +${grantedTickets} 張召喚券已入帳！`
                    : 'VIP 權益已生效！'
                }`
              : grantedTickets > 0
              ? `🎟️ 伺服器驗單成功！已入帳 +${grantedTickets} 張魔法召喚券✨`
              : grantedFish > 0
              ? `🐟 伺服器驗單成功！已入帳 +${grantedFish} 條小魚乾✨`
              : `🎉 「${localizedTitle}」驗證發貨完成！`;
          showBubble(
            successMsg,
            unlockedCharFromPurchase === OBO_OWL_CHARACTER_ID ? 'PEACE' : 'HAPPY',
            false,
            7500
          );
        } else {
          await completeVerifiedOrSandboxPurchase(product, {
            serverExpiresAt: serverVerify.expiresAt,
            orderId: serverVerify.orderId,
          });
        }
        showHighZBillingToast(
          'success',
          `🎉 購買完成：${localizedTitle}`,
          `商品 [${verifiedProductId}] 已透過 Google Play 伺服器驗證並發貨完成！`,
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

    // 🛡️ 嚴格 Fail-Closed 恢復購買：每一筆原生 Google Play 憑證與本地待驗佇列，
    // 皆必須攜帶有效 `purchaseToken` 並通過 `verify-play-purchase` 伺服器驗證後才入帳與消耗，絕不盲信客戶端旗標！
    let restoredFromServer = false;
    let unavailableCount = 0;
    let alreadyClaimedByOtherCount = 0;
    let alreadyClaimedRejectMsg = '';

    let accessToken: string | null = null;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      accessToken = sessionData?.session?.access_token || null;
    } catch {
      accessToken = null;
    }

    const receiptsToVerifyMap = new Map<
      string,
      {
        productId: string;
        productType: 'inapp' | 'subs';
        purchaseToken: string;
        obfuscatedAccountId?: string;
      }
    >();

    for (const pending of loadPendingPlayReceipts()) {
      const tok = (pending.purchaseToken || '').trim();
      const pendingOwner = (pending.ownerUid || '').trim();
      // 🔒 嚴格隔離：本機待驗憑證若明確屬於其他帳號，絕不提交給當前帳號嘗試恢復或搶綁！
      if (
        pendingOwner &&
        cloudAccount.uid &&
        cloudAccount.uid !== 'guest-local' &&
        pendingOwner !== cloudAccount.uid
      ) {
        continue;
      }
      if (tok) {
        receiptsToVerifyMap.set(tok, {
          productId: pending.productId,
          productType: pending.productType,
          purchaseToken: tok,
          ...(pendingOwner ? { obfuscatedAccountId: pendingOwner } : {}),
        });
      }
    }

    if (Array.isArray(nativeRestore.restoredPurchases)) {
      for (const item of nativeRestore.restoredPurchases) {
        const tok = (item?.purchaseToken || '').trim();
        if (!tok || !item.productId) continue;
        const itemOwner = (item.obfuscatedAccountId || '').trim();
        receiptsToVerifyMap.set(tok, {
          productId: item.productId,
          productType: item.productType === 'subs' ? 'subs' : 'inapp',
          purchaseToken: tok,
          ...(itemOwner ? { obfuscatedAccountId: itemOwner } : {}),
        });
      }
    }

    if (
      !cloudAccount.isLoggedIn ||
      !cloudAccount.uid ||
      cloudAccount.uid === 'guest-local' ||
      !accessToken
    ) {
      if (receiptsToVerifyMap.size > 0) {
        for (const r of receiptsToVerifyMap.values()) {
          enqueuePendingPlayReceipt({
            productId: r.productId,
            productType: r.productType,
            purchaseToken: r.purchaseToken,
            ...(r.obfuscatedAccountId ? { ownerUid: r.obfuscatedAccountId } : {}),
          });
        }
        const msg =
          '偵測到未驗證的 Google Play 訂單！請先登入 Google 帳號後再次點擊「🔄 恢復購買」完成伺服器安全驗單。';
        showHighZBillingToast('warn', '請先登入驗證訂單', msg, 6000);
        showBubble(msg, 'NORMAL', false, 6000);
        setOnboardingAuthModalOpen(true);
        return msg;
      }
      const msg =
        '⚠️ 請先登入綁定 Google 帳號，以向伺服器查詢並驗證您的購買與 VIP 訂閱紀錄';
      showHighZBillingToast('warn', '請先登入帳號', tr(msg), 5500);
      showBubble(msg, 'NORMAL', false, 6000);
      return tr(msg);
    }

    for (const receipt of receiptsToVerifyMap.values()) {
      // 🔒 本地先擋：若 Google Play Purchase 明確帶有其他帳號的 obfuscatedAccountId，直接拒絕並不消耗原購買者憑證
      if (
        receipt.obfuscatedAccountId &&
        receipt.obfuscatedAccountId !== cloudAccount.uid
      ) {
        alreadyClaimedByOtherCount += 1;
        alreadyClaimedRejectMsg =
          '⚠️ 此購買憑證已綁定其他帳號，無法於此帳號恢復解鎖！請切換回原購買帳號。';
        continue;
      }
      const verifyRes = await verifyPlayPurchaseWithServer({
        productId: receipt.productId,
        productType: receipt.productType,
        purchaseToken: receipt.purchaseToken,
        accessToken,
      });
      if (verifyRes.ok) {
        removePendingPlayReceipt(receipt.purchaseToken);
        finishVerifiedNativePurchase(
          receipt.productType,
          receipt.purchaseToken,
          receipt.productId
        );
        if (verifyRes.unlockedCharacterId) {
          mergeUnlockedCharacterIds(
            [verifyRes.unlockedCharacterId],
            cloudAccount.uid
          );
          if (verifyRes.unlockedCharacterId === OBO_OWL_CHARACTER_ID) {
            const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
            setCollection((prev) =>
              prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
                ? prev
                : [...prev, oboProfile]
            );
          }
        }
        if (verifyRes.state) {
          applyAuthoritativeQuotaState(
            verifyRes.state as unknown as AuthoritativeQuotaState,
            cloudAccount.uid
          );
        }
        restoredFromServer = true;
      } else if (verifyRes.status === 'already_claimed') {
        // 🔒 此 purchaseToken 已綁定其他帳號（或已領取過）：嚴格拒絕發放，且絕不呼叫 finishVerifiedNativePurchase 動到原購買者的 Google Play 憑證！
        removePendingPlayReceipt(receipt.purchaseToken);
        if (
          verifyRes.boundToOtherAccount ||
          receipt.productId === OBO_OWL_UNLOCK_SKU ||
          receipt.productType === 'subs'
        ) {
          alreadyClaimedByOtherCount += 1;
          alreadyClaimedRejectMsg =
            verifyRes.message ||
            '⚠️ 此購買憑證已綁定其他帳號，無法於此帳號恢復解鎖！請切換回原購買帳號。';
        }
      } else if (verifyRes.status === 'rejected') {
        removePendingPlayReceipt(receipt.purchaseToken);
      } else {
        // verify_unavailable / rate_limited：嚴格 Fail-Closed，保留至佇列並標記原購買帳號 ownerUid，絕不自行發貨！
        enqueuePendingPlayReceipt({ ...receipt, ownerUid: cloudAccount.uid });
        unavailableCount += 1;
      }
    }

    // 🔒 無論本機 Google Play 是否有購買紀錄，解鎖狀態一律以當前登入帳號的後端權威權益為準！
    const latestQuotaState = await fetchAuthoritativeQuotaState();
    if (latestQuotaState) {
      applyAuthoritativeQuotaState(latestQuotaState, cloudAccount.uid);
    }

    if (unavailableCount > 0) {
      const msg =
        '⚠️ 伺服器驗單暫時無法連線（Fail-Closed 安全保護），已保留憑證佇列且尚未重複發放，請稍後網路恢復再試！';
      showHighZBillingToast('error', '驗單暫時無法連線', msg, 6500);
      showBubble(msg, 'PANIC', false, 6500);
      return msg;
    }

    if (alreadyClaimedByOtherCount > 0 && !restoredFromServer) {
      const msg =
        alreadyClaimedRejectMsg ||
        '⚠️ 此購買憑證已綁定其他帳號，無法於此帳號恢復解鎖！請切換回原購買帳號。';
      showHighZBillingToast('error', '⚠️ 恢復購買被拒', tr(msg), 7000);
      showBubble(msg, 'PANIC', false, 6500);
      return tr(msg);
    }

    const activeVip = Boolean(
      latestQuotaState?.isVip &&
        isVipActiveNow(true, latestQuotaState.vipExpiresAt)
    );
    const hasOboUnlockedNow = isPaidCharacterAuthorizedByServer(
      OBO_OWL_CHARACTER_ID,
      latestQuotaState?.unlockedCharacters,
      true
    );
    const msg = restoredFromServer
      ? activeVip
        ? '🔄 已通過伺服器驗單，成功恢復您的 👑 Mochi VIP 資格與所有購買商品！'
        : '🔄 已通過伺服器驗單並補發您的 Google Play 購買商品！'
      : activeVip
      ? '🔄 已從伺服器同步您的 👑 Mochi VIP 資格與雲端資產！'
      : hasOboUnlockedNow
      ? '🔄 已從伺服器同步您的限定角色解鎖與雲端資產！'
      : '🔄 已完成伺服器與 Google Play 訂單同步（目前查無待補發商品或有效 VIP 訂閱）。';

    showHighZBillingToast(
      activeVip || restoredFromServer || hasOboUnlockedNow ? 'success' : 'info',
      activeVip || restoredFromServer || hasOboUnlockedNow
        ? '🎉 驗證同步完成'
        : '同步完成',
      tr(msg),
      5500
    );
    showBubble(msg, 'HAPPY', false, 6500);
    return tr(msg);
  };

  // 🛡️ 啟動時自動補驗未完成憑證：
  // P0-12 FIX: 僅自動重試「明確標記 ownerUid === 當前登入帳號」之本機待驗憑證，絕不擅自把同機 Google Play 上未歸屬的新訂單搶綁到其他登入小帳！
  // （玩家如需恢復其他裝置購買，請於商店／設定點擊「🔄 恢復購買」明確觸發核驗。）
  useEffect(() => {
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') return;
    let cancelled = false;
    const currentUid = cloudAccount.uid;
    (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token || null;
        if (!token || cancelled || activeAccountUidRef.current !== currentUid) return;

        const ownPendingReceipts = loadPendingPlayReceipts().filter(
          (p) => p.purchaseToken?.trim() && p.ownerUid === currentUid
        );
        if (ownPendingReceipts.length === 0) return;

        for (const receipt of ownPendingReceipts) {
          if (cancelled || activeAccountUidRef.current !== currentUid) return;
          const verifyRes = await verifyPlayPurchaseWithServer({
            productId: receipt.productId,
            productType: receipt.productType,
            purchaseToken: receipt.purchaseToken,
            accessToken: token,
          });
          if (cancelled || activeAccountUidRef.current !== currentUid) return;
          if (verifyRes.ok) {
            removePendingPlayReceipt(receipt.purchaseToken);
            finishVerifiedNativePurchase(
              receipt.productType,
              receipt.purchaseToken,
              receipt.productId
            );
            if (verifyRes.unlockedCharacterId === OBO_OWL_CHARACTER_ID) {
              const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
              setCollection((prev) =>
                prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
                  ? prev
                  : [...prev, oboProfile]
              );
            }
            if (verifyRes.state) {
              applyAuthoritativeQuotaState(
                verifyRes.state as unknown as AuthoritativeQuotaState,
                currentUid
              );
            }
          } else if (verifyRes.status === 'already_claimed') {
            removePendingPlayReceipt(receipt.purchaseToken);
          } else if (verifyRes.status === 'rejected') {
            removePendingPlayReceipt(receipt.purchaseToken);
          } else {
            enqueuePendingPlayReceipt({ ...receipt, ownerUid: currentUid });
          }
        }
      } catch {
        // ignore startup silent check failures (Fail-Closed: never grants!)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cloudAccount.isLoggedIn, cloudAccount.uid, applyAuthoritativeQuotaState]);

  /**
   * 🎁 玩家兌換親友禮包序號（由後端 `economy-actions` 原子核發至 `user_quota_state`，杜絕重複領取與本地改檔）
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
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      setOnboardingAuthModalOpen(true);
      return {
        ok: false,
        message: '請先登入綁定 Google 帳號後再兌換禮包序號！',
      };
    }

    redeemCodeMutexRef.current = true;
    try {
      const res = await redeemGiftCodeServer(cleanCode);
      if (res.state) {
        applyAuthoritativeQuotaState(res.state, cloudAccount.uid);
      }
      if (!res.ok) {
        let errMsg = activeCopy.redeemErrNotFound;
        if (res.error === 'EMPTY' || res.error === 'EMPTY_CODE')
          errMsg = activeCopy.redeemErrEmpty;
        else if (res.error === 'EXPIRED') errMsg = activeCopy.redeemErrExpired;
        else if (
          res.error === 'QUOTA_EXHAUSTED' ||
          res.error === 'MAX_USES_REACHED'
        )
          errMsg = activeCopy.redeemErrQuota;
        else if (res.error === 'ALREADY_REDEEMED')
          errMsg = activeCopy.redeemErrAlreadyUsed;
        else if (res.error === 'RATE_LIMITED' || res.status === 429)
          errMsg = tr('兌換嘗試過於頻繁，請稍候幾分鐘再試！');
        else if (res.error === 'AUTH_REQUIRED' || res.status === 401)
          errMsg = tr('登入憑證已過期，請重新登入後再試！');
        else if (res.error === 'NETWORK_ERROR' || res.error === 'REDEEM_FAILED' || (res.status && res.status >= 500))
          errMsg = activeCopy.redeemErrNetwork;
        return { ok: false, message: errMsg };
      }

      const addVipDays = Math.max(0, res.vip_days || 0);
      const addTickets = Math.max(0, res.bonus_tickets || 0);
      const addFish = Math.max(0, res.bonus_fish || 0);
      const unlockedCharId =
        (res.unlock_character_id || '').trim() ||
        (res.reward_type === 'super_vvvvvip'
          ? SUPER_VVVVVIP_UNLOCK_FLAG
          : res.reward_type === 'char_obo_owl'
          ? OBO_OWL_CHARACTER_ID
          : '');
      const grantedSuperVvvvvip = Boolean(
        res.is_super_vvvvvip ||
          unlockedCharId === SUPER_VVVVVIP_UNLOCK_FLAG ||
          res.reward_type === 'super_vvvvvip'
      );

      if (grantedSuperVvvvvip) {
        mergeUnlockedCharacterIds(
          [SUPER_VVVVVIP_UNLOCK_FLAG, OBO_OWL_CHARACTER_ID],
          cloudAccount.uid
        );
        const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
        setCollection((prev) =>
          prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
            ? prev
            : [...prev, oboProfile]
        );
        void refreshSuperVipCloudPool();
      } else if (unlockedCharId) {
        mergeUnlockedCharacterIds([unlockedCharId], cloudAccount.uid);
        if (unlockedCharId === OBO_OWL_CHARACTER_ID) {
          const oboProfile = buildLocalizedOboOwlCharacter(getCurrentLanguage());
          setCollection((prev) =>
            prev.some((c) => c.id === OBO_OWL_CHARACTER_ID)
              ? prev
              : [...prev, oboProfile]
          );
          desiredActiveCharacterIdRef.current = oboProfile.id;
          setActiveCharacterId(oboProfile.id);
          setCharacter(oboProfile);
          setDesktopCharNameDraft(oboProfile.name);
          setNicknameInput(getEffectiveUserTitle(oboProfile));
        }
      }

      let celebrationMsg = '';
      if (grantedSuperVvvvvip) {
        celebrationMsg = tr(
          '👑 恭喜晉升【超級 VVVVVIP】！已永久解鎖 Supabase 雲端全角色庫免費任用、限定角色「歐波鷹 (Live2D)」與 10 年尊榮 VIP 特權！立即前往收藏櫃挑選任意角色登場✨'
        );
      } else if (unlockedCharId === OBO_OWL_CHARACTER_ID) {
        const oboRewardBits: string[] = [];
        if (addTickets > 0) oboRewardBits.push(`🎟️×${addTickets}`);
        if (addFish > 0) oboRewardBits.push(`🐟+${addFish}`);
        celebrationMsg =
          tr('🦉 兌換成功！已永久解鎖限定角色【歐波鷹 (Live2D)】！') +
          (oboRewardBits.length > 0 ? ` (${oboRewardBits.join(' · ')})` : '');
      } else if (addVipDays > 0 && addTickets > 0) {
        celebrationMsg =
          activeCopy.redeemSuccessVipAndTickets(addVipDays, addTickets) +
          (addFish > 0 ? ` (+${addFish} 🐟)` : '');
      } else if (addVipDays > 0) {
        celebrationMsg =
          activeCopy.redeemSuccessVipOnly(addVipDays) +
          (addFish > 0 ? ` (+${addFish} 🐟)` : '');
      } else if (addTickets > 0) {
        celebrationMsg =
          activeCopy.redeemSuccessTickets(addTickets) +
          (addFish > 0 ? ` (+${addFish} 🐟)` : '');
      } else {
        celebrationMsg = activeCopy.redeemSuccessFish(addFish || 50);
      }

      setRedeemCelebrationModal({
        message: celebrationMsg,
        openCloudRosterCta: grantedSuperVvvvvip,
      });
      showBubble(
        celebrationMsg,
        unlockedCharId === OBO_OWL_CHARACTER_ID ? 'PEACE' : 'HAPPY',
        true,
        7500
      );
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
  const handleDeleteAccountPermanently = async (): Promise<string | boolean> => {
    if (autoSyncDebounceTimerRef.current !== null) {
      window.clearTimeout(autoSyncDebounceTimerRef.current);
      autoSyncDebounceTimerRef.current = null;
    }
    const targetAccount: UserCloudAccount = { ...cloudAccount };
    const wasHydrated = isCloudProfileHydratedRef.current;
    isExplicitUserSignOutRef.current = true;
    isSwitchingAccountRef.current = true;

    let deletedOnServer = false;
    try {
      // P0-14 FIX: Strictly verify server deletion succeeded BEFORE clearing local state or claiming success!
      const delRes = await deleteUserAccountAndCloudData(targetAccount);
      if (!delRes.success) {
        const errMsg = tr(
          `⚠️ 永久刪除帳號失敗：${delRes.error || '請確認網路連線或重新登入後再試'}`
        );
        showFloatingRewardToast(errMsg, undefined, false, 6000);
        showBubble(errMsg, 'PANIC', true, 6500);
        return errMsg;
      }

      deletedOnServer = true;
      authSessionGenerationRef.current += 1;
      isCloudProfileHydratedRef.current = false;
      hydratedAccountUidRef.current = null;
      verifyingAccountUidRef.current = null;
      syncAdMobSsvUserId('');
      setRuntimeAdminFlag(false);

      if (targetAccount.uid && targetAccount.uid !== 'guest-local') {
        clearLocalUnlockedCharactersCache(targetAccount.uid);
        clearAccountLocalStorage(targetAccount.uid);
        await clearAccountDataFromIdb(targetAccount.uid).catch(() => {});
      }
      activeAccountUidRef.current = 'guest-local';
      clearLocalUnlockedCharactersCache('guest-local');
      clearAccountLocalStorage('guest-local');
      await clearAccountDataFromIdb('guest-local').catch(() => {});

      pendingSwitchUnlockRef.current = true;
      resetAllStateToCleanInitial({
        isAdmin: false,
        summonTickets: 0,
        hasClaimedBind: false,
        fishCount: 20,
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
      return true;
    } finally {
      isExplicitUserSignOutRef.current = false;
      if (!deletedOnServer) {
        isCloudProfileHydratedRef.current = wasHydrated;
        isSwitchingAccountRef.current = false;
      }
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
    hasPendingCloudSyncRef.current = false;
    cloudSyncRetryCountRef.current = 0;
    clearCloudSyncRetryTimer();
    const canSafelySyncBeforeLogout =
      isCloudProfileHydratedRef.current &&
      isIdbCollectionHydratedRef.current &&
      hydratedAccountUidRef.current === cloudAccount.uid;
    authSessionGenerationRef.current += 1;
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
      const loggingOutUid = cloudAccount.uid;
      hydratedAccountUidRef.current = null;
      verifyingAccountUidRef.current = null;
      await signOutSupabaseAccount();

      // 🔒 登出時徹底清除原帳號的本地已解鎖快取、BYOK 金鑰、SSV UID、站長旗標與待驗憑證佇列，絕不外洩給下一個登入帳號！
      clearLocalUnlockedCharactersCache(loggingOutUid);
      clearCustomGeminiApiKeyForAccount(loggingOutUid);
      syncAdMobSsvUserId('');
      setRuntimeAdminFlag(false);
      activeAccountUidRef.current = 'guest-local';
      clearAccountLocalStorage('guest-local');
      await clearAccountDataFromIdb('guest-local').catch(() => {});

      pendingSwitchUnlockRef.current = true;
      resetAllStateToCleanInitial({
        isAdmin: false,
        summonTickets: 0,
        hasClaimedBind: false,
        fishCount: 20,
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
    }
  };

  /**
   * 4. 「🔄 重置此帳號雲端存檔（測試用）」一鍵洗白被汙染的測試帳號（P1-6 FIX：檢查 res.success 並回補後端權威額度）
   */
  const handleResetCurrentAccountCloudSave = async (): Promise<string> => {
    if (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local') {
      return '⚠️ 請先登入 Google 帳號後再重置雲端存檔';
    }
    isSwitchingAccountRef.current = true;
    try {
      const res = await resetUserCloudProfileToCleanInitial(cloudAccount);
      if (!res.success) {
        return `⚠️ 重置雲端存檔失敗：${res.error || '請確認網路連線後重試'}`;
      }
      clearAccountLocalStorage(cloudAccount.uid);
      await clearAccountDataFromIdb(cloudAccount.uid).catch(() => {});
      const latestQuota = await fetchAuthoritativeQuotaState().catch(() => null);
      restoreFromBackupPayload(
        res.cleanPayload,
        cloudAccount.email,
        cloudAccount.uid,
        latestQuota?.unlockedCharacters
      );
      if (latestQuota) {
        isSwitchingAccountRef.current = false;
        applyAuthoritativeQuotaState(latestQuota, cloudAccount.uid);
      }

      const okMsg = `🔄 已將「${cloudAccount.email}」角色存檔重置為預設初始陣營（額度與 VIP 權限以後端權威紀錄為準）！`;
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
    if (
      isSwitchingAccountRef.current ||
      !isCloudProfileHydratedRef.current ||
      !isIdbCollectionHydratedRef.current ||
      hydratedAccountUidRef.current !== cloudAccount.uid
    ) {
      return '⚠️ 尚未完成雲端存檔讀取，為防止覆蓋舊資料已暫緩同步，請稍後或先點擊「從雲端還原」';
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
    const [fetchRes, latestQuota] = await Promise.all([
      fetchUserProfileWithStatusFromSupabase(
        cloudAccount.uid,
        cloudAccount.email
      ),
      fetchAuthoritativeQuotaState().catch(() => null),
    ]);
    if (fetchRes.status === 'error') {
      return `⚠️ 無法連線讀取雲端存檔：${fetchRes.error || '請確認網路連線後重試'}`;
    }
    if (fetchRes.status !== 'found' || !fetchRes.profile) {
      return '⚠️ 雲端 user_profiles 尚無您的存檔紀錄';
    }
    restoreFromBackupPayload(
      fetchRes.profile,
      cloudAccount.email,
      cloudAccount.uid,
      latestQuota?.unlockedCharacters
    );
    if (latestQuota) {
      applyAuthoritativeQuotaState(latestQuota, cloudAccount.uid);
    }
    hydratedAccountUidRef.current = cloudAccount.uid;
    isCloudProfileHydratedRef.current = true;
    const okMsg = `📥 已成功從雲端 user_profiles 讀回存檔（${fetchRes.profile.collection.length} 位角色、${latestQuota?.fishCount ?? fetchRes.profile.fishCount} 🐟）！`;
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

  // 統一召喚入口守衛：
  // 1) API 暫停期間 → 只跳破產欠條（不跳任何課金指引，保留額度）
  // 2) 生圖額度 = 0 且尚未綁定 Google → 先跳觸發點 2「綁定送 1 次」，不先跳課金
  // 3) 召喚券 = 0 且已綁定 Google → 跳觸發點 1「召喚券用完啦」底部彈窗
  const tryOpenSummonWallGuide = (
    mode: 'ai_reincarnate' | 'direct_original',
    isUserInitiatedAction = true
  ): boolean => {
    const resolution = resolveSummonWallAction({
      summonMode: mode,
      isAdmin,
      hasCustomByokKey: hasCustomGeminiApiKey(),
      isImageGenPaused: isImageGenPausedRef.current,
      summonTickets: summonTicketsRef.current,
      isLoggedInWithGoogle:
        cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local',
      enableGoogleBindBonus,
    });
    if (resolution === 'proceed') {
      return false;
    }
    if (resolution === 'api_paused_iou') {
      setSummon30sAdModalOpen(false);
      setGoogleBindGuideModalOpen(false);
      setImageGenPausedIouModalOpen(true);
      return true;
    }
    if (resolution === 'google_bind_bonus') {
      const guard = canShowMonetizationGuide({
        guideId: 'google_bind_bonus',
        isUserInitiatedAction,
        isApiPaused: isImageGenPausedRef.current,
        isPomodoroActive: isStudyRunning || isStudyFullscreen,
        accountUid: cloudAccount.uid,
      });
      if (guard.allowed) {
        setSummon30sAdModalOpen(false);
        setGoogleBindGuideModalOpen(true);
      }
      return true;
    }
    const guard = canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction,
      isApiPaused: isImageGenPausedRef.current,
      isPomodoroActive: isStudyRunning || isStudyFullscreen,
      accountUid: cloudAccount.uid,
    });
    if (guard.allowed) {
      setGoogleBindGuideModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setSummon30sAdModalOpen(true);
    }
    return true;
  };

  // 點擊「上傳圖片召喚桌寵」按鈕：支援指定預設模式 ('ai_reincarnate' | 'direct_original') 並打開檔案選擇器
  const handleClickSummonButton = (
    initialMode: 'ai_reincarnate' | 'direct_original' = 'ai_reincarnate'
  ) => {
    if (
      initialMode === 'ai_reincarnate' &&
      tryOpenSummonWallGuide('ai_reincarnate', true)
    ) {
      return;
    }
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
    const myEpoch = ++visionEpochRef.current;
    setReincarnationStep(1);
    setIsAnalyzingStep1(true);
    setApiErrorMessage(null);
    setProgressStatusText('✨ 正在感應照片中的角色靈魂與外觀特徵...');

    try {
      const visionTask = analyzeCharacterImage(rawDataUrl, originalFileName);
      prestartedVisionPromiseRef.current = visionTask;
      const result = await visionTask;
      // P1-20 FIX: Discard stale Stage 1 Vision results if user replaced image or switched to Direct Original mode
      if (
        visionEpochRef.current !== myEpoch ||
        pendingSummonModeRef.current !== 'ai_reincarnate'
      ) {
        return;
      }
      applyVisionAnalysisToState(result);
      setApiErrorMessage(null);
    } catch (err) {
      if (
        visionEpochRef.current !== myEpoch ||
        pendingSummonModeRef.current !== 'ai_reincarnate'
      ) {
        return;
      }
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
      if (visionEpochRef.current === myEpoch) {
        setIsAnalyzingStep1(false);
      }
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
      // P1-20 FIX: Invalidate any in-flight Stage 1 Vision call from a previous photo
      visionEpochRef.current += 1;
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
      // 切換至原圖直出模式：立即作廢飛行中的 AI 辨識請求、停止任何 AI 感應與報錯，並清除 AI 自動填入的名稱
      visionEpochRef.current += 1;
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
      voicePackLang: getCurrentLanguage(),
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
    const nextDirectCollection = [newChar, ...collectionRef.current.slice(0, 59)];
    setActiveCharacterId(newChar.id);
    setCollection(nextDirectCollection);
    setCharacter(newChar);
    setDesktopCharNameDraft(finalName);
    setDesktopCustomLinesDraft(directCustomLinesInput.trim());
    setNicknameInput(finalUserTitle);
    setReincarnationStep(0);
    setActiveDrawer(null);
    triggerImmediateCollectionSync(nextDirectCollection, newChar);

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
    triggerImmediateCollectionSync,
  ]);

  // 🖼️ 通道 B（原圖直出模式）：點擊「🎬 觀看 5 秒短片立即放到桌面（免費直出）」
  // 1. 站長本人與 VIP 玩家 0 廣告直接放上桌面
  // 2. 一般玩家呼叫 AdMob Interstitial 插頁式廣告 (`1033173712`)，監聽 `Dismissed` 後立即完成原圖直出匯入（與通道 A 0/2 狀態 100% 隔離！）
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

  // ⚡ 舊版「看 2 支廣告立即生圖」已完全移除，改由「每日最多 2 次廣告集能量，集滿 6 顆（3 天）換 1 張召喚券」取代！
  const handleStartSummon60sRewardedAd = async () => {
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
    await handleWatchEnergyAd();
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
    if (summonPrecheckMutexRef.current) return false;
    summonPrecheckMutexRef.current = true;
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
      summonPrecheckMutexRef.current = false;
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
    const usingByok = hasCustomGeminiApiKey();

    // 🔐 伺服器權威生圖：非原圖直出且非 BYOK 時，必須已登入 Google 帳號
    if (
      !isDirect &&
      !usingByok &&
      (!cloudAccount.isLoggedIn || cloudAccount.uid === 'guest-local')
    ) {
      setSummon30sAdModalOpen(false);
      setOnboardingAuthModalOpen(true);
      showBubble(
        '請先登入綁定 Google 帳號後再進行 AI 桌寵召喚喔！',
        'NORMAL',
        false,
        5500
      );
      return;
    }

    // 🚨 全服 API 破產暫停欠條（IOU）：
    // P2-11 FIX: 重繪 (isReroll) 會跳過雲端快取並必呼叫 Gemini 生圖，因此直接攔截；
    // 初次召喚 (!isReroll) 則放行進 Stage 2 先嘗試領取 0 API 成本的雲端已審核快取池，僅在未命中快取時才攔截並顯示欠條（0 扣券）！
    if (
      !isDirect &&
      !usingByok &&
      !isAdmin &&
      isReroll &&
      isImageGenPausedRef.current
    ) {
      setSummon30sAdModalOpen(false);
      setImageGenPausedIouModalOpen(true);
      return;
    }

    if (
      paymentSource === 'ticket' &&
      !options?.ticketPreDeducted &&
      !isAdmin &&
      summonTicketsRef.current <= 0
    ) {
      tryOpenSummonWallGuide(summonMode, true);
      return;
    }
    summonMutexRef.current = true;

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
        isImageGenPaused: !isAdmin && isImageGenPausedRef.current,
        isVipFreeReroll: paymentSource === 'free_reroll',
        ownedSpriteUrls: ownedIdleUrls,
        excludeVariantIds: excludeVarIds,
        onProgress: (stepText) => setProgressStatusText(stepText),
      });

      if (!stage2Res?.sprites?.idle || !stage2Res.sprites.idle.trim()) {
        throw new Error('⚠️ 目前無法使用：AI 生圖未回傳有效角色圖片');
      }

      // ✅ 後端權威扣票結算：
      // - P0-4 FIX: 命中雲端快取池時已由 `claimCacheSummon` 在後端原子扣票並回傳最新 `authoritativeQuotaState`，絕不重複扣票！
      // - 若實際呼叫 gemini-proxy generateImage：後端已在生圖前原子預扣並確認完成，此處直接拉取伺服器權威餘額同步 UI，絕不重複扣票！
      if (!isDirect && !usingByok && !isAdmin) {
        if (paymentSource === 'ticket') {
          if (stage2Res.fromCachePool) {
            if (stage2Res.ticketAlreadyConsumedOnServer) {
              if (stage2Res.authoritativeQuotaState) {
                applyAuthoritativeQuotaState(
                  stage2Res.authoritativeQuotaState,
                  cloudAccount.uid
                );
              }
            } else {
              const cacheDeduct = await consumeCacheSummonTicketServer();
              if (!cacheDeduct.ok) {
                const isNetErr = cacheDeduct.error === 'NETWORK_ERROR';
                throw new GeminiProxyError({
                  code: cacheDeduct.error || 'INSUFFICIENT_TICKETS',
                  message: isNetErr
                    ? '⚠️ 連線至伺服器扣除召喚券逾時，未消耗任何票券，請檢查網路後再試'
                    : '召喚券餘額不足',
                  status: isNetErr ? 503 : 402,
                  refunded: false,
                });
              }
              if (cacheDeduct.state) {
                applyAuthoritativeQuotaState(cacheDeduct.state, cloudAccount.uid);
              }
            }
          } else {
            fetchAuthoritativeQuotaState()
              .then((s) => s && applyAuthoritativeQuotaState(s, cloudAccount.uid))
              .catch(() => {});
          }
          showBubble(
            '🎟️ 已使用 1 張「魔法召喚券」，成功為您繪製專屬桌寵✨',
            'HAPPY'
          );
        } else if (paymentSource === 'free_reroll') {
          setFreeRerollsLeft((r) => Math.max(0, r - 1));
          fetchAuthoritativeQuotaState()
            .then((s) => s && applyAuthoritativeQuotaState(s, cloudAccount.uid))
            .catch(() => {});
        }
      } else if (paymentSource === 'free_reroll' && !isAdmin) {
        setFreeRerollsLeft((r) => Math.max(0, r - 1));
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
      // 同步後端權威餘額（確認預扣的召喚券已全額退還）
      if (cloudAccount.isLoggedIn && cloudAccount.uid !== 'guest-local') {
        fetchAuthoritativeQuotaState()
          .then((s) => s && applyAuthoritativeQuotaState(s, cloudAccount.uid))
          .catch(() => {});
      }

      if (!isReroll) {
        setGeneratedSpriteSheet(null);
        setGeneratedChibiPng(null);
        setReincarnationStep(1);
      } else {
        setReincarnationStep(3);
      }

      if (err instanceof GeminiProxyError) {
        if (err.code === 'IMAGE_GEN_PAUSED') {
          setIsImageGenPaused(true);
          isImageGenPausedRef.current = true;
          setApiErrorMessage(HUMOROUS_IMAGE_PAUSED_IOU_COPY);
          setImageGenPausedIouModalOpen(true);
          return;
        }
        if (err.code === 'TRANSIENT_429') {
          const busyMsg = '系統忙碌中，請 10 秒後再試';
          setApiErrorMessage(busyMsg);
          showBubble(busyMsg, 'PANIC', false, 7000);
          showFloatingRewardToast(
            '⏳ 系統忙碌中',
            '系統忙碌中，請 10 秒後再試（召喚券未扣除）',
            false,
            5000
          );
          return;
        }
        if (err.code === 'NO_VIP_REROLL_CREDIT') {
          setFreeRerollsLeft(0);
          const rerollUsedMsg =
            '本輪召喚的 VIP 免費重繪額度已使用完畢，可改用 1 張召喚券繼續重繪喔✨';
          setApiErrorMessage(rerollUsedMsg);
          showBubble(rerollUsedMsg, 'NORMAL', false, 6000);
          return;
        }
        if (err.code === 'INSUFFICIENT_TICKETS') {
          tryOpenSummonWallGuide(summonMode, true);
          return;
        }
        if (err.code === 'AUTH_REQUIRED') {
          setChatLimitBanner(null);
          if (enableGoogleBindBonus && !isImageGenPausedRef.current) {
            setGoogleBindGuideModalOpen(true);
          } else {
            setOnboardingAuthModalOpen(true);
          }
          showBubble(
            '登入憑證已過期，請重新登入 Google 帳號後再召喚喔！',
            'PANIC',
            false,
            5500
          );
          return;
        }
      }

      if (paymentSource === 'ticket' || options?.ticketPreDeducted) {
        const confirmedRefunded =
          err instanceof GeminiProxyError && err.refunded === true;
        const ticketRefundMsg = confirmedRefunded
          ? '⚠️ 魔法召喚途中發生連線異常，後端已自動退還您的 1 張魔法召喚券（未消耗任何票券），請再試一次！'
          : '⚠️ 魔法召喚連線中斷，系統正在與伺服器同步召喚券餘額（若未成功出圖將由伺服器自動返還），請稍候再試！';
        setApiErrorMessage(ticketRefundMsg);
        showBubble(ticketRefundMsg, 'PANIC', false, 10000);
        showFloatingRewardToast(
          confirmedRefunded
            ? '🎟️ 召喚券已自動退還'
            : '⚠️ 召喚連線異常（正在同步餘額）',
          ticketRefundMsg,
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
  const handleConfirmStep1AndStartStage2 = async () => {
    if (
      !uploadedOrigUrl ||
      isPrecheckingSummon ||
      summonPrecheckMutexRef.current ||
      summonMutexRef.current
    ) {
      return;
    }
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
    if (tryOpenSummonWallGuide(summonMode, true)) {
      return;
    }
    if (summonTickets > 0 || summonMode === 'direct_original') {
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
  };

  // 在解鎖視窗中若已領取/擁有 🎟️ 魔法召喚券，點擊直接使用 1 張召喚券開始召喚（預檢通過才進入動畫，成功出圖才扣券；站長本人免扣券）
  const handleUseTicketDirectSummonUnlock = async () => {
    if (
      isPrecheckingSummon ||
      summonPrecheckMutexRef.current ||
      summonMutexRef.current
    ) {
      return;
    }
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
    if (
      isPrecheckingSummon ||
      summonPrecheckMutexRef.current ||
      summonMutexRef.current
    ) {
      return;
    }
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
    if (isImageGenPausedRef.current) {
      setSummon30sAdModalOpen(false);
      setGoogleBindGuideModalOpen(false);
      setImageGenPausedIouModalOpen(true);
      return;
    }
    const activeVip = isVipActiveNow(isVip, vipExpiresAt);
    if (!activeVip) {
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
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
    if (
      purchaseMutexRef.current ||
      summonMutexRef.current ||
      summonPrecheckMutexRef.current ||
      isPrecheckingSummon
    ) {
      return;
    }
    const isRerollAction = pendingUnlockAction === 'extra_reroll';
    if (isRerollAction && !canUseRerollFeature()) {
      setSummon30sAdModalOpen(false);
      setPendingUnlockAction('initial_summon');
      setFreeRerollsLeft(0);
      notifyVipOnlyRerollAndOpenStore();
      return;
    }
    // P3-3 FIX: Warn BEFORE charging $0.99 if global AI image generation is temporarily paused
    if (!isAdmin && isImageGenPausedRef.current) {
      setSummon30sAdModalOpen(false);
      setImageGenPausedIouModalOpen(true);
      return;
    }

    // P3-1 FIX: Never fall back to IAP_PRODUCTS[1] (char_obo_owl)!
    const singleTicketProduct =
      IAP_PRODUCTS.find((p) => p.sku === 'summon_ticket_1') || IAP_PRODUCTS[2];
    if (!singleTicketProduct) {
      setSummon30sAdModalOpen(false);
      setCommercialModalOpen(true);
      return;
    }

    const purchased = await handlePurchaseProduct(singleTicketProduct);
    if (!purchased) {
      // 指引原則：付費失敗／驗證失敗時顯示明確錯誤，不要跳回指引叫他再買一次
      setSummon30sAdModalOpen(false);
      return;
    }

    updateFreeAdRetryState(false);
    resetSummonRewardedProgress();
    setSummonAdWatchedCount(0);
    setSummon30sAdModalOpen(false);

    // 若是從主畫面（尚未選圖片）直接按召喚進入觸發點 1 並完成購買：購買入帳後直接開啟選圖流程
    if (!uploadedOrigUrl) {
      pendingSummonModeRef.current = 'ai_reincarnate';
      summonFileInputRef.current?.click();
      return;
    }

    const canProceed = await verifySummonPrecheckBeforeEnteringStage2(
      isRerollAction
    );
    if (!canProceed) {
      return;
    }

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
        voicePackLang: getCurrentLanguage(),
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
        !hasCustomGeminiApiKey() &&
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
      const nextSummonedCollection = [
        newChar,
        ...collectionRef.current.slice(0, 59),
      ];
      setActiveCharacterId(newChar.id);
      setCollection(nextSummonedCollection);
      setCharacter(newChar);
      setDesktopCharNameDraft(finalName);
      setDesktopCustomLinesDraft('');
      setNicknameInput(finalUserTitle);
      setHasFreeAdRetry(false);
      setReincarnationStep(0);
      setActiveDrawer(null);
      triggerImmediateCollectionSync(nextSummonedCollection, newChar);

      const hasLocalizedWelcome = Boolean(finalVoicePack.idle[0]);
      const welcomeLine =
        finalVoicePack.idle[0] ||
        `嗨！我是${finalName}，從今天開始住在你的桌面囉✨`;
      showBubble(welcomeLine, 'HAPPY', hasLocalizedWelcome);
    } finally {
      summonMutexRef.current = false;
    }
  };

  // Delete a character from the collection cabinet (保護內建 3 隻官方原創免費角色與付費永久限定角色不可刪除；其他角色先開啟二次確認防誤刪)
  const handleDeleteFromCollection = (
    targetChar: CharacterProfile,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (isProtectedCharacterId(targetChar.id)) return;
    setPendingDeleteChar(targetChar);
  };

  // 確認刪除角色：寫入刪除墓碑 -> 立即落盤 IndexedDB / localStorage -> 若已登入則略過防抖立即同步上雲，徹底防止重開 App 復活！
  const handleConfirmDeleteCharacter = async () => {
    if (!pendingDeleteChar || isDeletingChar) return;
    const id = pendingDeleteChar.id;
    const deletedName = pendingDeleteChar.name;
    if (isProtectedCharacterId(id)) {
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
        hasPendingCloudSyncRef.current = false;
        cloudSyncRetryCountRef.current = 0;
        clearCloudSyncRetryTimer();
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
        } else {
          scheduleCloudSyncRetry(cloudAccount);
        }
      }

      if (charLangTranslatePrompt?.characterId === id) {
        setCharLangTranslatePrompt(null);
        setCharLangTranslateError(null);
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
                        <span
                          data-no-i18n="true"
                          translate="no"
                          className="text-[12px] leading-[14px] font-bold text-white truncate"
                        >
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
                  <span>
                    {enableGoogleBindBonus
                      ? '🎁 綁定領 1 券'
                      : tr('Google 雲端登入')}
                  </span>
                </button>
              )}
            </div>

            {/* 角色快速微調面板 */}
            {showScalePopover && (
              <div className="ui-modal rounded-2xl p-3.5 text-white flex flex-col gap-3 animate-slide-up">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                  <span
                    data-no-i18n="true"
                    translate="no"
                    className="text-xs font-bold text-white flex items-center gap-1.5"
                  >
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
          forcedExpressionSeq={forcedExpressionSeq}
          teleportTrigger={teleportTrigger}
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
          isOboIntruding={oboIntruderEventOpen}
        />

        {/* 3.5 🦉 歐波鷹「桌面奧客強行推銷禮包」小事件（把原角色擠走 → 用貓咪咖啡廳連擊方式轟飛上天 或 直接跳轉 $2.99 課金買斷！） */}
        {!isStudyFullscreen && oboIntruderEventOpen && (
          <OboIntruderEventOverlay
            isOpen={oboIntruderEventOpen}
            topOffsetPx={
              nativeBannerBottomDp > 0
                ? Math.max(102, nativeBannerBottomDp + 56)
                : 102
            }
            onBuyOboPack={handleJumpToOboStorePurchase}
            onBlastedAway={handleOboIntruderBlastedAway}
          />
        )}

        {/* 4. Bottom Minimalist Glassmorphism Chat Capsule (z-20) */}
        {!isStudyFullscreen ? (
          <div
            style={{
              paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
            }}
            className="relative z-20 px-4 pt-1 pointer-events-auto"
          >
            {/* 觸發點 3：聊天額度用完（免費 20 則 / 月卡 40 則）— 聊天框上方非阻斷提示條，不擋畫面 */}
            {chatLimitBanner &&
              (() => {
                const chatGuide = buildChatLimitBannerModel({
                  reason: chatLimitBanner.reason,
                  isVip: isVipActiveNow(isVip, vipExpiresAt),
                  dailyChatAdWatchCount,
                  isApiPaused: isImageGenPaused,
                });
                const hasBothButtons = Boolean(
                  chatGuide.adButtonLabel && chatGuide.vipButtonLabel
                );
                return (
                  <div className="mb-2 p-3 rounded-2xl bg-slate-900/92 backdrop-blur-md border border-white/15 shadow-xl text-white space-y-2.5 animate-slide-up">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-relaxed m-0 ${
                          chatGuide.isAdQuotaExhausted
                            ? 'text-slate-300'
                            : 'text-slate-100'
                        }`}
                      >
                        {tr(chatGuide.message)}
                      </p>
                      <button
                        type="button"
                        disabled={isWatchingChatAd}
                        onClick={() => {
                          markGuideDismissedToday(
                            'chat_limit',
                            cloudAccount.uid
                          );
                          setChatLimitBanner(null);
                        }}
                        className="text-[11px] font-medium text-slate-400 hover:text-white transition shrink-0 px-1 py-0.5 disabled:opacity-50"
                      >
                        {tr(chatGuide.dismissLabel)}
                      </button>
                    </div>

                    {(chatGuide.adButtonLabel || chatGuide.vipButtonLabel) && (
                      <div
                        className={
                          hasBothButtons
                            ? 'grid grid-cols-2 gap-2'
                            : 'flex items-center gap-2'
                        }
                      >
                        {chatGuide.adButtonLabel && (
                          <button
                            type="button"
                            disabled={
                              isWatchingChatAd ||
                              (!isAdmin && chatAdCooldownSec > 0)
                            }
                            onClick={() => {
                              void handleWatchChatFishAd();
                            }}
                            className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-55"
                          >
                            {isWatchingChatAd && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            )}
                            <span>
                              {isWatchingChatAd
                                ? tr('載入廣告中...')
                                : !isAdmin && chatAdCooldownSec > 0
                                ? tr(`⏳ 稍等 ${chatAdCooldownSec} 秒`)
                                : tr(chatGuide.adButtonLabel)}
                            </span>
                          </button>
                        )}

                        {chatGuide.vipButtonLabel && (
                          <button
                            type="button"
                            onClick={() => {
                              setChatLimitBanner(null);
                              setStoreFocusSku('mochi_vip_monthly');
                              handleOpenRewardAd('store');
                            }}
                            className="ui-btn-gold w-full min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <Crown className="w-3.5 h-3.5 shrink-0" />
                            <span>{tr(chatGuide.vipButtonLabel)}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* 小魚乾還有餘額時不跳提示條，於聊天框右上角低調顯示剩餘條數 */}
            {!chatLimitBanner &&
              cloudAccount.isLoggedIn &&
              cloudAccount.uid !== 'guest-local' &&
              !isAdmin && (
                <div className="flex justify-end mb-1 pr-1.5 pointer-events-none">
                  <span className="px-2 py-0.5 rounded-full bg-slate-950/65 backdrop-blur-sm border border-white/10 text-[10px] font-semibold text-amber-100/90 tabular-nums">
                    🐟 {fishCount}
                  </span>
                </div>
              )}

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
                          {enableGoogleBindBonus
                            ? '🎁 首次綁定 Google 帳號贈 1 張召喚券'
                            : tr('☁️ 綁定 Google 帳號啟用雲端備份與配額保護')}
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
                          const isProtectedChar = isProtectedCharacterId(
                            item.id
                          );
                          const isPaidObo = isOboOwlCharacter(item);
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
                                  : isPaidObo
                                  ? 'border-cyan-400/35 bg-cyan-500/[0.08] hover:bg-cyan-500/[0.14]'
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
                                  {isPaidObo ? (
                                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/35 text-[8px] font-bold text-cyan-200 shrink-0">
                                      💎 Live2D
                                    </span>
                                  ) : (
                                    !isProtectedChar && (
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
                                    )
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

                        {/* 🔒 初始角色列內嵌「歐波鷹限定禮包解鎖卡片」：直接與水月澪／桃桃／露娜並列，點擊「解鎖」立即跳轉課金購買！ */}
                        {!hasUnlockedOboOwl && (() => {
                          const oboMeta = getOboLocalizedMeta(lang);
                          return (
                            <div
                              onClick={handleJumpToOboStorePurchase}
                              className="cursor-pointer relative p-2.5 rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-indigo-950/85 via-slate-900/90 to-cyan-950/75 hover:brightness-110 transition flex items-center gap-2.5 shadow-[0_6px_18px_rgba(34,211,238,0.16)]"
                            >
                              <div className="relative w-11 h-11 rounded-xl bg-slate-900 border border-cyan-300/55 flex items-center justify-center overflow-hidden shrink-0">
                                <img
                                  src={OBO_OWL_AVATAR_URL}
                                  alt={oboMeta.name}
                                  className="w-full h-full object-cover opacity-90"
                                />
                                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-950/95 border border-cyan-300/60 flex items-center justify-center text-[9px]">
                                  🔒
                                </span>
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <div className="text-xs font-extrabold text-cyan-100 truncate">
                                    {oboMeta.name}
                                  </div>
                                  <span className="text-[8px] font-black text-amber-300 shrink-0">
                                    $2.99
                                  </span>
                                </div>
                                <div className="text-[9px] text-slate-300 truncate">
                                  Live2D · 17 表情
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleJumpToOboStorePurchase();
                                    }}
                                    className="flex-1 py-1 px-2 rounded-lg bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 text-[10px] font-black shadow transition active:scale-95 truncate"
                                  >
                                    🔓 {tr('解鎖 · 立即購買')}
                                  </button>
                                  {isAdmin && (() => {
                                    const oboProduct = findIapProductBySku(OBO_OWL_UNLOCK_SKU);
                                    if (!oboProduct) return null;
                                    return (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void completeVerifiedOrSandboxPurchase(oboProduct);
                                          setActiveDrawer(null);
                                        }}
                                        className="py-1 px-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-[9px] font-bold shrink-0 transition"
                                        title="站長免費測試解鎖"
                                      >
                                        👑
                                      </button>
                                    );
                                  })()}
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* 👑 超級 VVVVVIP 專屬：Supabase 雲端全角色庫（0 券 0 廣告，一鍵任選資料庫所有角色！） */}
                    {isSuperVvvvvip && (() => {
                      const q = superVipSearchQuery.trim().toLowerCase();
                      const filteredCloudChars = superVipCloudPool.filter((row) => {
                        if (!q) return true;
                        const haystack = `${row.display_name || ''} ${row.character_key || ''} ${row.personality || ''}`.toLowerCase();
                        return haystack.includes(q);
                      });
                      return (
                        <div className="rounded-2xl border border-amber-300/45 bg-gradient-to-br from-fuchsia-950/75 via-slate-900/90 to-amber-950/60 p-3 space-y-2.5 shadow-[0_8px_28px_rgba(251,191,36,0.16)]">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                              <span className="text-xs font-black bg-gradient-to-r from-amber-200 via-yellow-200 to-fuchsia-200 bg-clip-text text-transparent truncate">
                                超級 VVVVVIP · 雲端全角色庫
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[9px] font-black text-amber-200">
                                {tr(`${superVipCloudPool.length} 隻全解鎖`)}
                              </span>
                              <button
                                type="button"
                                disabled={superVipPoolLoading}
                                onClick={() => void refreshSuperVipCloudPool()}
                                className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-amber-200 transition active:scale-95"
                                title="重新整理 Supabase 雲端角色庫"
                              >
                                <RefreshCw
                                  className={`w-3.5 h-3.5 ${
                                    superVipPoolLoading ? 'animate-spin' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={superVipSearchQuery}
                            onChange={(e) => setSuperVipSearchQuery(e.target.value)}
                            placeholder="🔍 搜尋 Supabase 雲端角色名稱或個性..."
                            className="w-full px-3 py-1.5 rounded-xl bg-black/45 border border-amber-300/25 text-[11px] text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/65 select-text"
                          />

                          {superVipPoolError && (
                            <div className="text-[10px] text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-2.5 py-1.5">
                              ⚠️ 雲端角色載入失敗：{superVipPoolError}
                            </div>
                          )}

                          {superVipPoolLoading && superVipCloudPool.length === 0 ? (
                            <div className="py-5 flex items-center justify-center gap-2 text-xs text-amber-200/80">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>正在載入 Supabase 全部角色...</span>
                            </div>
                          ) : filteredCloudChars.length === 0 ? (
                            <div className="py-4 text-center text-[11px] text-slate-400">
                              {q
                                ? `找不到符合「${superVipSearchQuery}」的雲端角色`
                                : '目前 Supabase 雲端池尚無角色'}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto drawer-scroll pr-0.5">
                              {filteredCloudChars.map((row) => {
                                const variantIdx =
                                  superVipVariantIdxMap[row.character_key] ?? 0;
                                const safeIdx = Math.max(
                                  0,
                                  Math.min(row.variants.length - 1, variantIdx)
                                );
                                const activeSlot = row.variants[safeIdx];
                                const previewUrl = activeSlot?.sprites?.idle || '';
                                const candidateProfile =
                                  buildCharacterProfileFromCloudVariant(row, safeIdx);
                                const isAlreadyCurrent = Boolean(
                                  candidateProfile &&
                                    activeCharacter.id === candidateProfile.id
                                );
                                const isInCollection = Boolean(
                                  candidateProfile &&
                                    collection.some((c) => c.id === candidateProfile.id)
                                );

                                return (
                                  <div
                                    key={row.character_key}
                                    className={`p-2 rounded-2xl border flex flex-col gap-1.5 transition ${
                                      isAlreadyCurrent
                                        ? 'bg-amber-400/15 border-amber-300/65 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                                        : 'bg-black/35 hover:bg-black/50 border-white/10'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div className="w-11 h-11 rounded-xl bg-slate-900/90 border border-amber-300/30 flex items-center justify-center overflow-hidden shrink-0">
                                        {previewUrl ? (
                                          <img
                                            src={previewUrl}
                                            alt={row.display_name}
                                            className="w-10 h-10 object-contain"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <span className="text-base">✨</span>
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[11px] font-bold text-white truncate">
                                          {row.display_name || row.character_key}
                                        </div>
                                        <div className="text-[9px] text-slate-300/80 line-clamp-1">
                                          {row.personality || '雲端角色'}
                                        </div>
                                        {row.variants.length > 1 && (
                                          <div className="flex items-center gap-1 mt-1">
                                            {row.variants.map((v, vIdx) => (
                                              <button
                                                key={v.id || vIdx}
                                                type="button"
                                                onClick={() =>
                                                  setSuperVipVariantIdxMap((prev) => ({
                                                    ...prev,
                                                    [row.character_key]: vIdx,
                                                  }))
                                                }
                                                className={`px-1.5 py-0.5 rounded text-[8px] font-bold border transition ${
                                                  safeIdx === vIdx
                                                    ? 'bg-amber-300 text-slate-950 border-amber-100'
                                                    : 'bg-white/10 text-slate-300 border-white/10 hover:bg-white/20'
                                                }`}
                                              >
                                                #{vIdx + 1}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (!candidateProfile) return;
                                        const existing = collection.find(
                                          (c) => c.id === candidateProfile.id
                                        );
                                        const targetProfile = existing || candidateProfile;
                                        if (!existing) {
                                          // P0-15 FIX: Verify __super_vvvvvip__ pass on server before allowing 0-ticket cloud roster clone
                                          if (!isAdmin) {
                                            const vvipCheck =
                                              await consumeCacheSummonTicketServer({
                                                useSuperVip: true,
                                              });
                                            if (vvipCheck.state) {
                                              applyAuthoritativeQuotaState(
                                                vvipCheck.state,
                                                cloudAccount.uid
                                              );
                                            }
                                            if (!vvipCheck.ok) {
                                              showBubble(
                                                tr('⚠️ 伺服器驗證超級 VIP 通票失敗，請確認網路連線後重試！'),
                                                'PANIC',
                                                false,
                                                5000
                                              );
                                              return;
                                            }
                                          }
                                          const nextVvipCollection =
                                            collectionRef.current.some(
                                              (c) => c.id === targetProfile.id
                                            )
                                              ? collectionRef.current
                                              : [
                                                  targetProfile,
                                                  ...collectionRef.current.slice(0, 59),
                                                ];
                                          setCollection(nextVvipCollection);
                                          triggerImmediateCollectionSync(
                                            nextVvipCollection,
                                            targetProfile
                                          );
                                        }
                                        void handleSelectCharacterFromCollection(
                                          targetProfile
                                        );
                                        showBubble(
                                          tr(`👑 VVVVVIP 專屬召喚！【${targetProfile.name}】報到✨`),
                                          'HAPPY',
                                          false,
                                          5000
                                        );
                                      }}
                                      className={`w-full py-1.5 px-2 rounded-xl text-[10px] font-black transition active:scale-95 ${
                                        isAlreadyCurrent
                                          ? 'bg-emerald-500/25 border border-emerald-400/45 text-emerald-200'
                                          : 'bg-gradient-to-r from-amber-300 via-yellow-300 to-fuchsia-300 text-slate-950 hover:brightness-110'
                                      }`}
                                    >
                                      {isAlreadyCurrent
                                        ? '✓ 使用中'
                                        : isInCollection
                                        ? '✨ 立即切換登場'
                                        : '👑 0 券免費召喚'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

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

                            {isCustomTranslatableCharacter(character) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const srcLang = inferCharacterVoicePackLanguage(character);
                                  if (!isAdmin && !hasCustomGeminiApiKey() && !isVipActiveNow(isVip, vipExpiresAt)) {
                                    prepareRewardedInterstitialAd();
                                  }
                                  setCharLangTranslateError(null);
                                  setCharLangTranslatePrompt({
                                    characterId: character.id,
                                    characterName: character.name,
                                    sourceLang: srcLang,
                                    targetLang: lang,
                                    freeRetryAfterAd: false,
                                  });
                                }}
                                className="ui-btn-ghost w-full py-2 px-3 rounded-xl text-[11px] font-bold text-indigo-200 border-indigo-400/30 flex items-center justify-center gap-1.5"
                              >
                                <span>🌐</span>
                                <span>
                                  {tr(
                                    `翻譯預設台詞為 ${getCurrentLanguageOption(lang).nativeName}`
                                  )}
                                </span>
                              </button>
                            )}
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
                                .filter(
                                  (p) =>
                                    p.id !== 'canon' &&
                                    p.id !== 'my-name' &&
                                    p.value !== '__CUSTOM_NAME__'
                                )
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
                          {enableGoogleBindBonus
                            ? '🎁 綁定 Google 免費領 1 張召喚券'
                            : tr('☁️ 登入 Google 帳號即可開啟 AI 召喚')}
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
                          ? tr('👑 站長免券召喚')
                          : hasCustomGeminiApiKey()
                          ? tr('🔑 自備金鑰立即召喚')
                          : summonTickets > 0
                          ? tr(`🎟️ 用 1 張召喚券召喚 (剩 ${summonTickets})`)
                          : tr('⚡ 集能量換券 / $0.99')}
                      </span>
                    </button>

                    {hasCustomGeminiApiKey() && (
                      <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[10px] text-amber-100/95 leading-snug text-left">
                        {tr('⚠️ 目前使用您的自備 Gemini API Key 直接生圖（不經官方伺服器），開發者不對生成內容、畫質或您的 API 費用負責。')}
                      </div>
                    )}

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
                            : freeRerollsLeft > 0
                            ? tr('🔄 免費重繪 (VIP)')
                            : summonTickets > 0
                            ? tr(`🎟️ 用 1 券重繪 (${summonTickets})`)
                            : tr('🔄 重繪 (用券 / $0.99)')}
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
              fishCount={fishCount}
              summonTickets={summonTickets}
              adEnergyCount={adEnergyCount}
              dailyEnergyAdCount={dailyAdWatchCount}
              energyAdCooldownSec={energyAdCooldownSec}
              dailyChatAdCount={dailyChatAdWatchCount}
              chatAdCooldownSec={chatAdCooldownSec}
              dailyChatCount={dailyChatCount}
              dailyChatEffectiveLimit={dailyChatEffectiveLimit}
              isImageGenPaused={isImageGenPaused}
              isVip={isVipActiveNow(isVip, vipExpiresAt)}
              vipExpiresAt={vipExpiresAt}
              totalCheckInDays={totalCheckInDays}
              hasCheckedInToday={hasCheckedInToday}
              isBannerBoostActive={isBannerBoostActive}
              isTopBannerEnabled={isTopBannerEnabled}
              bannerLockRemainingMs={bannerLockRemainingMs}
              onToggleTopBanner={handleToggleTopBanner}
              onClaimDailyCheckIn={handleClaimDailyCheckIn}
              cloudAccount={cloudAccount}
              onClose={() => {
                setWatchingStore5sAd(false);
                setCommercialModalOpen(false);
                setStoreFocusSku(null);
              }}
              focusSku={storeFocusSku}
              productPrices={nativeProductPrices}
              onClaim5SecAdFish={handleClaim5SecAdFish}
              onWatchEnergyAd={handleWatchEnergyAd}
              onWatchChatFishAd={handleWatchChatFishAd}
              onPurchaseProduct={handlePurchaseProduct}
              onRestorePurchases={handleRestorePurchases}
              onRedeemGiftCode={handleRedeemGiftCode}
              purchasingSku={purchasingProductSku}
              onWatching5sAdChange={setWatchingStore5sAd}
              unlockedCharacters={unlockedCharacters}
              onSelectUnlockedCharacter={(charId) => {
                const found =
                  collection.find((c) => c.id === charId) ||
                  (charId === OBO_OWL_CHARACTER_ID
                    ? buildLocalizedOboOwlCharacter(getCurrentLanguage())
                    : null);
                if (found) {
                  if (!collection.some((c) => c.id === found.id)) {
                    setCollection((prev) => [...prev, found]);
                  }
                  void handleSelectCharacterFromCollection(found);
                }
              }}
            />
          </Suspense>
        )}

        {/* 7B. 🛡️ WEBMASTER ADMIN CLOUD MODERATION CENTER (站長專屬雲端審核與營運風控中心，僅限 `isAdmin` 登入時渲染) */}
        {isAdmin && adminModalOpen && (
          <Suspense fallback={null}>
            <AdminModerationModal
              isOpen={adminModalOpen}
              isAdmin={true}
              onClose={() => setAdminModalOpen(false)}
              onNotifyBubble={(msg) => showBubble(msg, 'HAPPY', false, 6500)}
              onRuntimeConfigUpdated={applyRuntimeConfig}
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
              enableGoogleBindBonus={enableGoogleBindBonus}
              onClose={() => setSettingsModalOpen(false)}
              onLanguageSelected={handleLanguageSelectedByUser}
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

        {/* 8. 觸發點 1：召喚券 = 0 底部彈窗（免費路先講、付費路後講，兩顆按鈕等大，價格寫清楚） */}
        {summon30sAdModalOpen &&
          (() => {
            const guide = buildSummonEmptyGuideModel({
              dailyEnergyAdWatchCount: dailyAdWatchCount,
              adEnergyCount,
              isAdmin,
            });
            const closeSummonGuide = () => {
              if (isWatchingEnergyAd || purchasingProductSku) return;
              markGuideDismissedToday('summon_empty', cloudAccount.uid);
              setSummon30sAdModalOpen(false);
              setPendingUnlockAction('initial_summon');
            };
            return (
              <div
                onClick={closeSummonGuide}
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center animate-fade-in"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    paddingBottom:
                      'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
                  }}
                  className="w-full max-w-[440px] max-h-[88vh] overflow-y-auto drawer-scroll rounded-t-3xl bg-slate-900/96 border-t border-x border-white/15 px-5 pt-3.5 text-white space-y-4 shadow-2xl animate-slide-up"
                >
                  <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

                  <div className="text-center space-y-1">
                    <h3 className="text-base font-extrabold text-white m-0">
                      {tr(guide.title)}
                    </h3>
                  </div>

                  {summonTickets > 0 && (
                    <button
                      type="button"
                      disabled={isPrecheckingSummon}
                      onClick={handleUseTicketDirectSummonUnlock}
                      className="ui-btn-primary w-full min-h-[48px] py-3 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isPrecheckingSummon && (
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                      )}
                      <span>
                        {isPrecheckingSummon
                          ? tr('正在檢查連線...')
                          : tr(`🎟️ 使用 1 張召喚券 (剩 ${summonTickets})`)}
                      </span>
                    </button>
                  )}

                  {/* 免費路先講：看廣告集能量（看滿 2 支改灰字說明，不叫看廣告） */}
                  <div className="space-y-2.5">
                    {guide.isAdQuotaExhausted ? (
                      <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-3 text-left space-y-1.5">
                        <p className="text-xs font-medium text-slate-400 m-0 leading-relaxed">
                          {tr(guide.freePathText)}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                          <span>
                            {tr(
                              `⚡ 目前能量進度：${guide.currentEnergyOrbs}/${guide.requiredEnergyOrbs} 顆`
                            )}
                          </span>
                          <span>{tr('明天重置')}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-emerald-500/[0.08] border border-emerald-400/25 px-3.5 py-3 space-y-2.5 text-left">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-emerald-100 leading-relaxed m-0">
                            {tr(guide.freePathText)}
                          </p>
                          <span className="text-[11px] font-bold text-emerald-200 tabular-nums shrink-0">
                            ⚡ {guide.currentEnergyOrbs}/{guide.requiredEnergyOrbs}
                          </span>
                        </div>
                        <div className="grid grid-cols-6 gap-1">
                          {Array.from(
                            { length: guide.requiredEnergyOrbs },
                            (_, idx) => {
                              const filled = idx < guide.currentEnergyOrbs;
                              const isFinal =
                                idx === guide.requiredEnergyOrbs - 1;
                              return (
                                <div
                                  key={idx}
                                  className={`h-5 rounded-md border flex items-center justify-center text-[10px] font-bold ${
                                    filled
                                      ? 'bg-emerald-400/35 border-emerald-300/70 text-emerald-50'
                                      : isFinal
                                      ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                                      : 'bg-white/[0.05] border-white/[0.1] text-slate-500'
                                  }`}
                                >
                                  {filled ? '⚡' : isFinal ? '🎟️' : idx + 1}
                                </div>
                              );
                            }
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={
                            isWatchingEnergyAd ||
                            isPrecheckingSummon ||
                            (!isAdmin && energyAdCooldownSec > 0)
                          }
                          onClick={handleStartSummon60sRewardedAd}
                          className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-55"
                        >
                          {(isWatchingEnergyAd || isPrecheckingSummon) && (
                            <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                          )}
                          <span>
                            {isWatchingEnergyAd
                              ? tr('正在載入廣告...')
                              : !isAdmin && energyAdCooldownSec > 0
                              ? tr(`⏳ 稍等 ${energyAdCooldownSec} 秒再看`)
                              : tr(guide.freeButtonLabel || '看廣告集能量')}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 付費路後講：與看廣告按鈕等大、價格寫清楚 */}
                  <div className="rounded-2xl bg-amber-500/[0.08] border border-amber-400/25 px-3.5 py-3 space-y-2.5 text-left">
                    <p className="text-xs font-semibold text-amber-100 leading-relaxed m-0">
                      {tr(guide.paidPathText)}
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(purchasingProductSku)}
                      onClick={handlePay099DirectSummonUnlock}
                      className="ui-btn-gold w-full min-h-[48px] py-3 px-4 rounded-2xl disabled:opacity-60 disabled:cursor-wait text-sm font-bold flex items-center justify-center gap-2"
                    >
                      {purchasingProductSku === 'summon_ticket_1' ? (
                        <>
                          <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                          <span>{tr('連線商店...')}</span>
                        </>
                      ) : (
                        <span>{tr(guide.paidButtonLabel)}</span>
                      )}
                    </button>
                    {!isVipActiveNow(isVip, vipExpiresAt) ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSummon30sAdModalOpen(false);
                          setStoreFocusSku('mochi_vip_monthly');
                          handleOpenRewardAd('store');
                        }}
                        className="w-full text-center text-[11px] font-medium text-amber-200/90 hover:text-amber-100 underline underline-offset-2 py-0.5 transition"
                      >
                        {tr(guide.vipSubtext)}
                      </button>
                    ) : (
                      <p className="text-[11px] text-slate-400 text-center m-0">
                        {tr(guide.vipSubtext)}
                      </p>
                    )}
                  </div>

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

                  <button
                    type="button"
                    disabled={isWatchingEnergyAd || Boolean(purchasingProductSku)}
                    onClick={closeSummonGuide}
                    className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition disabled:opacity-50"
                  >
                    {tr(guide.dismissLabel)}
                  </button>
                </div>
              </div>
            );
          })()}

        {/* 8.5 觸發點 2：生圖額度 = 0 且還沒綁 Google — 先跳綁定送 1 次，不先跳課金 */}
        {googleBindGuideModalOpen &&
          !cloudAccount.isLoggedIn &&
          (() => {
            const bindGuide = buildGoogleBindGuideModel();
            const closeBindGuide = () => {
              if (isSigningInOnboarding) return;
              markGuideDismissedToday('google_bind_bonus', cloudAccount.uid);
              setGoogleBindGuideModalOpen(false);
            };
            return (
              <div
                onClick={closeBindGuide}
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center animate-fade-in"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    paddingBottom:
                      'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
                  }}
                  className="w-full max-w-[440px] rounded-t-3xl bg-slate-900/96 border-t border-x border-white/15 px-5 pt-3.5 text-center text-white space-y-4 shadow-2xl animate-slide-up"
                >
                  <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

                  <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center mx-auto text-3xl">
                    🎁
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base font-extrabold text-white m-0">
                      {tr(bindGuide.title)}
                    </h3>
                    <p className="text-xs text-slate-400 m-0">
                      {tr(bindGuide.subtext)}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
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
                      className="ui-btn-gold w-full min-h-[48px] py-3 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isSigningInOnboarding ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>Google Auth...</span>
                        </>
                      ) : (
                        <span>{tr(bindGuide.ctaLabel)}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isSigningInOnboarding}
                      onClick={closeBindGuide}
                      className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition disabled:opacity-50"
                    >
                      {tr(bindGuide.dismissLabel)}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* 8.6 觸發點 4：能量集滿 6 顆合成 1 張召喚券慶祝彈窗 */}
        {energyCraftCelebrationModalOpen &&
          (() => {
            const craftGuide = buildEnergyCraftedGuideModel();
            return (
              <div
                onClick={() => setEnergyCraftCelebrationModalOpen(false)}
                className="fixed inset-0 z-[135] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="ui-modal w-full max-w-[350px] p-5 text-center text-white space-y-4 border border-amber-300/40 animate-slide-up"
                >
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-300/45 flex items-center justify-center mx-auto text-3xl">
                    🎟️
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-extrabold text-white m-0">
                      {tr(craftGuide.title)}
                    </h3>
                    <p className="text-xs text-amber-200/90 m-0 tabular-nums">
                      {tr(`目前持有 🎟️ ${summonTickets} 張召喚券`)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEnergyCraftCelebrationModalOpen(false);
                        setCommercialModalOpen(false);
                        if (uploadedOrigUrl && reincarnationStep === 1) {
                          void handleConfirmStep1AndStartStage2();
                        } else {
                          handleClickSummonButton('ai_reincarnate');
                        }
                      }}
                      className="ui-btn-gold w-full min-h-[46px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center"
                    >
                      <span>{tr(craftGuide.primaryCtaLabel)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnergyCraftCelebrationModalOpen(false)}
                      className="ui-btn-ghost w-full min-h-[46px] py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-200 flex items-center justify-center"
                    >
                      <span>{tr(craftGuide.secondaryCtaLabel)}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* 9. 開局 Google 登入引導歡迎彈窗 (Onboarding) */}
        {onboardingAuthModalOpen && !cloudAccount.isLoggedIn && (
          <div
            onClick={() => {
              hasDismissedOnboardingThisSessionRef.current = true;
              setOnboardingAuthModalOpen(false);
            }}
            className="absolute inset-0 z-[160] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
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
                    onChange={(e) => {
                      const prevLang = lang;
                      const nextLang = e.target.value as LanguageCode;
                      setLang(nextLang);
                      handleLanguageSelectedByUser(nextLang, prevLang);
                    }}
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
                {enableGoogleBindBonus && (
                  <div className="ui-card-highlight p-3 space-y-0.5">
                    <div className="text-xs font-bold text-amber-200">
                      {t('onboarding.card1Title')}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug m-0">
                      {t('onboarding.card1Desc')}
                    </p>
                  </div>
                )}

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
                  <span>
                    {enableGoogleBindBonus
                      ? t('onboarding.googleBtn')
                      : tr('Google 帳號登入')}
                  </span>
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
                  帳號綁定成功！已獲贈 1 張召喚券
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
                          {tr('+50🐟 (VIP +100🐟 + 🎟️×1)')}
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

        {/* 11C. 🌐 切換語言時提醒：透過通道 D 插頁式獎勵廣告 (5354046379) 翻譯自訂角色預設台詞 */}
        {charLangTranslatePrompt && (() => {
          const srcOpt = getCurrentLanguageOption(charLangTranslatePrompt.sourceLang);
          const dstOpt = getCurrentLanguageOption(charLangTranslatePrompt.targetLang);
          const isFreeTranslate = Boolean(
            isAdmin ||
              hasCustomGeminiApiKey() ||
              isVipActiveNow(isVip, vipExpiresAt) ||
              charLangTranslatePrompt.freeRetryAfterAd
          );
          return (
            <div
              onClick={() => {
                if (!isTranslatingCharLang) {
                  setCharLangTranslatePrompt(null);
                  setCharLangTranslateError(null);
                }
              }}
              className="fixed inset-0 z-[136] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="ui-modal w-full max-w-[360px] p-5 text-white space-y-3.5 animate-slide-up"
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <span className="text-sm font-bold text-white flex items-center gap-1.5">
                    <span>🌐</span>
                    <span>{tr('翻譯角色預設台詞？')}</span>
                  </span>
                  <button
                    type="button"
                    disabled={isTranslatingCharLang}
                    onClick={() => {
                      setCharLangTranslatePrompt(null);
                      setCharLangTranslateError(null);
                    }}
                    className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 disabled:opacity-40"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="ui-card p-3 text-xs text-slate-200 leading-relaxed text-left space-y-2">
                  <p className="m-0">
                    {tr(
                      `自訂角色「${charLangTranslatePrompt.characterName}」的預設互動台詞是依照生成當時的語言（${srcOpt.flag} ${srcOpt.nativeName}）建立的。`
                    )}
                  </p>
                  <p className="m-0 text-[11px] text-slate-300">
                    {tr(
                      `是否要將她的整套預設台詞翻譯為「${dstOpt.flag} ${dstOpt.nativeName}」？（自由打字 AI 聊天會自動跟隨新語言，不翻譯也能正常聊天！）`
                    )}
                  </p>
                </div>

                {charLangTranslateError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-[11px] font-semibold text-left">
                    {charLangTranslateError}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={isTranslatingCharLang}
                    onClick={() => {
                      void handleExecuteCharacterLanguageTranslation();
                    }}
                    className="ui-btn-primary w-full py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {isTranslatingCharLang ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>{tr('正在 AI 翻譯角色台詞...')}</span>
                      </>
                    ) : charLangTranslatePrompt.freeRetryAfterAd ? (
                      <span>{tr('🔄 免費重試翻譯（免重看廣告）')}</span>
                    ) : isFreeTranslate ? (
                      <span>
                        {tr(`✨ 免廣告翻譯為 ${dstOpt.nativeName}`)}
                      </span>
                    ) : (
                      <span>
                        {tr(`🎬 看短廣告翻譯為 ${dstOpt.nativeName}`)}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isTranslatingCharLang}
                    onClick={() => {
                      setCharLangTranslatePrompt(null);
                      setCharLangTranslateError(null);
                    }}
                    className="ui-btn-ghost w-full py-2 px-3 text-xs text-slate-300 disabled:opacity-40"
                  >
                    {tr('維持原語言（稍後再說）')}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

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

              <div className="space-y-2">
                {redeemCelebrationModal.openCloudRosterCta && (
                  <button
                    type="button"
                    onClick={() => {
                      setRedeemCelebrationModal(null);
                      setCommercialModalOpen(false);
                      setActiveDrawer('collection');
                    }}
                    className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-fuchsia-400 via-amber-300 to-yellow-300 hover:brightness-110 text-slate-950 text-xs font-black shadow-lg transition active:scale-[0.99]"
                  >
                    👑 立即打開 Supabase 雲端全角色庫
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRedeemCelebrationModal(null)}
                  className="ui-btn-gold w-full py-2.5 px-4 text-xs"
                >
                  {storeCopy.redeemSuccessConfirmBtn}
                </button>
              </div>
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

        {/* 15. 🚨 開發者破產欠條 IOU 彈窗（API 額度耗盡／自動暫停期間：只顯示欠條、不跳任何課金指引，完整保留召喚券與能量） */}
        {imageGenPausedIouModalOpen && (
          <div
            onClick={() => setImageGenPausedIouModalOpen(false)}
            className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[355px] p-5 text-center text-white space-y-3.5 border border-rose-400/35 animate-slide-up"
            >
              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mx-auto text-3xl">
                😭
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-rose-200 m-0">
                  {tr('AI 生圖服務暫時維護中')}
                </h3>
                <p className="text-xs text-slate-100 leading-relaxed m-0 font-medium">
                  {tr(HUMOROUS_IMAGE_PAUSED_IOU_COPY)}
                </p>
              </div>
              <div className="ui-card px-3 py-2 text-[11px] text-emerald-200 flex items-center justify-around">
                <span>{tr(`🎟️ 已鎖定保留：${summonTickets} 張`)}</span>
                <span>{tr(`⚡ 能量進度：${adEnergyCount}/${ENERGY_ORBS_PER_TICKET}`)}</span>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setImageGenPausedIouModalOpen(false)}
                  className="ui-btn-ghost w-full py-2.5 px-4 text-xs font-semibold text-slate-200"
                >
                  {tr('我知道了，先陪現有桌寵玩')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 16. 💳 開發者刷卡復活一次性恢復廣播彈窗（依 broadcastId 每裝置僅跳出一次） */}
        {recoveryBroadcastModal && (
          <div
            onClick={() => setRecoveryBroadcastModal(null)}
            className="fixed inset-0 z-[142] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[355px] p-5 text-center text-white space-y-4 border border-emerald-400/40 animate-slide-up"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-300/45 flex items-center justify-center mx-auto text-3xl">
                💳
              </div>
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/35 text-[10px] font-bold text-emerald-200">
                  服務恢復廣播
                </span>
                <p className="text-xs text-white leading-relaxed font-semibold m-0 pt-1">
                  {tr(recoveryBroadcastModal.message)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecoveryBroadcastModal(null)}
                className="ui-btn-gold w-full py-2.5 px-4 text-xs font-bold"
              >
                太棒了！馬上回來玩 ✨
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
