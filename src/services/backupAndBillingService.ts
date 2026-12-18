import { IapProductItem } from '../types/chibi';
import { isAdminEmail, SUPABASE_ANON_KEY, SUPABASE_URL } from './cloudService';

/**
 * 正式生產環境 (`import.meta.env.PROD`) 專用 Google AdMob 正式 ID
 * 與開發環境 (`import.meta.env.DEV`) 官方對應格式安全測試 ID
 */
export const DEFAULT_ADMOB_TEST_APP_ID =
  'ca-app-pub-3940256099942544~3347511713';
export const DEFAULT_ADMOB_TEST_REWARDED_AD_UNIT_ID =
  'ca-app-pub-3940256099942544/5224354917';
export const DEFAULT_ADMOB_TEST_INTERSTITIAL_AD_UNIT_ID =
  'ca-app-pub-3940256099942544/1033173712';
export const DEFAULT_ADMOB_TEST_BANNER_AD_UNIT_ID =
  'ca-app-pub-3940256099942544/6300978111';
export const DEFAULT_ADMOB_TEST_REWARDED_INTERSTITIAL_AD_UNIT_ID =
  'ca-app-pub-3940256099942544/5354046379';

export const OFFICIAL_ADMOB_APP_ID = (
  import.meta.env.VITE_ADMOB_APP_ID || DEFAULT_ADMOB_TEST_APP_ID
).trim();
export const OFFICIAL_ADMOB_REWARDED_AD_UNIT_ID = (
  import.meta.env.VITE_ADMOB_REWARDED_AD_UNIT_ID ||
  DEFAULT_ADMOB_TEST_REWARDED_AD_UNIT_ID
).trim();
export const OFFICIAL_ADMOB_INTERSTITIAL_AD_UNIT_ID = (
  import.meta.env.VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID ||
  DEFAULT_ADMOB_TEST_INTERSTITIAL_AD_UNIT_ID
).trim();
export const OFFICIAL_ADMOB_BANNER_AD_UNIT_ID = (
  import.meta.env.VITE_ADMOB_BANNER_AD_UNIT_ID ||
  DEFAULT_ADMOB_TEST_BANNER_AD_UNIT_ID
).trim();
export const OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID = (
  import.meta.env.VITE_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID ||
  DEFAULT_ADMOB_TEST_REWARDED_INTERSTITIAL_AD_UNIT_ID
).trim();

/** 通道 A：AI 召喚獎勵廣告單元 ID（Rewarded 格式） */
export const AD_UNIT_REWARDED_SUMMON: string = import.meta.env.PROD
  ? OFFICIAL_ADMOB_REWARDED_AD_UNIT_ID
  : DEFAULT_ADMOB_TEST_REWARDED_AD_UNIT_ID;

/** 通道 B：5 秒快速插頁廣告單元 ID（Interstitial 格式 — 領小魚乾 & 原圖直出專用） */
export const AD_UNIT_INTERSTITIAL_5S: string = import.meta.env.PROD
  ? OFFICIAL_ADMOB_INTERSTITIAL_AD_UNIT_ID
  : DEFAULT_ADMOB_TEST_INTERSTITIAL_AD_UNIT_ID;

/** 通道 C：主頁頂部自選自適應橫幅廣告單元 ID（Banner 格式） */
export const AD_UNIT_BANNER_TOP: string = import.meta.env.PROD
  ? OFFICIAL_ADMOB_BANNER_AD_UNIT_ID
  : DEFAULT_ADMOB_TEST_BANNER_AD_UNIT_ID;

/** 通道 D：角色新語言翻譯專屬插頁式獎勵廣告單元 ID（RewardedInterstitial 格式 — 5354046379） */
export const AD_UNIT_REWARDED_INTERSTITIAL_LANG: string = import.meta.env.PROD
  ? OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID
  : DEFAULT_ADMOB_TEST_REWARDED_INTERSTITIAL_AD_UNIT_ID;

/**
 * 友善提示文案（移除任何誤殺正常連網玩家的「廣告攔截器」指控字眼）
 */
export const OFFLINE_FREE_SUPPLY_NOTICE =
  '⚠️ 請先連接網路後再領取免費補給';
export const AD_PREPARING_RETRY_NOTICE =
  '⏳ 目前贊助廣告準備中，請稍後再試';
export const STRICT_AD_BLOCKED_ERROR_MESSAGE =
  '⏳ 贊助廣告準備中，請稍後幾秒再試，或改用召喚券／自備 API Key 立即召喚。';

/**
 * 🛡️ 站長全域免廣告攔截狀態（Runtime Flag & Session Storage Check）
 * 確保在任何情況下（包含尚未掛載 React 狀態前或外部回呼），站長帳號絕對不觸碰任何 AdMob API！
 */
let runtimeAdminFlag = false;

export function setRuntimeAdminFlag(isAdmin: boolean): void {
  runtimeAdminFlag = Boolean(isAdmin);
}

export function isCurrentSessionAdmin(): boolean {
  // P0-15 FIX: Never trust unverified localStorage.chibimate_cloud_account_v1.isAdmin!
  // Only trust runtimeAdminFlag set in memory after verified Supabase Auth JWT check.
  return runtimeAdminFlag;
}

/**
 * 純系統級連線狀態檢查（僅檢查 `navigator.onLine` 與原生 `ConnectivityManager`，嚴禁使用 WebView `fetch` 探測網域避免 CORS/DNS 誤判）
 */
export function isDeviceOnlineForAd(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    const nativeBridge =
      typeof window !== 'undefined'
        ? (
            window as unknown as {
              DesktopPetNative?: { isNetworkConnected?: () => boolean };
            }
          ).DesktopPetNative
        : undefined;
    if (
      nativeBridge &&
      typeof nativeBridge.isNetworkConnected === 'function' &&
      nativeBridge.isNetworkConnected() === false
    ) {
      return false;
    }
  } catch {
    // ignore native bridge lookup error
  }
  return true;
}

export function getAdMobRewardedAdUnitId(): string {
  return AD_UNIT_REWARDED_SUMMON;
}

export function getAdMobInterstitialAdUnitId(): string {
  return AD_UNIT_INTERSTITIAL_5S;
}

export function getAdMobBannerAdUnitId(): string {
  return AD_UNIT_BANNER_TOP;
}

export function getAdMobRewardedInterstitialAdUnitId(): string {
  return AD_UNIT_REWARDED_INTERSTITIAL_LANG;
}

export const BannerAdPosition = {
  TOP_CENTER: 'TOP_CENTER',
} as const;

export const BannerAdSize = {
  ADAPTIVE_BANNER: 'ADAPTIVE_BANNER',
} as const;

/**
 * 通道 A 專用：AI 魔法轉生觀看獎勵廣告門檻常數（預設 `REQUIRED_SUMMON_ADS = 2` 部即可立即召喚，保留常數方便未來調整）
 * 並搭配 `SUMMON_FREE_AD_RETRY_KEY` 持久化免重看廣告重試保護（與通道 B 插頁廣告 100% 物理隔離）！
 */
export const REQUIRED_SUMMON_ADS = 2;
export const SUMMON_REWARDED_REQUIRED_COUNT = REQUIRED_SUMMON_ADS;
export const SUMMON_REWARDED_PROGRESS_KEY =
  'chibimate_summon_rewarded_progress_v1';
export const SUMMON_FREE_AD_RETRY_KEY =
  'chibimate_summon_free_ad_retry_v1';

function resolveScopedAdKey(baseKey: string, accountUid?: string | null): string {
  const clean = (accountUid || '').trim();
  if (!clean || clean === 'guest-local') return `${baseKey}_guest`;
  return `${baseKey}_${clean}`;
}

export function getSavedSummonRewardedProgress(accountUid?: string | null): number {
  if (REQUIRED_SUMMON_ADS <= 1) return 0;
  try {
    const raw = localStorage.getItem(
      resolveScopedAdKey(SUMMON_REWARDED_PROGRESS_KEY, accountUid)
    );
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1) {
      return Math.min(
        Math.max(0, REQUIRED_SUMMON_ADS - 1),
        Math.floor(parsed)
      );
    }
    return 0;
  } catch {
    return 0;
  }
}

