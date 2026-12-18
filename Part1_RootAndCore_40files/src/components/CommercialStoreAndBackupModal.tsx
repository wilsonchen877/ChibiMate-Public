import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, Play, Crown, Loader2, RefreshCw, Gift, Zap } from 'lucide-react';
import { IapProductItem, IapProductSku, UserCloudAccount } from '../types/chibi';
import {
  AD_PREPARING_RETRY_NOTICE,
  IAP_PRODUCTS,
  OFFLINE_FREE_SUPPLY_NOTICE,
  isDeviceOnlineForAd,
  prepareInterstitial,
  prepareRewardVideoAd,
  showInterstitialWithFallback,
} from '../services/backupAndBillingService';
import { isAdminEmail } from '../services/cloudService';
import {
  CHAT_REFILL_FISH_PER_AD,
  ENERGY_CRAFT_UI_COPY,
  ENERGY_ORBS_PER_TICKET,
  MAX_DAILY_CHAT_REFILL_ADS,
  MAX_DAILY_ENERGY_ADS,
} from '../services/economyService';
import {
  formatVipExpiryDate,
  getLocalDateKey,
  getTrustedUtcDateKey,
  isSystemClockTampered,
  isVipActiveNow,
  safeLocalStorageSetItem,
} from '../utils/dateUtils';
import {
  useI18n,
  getLocalizedBannerBoostCopy,
  getLocalizedSecurityGuardCopy,
  getLocalizedStoreComplianceCopy,
} from '../i18n';
import {
  OBO_EXPRESSIONS_CATALOG,
  OBO_OWL_AVATAR_URL,
  OBO_OWL_UNLOCK_SKU,
  getLocalizedOboExpressionLabel,
  getOboLocalizedMeta,
} from '../services/oboOwlContent';

export type CommercialModalTab = 'store' | 'account';

export const AD_FISH_CLAIMS_STORAGE_KEY = 'chibimate_ad_fish_claims';
export const MAX_DAILY_AD_FISH_CLAIMS = MAX_DAILY_CHAT_REFILL_ADS;

interface DailyAdFishClaimsRecord {
  date: string;
  utcDate?: string;
  count: number;
}

