import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, Play, Crown, Loader2, RefreshCw, Gift } from 'lucide-react';
import { IapProductItem, UserCloudAccount } from '../types/chibi';
import {
  AD_PREPARING_RETRY_NOTICE,
  IAP_PRODUCTS,
  OFFLINE_FREE_SUPPLY_NOTICE,
  isDeviceOnlineForAd,
  prepareRewardVideoAd,
  showRewardVideoAd,
} from '../services/backupAndBillingService';
import { isAdminEmail } from '../services/cloudService';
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

export type CommercialModalTab = 'store' | 'account';

export const AD_FISH_CLAIMS_STORAGE_KEY = 'chibimate_ad_fish_claims';
export const MAX_DAILY_AD_FISH_CLAIMS = 5;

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
  initialTab?: CommercialModalTab;
  fishCount: number;
  summonTickets: number;
  hasClaimedGoogleBindReward: boolean;
  isVip: boolean;
  vipExpiresAt?: number | string | null;
  lastCheckInDate: string;
  totalCheckInDays: number;
  hasCheckedInToday: boolean;
  isBannerBoostActive?: boolean;
  isTopBannerEnabled?: boolean;
  bannerLockRemainingMs?: number;
  onToggleTopBanner?: (nextEnabled: boolean) => Promise<string | void> | string | void;
  onClaimDailyCheckIn: () => Promise<string | void> | string | void;
  collectionCount: number;
  cloudAccount: UserCloudAccount;
  onClose: () => void;
  onClaim5SecAdFish: () => void;
  onPurchaseProduct: (product: IapProductItem) => Promise<boolean | void> | void;
  onRestorePurchases: () => void;
  onRedeemGiftCode?: (code: string) => Promise<{ ok: boolean; message: string }>;
  onOpenSettings?: () => void;
  purchasingSku?: string | null;
  watching5sAd?: boolean;
  onWatching5sAdChange?: (watching: boolean) => void;
}

export const CommercialStoreAndBackupModal: React.FC<
  CommercialStoreAndBackupModalProps
> = ({
  isOpen,
  fishCount,
  summonTickets,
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
  onPurchaseProduct,
  onRestorePurchases,
  onRedeemGiftCode,
  purchasingSku = null,
  onWatching5sAdChange,
}) => {
  const { lang, tr } = useI18n();
  const bannerCopy = getLocalizedBannerBoostCopy(lang);
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  const securityCopy = getLocalizedSecurityGuardCopy(lang);
  const [isLoadingAdMob, setIsLoadingAdMob] = useState(false);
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

  const remainingAdClaims = Math.max(
    0,
    MAX_DAILY_AD_FISH_CLAIMS - dailyAdClaims
  );

  /**
   * 【通道 A-2：商城每日免費補給 (+10🐟) — 專用獎勵影片廣告 RewardedAd (`VITE_ADMOB_REWARDED_AD_UNIT_ID`)】
   * - 站長本人 (`isAdminExempt`)：0 廣告直接秒領 +10 🐟！
   * - 一般玩家：觀看完整獎勵影片 (`store_fish_rewarded`) 並收到 `rewarded` (`earnedReward: true`) 才入帳 +10 🐟 並將今日次數 +1！
   */
  const handleStart5sAd = async () => {
    if (ad5sMutexRef.current || isLoadingAdMob || ad5sCountdown > 0) return;
    ad5sMutexRef.current = true;

    try {
      if (isAdminExempt) {
        onClaim5SecAdFish();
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
        triggerToast('⚠️ 今日免費補給已達上限（5/5 次），請明日再來！');
        return;
      }

      setIsLoadingAdMob(true);
      setAd5sCountdown(0);
      onWatching5sAdChange?.(true);

      const res = await showRewardVideoAd('store_fish_rewarded');
      if (res.status === 'rewarded' && res.earnedReward === true) {
        // 嚴格在 +10 🐟 真正加進玩家帳戶當下，才將今日已領次數計數器 +1！
        onClaim5SecAdFish();
        const updatedCount = incrementTodayAdFishClaimsCount();
        setDailyAdClaims(updatedCount);
        prepareRewardVideoAd();
        triggerToast(
          `🎉 獎勵影片觀看完成！已入帳 +10 🐟 小魚乾！（今日剩餘 ${Math.max(
            0,
            MAX_DAILY_AD_FISH_CLAIMS - updatedCount
          )}/${MAX_DAILY_AD_FISH_CLAIMS} 次）`
        );
      } else if (res.status === 'dismissed_early') {
        prepareRewardVideoAd();
        triggerToast('⚠️ 獎勵影片尚未看完，完整觀看即可領取 +10 🐟 小魚乾！');
      } else if (res.failureReason === 'offline') {
        triggerToast(OFFLINE_FREE_SUPPLY_NOTICE);
      } else {
        prepareRewardVideoAd();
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

  return (
    <div
      onClick={() => !isLoadingAdMob && onClose()}
      className="absolute inset-0 z-50 bg-black/65 backdrop-blur-sm flex flex-col justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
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
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 transition"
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
                  {tr('滿10天 +50🐟 · 🎟️×1')}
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
              區塊 2：免費領取每日小魚乾 (+10🐟)
             ========================================================= */}
          <div className="ui-card p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-base shrink-0">
                🐟
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {tr('免費領小魚乾 (+10🐟)')}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {tr(
                    `觀看獎勵影片 · 今日剩餘 ${remainingAdClaims}/${MAX_DAILY_AD_FISH_CLAIMS}`
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={
                (!isAdminExempt && remainingAdClaims <= 0) || isLoadingAdMob
              }
              onClick={handleStart5sAd}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                (!isAdminExempt && remainingAdClaims <= 0) || isLoadingAdMob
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
              const alreadyVip = isVipCard && vipActive;
              const localizedTitle =
                storeCopy.skuTitle[item.sku] || tr(item.title);
              const localizedSubtitle =
                storeCopy.skuSubtitle[item.sku] || tr(item.subtitle);
              const localizedBadge =
                storeCopy.skuBadge[item.sku] ||
                (item.badge ? tr(item.badge) : '');

              return (
                <div
                  key={item.sku}
                  className={`relative p-3.5 transition ${
                    isVipCard ? 'ui-card-highlight' : 'ui-card'
                  }`}
                >
                  {localizedBadge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold mb-1.5 inline-block ${
                        isVipCard
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                          : 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/30'
                      }`}
                    >
                      {localizedBadge}
                    </span>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 ${
                          isVipCard
                            ? 'bg-amber-400/15 border border-amber-300/25'
                            : 'bg-white/[0.06] border border-white/[0.08]'
                        }`}
                      >
                        {item.icon}
                      </div>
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
                          <p className="text-[10px] text-slate-400 leading-snug m-0">
                            {localizedSubtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(activePurchasingSku) || alreadyVip}
                      onClick={() => handleProductClick(item)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition flex items-center justify-center gap-1.5 ${
                        alreadyVip
                          ? 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 cursor-default'
                          : activePurchasingSku === item.sku
                          ? 'bg-amber-500/20 border border-amber-300/40 text-amber-100 cursor-wait'
                          : activePurchasingSku
                          ? 'opacity-50 cursor-not-allowed bg-white/[0.06] text-slate-400'
                          : isVipCard
                          ? 'ui-btn-gold'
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
                      ) : (
                        item.priceUsd
                      )}
                    </button>
                  </div>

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
                            '升級進階 AI 聊天模型 ＋ 20 句深度對話記憶（免費版 6 句）',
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