export function saveSummonRewardedProgress(
  count: number,
  accountUid?: string | null
): number {
  const maxStored = Math.max(0, REQUIRED_SUMMON_ADS - 1);
  const clamped = Math.max(0, Math.min(maxStored, Math.floor(count) || 0));
  try {
    localStorage.setItem(
      resolveScopedAdKey(SUMMON_REWARDED_PROGRESS_KEY, accountUid),
      String(clamped)
    );
  } catch {
    // ignore storage quota errors
  }
  return clamped;
}

export function resetSummonRewardedProgress(accountUid?: string | null): void {
  try {
    localStorage.setItem(
      resolveScopedAdKey(SUMMON_REWARDED_PROGRESS_KEY, accountUid),
      '0'
    );
    localStorage.removeItem(SUMMON_REWARDED_PROGRESS_KEY);
  } catch {
    // ignore
  }
}

export function getSavedFreeAdRetryFlag(accountUid?: string | null): boolean {
  try {
    return (
      localStorage.getItem(resolveScopedAdKey(SUMMON_FREE_AD_RETRY_KEY, accountUid)) ===
      '1'
    );
  } catch {
    return false;
  }
}

export function saveFreeAdRetryFlag(
  enabled: boolean,
  accountUid?: string | null
): void {
  try {
    const key = resolveScopedAdKey(SUMMON_FREE_AD_RETRY_KEY, accountUid);
    if (enabled) {
      localStorage.setItem(key, '1');
    } else {
      localStorage.removeItem(key);
      localStorage.removeItem(SUMMON_FREE_AD_RETRY_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

/**
 * 嚴格檢查是否為「電腦瀏覽器 localhost 開發環境 ＋ 站長登入」
 * - 在正式編譯出的 Android APK 中（具備 DesktopPetNative 橋接或非 localhost），此函式永遠回傳 false，100% 強制走真實原生 AdMob SDK 與 Google Play Billing 驗證！
 */
export function isLocalhostWebmasterDevMode(
  email?: string | null,
  isAdminUser?: boolean
): boolean {
  if (typeof window === 'undefined') return false;
  if (window.DesktopPetNative) return false;
  const host = (window.location.hostname || '').toLowerCase();
  const isLocalhost = host === 'localhost' || host === '127.0.0.1';
  if (!isLocalhost) return false;
  return Boolean(isAdminUser) && isAdminEmail(email);
}

/**
 * Google Play IAP 內購與訂閱正式商品目錄（全數以美金 USD 顯示）
 * - 訂閱型商品 (`BillingClient.ProductType.SUBS`)：
 *   - `mochi_vip_monthly` ($4.99 USD / 月，到期日 +31 天 + 首日贈 2 張召喚券 + VIP 專屬每次召喚免費重抽 1 次)
 * - 永久解鎖型限定角色 (`BillingClient.ProductType.INAPP` + `acknowledgePurchase()` 非消耗型永久擁有)：
 *   - `char_obo_owl` ($2.99 USD 付費限定角色「歐波鷹」，含 60fps Live2D 17 款表情、自主瞬移與日常隱藏彩蛋)
 * - 消耗型商品 (`BillingClient.ProductType.INAPP`，finish/consume 後支援無限重複購買)：
 *   - `summon_ticket_1` ($0.99 USD 單張魔法召喚券)
 *   - `summon_ticket_5` ($3.99 USD 5 張魔法召喚券禮包)
 *   - `fish_pack_small` ($0.99 USD 150 個聊天小魚乾)
 *   - `fish_pack_large` ($2.99 USD 600 個聊天小魚乾)
 */
export const IAP_PRODUCTS: IapProductItem[] = [
  {
    sku: 'mochi_vip_monthly',
    title: '👑 月卡通行證 Mochi VIP',
    subtitle:
      '• ✨ 開通首日立即獲贈 2 張 🎟️ 魔法召喚券！\n• 🔄 VIP 專屬重新繪製：僅 VIP 享有重新繪製造型功能（每次召喚免費重繪 1 次，包含使用商店加購的召喚券）！\n• 🧠 升級進階 AI 對話模型 ＋ 每日 40 則聊天上限與 5 輪（10 則）記憶（免費版每日 20 則）！\n• 🎁 第 10/20/30 天里程碑寶箱額外加贈 +100🐟 + 🎟️x1（每月最高領 5 張召喚券）！\n• 🐟 每日簽到升級為 +10 🐟 小魚乾（開橫幅翻倍 +20 🐟）\n• 🐾 解鎖【跨 App 桌面懸浮桌寵】隨行模式！\n• ⚡ 原圖直出模式免看廣告，一鍵直接上架桌面！',
    priceUsd: '$4.99 USD / mo',
    badge: '最熱銷🔥',
    icon: '👑',
    rewardFish: 0,
    rewardTickets: 2,
    grantsVip: true,
  },
  {
    sku: 'char_obo_owl',
    title: '🦉 限定付費角色：歐波鷹 (Live2D)',
    subtitle:
      '永久解鎖賤賤的外冷內熱巨蟹大叔貓頭鷹！內建 17 款絲滑 Live2D 表情、自主瞬移與超多融入日常的隱藏吐槽彩蛋',
    priceUsd: '$2.99 USD',
    badge: '限定角色 💎',
    icon: '🦉',
    rewardFish: 0,
    rewardTickets: 0,
    grantsVip: false,
    isNonConsumable: true,
    unlockCharacterId: 'paid-obo-owl',
  },
  {
    sku: 'summon_ticket_1',
    title: '🎟️ 單次魔法召喚券 (1 張)',
    subtitle:
      '立即獲得 1 張 🎟️ 魔法召喚券（支援重複購買；免費玩家不含重新繪製功能，僅 Mochi VIP 享有重繪）',
    priceUsd: '$0.99 USD',
    icon: '🎟️',
    rewardFish: 0,
    rewardTickets: 1,
    grantsVip: false,
  },
  {
    sku: 'summon_ticket_5',
    title: '🎟️ 魔法召喚券超值禮包 (5 張)',
    subtitle:
      '一次獲得 5 張 🎟️ 魔法召喚券（平均每張省下 20%，支援重複購買；免費玩家不含重新繪製功能，僅 Mochi VIP 享有重繪）',
    priceUsd: '$3.99 USD',
    badge: '超值8折✨',
    icon: '🎁',
    rewardFish: 0,
    rewardTickets: 5,
    grantsVip: false,
  },
  {
    sku: 'fish_pack_small',
    title: '🐟 小袋聊天小魚乾 (150 個)',
    subtitle: '立即入帳 150 個聊天小魚乾，與桌寵日常深度對話互動',
    priceUsd: '$0.99 USD',
    icon: '🐟',
    rewardFish: 150,
    rewardTickets: 0,
    grantsVip: false,
  },
  {
    sku: 'fish_pack_large',
    title: '🐟 大袋聊天小魚乾 (600 個)',
    subtitle: '超值入帳 600 個聊天小魚乾，日常暢聊互動最划算',
    priceUsd: '$2.99 USD',
    badge: '加量划算🔥',
    icon: '🧺',
    rewardFish: 600,
    rewardTickets: 0,
    grantsVip: false,
  },
];

export function isNonConsumableProductSku(sku?: string | null): boolean {
  const clean = (sku || '').trim();
  if (!clean) return false;
  const item = IAP_PRODUCTS.find((p) => p.sku === clean);
  return Boolean(item?.isNonConsumable || clean === 'char_obo_owl');
}

export function findIapProductBySku(sku: string): IapProductItem | undefined {
  const clean = (sku || '').trim();
  if (clean === 'fish_pack_150') {
    return IAP_PRODUCTS.find((p) => p.sku === 'fish_pack_small');
  }
  if (clean === 'single_summon_ticket') {
    return IAP_PRODUCTS.find((p) => p.sku === 'summon_ticket_1');
  }
  return IAP_PRODUCTS.find((p) => p.sku === clean);
}

export type RewardedAdPlacementTag =
  | 'ai_summon_rewarded'
  | 'energy_orb_rewarded'
  | 'store_fish_rewarded'
  | 'chat_fish_rewarded';

export function syncAdMobSsvUserId(userId?: string | null): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.setAdMobSsvUserId === 'function'
    ) {
      window.DesktopPetNative.setAdMobSsvUserId(
        userId && userId !== 'guest-local' ? userId.trim() : ''
      );
    }
  } catch {
    // ignore native bridge error
  }
}

export function finishVerifiedNativePurchase(
  productType: 'inapp' | 'subs' | 'inapp_ack',
  purchaseToken: string,
  productId?: string
): void {
  const cleanToken = (purchaseToken || '').trim();
  if (!cleanToken) return;
  const effectiveType: 'inapp' | 'subs' | 'inapp_ack' =
    productType === 'subs'
      ? 'subs'
      : productType === 'inapp_ack' || isNonConsumableProductSku(productId)
      ? 'inapp_ack'
      : 'inapp';
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.finishVerifiedPurchase === 'function'
    ) {
      window.DesktopPetNative.finishVerifiedPurchase(effectiveType, cleanToken);
    }
  } catch {
    // ignore native bridge error
  }
}
export type InterstitialAdPlacementTag =
  | 'store_fish_interstitial_5s'
  | 'direct_original_interstitial_5s';