export function getTodayAdFishClaimsCount(serverMs?: number | null): number {
  try {
    const raw = localStorage.getItem(AD_FISH_CLAIMS_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<DailyAdFishClaimsRecord>;
    const refMs =
      typeof serverMs === 'number' && serverMs > 1700000000000
        ? serverMs
        : undefined;
    const todayLocal = getLocalDateKey(refMs ? new Date(refMs) : new Date());
    const todayUtc = getTrustedUtcDateKey(refMs);
    if (
      (parsed.utcDate === todayUtc || parsed.date === todayLocal) &&
      typeof parsed.count === 'number'
    ) {
      return Math.max(0, Math.floor(parsed.count));
    }
    return 0;
  } catch {
    return 0;
  }
}

export function incrementTodayAdFishClaimsCount(
  serverMs?: number | null
): number {
  const refMs =
    typeof serverMs === 'number' && serverMs > 1700000000000
      ? serverMs
      : undefined;
  const todayLocal = getLocalDateKey(refMs ? new Date(refMs) : new Date());
  const todayUtc = getTrustedUtcDateKey(refMs);
  const nextCount = Math.min(
    MAX_DAILY_AD_FISH_CLAIMS,
    getTodayAdFishClaimsCount(serverMs) + 1
  );
  safeLocalStorageSetItem(
    AD_FISH_CLAIMS_STORAGE_KEY,
    JSON.stringify({ date: todayLocal, utcDate: todayUtc, count: nextCount })
  );
  return nextCount;
}

interface CommercialStoreAndBackupModalProps {
  isOpen: boolean;
  fishCount: number;
  summonTickets: number;
  adEnergyCount?: number;
  dailyEnergyAdCount?: number;
  energyAdCooldownSec?: number;
  dailyChatAdCount?: number;
  chatAdCooldownSec?: number;
  dailyChatCount?: number;
  dailyChatEffectiveLimit?: number;
  isImageGenPaused?: boolean;
  isVip: boolean;
  vipExpiresAt?: number | string | null;
  totalCheckInDays: number;
  hasCheckedInToday: boolean;
  isBannerBoostActive?: boolean;
  isTopBannerEnabled?: boolean;
  bannerLockRemainingMs?: number;
  onToggleTopBanner?: (nextEnabled: boolean) => Promise<string | void> | string | void;
  onClaimDailyCheckIn: () => Promise<string | void> | string | void;
  cloudAccount: UserCloudAccount;
  onClose: () => void;
  onClaim5SecAdFish?: () => void;
  onWatchEnergyAd?: () => Promise<{ ok: boolean; message: string }>;
  onWatchChatFishAd?: () => Promise<{ ok: boolean; message: string }>;
  onPurchaseProduct: (product: IapProductItem) => Promise<boolean | void> | void;
  onRestorePurchases: () => void;
  onRedeemGiftCode?: (code: string) => Promise<{ ok: boolean; message: string }>;
  purchasingSku?: string | null;
  onWatching5sAdChange?: (watching: boolean) => void;
  unlockedCharacters?: string[];
  onSelectUnlockedCharacter?: (characterId: string) => void;
  focusSku?: IapProductSku | null;
  productPrices?: Record<string, string>;
}

export const CommercialStoreAndBackupModal: React.FC<
  CommercialStoreAndBackupModalProps
> = ({
  isOpen,
  fishCount,
  summonTickets,
  adEnergyCount = 0,
  dailyEnergyAdCount = 0,
  energyAdCooldownSec = 0,
  dailyChatAdCount,
  chatAdCooldownSec = 0,
  dailyChatCount = 0,
  dailyChatEffectiveLimit,
  isImageGenPaused = false,
  isVip,
  vipExpiresAt,
  totalCheckInDays,
  hasCheckedInToday,
  isBannerBoostActive = false,
  isTopBannerEnabled,
  bannerLockRemainingMs = 0,
  onToggleTopBanner,
  onClaimDailyCheckIn,
  cloudAccount,
  onClose,
  onClaim5SecAdFish,
  onWatchEnergyAd,
  onWatchChatFishAd,
  onPurchaseProduct,
  onRestorePurchases,
  onRedeemGiftCode,
  purchasingSku = null,
  onWatching5sAdChange,
  unlockedCharacters = [],
  onSelectUnlockedCharacter,
  focusSku = null,
  productPrices,
}) => {
  const { lang, tr } = useI18n();
  const bannerCopy = getLocalizedBannerBoostCopy(lang);
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  const securityCopy = getLocalizedSecurityGuardCopy(lang);
  const [isLoadingAdMob, setIsLoadingAdMob] = useState(false);
  const skuCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!isOpen || !focusSku) return;
    const t = window.setTimeout(() => {
      const el = skuCardRefs.current[focusSku];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => window.clearTimeout(t);
  }, [isOpen, focusSku]);
  const [isLoadingEnergyAd, setIsLoadingEnergyAd] = useState(false);
  const [ad5sCountdown, setAd5sCountdown] = useState<number>(0);
  const [isRestoringPurchases, setIsRestoringPurchases] = useState(false);
  const [localPurchasingSku, setLocalPurchasingSku] = useState<string | null>(null);
  const [redeemCodeInput, setRedeemCodeInput] = useState<string>('');
  const [isRedeemingCode, setIsRedeemingCode] = useState<boolean>(false);
  const [dailyAdClaims, setDailyAdClaims] = useState<number>(() =>
    getTodayAdFishClaimsCount()
  );
  const [inlineToast, setInlineToast] = useState<string | null>(null);

  // 🛡️ 毫秒級同步防連點互斥鎖（Mutex Ref Locks）
  const redeemMutexRef = useRef<boolean>(false);
  const ad5sMutexRef = useRef<boolean>(false);
  const energyAdMutexRef = useRef<boolean>(false);
  const checkInMutexRef = useRef<boolean>(false);
  const purchaseMutexRef = useRef<boolean>(false);
  const bannerToggleMutexRef = useRef<boolean>(false);

  const activePurchasingSku = purchasingSku || localPurchasingSku;

  const isAdminExempt = Boolean(
    cloudAccount?.isAdmin || isAdminEmail(cloudAccount?.email)
  );
  const effectiveTopBannerEnabled = isAdminExempt
    ? false
    : Boolean(isTopBannerEnabled ?? isBannerBoostActive);
  const isBannerLocked =
    !isAdminExempt && effectiveTopBannerEnabled && bannerLockRemainingMs > 0;
  const lockTotalMins = Math.max(1, Math.ceil(bannerLockRemainingMs / 60000));
  const lockHours = Math.floor(lockTotalMins / 60);
  const lockMins = lockTotalMins % 60;
  const vipActive = isVipActiveNow(isVip, vipExpiresAt);

  const triggerToast = (msg: string, skipTr = false) => {
    const localized = skipTr ? msg : tr(msg);
    setInlineToast(localized);
    window.setTimeout(() => {
      setInlineToast((prev) => (prev === localized ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    if (isOpen) {
      onWatching5sAdChange?.(false);
      setInlineToast(null);
      setRedeemCodeInput('');
      setIsRedeemingCode(false);
      setDailyAdClaims(getTodayAdFishClaimsCount());
      if (!isAdminExempt) {
        prepareRewardVideoAd();
        prepareInterstitial();
      }
    }
  }, [isOpen, isAdminExempt, onWatching5sAdChange]);

  if (!isOpen) return null;

  const handleRedeemCodeSubmit = async () => {
    if (redeemMutexRef.current || isRedeemingCode || !onRedeemGiftCode) return;
    const cleanCode = redeemCodeInput.replace(/\s+/g, '').toUpperCase();
    if (!cleanCode) {
      triggerToast(storeCopy.redeemErrEmpty, true);
      return;
    }
    redeemMutexRef.current = true;
    setIsRedeemingCode(true);
    try {
      const res = await onRedeemGiftCode(cleanCode);
      if (res.ok) {
        setRedeemCodeInput('');
      }
      if (res.message) {
        triggerToast(res.message, true);
      }
    } finally {
      redeemMutexRef.current = false;
      setIsRedeemingCode(false);
    }
  };

  const effectiveDailyChatAdCount =
    typeof dailyChatAdCount === 'number' ? dailyChatAdCount : dailyAdClaims;
  const remainingAdClaims = Math.max(
    0,
    MAX_DAILY_CHAT_REFILL_ADS - effectiveDailyChatAdCount
  );
  const remainingEnergyAdClaims = Math.max(
    0,
    MAX_DAILY_ENERGY_ADS - dailyEnergyAdCount
  );
  const safeEnergyOrbs = Math.max(
    0,
    Math.min(ENERGY_ORBS_PER_TICKET - 1, Math.floor(adEnergyCount || 0))
  );
  const effectiveChatLimit =
    typeof dailyChatEffectiveLimit === 'number'
      ? dailyChatEffectiveLimit
      : vipActive
      ? 40
      : 20;

  /**
   * 【通道 A-1：獎勵廣告收集能量換召喚券（每日最多 2 次，3 天集滿 6 顆自動合成 1 張召喚券）】
   * 後端權威驗證（UTC 重置 + 30 秒冷卻 + 防重放）；生圖暫停期間亦可正常累積與合成。
   */
  const handleWatchEnergyAdClick = async () => {
    if (
      energyAdMutexRef.current ||
      isLoadingEnergyAd ||
      isLoadingAdMob ||
      (!isAdminExempt && energyAdCooldownSec > 0)
    ) {
      return;
    }
    if (!onWatchEnergyAd) return;
    energyAdMutexRef.current = true;
    setIsLoadingEnergyAd(true);
    onWatching5sAdChange?.(true);
    try {
      const res = await onWatchEnergyAd();
      if (res?.message) {
        triggerToast(res.message, true);
      }
    } finally {
      setIsLoadingEnergyAd(false);
      onWatching5sAdChange?.(false);
      energyAdMutexRef.current = false;
    }
  };

  /**
   * 【通道 A-2：看廣告補小魚乾繼續聊 (+10🐟) — 每日最多 2 次，與集能量廣告分開計次】
   * 優先走後端權威 `onWatchChatFishAd`（伺服器 UTC 重置 + 30 秒冷卻 + 同步增加今日聊天上限 +10）。
   */
  const handleStart5sAd = async () => {
    if (
      ad5sMutexRef.current ||
      isLoadingAdMob ||
      isLoadingEnergyAd ||
      ad5sCountdown > 0 ||
      (!isAdminExempt && chatAdCooldownSec > 0)
    ) {
      return;
    }
    ad5sMutexRef.current = true;

    try {
      if (onWatchChatFishAd) {
        setIsLoadingAdMob(true);
        onWatching5sAdChange?.(true);
        const res = await onWatchChatFishAd();
        if (res?.message) {
          triggerToast(res.message, true);
        }
        return;
      }

      if (isAdminExempt) {
        onClaim5SecAdFish?.();
        triggerToast('👑 站長特權：免看廣告已直接領取 +10 🐟 小魚乾！');
        return;
      }

      if (!isDeviceOnlineForAd()) {
        triggerToast(OFFLINE_FREE_SUPPLY_NOTICE);
        return;
      }

      if (isSystemClockTampered()) {
        triggerToast(securityCopy.clockTamperNotice, true);
        return;
      }

      const currentClaims = getTodayAdFishClaimsCount();
      if (currentClaims >= MAX_DAILY_AD_FISH_CLAIMS) {
        setDailyAdClaims(currentClaims);
        triggerToast(`⚠️ 今日小魚乾補聊廣告已達上限（${MAX_DAILY_AD_FISH_CLAIMS}/${MAX_DAILY_AD_FISH_CLAIMS} 次），請明日再來！`);
        return;
      }

      setIsLoadingAdMob(true);
      setAd5sCountdown(0);
      onWatching5sAdChange?.(true);

      const res = await showInterstitialWithFallback(
        'store_fish_interstitial_5s',
        (secLeft) => setAd5sCountdown(secLeft)
      );
      if (res.completed) {
        const updatedCount = incrementTodayAdFishClaimsCount();
        setDailyAdClaims(updatedCount);
        onClaim5SecAdFish?.();
        prepareInterstitial();
        triggerToast(
          `🎉 5 秒短廣告觀看完成！已入帳 +${CHAT_REFILL_FISH_PER_AD} 🐟 小魚乾！（今日剩餘 ${Math.max(
            0,
            MAX_DAILY_AD_FISH_CLAIMS - updatedCount
          )}/${MAX_DAILY_AD_FISH_CLAIMS} 次）`
        );
      } else if (res.failureReason === 'offline') {
        triggerToast(OFFLINE_FREE_SUPPLY_NOTICE);
      } else {
        prepareInterstitial();
        triggerToast(AD_PREPARING_RETRY_NOTICE);
      }
    } finally {
      setAd5sCountdown(0);
      setIsLoadingAdMob(false);
      onWatching5sAdChange?.(false);
      ad5sMutexRef.current = false;
    }
  };

  const handleProductClick = async (item: IapProductItem) => {
    if (purchaseMutexRef.current || activePurchasingSku) {
      triggerToast(tr('結帳流程進行中，請稍候...'));
      return;
    }
    purchaseMutexRef.current = true;
    setLocalPurchasingSku(item.sku);
    try {
      await Promise.resolve(onPurchaseProduct(item));
    } finally {
      setLocalPurchasingSku(null);
      purchaseMutexRef.current = false;
    }
  };

  const handleClickRestoreInStore = async () => {
    setIsRestoringPurchases(true);
    try {
      const res = await Promise.resolve(onRestorePurchases());
      if (typeof res === 'string' && res) {
        triggerToast(res);
      }
    } finally {
      setIsRestoringPurchases(false);
    }
  };

  // 計算當前 10 日循環進度 (1 ~ 10)
  const filledStamps =
    totalCheckInDays > 0 &&
    totalCheckInDays % 10 === 0 &&
    hasCheckedInToday
      ? 10
      : totalCheckInDays % 10;

  const isModalBusy = Boolean(
    isLoadingAdMob ||
      isLoadingEnergyAd ||
      activePurchasingSku ||
      isRedeemingCode ||
      isRestoringPurchases
  );

  return (
    <div
      onClick={() => !isModalBusy && onClose()}
      className="absolute inset-0 z-50 bg-black/65 backdrop-blur-sm flex flex-col justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
        }}
        className="animate-slide-up ui-sheet w-full rounded-t-[28px] p-4 text-white max-h-[88%] flex flex-col relative overflow-hidden"
      >
        {/* Top Handle Pill */}
        <div className="w-9 h-1 rounded-full bg-white/20 mx-auto mb-3 shrink-0" />

        {/* 頂部標題列 + 資產狀態膠囊 */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] shrink-0">
          <span className="text-[15px] font-bold tracking-tight flex items-center gap-2 text-white">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{tr('商城與補給')}</span>
          </span>
          <div className="flex items-center gap-1.5">
            {vipActive && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/35 text-amber-200 text-[10px] font-bold flex items-center gap-0.5">
                <Crown className="w-3 h-3" />
                <span>VIP</span>
              </span>
            )}
            <span
              title="聊天小魚乾"
              className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.10] text-amber-200 text-[11px] font-bold tabular-nums"
            >
              🐟 {fishCount}
            </span>
            <span
              title="魔法召喚券"
              className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.10] text-rose-200 text-[11px] font-bold tabular-nums"
            >
              🎟️ {summonTickets}
            </span>
            <button
              type="button"
              disabled={isModalBusy}
              onClick={() => !isModalBusy && onClose()}
              className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] disabled:opacity-40 flex items-center justify-center text-slate-300 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 即時回饋 Toast */}
        {inlineToast && (
          <div className="mt-2.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-300/30 text-amber-100 text-[11px] font-semibold flex items-center justify-between gap-2 animate-slide-up shrink-0">
            <span>{inlineToast}</span>
            <button
              type="button"
              onClick={() => setInlineToast(null)}
              className="text-xs text-amber-300 hover:text-white shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {/* 清爽捲動內容區 */}
        <div className="mt-3 overflow-y-auto drawer-scroll space-y-2.5 pr-0.5 pb-2">
          {/* =========================================================
              區塊 1：每日簽到 & 10 日里程碑
             ========================================================= */}
          <div className="ui-card p-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-white">
                  {tr(`累積簽到 ${filledStamps}/10 天`)}
                </span>
                {effectiveTopBannerEnabled && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-[10px] font-bold text-amber-200">
                    {bannerCopy.boostTagActive}
                  </span>
                )}
                <span className="text-[10px] text-slate-400">
                  {vipActive
                    ? tr('滿10天 +100🐟 · 🎟️×1')
                    : tr('滿10天 +50🐟')}
                </span>
              </div>

              {/* 10 格小巧進度圓點 */}
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((stepNum) => {
                  const isStamped = stepNum <= filledStamps;
                  const isTodayTarget =
                    !hasCheckedInToday && stepNum === filledStamps + 1;
                  const isMilestone10 = stepNum === 10;

                  if (isMilestone10) {
                    return (
                      <span
                        key={stepNum}
                        title="第 10 天里程碑寶箱"
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] border transition ${
                          isStamped
                            ? 'bg-amber-400/30 border-amber-300/60'
                            : 'bg-amber-500/10 border-amber-400/30'
                        }`}
                      >
                        🎁
                      </span>
                    );
                  }

                  return (
                    <span
                      key={stepNum}
                      className={`w-3 h-3 rounded-full border transition ${
                        isStamped
                          ? 'bg-emerald-400 border-emerald-200/80'
                          : isTodayTarget
                          ? 'bg-emerald-400/30 border-emerald-300 animate-pulse'
                          : 'bg-white/10 border-white/15'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={hasCheckedInToday}
              onClick={async () => {
                if (checkInMutexRef.current || hasCheckedInToday) return;
                checkInMutexRef.current = true;
                try {
                  const msg = await Promise.resolve(onClaimDailyCheckIn());
                  if (typeof msg === 'string' && msg) {
                    triggerToast(msg, true);
                  }
                } finally {
                  checkInMutexRef.current = false;
                }
              }}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold shrink-0 transition ${
                hasCheckedInToday
                  ? 'bg-white/[0.06] border border-white/[0.08] text-emerald-300 cursor-default'
                  : 'bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950'
              }`}
            >
              {hasCheckedInToday
                ? tr('✅ 已簽到')
                : (isAdminExempt || effectiveTopBannerEnabled || isBannerBoostActive)
                ? tr(`簽到 ${vipActive ? '+20🐟' : '+10🐟'}`)
                : tr(`簽到 ${vipActive ? '+10🐟' : '+5🐟'}`)}
            </button>
          </div>

          {/* =========================================================
              區塊 2A：廣告能量集氣換召喚券（3 天集滿 6 顆換 1 張召喚券）
             ========================================================= */}
          {onWatchEnergyAd && (
            <div className="ui-card p-3 space-y-2 border border-violet-400/25 bg-violet-500/[0.06]">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-300/35 flex items-center justify-center text-violet-200 shrink-0">
                    <Zap className="w-4 h-4 fill-current" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-white">
                        {tr('集能量換召喚券')}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-violet-400/20 border border-violet-300/30 text-[10px] font-bold text-violet-200 tabular-nums">
                        ⚡ {safeEnergyOrbs}/{ENERGY_ORBS_PER_TICKET}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {tr(`今日 ${dailyEnergyAdCount}/${MAX_DAILY_ENERGY_ADS} 次`)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug mt-1 m-0">
                      {tr(ENERGY_CRAFT_UI_COPY)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    isLoadingEnergyAd ||
                    isLoadingAdMob ||
                    (!isAdminExempt &&
                      (remainingEnergyAdClaims <= 0 || energyAdCooldownSec > 0))
                  }
                  onClick={handleWatchEnergyAdClick}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                    isLoadingEnergyAd ||
                    isLoadingAdMob ||
                    (!isAdminExempt &&
                      (remainingEnergyAdClaims <= 0 || energyAdCooldownSec > 0))
                      ? 'bg-white/[0.05] border border-white/[0.08] text-slate-500 cursor-default'
                      : 'bg-violet-500 hover:bg-violet-400 active:scale-95 text-white'
                  }`}
                >
                  {isLoadingEnergyAd ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>
                    {isLoadingEnergyAd
                      ? tr('載入中')
                      : !isAdminExempt && energyAdCooldownSec > 0
                      ? `${energyAdCooldownSec}s`
                      : !isAdminExempt && remainingEnergyAdClaims <= 0
                      ? tr('明日再集')
                      : safeEnergyOrbs >= ENERGY_ORBS_PER_TICKET - 1
                      ? tr('集滿換🎟️')
                      : tr('集 +1⚡')}
                  </span>
                </button>
              </div>

              {/* 6 顆能量球進度條 */}
              <div className="flex items-center gap-1.5 pt-0.5">
                {Array.from({ length: ENERGY_ORBS_PER_TICKET }, (_, idx) => {
                  const filled = idx < safeEnergyOrbs;
                  const isFinalOrb = idx === ENERGY_ORBS_PER_TICKET - 1;
                  return (
                    <div
                      key={idx}
                      className={`h-6 flex-1 rounded-lg border flex items-center justify-center text-[11px] font-bold transition ${
                        filled
                          ? 'bg-violet-400/30 border-violet-300/60 text-violet-100'
                          : isFinalOrb
                          ? 'bg-amber-500/10 border-amber-400/30 text-amber-200/80'
                          : 'bg-white/[0.04] border-white/[0.08] text-slate-500'
                      }`}
                    >
                      {filled ? '⚡' : isFinalOrb ? '🎟️' : idx + 1}
                    </div>
                  );
                })}
              </div>

              {isImageGenPaused && (
                <div className="text-[10px] text-emerald-300 font-semibold">
                  ✅ 生圖暫停期間仍可正常看廣告累積能量並自動合成召喚券，資產完全保留！
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              區塊 2B：看廣告換小魚乾繼續聊 (+10🐟，每日最多 2 次)
             ========================================================= */}
          <div className="ui-card p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-base shrink-0">
                🐟
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {tr(`小魚乾補聊補給 (+${CHAT_REFILL_FISH_PER_AD}🐟)`)}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {tr(`今日聊天 ${dailyChatCount}/${effectiveChatLimit} 則 · 剩餘補聊廣告 ${remainingAdClaims}/${MAX_DAILY_CHAT_REFILL_ADS} 次`)}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={
                (!isAdminExempt &&
                  (remainingAdClaims <= 0 || chatAdCooldownSec > 0)) ||
                isLoadingAdMob ||
                isLoadingEnergyAd
              }
              onClick={handleStart5sAd}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                (!isAdminExempt &&
                  (remainingAdClaims <= 0 || chatAdCooldownSec > 0)) ||
                isLoadingAdMob ||
                isLoadingEnergyAd
                  ? 'bg-white/[0.05] border border-white/[0.08] text-slate-500 cursor-default'
                  : 'bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950'
              }`}
            >
              {isLoadingAdMob ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span>
                {isLoadingAdMob
                  ? ad5sCountdown > 0
                    ? tr(`${ad5sCountdown}s`)
                    : tr('載入中')
                  : !isAdminExempt && chatAdCooldownSec > 0
                  ? `${chatAdCooldownSec}s`
                  : isAdminExempt
                  ? tr('免廣告 +10🐟')
                  : remainingAdClaims <= 0
                  ? tr('明日再領')
                  : tr('領 +10🐟')}
              </span>
            </button>
          </div>

          {/* =========================================================
              區塊 2B：頂端橫幅加成（簽到 ×2）
             ========================================================= */}
          <div className="ui-card p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center text-base shrink-0 ${
                  isAdminExempt || effectiveTopBannerEnabled
                    ? 'bg-amber-400/15 border-amber-300/30 text-amber-200'
                    : 'bg-white/[0.06] border-white/[0.08] text-slate-300'
                }`}
              >
                {isAdminExempt ? '👑' : '⚡'}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-bold text-white leading-snug truncate">
                  {isAdminExempt
                    ? tr('站長免廣告 · 簽到 ×2')
                    : bannerCopy.shopCardTitle}
                </div>
                <div className="text-[10px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                  {isAdminExempt
                    ? tr('已停用廣告載入並常駐簽到翻倍')
                    : bannerCopy.shopCardDesc}
                </div>
                {!isAdminExempt && isBannerLocked && (
                  <div className="text-[10px] font-semibold text-amber-300 mt-0.5">
                    {bannerCopy.shopLockedNotice(lockHours, lockMins)}
                  </div>
                )}
              </div>
            </div>

            {isAdminExempt ? (
              <div className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[10px] font-bold shrink-0">
                {tr('免廣告')}
              </div>
            ) : (
              <button
                type="button"
                role="switch"
                aria-checked={effectiveTopBannerEnabled}
                aria-disabled={isBannerLocked}
                onClick={async () => {
                  if (isBannerLocked) {
                    triggerToast(
                      bannerCopy.shopLockedNotice(lockHours, lockMins),
                      true
                    );
                    return;
                  }
                  if (bannerToggleMutexRef.current || !onToggleTopBanner) return;
                  bannerToggleMutexRef.current = true;
                  try {
                    const msg = await Promise.resolve(
                      onToggleTopBanner(!effectiveTopBannerEnabled)
                    );
                    if (typeof msg === 'string' && msg) {
                      triggerToast(msg, true);
                    }
                  } finally {
                    bannerToggleMutexRef.current = false;
                  }
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shrink-0 border transition ${
                  isBannerLocked
                    ? 'bg-amber-500/15 border-amber-400/30 text-amber-200 cursor-not-allowed'
                    : effectiveTopBannerEnabled
                    ? 'bg-amber-400 border-amber-200 text-slate-950 active:scale-95'
                    : 'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.10] text-slate-200 active:scale-95'
                }`}
              >
                <span
                  className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                    effectiveTopBannerEnabled
                      ? 'bg-slate-950/80 justify-end'
                      : 'bg-white/20 justify-start'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      effectiveTopBannerEnabled ? 'bg-amber-300' : 'bg-white'
                    }`}
                  />
                </span>
                <span>
                  {isBannerLocked
                    ? bannerCopy.settingsBadgeLocked(lockHours, lockMins)
                    : effectiveTopBannerEnabled
                    ? bannerCopy.shopToggleOnLabel
                    : bannerCopy.shopToggleOffLabel}
                </span>
              </button>
            )}
          </div>

          {/* =========================================================
              區塊 3：Google Play 內購特權
             ========================================================= */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 px-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {tr('商品方案')}
              </span>
            </div>

            {IAP_PRODUCTS.map((item) => {
              const isVipCard = item.sku === 'mochi_vip_monthly';
              const isPaidCharCard = Boolean(item.unlockCharacterId);
              const isCharUnlocked = Boolean(
                item.unlockCharacterId &&
                  unlockedCharacters.includes(item.unlockCharacterId)
              );
              const alreadyVip = isVipCard && vipActive;
              const oboMeta =
                isPaidCharCard && item.sku === OBO_OWL_UNLOCK_SKU
                  ? getOboLocalizedMeta(lang)
                  : null;
              const localizedTitle =
                oboMeta?.storeTitle ||
                storeCopy.skuTitle[item.sku] ||
                tr(item.title);
              const localizedSubtitle =
                oboMeta?.storeSubtitle ||
                storeCopy.skuSubtitle[item.sku] ||
                tr(item.subtitle);
              const localizedBadge =
                oboMeta?.storeBadge ||
                storeCopy.skuBadge[item.sku] ||
                (item.badge ? tr(item.badge) : '');

              return (
                <div
                  key={item.sku}
                  ref={(el) => {
                    skuCardRefs.current[item.sku] = el;
                  }}
                  className={`relative p-3.5 transition ${
                    focusSku === item.sku
                      ? 'rounded-2xl border-2 border-cyan-300 bg-gradient-to-br from-indigo-950/90 via-slate-900/90 to-cyan-950/75 shadow-[0_0_28px_rgba(34,227,255,0.38)] ring-2 ring-cyan-300/40'
                      : isVipCard
                      ? 'ui-card-highlight'
                      : isPaidCharCard
                      ? 'rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-indigo-950/75 via-slate-900/80 to-cyan-950/55 shadow-[0_8px_28px_rgba(34,211,238,0.12)]'
                      : 'ui-card'
                  }`}
                >
                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                    {localizedBadge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold inline-block ${
                          isVipCard
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                            : isPaidCharCard
                            ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-300/35'
                            : 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/30'
                        }`}
                      >
                        {localizedBadge}
                      </span>
                    )}
                    {isPaidCharCard && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-indigo-500/25 text-indigo-200 border border-indigo-300/30">
                        {tr('Live2D · 17 表情 · 瞬移特效')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      {isPaidCharCard && item.sku === OBO_OWL_UNLOCK_SKU ? (
                        <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-cyan-300/50 shadow-[0_0_14px_rgba(34,227,255,0.3)] shrink-0 bg-slate-900">
                          <img
                            src={OBO_OWL_AVATAR_URL}
                            alt="歐波鷹"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 ${
                            isVipCard
                              ? 'bg-amber-400/15 border border-amber-300/25'
                              : 'bg-white/[0.06] border border-white/[0.08]'
                          }`}
                        >
                          {item.icon}
                        </div>
                      )}
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="text-xs font-bold text-white">
                          {localizedTitle}
                        </div>
                        {isVipCard ? (
                          alreadyVip ? (
                            <div className="text-[10px] text-emerald-300 leading-snug font-bold">
                              {tr('👑 VIP 生效中')} · {tr('到期日：')}
                              {formatVipExpiryDate(vipExpiresAt)}
                            </div>
                          ) : (
                            <div className="text-[10px] text-amber-200/90 leading-snug font-medium">
                              {tr('✨ 開通即享 7 大 Mochi VIP 專屬福利')}
                            </div>
                          )
                        ) : (
                          <p className="text-[10px] text-slate-300 leading-snug m-0">
                            {localizedSubtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(activePurchasingSku) || alreadyVip}
                      onClick={() => {
                        if (isCharUnlocked && item.unlockCharacterId) {
                          onSelectUnlockedCharacter?.(item.unlockCharacterId);
                          onClose();
                          return;
                        }
                        handleProductClick(item);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition flex items-center justify-center gap-1.5 ${
                        alreadyVip
                          ? 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 cursor-default'
                          : isCharUnlocked
                          ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-300/45 text-emerald-100 active:scale-95'
                          : activePurchasingSku === item.sku
                          ? 'bg-amber-500/20 border border-amber-300/40 text-amber-100 cursor-wait'
                          : activePurchasingSku
                          ? 'opacity-50 cursor-not-allowed bg-white/[0.06] text-slate-400'
                          : isVipCard
                          ? 'ui-btn-gold'
                          : isPaidCharCard
                          ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 hover:brightness-110 text-slate-950 font-extrabold shadow-[0_4px_16px_rgba(34,211,238,0.35)] active:scale-95'
                          : 'bg-indigo-500 hover:bg-indigo-400 text-white active:scale-95'
                      }`}
                    >
                      {activePurchasingSku === item.sku ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          <span>{tr('連線中')}</span>
                        </>
                      ) : alreadyVip ? (
                        tr('✓ 已開通')
                      ) : isCharUnlocked ? (
                        tr('✓ 已解鎖 · 切換')
                      ) : (
                        productPrices?.[item.sku] || item.priceUsd
                      )}
                    </button>
                  </div>

                  {isPaidCharCard && item.sku === OBO_OWL_UNLOCK_SKU && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-black/30 border border-cyan-400/20 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-cyan-200">
                          🎭 {tr('專屬 17 款 Live2D 表情＆日常隱藏彩蛋')}
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {tr('永久解鎖')}
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {OBO_EXPRESSIONS_CATALOG.slice(0, 6).map((exp) => {
                          const localizedExpLabel =
                            getLocalizedOboExpressionLabel(exp, lang);
                          return (
                            <div
                              key={exp.expression}
                              className="flex flex-col items-center gap-0.5 p-1 rounded-lg bg-white/[0.04] border border-white/[0.06]"
                            >
                              <img
                                src={exp.spriteUrl}
                                alt={localizedExpLabel}
                                className="w-8 h-8 object-contain"
                              />
                              <span
                                data-no-i18n="true"
                                translate="no"
                                className="text-[8px] text-slate-300 truncate max-w-full"
                              >
                                {localizedExpLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="text-[10px] text-slate-300 leading-snug">
                        {tr('🦀 外冷內熱大叔型巨蟹座 · 🎧 從費玉清聊到初音千本櫻 · ⚡ 神出鬼沒瞬移特效 · ☕ 貓咪咖啡廳奧客彩蛋')}
                      </div>
                    </div>
                  )}

                  {isVipCard && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-black/25 border border-amber-300/20 space-y-1.5">
                      <div className="text-[10px] font-bold text-amber-200">
                        {alreadyVip
                          ? tr('👑 已享有的 Mochi VIP 專屬福利')
                          : tr('✨ 開通即享 7 大 Mochi VIP 專屬福利')}
                      </div>
                      <ul className="space-y-1.5 m-0 p-0 list-none">
                        {[
                          [
                            '🎟️',
                            '開通立領 2 張魔法召喚券（立即入帳）',
                          ],
                          [
                            '🔄',
                            '專屬重新繪製造型：每次召喚免費重繪 1 次（含商店加購券；免費版無重繪）',
                          ],
                          [
                            '🐟',
                            '每日簽到升級 +10 🐟（開橫幅翻倍 +20 🐟；免費版 +5 🐟）',
                          ],
                          [
                            '🎁',
                            '第 10/20/30 天里程碑寶箱加碼：+100 🐟 + 🎟️×1（免費版 +50 🐟）',
                          ],
                          [
                            '🧠',
                            '升級進階 AI 聊天模型 · 每日 40 則上限與 5 輪（10 則）記憶（免費版每日 20 則）',
                          ],
                          [
                            '🐾',
                            '解鎖【跨 App 桌面懸浮桌寵】隨行陪伴模式',
                          ],
                          [
                            '⚡',
                            '原圖直出模式免看廣告，一鍵直接上架桌面',
                          ],
                        ].map(([perkIcon, perkText]) => (
                          <li
                            key={perkText}
                            className="flex items-start gap-1.5 text-[11px] text-slate-200 leading-snug"
                          >
                            <span className="shrink-0">{perkIcon}</span>
                            <span>{tr(perkText)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="text-[10px] text-slate-400 pt-1.5 border-t border-white/[0.06]">
                        {tr('※ Google Play 月費訂閱，可隨時於 Play 商店管理或取消續訂')}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* =========================================================
              區塊 4：禮包兌換碼
             ========================================================= */}
          <div className="ui-card p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{storeCopy.redeemTitle}</span>
              </div>
              <span className="text-[10px] text-slate-400 truncate">
                {storeCopy.redeemSubtitle}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={redeemCodeInput}
                onChange={(e) =>
                  setRedeemCodeInput(
                    e.target.value.replace(/\s+/g, '').toUpperCase()
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleRedeemCodeSubmit();
                  }
                }}
                placeholder={storeCopy.redeemPlaceholder}
                maxLength={32}
                className="ui-input flex-1 min-w-0 px-3 py-1.5 text-xs font-bold tracking-wider text-amber-100 uppercase select-text"
              />
              <button
                type="button"
                disabled={isRedeemingCode}
                onClick={handleRedeemCodeSubmit}
                className="ui-btn-gold px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1 shrink-0 disabled:opacity-60"
              >
                {isRedeemingCode && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>
                  {isRedeemingCode
                    ? storeCopy.redeemChecking
                    : storeCopy.redeemBtn}
                </span>
              </button>
            </div>
          </div>

          {/* 底部恢復購買 */}
          <div className="pt-2 pb-1 flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isRestoringPurchases}
              onClick={handleClickRestoreInStore}
              className="ui-btn-ghost px-4 py-2 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isRestoringPurchases ? 'animate-spin' : ''
                }`}
              />
              <span>
                {isRestoringPurchases
                  ? storeCopy.restoreBtnChecking
                  : storeCopy.restoreBtnLabel}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
