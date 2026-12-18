import {
  CHAT_REFILL_FISH_PER_AD,
  ENERGY_ORBS_PER_TICKET,
  FREE_DAILY_CHAT_BASE_LIMIT,
  MAX_DAILY_CHAT_REFILL_ADS,
  MAX_DAILY_ENERGY_ADS,
  VIP_DAILY_CHAT_LIMIT,
} from './economyService';
import { getLocalDateKey, safeLocalStorageSetItem } from '../utils/dateUtils';

export type MonetizationGuideId =
  | 'summon_empty'
  | 'google_bind_bonus'
  | 'chat_limit'
  | 'energy_crafted';

export type SummonWallResolution =
  | 'api_paused_iou'
  | 'google_bind_bonus'
  | 'summon_empty'
  | 'proceed';

export const MONETIZATION_GUIDE_STATE_STORAGE_KEY =
  'chibimate_monetization_guide_state_v1';

export const SINGLE_SUMMON_PRICE_LABEL = 'US$0.99';
export const VIP_MONTHLY_PRICE_LABEL = 'US$4.99/月';

interface StoredGuideDailyState {
  dismissedDateByGuide: Partial<Record<MonetizationGuideId, string>>;
  proactiveShownDateByGuide: Partial<Record<MonetizationGuideId, string>>;
}

function resolveGuideStorageKey(accountUid?: string | null): string {
  const clean = (accountUid || '').trim();
  if (!clean || clean === 'guest-local') {
    return `${MONETIZATION_GUIDE_STATE_STORAGE_KEY}_guest`;
  }
  return `${MONETIZATION_GUIDE_STATE_STORAGE_KEY}_${clean}`;
}

function readGuideDailyState(accountUid?: string | null): StoredGuideDailyState {
  try {
    const raw = localStorage.getItem(resolveGuideStorageKey(accountUid));
    if (!raw) {
      return { dismissedDateByGuide: {}, proactiveShownDateByGuide: {} };
    }
    const parsed = JSON.parse(raw) as Partial<StoredGuideDailyState>;
    return {
      dismissedDateByGuide:
        parsed && typeof parsed.dismissedDateByGuide === 'object' && parsed.dismissedDateByGuide
          ? { ...parsed.dismissedDateByGuide }
          : {},
      proactiveShownDateByGuide:
        parsed &&
        typeof parsed.proactiveShownDateByGuide === 'object' &&
        parsed.proactiveShownDateByGuide
          ? { ...parsed.proactiveShownDateByGuide }
          : {},
    };
  } catch {
    return { dismissedDateByGuide: {}, proactiveShownDateByGuide: {} };
  }
}