export type RewardedInterstitialAdPlacementTag = 'translate_character_lang';

export type AdPlacementTag =
  | RewardedAdPlacementTag
  | InterstitialAdPlacementTag
  | RewardedInterstitialAdPlacementTag;

export interface NativeAdMobRewardResult {
  status: 'rewarded' | 'dismissed_early' | 'ad_failed';
  placementTag: RewardedAdPlacementTag | string;
  rewardType: RewardedAdPlacementTag | string;
  earnedReward?: boolean;
  failureReason?: 'offline' | 'no_fill' | 'load_failed';
  errorCode?: number;
  error?: string;
}

export const InterstitialAdPluginEvents = {
  Loaded: 'Loaded',
  Showed: 'Showed',
  Dismissed: 'Dismissed',
  FailedToLoad: 'FailedToLoad',
  FailedToShow: 'FailedToShow',
} as const;

export interface NativeAdMobInterstitialResult {
  completed: boolean;
  source:
    | 'admob_interstitial'
    | 'fallback_no_fill'
    | 'no_fill'
    | 'load_failed'
    | 'blocked'
    | 'admin_exempt';
  placementTag: InterstitialAdPlacementTag;
  failureReason?: 'offline' | 'no_fill' | 'load_failed';
  errorCode?: number;
}

/**
 * 通道 A 預載：呼叫 Rewarded API (`prepareRewardVideoAd`) 預先載入 `5224354917`
 */
export function prepareRewardVideoAd(): void {
  // 🚨 站長最高安全防禦：絕對不預載任何 AdMob 廣告
  if (isCurrentSessionAdmin()) return;
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.prepareRewardVideoAd === 'function'
    ) {
      window.DesktopPetNative.prepareRewardVideoAd(getAdMobRewardedAdUnitId());
    }
  } catch {
    // ignore preload errors
  }
}

/**
 * 【通道 A：AI 魔法轉生（觀看 2 部獎勵廣告 `REQUIRED_SUMMON_ADS = 2` 立即召喚）】
 * 呼叫 Android 原生 Google AdMob `RewardedAd` (`prepareRewardVideoAd` / `showRewardVideoAd`)：
 * - 載入專屬獎勵廣告單元 `ca-app-pub-3940256099942544/5224354917`（DEV 為官方 Rewarded 測試 ID `5224354917`）。
 * - 載入階段設 10 秒逾時保護；一旦收到 `loaded` / `showed` 立即清除載入計時器，播放期間絕不 Timeout 自爆！
 * - 防吃獎勵保護：只要收到 `rewarded` (`onUserEarnedReward`) 並在關閉廣告收到 `dismissed` 後立即結算 `earnedReward: true`；若 `dismissed` 比 `rewarded` 早到，強制延遲等待 `400ms` 確認，400ms 內 `rewarded` 抵達立即發獎啟動生圖！
 */
export function showRewardVideoAd(
  placementTag: RewardedAdPlacementTag = 'ai_summon_rewarded',
  clientNonce?: string
): Promise<NativeAdMobRewardResult> {
  // 🚨 站長最高安全防禦：跳過 AdMob 呼叫，直接判定為成功並發放獎勵
  if (isCurrentSessionAdmin()) {
    return Promise.resolve({
      status: 'rewarded',
      placementTag,
      rewardType: placementTag,
      earnedReward: true,
    });
  }

  return new Promise((resolve) => {
    if (!isDeviceOnlineForAd()) {
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: 'offline',
        error: OFFLINE_FREE_SUPPLY_NOTICE,
      });
      return;
    }

    if (
      typeof window === 'undefined' ||
      !window.DesktopPetNative ||
      typeof window.DesktopPetNative.showRewardedAd !== 'function'
    ) {
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: 'load_failed',
        error: AD_PREPARING_RETRY_NOTICE,
      });
      return;
    }

    const adUnitId = getAdMobRewardedAdUnitId();
    let settled = false;
    let earnedRewardFlag = false;
    let loadTimer: number | null = null;
    let playbackSafetyTimer: number | null = null;
    let dismissGraceTimer: number | null = null;

    const clearLoadTimer = () => {
      if (loadTimer !== null) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
    };

    const armPlaybackSafetyTimer = () => {
      if (playbackSafetyTimer !== null) return;
      // P1-11 FIX: 150s upper-bound playback safety timeout so a lost dismissed callback never deadlocks UI
      playbackSafetyTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({
          status: earnedRewardFlag ? 'rewarded' : 'ad_failed',
          placementTag,
          rewardType: placementTag,
          earnedReward: earnedRewardFlag,
          failureReason: earnedRewardFlag ? undefined : 'load_failed',
          error: earnedRewardFlag ? undefined : AD_PREPARING_RETRY_NOTICE,
        });
      }, 150000);
    };

    const cleanup = () => {
      window.removeEventListener('chibimate-admob-reward', onAdEvent);
      clearLoadTimer();
      if (playbackSafetyTimer !== null) {
        window.clearTimeout(playbackSafetyTimer);
        playbackSafetyTimer = null;
      }
      if (dismissGraceTimer !== null) {
        window.clearTimeout(dismissGraceTimer);
        dismissGraceTimer = null;
      }
    };

    const onAdEvent = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          status?: string;
          placementTag?: string;
          rewardType?: string;
          earnedReward?: boolean;
          errorCode?: number;
          error?: string;
        }>
      ).detail;
      if (!detail || settled) return;
      const incomingType = (
        detail.rewardType ||
        detail.placementTag ||
        ''
      ).trim();
      if (incomingType !== placementTag) {
        return;
      }

      if (detail.earnedReward === true) {
        earnedRewardFlag = true;
      }

      // 只要原生 AdMob 已載入或彈出顯示在畫面上，100% 清除載入計時器，並掛上 150s 防死鎖安全計時器
      if (detail.status === 'loaded' || detail.status === 'showed') {
        clearLoadTimer();
        armPlaybackSafetyTimer();
        return;
      }

      // 收到關閉事件：若已收到 onUserEarnedReward 立即結算發獎；若 earnedRewardFlag 尚為 false，延遲 400ms 等待可能晚到的 onUserEarnedReward 事件！
      if (
        detail.status === 'dismissed' ||
        detail.status === 'dismissed_early'
      ) {
        clearLoadTimer();
        if (earnedRewardFlag) {
          settled = true;
          cleanup();
          resolve({
            status: 'rewarded',
            placementTag,
            rewardType: incomingType,
            earnedReward: true,
          });
          return;
        }
        if (dismissGraceTimer === null) {
          dismissGraceTimer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            if (earnedRewardFlag) {
              resolve({
                status: 'rewarded',
                placementTag,
                rewardType: incomingType,
                earnedReward: true,
              });
            } else {
              resolve({
                status: 'dismissed_early',
                placementTag,
                rewardType: incomingType,
                earnedReward: false,
              });
            }
          }, 400);
        }
        return;
      }

      // 收到 AdMob onUserEarnedReward 訊號
      if (detail.status === 'rewarded') {
        earnedRewardFlag = true;
        clearLoadTimer();
        // 若先前已先收到 dismissed 正處於 400ms 防競態等待視窗內，立刻結算發獎！
        if (dismissGraceTimer !== null) {
          settled = true;
          cleanup();
          resolve({
            status: 'rewarded',
            placementTag,
            rewardType: incomingType,
            earnedReward: true,
          });
        }
        return;
      }

      // 載入或顯示失敗（區分離線與 NO_FILL 無庫存，絕不誣賴玩家使用廣告攔截器）
      settled = true;
      cleanup();
      const errCode =
        typeof detail.errorCode === 'number' ? detail.errorCode : -1;
      const reason: 'offline' | 'no_fill' | 'load_failed' =
        !isDeviceOnlineForAd()
          ? 'offline'
          : errCode === 3 || errCode === 9
          ? 'no_fill'
          : 'load_failed';
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: incomingType,
        earnedReward: false,
        failureReason: reason,
        errorCode: errCode,
        error:
          reason === 'offline'
            ? OFFLINE_FREE_SUPPLY_NOTICE
            : AD_PREPARING_RETRY_NOTICE,
      });
    };

    // 僅限「載入階段 (prepare/load)」設 10 秒合理逾時；逾時立即通知原生取消待彈廣告防止孤兒彈窗
    loadTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        window.DesktopPetNative?.cancelPendingAdShow?.('rewarded');
      } catch {
        // ignore
      }
      const online = isDeviceOnlineForAd();
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: online ? 'load_failed' : 'offline',
        error: online ? AD_PREPARING_RETRY_NOTICE : OFFLINE_FREE_SUPPLY_NOTICE,
      });
    }, 10000);

    window.addEventListener('chibimate-admob-reward', onAdEvent);

    try {
      const cleanNonce = (clientNonce || '').trim();
      const started =
        cleanNonce && typeof window.DesktopPetNative.showRewardedAdWithNonce === 'function'
          ? window.DesktopPetNative.showRewardedAdWithNonce(
              adUnitId,
              placementTag,
              cleanNonce
            )
          : window.DesktopPetNative.showRewardedAd(adUnitId, placementTag);
      if (!started && !settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'ad_failed',
          placementTag,
          rewardType: placementTag,
          earnedReward: false,
          failureReason: 'load_failed',
          error: AD_PREPARING_RETRY_NOTICE,
        });
      }
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'ad_failed',
          placementTag,
          rewardType: placementTag,
          earnedReward: false,
          failureReason: 'load_failed',
          error: AD_PREPARING_RETRY_NOTICE,
        });
      }
    }
  });
}

export const showStrictNativeRewardedAd = showRewardVideoAd;
export const showNativeRewardedAdWithFallback = showRewardVideoAd;

/**
 * 通道 B 預載：呼叫 Interstitial API (`prepareInterstitial`) 預先載入 `1033173712`
 */
export function prepareInterstitial(): void {
  // 🚨 站長最高安全防禦：絕對不預載任何 AdMob 廣告
  if (isCurrentSessionAdmin()) return;
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.prepareInterstitial === 'function'
    ) {
      window.DesktopPetNative.prepareInterstitial(getAdMobInterstitialAdUnitId());
    }
  } catch {
    // ignore preload errors
  }
}

function run5sInterstitialNoFillFallback(
  placementTag: InterstitialAdPlacementTag,
  onTick?: (secLeft: number) => void
): Promise<NativeAdMobInterstitialResult> {
  return new Promise((resolve) => {
    let remaining = 5;
    onTick?.(remaining);
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        onTick?.(remaining);
      } else {
        window.clearInterval(timer);
        onTick?.(0);
        resolve({
          completed: true,
          source: 'fallback_no_fill',
          placementTag,
        });
      }
    }, 1000);
  });
}

/**
 * 【通道 B：商城每日免費補給 (+10🐟) ＆ 原圖直出模式（插頁式廣告 InterstitialAd `1033173712` 專用）】
 * 1. 100% 鎖定呼叫 `Interstitial` API (`ca-app-pub-3940256099942544/1033173712`)，嚴禁 Fallback 至長影片 Rewarded (`5224354917`)！
 * 2. 插頁廣告無 `Rewarded` 事件：只要成功啟動並在關閉時收到 `Dismissed` (`onAdDismissedFullScreenContent`)，100% 視為完成並發獎（嚴禁檢查 `earnedReward`）！
 * 3. 零 WebView `fetch` 探測、零假廣告攔截器誤殺：載入階段設 10 秒逾時，一旦收到 `Loaded` / `Showed` 立即清除載入計時器，無論廣告播放多久皆耐心等待使用者按下 `X` (`Dismissed`)！
 */
export async function showInterstitialWithFallback(
  placementTag: InterstitialAdPlacementTag,
  onFallbackCountdownTick?: (secLeft: number) => void
): Promise<NativeAdMobInterstitialResult> {
  // 🚨 站長最高安全防禦：跳過 AdMob 呼叫，直接判定為成功並發放獎勵
  if (isCurrentSessionAdmin()) {
    return {
      completed: true,
      source: 'admin_exempt',
      placementTag,
    };
  }

  // 1. 點擊當下若離線（!navigator.onLine 或系統無網路），直接溫和回傳 offline，不扣次數、不亂罵廣告攔截器
  if (!isDeviceOnlineForAd()) {
    return {
      completed: false,
      source: 'blocked',
      placementTag,
      failureReason: 'offline',
    };
  }

  const nativeBridge =
    typeof window !== 'undefined' ? window.DesktopPetNative : undefined;
  const rawShowInterstitial = nativeBridge?.showInterstitial;
  if (!nativeBridge || typeof rawShowInterstitial !== 'function') {
    if (import.meta.env.DEV) {
      return run5sInterstitialNoFillFallback(
        placementTag,
        onFallbackCountdownTick
      );
    }
    return {
      completed: false,
      source: 'load_failed',
      placementTag,
      failureReason: 'load_failed',
    };
  }

  const showInterstitialFn: (adUnitId: string, tag: string) => boolean =
    rawShowInterstitial.bind(nativeBridge);

  return new Promise((resolve) => {
    const adUnitId = getAdMobInterstitialAdUnitId();
    let settled = false;
    let hasAdLoadedOrShowed = false;
    let loadTimeout: number | null = null;
    let playbackSafetyTimer: number | null = null;

    const clearLoadTimer = () => {
      if (loadTimeout !== null) {
        window.clearTimeout(loadTimeout);
        loadTimeout = null;
      }
    };

    const cleanup = () => {
      window.removeEventListener(
        'chibimate-admob-interstitial',
        onInterstitialEvent
      );
      clearLoadTimer();
      if (playbackSafetyTimer !== null) {
        window.clearTimeout(playbackSafetyTimer);
        playbackSafetyTimer = null;
      }
    };

    const finishWithFailure = (
      reason: 'offline' | 'no_fill' | 'load_failed',
      errCode?: number
    ) => {
      if (settled) return;
      settled = true;
      cleanup();
      onFallbackCountdownTick?.(0);
      resolve({
        completed: false,
        source: reason === 'offline' ? 'blocked' : reason,
        placementTag,
        failureReason: reason,
        errorCode: errCode,
      });
    };

    const onInterstitialEvent = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          placementTag?: string;
          event?: string;
          errorCode?: number;
          error?: string;
        }>
      ).detail;
      if (!detail || detail.placementTag !== placementTag || settled) return;

      // 鐵律：一旦原生插頁廣告 Loaded 或 Showed 彈出顯示，立即清除 10 秒載入計時器並掛上 150s 上限防死鎖
      if (
        detail.event === InterstitialAdPluginEvents.Loaded ||
        detail.event === InterstitialAdPluginEvents.Showed
      ) {
        hasAdLoadedOrShowed = true;
        clearLoadTimer();
        if (playbackSafetyTimer === null) {
          playbackSafetyTimer = window.setTimeout(() => {
            finishWithFailure('load_failed');
          }, 150000);
        }
        return;
      }

      // 插頁廣告無 Rewarded 事件：使用者關閉廣告觸發 Dismissed 即 100% 視為完成並發獎！
      if (detail.event === InterstitialAdPluginEvents.Dismissed) {
        settled = true;
        cleanup();
        onFallbackCountdownTick?.(0);
        resolve({
          completed: true,
          source: 'admob_interstitial',
          placementTag,
        });
        return;
      }

      if (detail.event === InterstitialAdPluginEvents.FailedToLoad) {
        const errCode =
          typeof detail.errorCode === 'number' ? detail.errorCode : -1;
        if (!isDeviceOnlineForAd()) {
          finishWithFailure('offline', errCode);
        } else if (errCode === 3 || errCode === 9) {
          // AdMob 官方 Error Code 3 (NO_FILL) / 9 (MEDIATION_NO_FILL)：暫無廣告庫存，友善提示且不扣次數
          finishWithFailure('no_fill', errCode);
        } else {
          finishWithFailure('load_failed', errCode);
        }
        return;
      }

      if (detail.event === InterstitialAdPluginEvents.FailedToShow) {
        const errCode =
          typeof detail.errorCode === 'number' ? detail.errorCode : -1;
        finishWithFailure(
          isDeviceOnlineForAd() ? 'load_failed' : 'offline',
          errCode
        );
      }
    };

    // 僅針對「尚未 Loaded / Showed 的載入階段」設 10 秒逾時；逾時通知原生取消待彈廣告防止孤兒彈窗
    loadTimeout = window.setTimeout(() => {
      if (hasAdLoadedOrShowed || settled) return;
      try {
        window.DesktopPetNative?.cancelPendingAdShow?.('interstitial');
      } catch {
        // ignore
      }
      finishWithFailure(isDeviceOnlineForAd() ? 'load_failed' : 'offline');
    }, 10000);

    window.addEventListener(
      'chibimate-admob-interstitial',
      onInterstitialEvent
    );

    try {
      const started = showInterstitialFn(adUnitId, placementTag);
      if (!started) {
        finishWithFailure('load_failed');
      }
    } catch {
      finishWithFailure('load_failed');
    }
  });
}