function writeGuideDailyState(
  state: StoredGuideDailyState,
  accountUid?: string | null
): void {
  try {
    safeLocalStorageSetItem(
      resolveGuideStorageKey(accountUid),
      JSON.stringify(state)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearMonetizationGuideState(accountUid?: string | null): void {
  try {
    localStorage.removeItem(resolveGuideStorageKey(accountUid));
  } catch {
    // ignore
  }
}

export function isGuideDismissedToday(
  guideId: MonetizationGuideId,
  accountUid?: string | null,
  todayKey: string = getLocalDateKey()
): boolean {
  const state = readGuideDailyState(accountUid);
  return state.dismissedDateByGuide[guideId] === todayKey;
}

export function hasGuideProactivelyShownToday(
  guideId: MonetizationGuideId,
  accountUid?: string | null,
  todayKey: string = getLocalDateKey()
): boolean {
  const state = readGuideDailyState(accountUid);
  return state.proactiveShownDateByGuide[guideId] === todayKey;
}

export function markGuideDismissedToday(
  guideId: MonetizationGuideId,
  accountUid?: string | null,
  todayKey: string = getLocalDateKey()
): void {
  const state = readGuideDailyState(accountUid);
  state.dismissedDateByGuide[guideId] = todayKey;
  writeGuideDailyState(state, accountUid);
}

export function markGuideProactivelyShownToday(
  guideId: MonetizationGuideId,
  accountUid?: string | null,
  todayKey: string = getLocalDateKey()
): void {
  const state = readGuideDailyState(accountUid);
  state.proactiveShownDateByGuide[guideId] = todayKey;
  writeGuideDailyState(state, accountUid);
}

/**
 * 全域指引顯示守衛：
 * 1. 番茄鐘進行中／桌寵互動中絕對不跳指引
 * 2. API 暫停（開發者破產欠條）期間絕對不跳任何課金指引
 * 3. 非主動點擊（主動跳出）時，同一個指引一天最多跳 1 次，且按下「先不要」後當天不再主動跳
 * 4. 用戶自己再次主動點擊召喚／送出聊天觸發牆壁時，允許正常回應他的操作
 */
export function canShowMonetizationGuide(params: {
  guideId: MonetizationGuideId;
  isUserInitiatedAction: boolean;
  isApiPaused?: boolean;
  isPomodoroActive?: boolean;
  isPetInteracting?: boolean;
  accountUid?: string | null;
  todayKey?: string;
}): {
  allowed: boolean;
  reason?: 'pomodoro_active' | 'pet_interacting' | 'api_paused' | 'dismissed_today' | 'daily_cap_reached';
} {
  if (params.isPomodoroActive) {
    return { allowed: false, reason: 'pomodoro_active' };
  }
  if (params.isPetInteracting) {
    return { allowed: false, reason: 'pet_interacting' };
  }
  if (params.isApiPaused && params.guideId !== 'energy_crafted') {
    return { allowed: false, reason: 'api_paused' };
  }

  if (!params.isUserInitiatedAction) {
    const today = params.todayKey || getLocalDateKey();
    if (isGuideDismissedToday(params.guideId, params.accountUid, today)) {
      return { allowed: false, reason: 'dismissed_today' };
    }
    if (hasGuideProactivelyShownToday(params.guideId, params.accountUid, today)) {
      return { allowed: false, reason: 'daily_cap_reached' };
    }
  }

  return { allowed: true };
}

/**
 * 決定按下「召喚 / 生成」時的單一權威路徑：
 * 1. API 暫停期間 → 只顯示破產欠條（絕不跳課金指引，保留額度）
 * 2. 額度 = 0 且還沒綁 Google（且後台開啟綁定送 1 次）→ 先跳觸發點 2「綁定送 1 次」，不先跳課金
 * 3. 額度 = 0 且已綁 Google（或已領過）→ 跳觸發點 1「召喚券用完啦」底部彈窗
 * 4. 其餘（有券／站長／BYOK／原圖直出）→ 正常放行
 */
export function resolveSummonWallAction(params: {
  summonMode: 'ai_reincarnate' | 'direct_original';
  isAdmin: boolean;
  hasCustomByokKey: boolean;
  isImageGenPaused: boolean;
  summonTickets: number;
  isLoggedInWithGoogle: boolean;
  enableGoogleBindBonus: boolean;
}): SummonWallResolution {
  if (params.isAdmin || params.hasCustomByokKey || params.summonMode === 'direct_original') {
    return 'proceed';
  }
  if (params.isImageGenPaused) {
    return 'api_paused_iou';
  }
  if (Math.max(0, Math.floor(params.summonTickets || 0)) <= 0) {
    if (!params.isLoggedInWithGoogle && params.enableGoogleBindBonus) {
      return 'google_bind_bonus';
    }
    return 'summon_empty';
  }
  return 'proceed';
}

export interface SummonEmptyGuideModel {
  title: string;
  remainingAdsToday: number;
  maxDailyAds: number;
  currentEnergyOrbs: number;
  requiredEnergyOrbs: number;
  isAdQuotaExhausted: boolean;
  freePathText: string;
  freeButtonLabel: string | null;
  paidPathText: string;
  paidButtonLabel: string;
  vipSubtext: string;
  dismissLabel: string;
}

/**
 * 觸發點 1：召喚券 = 0，按下召喚/生成（底部彈窗）
 * - 免費路先講、付費路後講，兩顆按鈕等大
 * - 廣告額度用完（今日已看滿 2 支）時改灰字說明，不顯示看廣告按鈕
 * - 價格寫清楚：US$0.99 立即生成 1 次、或月卡 US$4.99/月，含 5 次額度
 */
export function buildSummonEmptyGuideModel(params: {
  dailyEnergyAdWatchCount: number;
  adEnergyCount: number;
  isAdmin?: boolean;
}): SummonEmptyGuideModel {
  const watched = Math.max(0, Math.floor(params.dailyEnergyAdWatchCount || 0));
  const remainingAdsToday = params.isAdmin
    ? MAX_DAILY_ENERGY_ADS
    : Math.max(0, MAX_DAILY_ENERGY_ADS - watched);
  const currentEnergyOrbs = Math.max(
    0,
    Math.min(ENERGY_ORBS_PER_TICKET, Math.floor(params.adEnergyCount || 0))
  );
  const isAdQuotaExhausted = !params.isAdmin && remainingAdsToday <= 0;

  return {
    title: '召喚券用完啦',
    remainingAdsToday,
    maxDailyAds: MAX_DAILY_ENERGY_ADS,
    currentEnergyOrbs,
    requiredEnergyOrbs: ENERGY_ORBS_PER_TICKET,
    isAdQuotaExhausted,
    freePathText: isAdQuotaExhausted
      ? '今天的廣告能量集滿了，明天再來集'
      : `看廣告集能量（今天還能看 ${remainingAdsToday}/${MAX_DAILY_ENERGY_ADS} 支，集滿 ${ENERGY_ORBS_PER_TICKET} 顆換 1 張券）`,
    freeButtonLabel: isAdQuotaExhausted ? null : '看廣告集能量',
    paidPathText: `${SINGLE_SUMMON_PRICE_LABEL} 立即生成 1 次`,
    paidButtonLabel: `${SINGLE_SUMMON_PRICE_LABEL} 立即生成`,
    vipSubtext: `或月卡 ${VIP_MONTHLY_PRICE_LABEL}，含 5 次額度`,
    dismissLabel: '先不要',
  };
}

export interface GoogleBindGuideModel {
  title: string;
  ctaLabel: string;
  subtext: string;
  dismissLabel: string;
}

/**
 * 觸發點 2：生圖額度 = 0 且還沒綁 Google（先跳綁定獎勵，不先跳課金）
 */
export function buildGoogleBindGuideModel(): GoogleBindGuideModel {
  return {
    title: '綁定 Google 帳號，送你 1 次免費生成',
    ctaLabel: '綁定領取',
    subtext: '一個帳號只能領一次',
    dismissLabel: '先不要',
  };
}

export interface ChatLimitBannerModel {
  reason: 'daily_limit' | 'insufficient_fish';
  isVip: boolean;
  remainingChatAdsToday: number;
  maxDailyChatAds: number;
  isAdQuotaExhausted: boolean;
  message: string;
  adButtonLabel: string | null;
  vipButtonLabel: string | null;
  dismissLabel: string;
}

/**
 * 觸發點 3：聊天額度用完（免費 20 則 / 月卡 40 則）
 * - 聊天框上方非阻斷提示條，不擋畫面
 * - 小魚乾有餘額且未滿上限時不跳，直接扣並在角落顯示剩餘條數
 * - 廣告額度用完（今日已看滿 2 支）時不叫看廣告，改明說今天滿了、明天重置
 */
export function buildChatLimitBannerModel(params: {
  reason: 'daily_limit' | 'insufficient_fish';
  isVip: boolean;
  dailyChatAdWatchCount: number;
  isApiPaused?: boolean;
}): ChatLimitBannerModel {
  const watched = Math.max(0, Math.floor(params.dailyChatAdWatchCount || 0));
  const remainingChatAdsToday = Math.max(0, MAX_DAILY_CHAT_REFILL_ADS - watched);
  const isAdQuotaExhausted = remainingChatAdsToday <= 0;

  if (params.isVip && params.reason === 'daily_limit') {
    return {
      reason: params.reason,
      isVip: true,
      remainingChatAdsToday: 0,
      maxDailyChatAds: MAX_DAILY_CHAT_REFILL_ADS,
      isAdQuotaExhausted: true,
      message: `今天 ${VIP_DAILY_CHAT_LIMIT} 則月卡聊天額度聊滿啦，明天重置。`,
      adButtonLabel: null,
      vipButtonLabel: null,
      dismissLabel: '先不要',
    };
  }

  const showVipUpsell = !params.isVip && !params.isApiPaused;

  if (isAdQuotaExhausted) {
    const baseText =
      params.reason === 'daily_limit'
        ? '今天聊滿啦，今天的補聊廣告也看滿了，明天重置。'
        : '小魚乾用完啦，今天的補聊廣告也看滿了，明天重置。';
    return {
      reason: params.reason,
      isVip: params.isVip,
      remainingChatAdsToday: 0,
      maxDailyChatAds: MAX_DAILY_CHAT_REFILL_ADS,
      isAdQuotaExhausted: true,
      message: showVipUpsell
        ? `${baseText}也可升級月卡每天 ${VIP_DAILY_CHAT_LIMIT} 則（${VIP_MONTHLY_PRICE_LABEL}）。`
        : baseText,
      adButtonLabel: null,
      vipButtonLabel: showVipUpsell ? '看月卡' : null,
      dismissLabel: '先不要',
    };
  }

  const lead =
    params.reason === 'daily_limit' ? '今天聊滿啦。' : '小魚乾用完啦。';
  const adPart = `看一支小廣告換 ${CHAT_REFILL_FISH_PER_AD} 條小魚乾繼續聊（1 條 = 1 則，今天還能看 ${remainingChatAdsToday}/${MAX_DAILY_CHAT_REFILL_ADS} 支）`;
  const vipPart = showVipUpsell
    ? `，或升級月卡每天 ${VIP_DAILY_CHAT_LIMIT} 則（${VIP_MONTHLY_PRICE_LABEL}）。`
    : '。';

  return {
    reason: params.reason,
    isVip: params.isVip,
    remainingChatAdsToday,
    maxDailyChatAds: MAX_DAILY_CHAT_REFILL_ADS,
    isAdQuotaExhausted: false,
    message: `${lead}${adPart}${vipPart}`,
    adButtonLabel: '看廣告換小魚乾',
    vipButtonLabel: showVipUpsell ? '看月卡' : null,
    dismissLabel: '先不要',
  };
}

export interface EnergyCraftedGuideModel {
  title: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
}

/**
 * 觸發點 4：能量集滿 6 顆合成召喚券（慶祝彈窗）
 */
export function buildEnergyCraftedGuideModel(): EnergyCraftedGuideModel {
  return {
    title: '集滿啦！合成 1 張召喚券 🎉',
    primaryCtaLabel: '現在就召喚',
    secondaryCtaLabel: '先收著',
  };
}

export const FREE_CHAT_LIMIT_REFERENCE = FREE_DAILY_CHAT_BASE_LIMIT;