/**
 * 【通道 C：主頁頂部自選自適應橫幅廣告 (BannerAd — TOP_CENTER / ADAPTIVE_BANNER)】
 * - PROD 正式環境載入 `ca-app-pub-3940256099942544/6300978111`
 * - DEV 開發環境載入官方測試橫幅 `ca-app-pub-3940256099942544/6300978111`
 * - 僅在主畫面待機且處於應援加成生效期間顯示；打開全螢幕面板時呼叫 `hideBanner()`，回到主頁呼叫 `resumeBanner()`。
 */
export function showBanner(): void {
  // 🚨 站長最高安全防禦：只要是站長，一律強制銷毀頂端橫幅並嚴禁發送請求
  if (isCurrentSessionAdmin()) {
    removeBanner();
    return;
  }
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.showBannerAd === 'function'
    ) {
      window.DesktopPetNative.showBannerAd(
        getAdMobBannerAdUnitId(),
        BannerAdPosition.TOP_CENTER,
        BannerAdSize.ADAPTIVE_BANNER
      );
    }
  } catch {
    // ignore banner errors
  }
}

export function hideBanner(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.hideBannerAd === 'function'
    ) {
      window.DesktopPetNative.hideBannerAd();
    }
  } catch {
    // ignore banner errors
  }
}

export function resumeBanner(): void {
  // 🚨 站長最高安全防禦：只要是站長，一律強制銷毀頂端橫幅並嚴禁恢復
  if (isCurrentSessionAdmin()) {
    removeBanner();
    return;
  }
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.resumeBannerAd === 'function'
    ) {
      window.DesktopPetNative.resumeBannerAd(getAdMobBannerAdUnitId());
    }
  } catch {
    // ignore banner errors
  }
}

export function removeBanner(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.removeBannerAd === 'function'
    ) {
      window.DesktopPetNative.removeBannerAd();
    }
  } catch {
    // ignore banner errors
  }
}

/**
 * 【通道 D 預載：角色新語言翻譯專屬插頁式獎勵廣告 (RewardedInterstitialAd — 5354046379)】
 */
export function prepareRewardedInterstitialAd(): void {
  if (isCurrentSessionAdmin()) return;
  try {
    if (
      typeof window !== 'undefined' &&
      window.DesktopPetNative &&
      typeof window.DesktopPetNative.prepareRewardedInterstitialAd === 'function'
    ) {
      window.DesktopPetNative.prepareRewardedInterstitialAd(
        getAdMobRewardedInterstitialAdUnitId()
      );
    }
  } catch {
    // ignore preload errors
  }
}

/**
 * 【通道 D：角色新語言翻譯專屬插頁式獎勵廣告 (RewardedInterstitialAd — 5354046379)】
 * - 完全獨立於通道 A（激勵廣告）與通道 B（5 秒插頁），不掛 SSV，0% 獎勵混合風險！
 * - 防競態保護：支援 400ms 寬限視窗確保晚到的 `onUserEarnedReward` 不被吞掉。
 */
export function showRewardedInterstitialAd(
  placementTag: RewardedInterstitialAdPlacementTag = 'translate_character_lang'
): Promise<NativeAdMobRewardResult> {
  if (isCurrentSessionAdmin()) {
    return Promise.resolve({
      status: 'rewarded',
      placementTag,
      rewardType: placementTag,
      earnedReward: true,
    });
  }

  return new Promise((resolve) => {
    if (!isDeviceOnlineForAd()) {
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: 'offline',
        error: OFFLINE_FREE_SUPPLY_NOTICE,
      });
      return;
    }

    const nativeBridge =
      typeof window !== 'undefined' ? window.DesktopPetNative : undefined;
    if (
      !nativeBridge ||
      typeof nativeBridge.showRewardedInterstitialAd !== 'function'
    ) {
      if (import.meta.env.DEV) {
        window.setTimeout(() => {
          resolve({
            status: 'rewarded',
            placementTag,
            rewardType: placementTag,
            earnedReward: true,
          });
        }, 1200);
        return;
      }
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: 'load_failed',
        error: AD_PREPARING_RETRY_NOTICE,
      });
      return;
    }

    const adUnitId = getAdMobRewardedInterstitialAdUnitId();
    let settled = false;
    let earnedRewardFlag = false;
    let loadTimer: number | null = null;
    let playbackSafetyTimer: number | null = null;
    let dismissGraceTimer: number | null = null;

    const clearLoadTimer = () => {
      if (loadTimer !== null) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
    };

    const cleanup = () => {
      window.removeEventListener(
        'chibimate-admob-rewarded-interstitial',
        onAdEvent
      );
      clearLoadTimer();
      if (playbackSafetyTimer !== null) {
        window.clearTimeout(playbackSafetyTimer);
        playbackSafetyTimer = null;
      }
      if (dismissGraceTimer !== null) {
        window.clearTimeout(dismissGraceTimer);
        dismissGraceTimer = null;
      }
    };

    const onAdEvent = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          status?: string;
          placementTag?: string;
          earnedReward?: boolean;
          errorCode?: number;
          error?: string;
        }>
      ).detail;
      if (!detail || settled) return;
      if ((detail.placementTag || '').trim() !== placementTag) return;

      if (detail.earnedReward === true) {
        earnedRewardFlag = true;
      }

      if (detail.status === 'loaded' || detail.status === 'showed') {
        clearLoadTimer();
        if (playbackSafetyTimer === null) {
          playbackSafetyTimer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve({
              status: earnedRewardFlag ? 'rewarded' : 'ad_failed',
              placementTag,
              rewardType: placementTag,
              earnedReward: earnedRewardFlag,
              failureReason: earnedRewardFlag ? undefined : 'load_failed',
              error: earnedRewardFlag ? undefined : AD_PREPARING_RETRY_NOTICE,
            });
          }, 150000);
        }
        return;
      }

      if (detail.status === 'dismissed' || detail.status === 'dismissed_early') {
        clearLoadTimer();
        if (earnedRewardFlag) {
          settled = true;
          cleanup();
          resolve({
            status: 'rewarded',
            placementTag,
            rewardType: placementTag,
            earnedReward: true,
          });
          return;
        }
        if (dismissGraceTimer === null) {
          dismissGraceTimer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve({
              status: earnedRewardFlag ? 'rewarded' : 'dismissed_early',
              placementTag,
              rewardType: placementTag,
              earnedReward: earnedRewardFlag,
            });
          }, 400);
        }
        return;
      }

      if (detail.status === 'rewarded') {
        earnedRewardFlag = true;
        clearLoadTimer();
        if (dismissGraceTimer !== null) {
          settled = true;
          cleanup();
          resolve({
            status: 'rewarded',
            placementTag,
            rewardType: placementTag,
            earnedReward: true,
          });
        }
        return;
      }

      settled = true;
      cleanup();
      const errCode =
        typeof detail.errorCode === 'number' ? detail.errorCode : -1;
      const reason: 'offline' | 'no_fill' | 'load_failed' =
        !isDeviceOnlineForAd()
          ? 'offline'
          : errCode === 3 || errCode === 9
          ? 'no_fill'
          : 'load_failed';
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: reason,
        errorCode: errCode,
        error:
          reason === 'offline'
            ? OFFLINE_FREE_SUPPLY_NOTICE
            : AD_PREPARING_RETRY_NOTICE,
      });
    };

    loadTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        window.DesktopPetNative?.cancelPendingAdShow?.('rewarded_interstitial');
      } catch {
        // ignore
      }
      const online = isDeviceOnlineForAd();
      resolve({
        status: 'ad_failed',
        placementTag,
        rewardType: placementTag,
        earnedReward: false,
        failureReason: online ? 'load_failed' : 'offline',
        error: online ? AD_PREPARING_RETRY_NOTICE : OFFLINE_FREE_SUPPLY_NOTICE,
      });
    }, 10000);

    window.addEventListener('chibimate-admob-rewarded-interstitial', onAdEvent);

    try {
      const started = nativeBridge.showRewardedInterstitialAd(
        adUnitId,
        placementTag
      );
      if (!started && !settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'ad_failed',
          placementTag,
          rewardType: placementTag,
          earnedReward: false,
          failureReason: 'load_failed',
          error: AD_PREPARING_RETRY_NOTICE,
        });
      }
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'ad_failed',
          placementTag,
          rewardType: placementTag,
          earnedReward: false,
          failureReason: 'load_failed',
          error: AD_PREPARING_RETRY_NOTICE,
        });
      }
    }
  });
}

export interface NativeBillingEnvDiagnostics {
  packageName?: string;
  isDebuggable?: boolean;
  versionName?: string;
  versionCode?: number;
  installerPackage?: string;
  isFromPlayStore?: boolean;
  playStoreInstalled?: boolean;
  billingReady?: boolean;
  billingConnectionState?: number;
  lastSetupCode?: number;
  lastSetupCodeName?: string;
  lastSetupDebugMessage?: string;
  subsSupported?: number;
  productDetailsSupported?: number;
  error?: string;
}

export function readNativeBillingEnvDiagnostics(): NativeBillingEnvDiagnostics | undefined {
  try {
    if (
      typeof window === 'undefined' ||
      !window.DesktopPetNative ||
      typeof window.DesktopPetNative.getBillingDiagnosticsJson !== 'function'
    ) {
      return undefined;
    }
    const raw = window.DesktopPetNative.getBillingDiagnosticsJson();
    if (!raw || typeof raw !== 'string') return undefined;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as NativeBillingEnvDiagnostics;
    }
  } catch {
    // 忽略 JSON 解析失敗
  }
  return undefined;
}

export interface NativeBillingPurchaseResult {
  status: 'purchased' | 'cancelled' | 'product_unavailable';
  productId: string;
  productType: 'inapp' | 'subs';
  purchaseToken?: string;
  message?: string;
  stage?: string;
  errorCode?: number;
  errorCodeName?: string;
  unfetchedStatusCode?: number;
  unfetchedReason?: string;
  debugMessage?: string;
  env?: NativeBillingEnvDiagnostics;
}

/**
 * 呼叫 Android 原生 Google Play Billing (`BillingClient` 8.0.0) 發起結帳流程
 * - 消耗型商品 (`summon_ticket_1`, `summon_ticket_5`, `fish_pack_small`, `fish_pack_large`)：原生端完成購買後自動執行 `consumeAsync()`
 * - 訂閱型商品 (`mochi_vip_monthly`)：原生端完成購買後自動執行 `acknowledgePurchase()`
 */
export function launchNativeGooglePlayBilling(
  product: IapProductItem,
  obfuscatedAccountId?: string
): Promise<NativeBillingPurchaseResult> {
  const productType: 'inapp' | 'subs' =
    product.sku === 'mochi_vip_monthly' || product.grantsVip ? 'subs' : 'inapp';
  const normalizedProductId =
    product.sku === 'single_summon_ticket' ? 'summon_ticket_1' : product.sku;

  return new Promise((resolve) => {
    const envSnapshot = readNativeBillingEnvDiagnostics();

    if (typeof window === 'undefined' || !window.DesktopPetNative) {
      resolve({
        status: 'product_unavailable',
        productId: normalizedProductId,
        productType,
        stage: 'env_check',
        errorCodeName: 'NOT_ANDROID_NATIVE_BRIDGE',
        message: '目前為網頁預覽或非 Android 原生 App 環境（偵測不到 DesktopPetNative），無法喚醒 Google Play 商店',
        env: envSnapshot,
      });
      return;
    }

    if (typeof window.DesktopPetNative.purchaseProduct !== 'function') {
      resolve({
        status: 'product_unavailable',
        productId: normalizedProductId,
        productType,
        stage: 'bridge_check',
        errorCodeName: 'MISSING_PURCHASE_BRIDGE',
        message: '原生橋接介面缺少 purchaseProduct 方法，請重新同步並編譯 Android 安裝包',
        env: envSnapshot,
      });
      return;
    }

    if (
      typeof window.DesktopPetNative.isNetworkConnected === 'function' &&
      !window.DesktopPetNative.isNetworkConnected()
    ) {
      resolve({
        status: 'product_unavailable',
        productId: normalizedProductId,
        productType,
        stage: 'network_check',
        errorCode: 12,
        errorCodeName: 'NETWORK_ERROR',
        message: '目前無網路連線（NETWORK_ERROR / 12），請開啟 Wi-Fi 或行動網路後重試',
        env: envSnapshot,
      });
      return;
    }

    let settled = false;

    const cleanup = () => {
      window.removeEventListener('chibimate-billing-result', onBillingEvent);
      window.clearTimeout(safetyTimer);
    };

    const onBillingEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<NativeBillingPurchaseResult>).detail;
      if (!detail) return;
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: detail.status || 'product_unavailable',
        productId: detail.productId || normalizedProductId,
        productType: detail.productType || productType,
        purchaseToken: detail.purchaseToken,
        message: detail.message,
        stage: detail.stage,
        errorCode: detail.errorCode,
        errorCodeName: detail.errorCodeName,
        unfetchedStatusCode: detail.unfetchedStatusCode,
        unfetchedReason: detail.unfetchedReason,
        debugMessage: detail.debugMessage,
        env: detail.env || readNativeBillingEnvDiagnostics() || envSnapshot,
      });
    };

    const safetyTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'product_unavailable',
        productId: normalizedProductId,
        productType,
        stage: 'timeout',
        errorCode: -3,
        errorCodeName: 'JS_BRIDGE_TIMEOUT',
        message: 'Google Play Billing 回應逾時（60 秒內未收到原生結帳事件）',
        env: readNativeBillingEnvDiagnostics() || envSnapshot,
      });
    }, 60000);

    window.addEventListener('chibimate-billing-result', onBillingEvent);

    try {
      const cleanAcctId = (obfuscatedAccountId || '').trim();
      const started =
        cleanAcctId &&
        cleanAcctId !== 'guest-local' &&
        typeof window.DesktopPetNative.purchaseProductForAccount === 'function'
          ? window.DesktopPetNative.purchaseProductForAccount(
              normalizedProductId,
              productType,
              cleanAcctId
            )
          : window.DesktopPetNative.purchaseProduct(
              normalizedProductId,
              productType
            );
      if (!started && !settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'product_unavailable',
          productId: normalizedProductId,
          productType,
          stage: 'bridge_invoke',
          errorCodeName: 'NATIVE_LAUNCH_REJECTED',
          message: 'Android 原生 DesktopPetPlugin.purchaseProduct 回傳 false（無法啟動結帳流程）',
          env: readNativeBillingEnvDiagnostics() || envSnapshot,
        });
      }
    } catch (err) {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          status: 'product_unavailable',
          productId: normalizedProductId,
          productType,
          stage: 'bridge_exception',
          errorCodeName: 'JS_BRIDGE_EXCEPTION',
          message: err instanceof Error ? err.message : String(err),
          env: readNativeBillingEnvDiagnostics() || envSnapshot,
        });
      }
    }
  });
}

export interface RestoredNativePurchaseItem {
  productId: string;
  productType: 'inapp' | 'subs';
  purchaseToken: string;
  obfuscatedAccountId?: string;
}

export interface NativeBillingRestoreResult {
  hasActiveVipSub: boolean;
  restoredProducts: string[];
  restoredPurchases?: RestoredNativePurchaseItem[];
  success?: boolean;
  errorMessage?: string;
  errorCode?: number;
  errorCodeName?: string;
  debugMessage?: string;
  env?: NativeBillingEnvDiagnostics;
}

/**
 * 啟動時或點擊「🔄 恢復購買」時，呼叫 Android 原生 `billingClient.queryPurchasesAsync()`
 * 檢查該 Google Play 帳號是否有有效中的 `mochi_vip_monthly` 訂閱及未消耗完的單次商品
 */
export function queryNativeGooglePlayPurchases(): Promise<NativeBillingRestoreResult> {
  return new Promise((resolve) => {
    const envSnapshot = readNativeBillingEnvDiagnostics();

    if (typeof window === 'undefined' || !window.DesktopPetNative) {
      resolve({
        hasActiveVipSub: false,
        restoredProducts: [],
        success: false,
        errorCodeName: 'NOT_ANDROID_NATIVE_BRIDGE',
        errorMessage: '目前為網頁預覽或非 Android 原生 App 環境，無法連線 Google Play 查詢購買紀錄',
        env: envSnapshot,
      });
      return;
    }

    if (typeof window.DesktopPetNative.restorePurchases !== 'function') {
      resolve({
        hasActiveVipSub: false,
        restoredProducts: [],
        success: false,
        errorCodeName: 'MISSING_RESTORE_BRIDGE',
        errorMessage: '原生橋接介面缺少 restorePurchases 方法',
        env: envSnapshot,
      });
      return;
    }

    let settled = false;

    const cleanup = () => {
      window.removeEventListener('chibimate-billing-restore', onRestoreEvent);
      window.clearTimeout(safetyTimer);
    };

    const onRestoreEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<NativeBillingRestoreResult>).detail;
      if (!detail || settled) return;
      settled = true;
      cleanup();
      resolve({
        hasActiveVipSub: Boolean(detail.hasActiveVipSub),
        restoredProducts: Array.isArray(detail.restoredProducts)
          ? detail.restoredProducts
          : [],
        restoredPurchases: Array.isArray(detail.restoredPurchases)
          ? detail.restoredPurchases
              .filter(
                (p): p is RestoredNativePurchaseItem =>
                  Boolean(
                    p &&
                      typeof p.productId === 'string' &&
                      typeof p.purchaseToken === 'string' &&
                      p.purchaseToken.trim().length > 0
                  )
              )
              .map((p) => {
                const cleanOwner =
                  typeof p.obfuscatedAccountId === 'string'
                    ? p.obfuscatedAccountId.trim()
                    : '';
                return cleanOwner
                  ? {
                      productId: p.productId.trim(),
                      productType: p.productType === 'subs' ? 'subs' : 'inapp',
                      purchaseToken: p.purchaseToken.trim(),
                      obfuscatedAccountId: cleanOwner,
                    }
                  : {
                      productId: p.productId.trim(),
                      productType: p.productType === 'subs' ? 'subs' : 'inapp',
                      purchaseToken: p.purchaseToken.trim(),
                    };
              })
          : [],
        success: detail.success !== false,
        errorMessage: detail.errorMessage,
        errorCode: detail.errorCode,
        errorCodeName: detail.errorCodeName,
        debugMessage: detail.debugMessage,
        env: detail.env || readNativeBillingEnvDiagnostics() || envSnapshot,
      });
    };

    const safetyTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        hasActiveVipSub: false,
        restoredProducts: [],
        success: false,
        errorCode: -3,
        errorCodeName: 'JS_BRIDGE_TIMEOUT',
        errorMessage: 'Google Play 查詢購買紀錄逾時（6 秒內未回應）',
        env: readNativeBillingEnvDiagnostics() || envSnapshot,
      });
    }, 6000);

    window.addEventListener('chibimate-billing-restore', onRestoreEvent);

    try {
      const started = window.DesktopPetNative.restorePurchases();
      if (!started && !settled) {
        settled = true;
        cleanup();
        resolve({
          hasActiveVipSub: false,
          restoredProducts: [],
          success: false,
          errorCodeName: 'NATIVE_RESTORE_REJECTED',
          errorMessage: 'Android 原生 restorePurchases() 回傳 false',
          env: readNativeBillingEnvDiagnostics() || envSnapshot,
        });
      }
    } catch (err) {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          hasActiveVipSub: false,
          restoredProducts: [],
          success: false,
          errorCodeName: 'JS_BRIDGE_EXCEPTION',
          errorMessage: err instanceof Error ? err.message : String(err),
          env: readNativeBillingEnvDiagnostics() || envSnapshot,
        });
      }
    }
  });
}

/**
 * P3-5 FIX: Query localized formatted prices (e.g. NT$150 / ¥700 / €4.99) from native Google Play Billing
 * so store cards show real Play Store regional pricing instead of static USD strings when running on Android.
 */
export function queryNativeGooglePlayProductPrices(): Promise<Record<string, string>> {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !window.DesktopPetNative ||
      typeof window.DesktopPetNative.queryProductPrices !== 'function'
    ) {
      resolve({});
      return;
    }

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('chibimate-billing-prices', onPricesEvent);
      window.clearTimeout(safetyTimer);
    };

    const onPricesEvent = (ev: Event) => {
      if (settled) return;
      const detail = (ev as CustomEvent<{ prices?: Record<string, string> }>).detail;
      settled = true;
      cleanup();
      if (detail?.prices && typeof detail.prices === 'object') {
        const sanitized: Record<string, string> = {};
        for (const [k, v] of Object.entries(detail.prices)) {
          if (typeof k === 'string' && typeof v === 'string' && v.trim()) {
            sanitized[k.trim()] = v.trim();
          }
        }
        resolve(sanitized);
      } else {
        resolve({});
      }
    };

    const safetyTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({});
    }, 5000);

    window.addEventListener('chibimate-billing-prices', onPricesEvent);

    try {
      const started = window.DesktopPetNative.queryProductPrices();
      if (!started && !settled) {
        settled = true;
        cleanup();
        resolve({});
      }
    } catch {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({});
      }
    }
  });
}

export const PENDING_PLAY_RECEIPTS_STORAGE_KEY = 'chibimate_pending_play_receipts_v1';

export interface PendingPlayReceipt {
  productId: string;
  productType: 'inapp' | 'subs';
  purchaseToken: string;
  ownerUid?: string;
  createdAt: number;
}

export function loadPendingPlayReceipts(): PendingPlayReceipt[] {
  try {
    const raw = localStorage.getItem(PENDING_PLAY_RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: PendingPlayReceipt[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const productId = String((item as Record<string, unknown>).productId || '').trim();
      const purchaseToken = String((item as Record<string, unknown>).purchaseToken || '').trim();
      const productType = (item as Record<string, unknown>).productType === 'subs' ? 'subs' : 'inapp';
      const ownerUidRaw = String((item as Record<string, unknown>).ownerUid || '').trim();
      const createdAt = Number((item as Record<string, unknown>).createdAt) || 0;
      if (!productId || !purchaseToken || seen.has(purchaseToken)) continue;
      seen.add(purchaseToken);
      out.push({
        productId,
        productType,
        purchaseToken,
        ...(ownerUidRaw ? { ownerUid: ownerUidRaw } : {}),
        createdAt,
      });
    }
    return out.slice(-20);
  } catch {
    return [];
  }
}

export function enqueuePendingPlayReceipt(
  receipt: Omit<PendingPlayReceipt, 'createdAt'>
): PendingPlayReceipt[] {
  const cleanId = (receipt.productId || '').trim();
  const cleanToken = (receipt.purchaseToken || '').trim();
  const cleanOwnerUid = (receipt.ownerUid || '').trim();
  if (!cleanId || !cleanToken) return loadPendingPlayReceipts();
  const existing = loadPendingPlayReceipts().filter(
    (r) => r.purchaseToken !== cleanToken
  );
  const normalizedType: 'inapp' | 'subs' =
    receipt.productType === 'subs' ? 'subs' : 'inapp';
  const next: PendingPlayReceipt[] = [
    ...existing,
    {
      productId: cleanId,
      productType: normalizedType,
      purchaseToken: cleanToken,
      ...(cleanOwnerUid && cleanOwnerUid !== 'guest-local'
        ? { ownerUid: cleanOwnerUid }
        : {}),
      createdAt: Date.now(),
    },
  ].slice(-20);
  try {
    localStorage.setItem(PENDING_PLAY_RECEIPTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}

export function removePendingPlayReceipt(purchaseToken: string): PendingPlayReceipt[] {
  const cleanToken = (purchaseToken || '').trim();
  const existing = loadPendingPlayReceipts();
  if (!cleanToken) return existing;
  const next = existing.filter((r) => r.purchaseToken !== cleanToken);
  try {
    if (next.length === 0) {
      localStorage.removeItem(PENDING_PLAY_RECEIPTS_STORAGE_KEY);
    } else {
      localStorage.setItem(PENDING_PLAY_RECEIPTS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota
  }
  return next;
}

/**
 * 登出或切換帳號時清除本機待驗證 Google Play 憑證佇列，
 * 避免前一個帳號的 purchaseToken 被帶入下一個帳號嘗試補驗。
 */
export function clearPendingPlayReceipts(): void {
  try {
    localStorage.removeItem(PENDING_PLAY_RECEIPTS_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * 依後端權威 `unlockedCharacters` 判斷帳號是否已解鎖付費限定角色（例如 `paid-obo-owl`），
 * 絕不信任本機收藏櫃或未綁定帳號之 Google Play 購買紀錄。
 */
export function isPaidCharacterAuthorizedByServer(
  characterId: string,
  serverUnlockedCharacters?: readonly string[] | null,
  isLoggedInAccount = true
): boolean {
  if (!isLoggedInAccount) return false;
  if (!Array.isArray(serverUnlockedCharacters) || serverUnlockedCharacters.length === 0) {
    return false;
  }
  const cleanId = (characterId || '').trim();
  if (!cleanId) return false;
  return (
    serverUnlockedCharacters.includes(cleanId) ||
    serverUnlockedCharacters.includes('__super_vvvvvip__')
  );
}

export function resolveAuthoritativeVipExpiryMs(params: {
  currentVipExpiresAt: number | string | null | undefined;
  serverExpiresAt?: string | number | null;
  nowMs?: number;
  fallbackDurationMs?: number;
}): number {
  const nowMs =
    typeof params.nowMs === 'number' && Number.isFinite(params.nowMs)
      ? params.nowMs
      : Date.now();
  const fallbackDurationMs =
    typeof params.fallbackDurationMs === 'number' &&
    Number.isFinite(params.fallbackDurationMs) &&
    params.fallbackDurationMs > 0
      ? params.fallbackDurationMs
      : 31 * 24 * 60 * 60 * 1000;

  const parseTs = (val: unknown): number => {
    if (typeof val === 'number') {
      return Number.isFinite(val) && val > 0 ? val : 0;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return 0;
      if (/^\d+$/.test(trimmed)) {
        const n = Number(trimmed);
        return Number.isFinite(n) && n > 0 ? n : 0;
      }
      const parsed = Date.parse(trimmed);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }
    return 0;
  };

  const currentExpMs = parseTs(params.currentVipExpiresAt);
  const serverExpMs = parseTs(params.serverExpiresAt);
  if (Number.isFinite(serverExpMs) && serverExpMs > nowMs) {
    return Math.max(currentExpMs, serverExpMs);
  }
  return Math.max(currentExpMs, nowMs) + fallbackDurationMs;
}

export interface ServerPurchaseVerifyResult {
  ok: boolean;
  status:
    | 'verified'
    | 'already_verified'
    | 'recorded_pending_play_key'
    | 'already_claimed'
    | 'rejected'
    | 'rate_limited'
    | 'verify_unavailable';
  boundToOtherAccount?: boolean;
  message?: string;
  orderId?: string;
  expiresAt?: string;
  grantedTickets?: number;
  grantedFish?: number;
  unlockedCharacterId?: string;
  unlockedCharacters?: string[];
  state?: Record<string, unknown>;
}

/**
 * 將 Google Play Billing 回傳的 `purchaseToken` 送交 Supabase Edge Function `verify-play-purchase`
 * 進行嚴格 Fail-Closed 防重放檢查與伺服器端 Google Play Developer API 憑證驗證。
 * - 若收到明確 `403 rejected` 或 `409 already_claimed`，立即阻擋重複/偽造領取。
 * - 若發生 `429 rate_limited` 或網路/伺服器異常 (`404` / `5xx` / 逾時)，一律回傳 `ok: false`（`rate_limited` 或 `verify_unavailable`），嚴禁在未驗證時提前發獎！
 */
export async function verifyPlayPurchaseWithServer(params: {
  productId: string;
  productType: 'inapp' | 'subs';
  purchaseToken: string;
  accessToken?: string | null;
}): Promise<ServerPurchaseVerifyResult> {
  const cleanId = (params.productId || '').trim();
  const cleanToken = (params.purchaseToken || '').trim();
  if (!cleanId || !cleanToken) {
    return {
      ok: false,
      status: 'rejected',
      message: '缺少有效的購買憑證 (purchaseToken)',
    };
  }

  const endpoint = `${SUPABASE_URL.replace(
    /\/$/,
    ''
  )}/functions/v1/verify-play-purchase`;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? globalThis.setTimeout(() => controller.abort(), 8000)
    : null;

  try {
    const bearer = (params.accessToken || '').trim() || SUPABASE_ANON_KEY;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${bearer}`,
      },
      body: JSON.stringify({
        productId: cleanId,
        productType: params.productType,
        purchaseToken: cleanToken,
      }),
      signal: controller?.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      status?: ServerPurchaseVerifyResult['status'];
      boundToOtherAccount?: boolean;
      message?: string;
      orderId?: string;
      expiresAt?: string;
      grantedTickets?: number;
      grantedFish?: number;
      unlockedCharacterId?: string;
      unlockedCharacters?: string[];
      state?: Record<string, unknown>;
    };

    if (res.ok && data?.ok !== false) {
      return {
        ok: true,
        status: data?.status || 'verified',
        message: data?.message,
        orderId: data?.orderId,
        expiresAt: data?.expiresAt,
        grantedTickets: data?.grantedTickets,
        grantedFish: data?.grantedFish,
        unlockedCharacterId: data?.unlockedCharacterId,
        unlockedCharacters: Array.isArray(data?.unlockedCharacters)
          ? data.unlockedCharacters
          : undefined,
        state: data?.state,
      };
    }

    if (res.status === 429) {
      return {
        ok: false,
        status: 'rate_limited',
        message: data?.message || '驗證請求過於頻繁，請稍後再試',
      };
    }

    if (res.status === 401 || res.status === 403 || res.status === 409) {
      return {
        ok: false,
        status:
          data?.status ||
          (res.status === 409 ? 'already_claimed' : 'rejected'),
        boundToOtherAccount: Boolean(data?.boundToOtherAccount),
        message:
          data?.message ||
          (res.status === 409
            ? '此 Google Play 購買憑證已兌換過，請勿重複領取'
            : 'Google Play 伺服器憑證驗證未通過'),
      };
    }

    return {
      ok: false,
      status: 'verify_unavailable',
      message:
        data?.message ||
        `伺服器暫時無法驗證訂單憑證 (HTTP ${res.status})，請稍候點擊「恢復購買」重試`,
    };
  } catch {
    return {
      ok: false,
      status: 'verify_unavailable',
      message: '無法連線至驗證伺服器或連線逾時，請確認網路後點擊「恢復購買」補發',
    };
  } finally {
    if (timer !== null) {
      globalThis.clearTimeout(timer);
    }
  }
}
