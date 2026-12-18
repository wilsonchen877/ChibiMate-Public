import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from './cloudService';

export const ENERGY_ORBS_PER_TICKET = 6;
export const MAX_DAILY_ENERGY_ADS = 2;
export const MAX_DAILY_CHAT_REFILL_ADS = 2;
export const CHAT_REFILL_FISH_PER_AD = 10;
export const AD_REWARD_COOLDOWN_SECONDS = 30;
export const FREE_DAILY_CHAT_BASE_LIMIT = 20;
export const VIP_DAILY_CHAT_LIMIT = 40;

export const HUMOROUS_IMAGE_PAUSED_IOU_COPY =
  '🚨 開發者暫時破產啦！請稍等我一下，我先去刷卡儲值 😭 你的生成額度與召喚券已安全鎖定保留，不會消失，等我刷完卡馬上開工！';

export const DEFAULT_RECOVERY_BROADCAST_COPY =
  '💳 刷卡成功！開發者原地復活，API 額度已補滿，快回來召喚你的 Q 版桌寵吧！';

export const ENERGY_CRAFT_UI_COPY =
  '🙏 很抱歉 AI 生圖 API 費用真的太貴了，只能請你多看點廣告幫幫忙！每天最多看 2 次廣告集能量，集滿 6 顆（3 天）免費換 1 張召喚券；不想等？$0.99 單抽 / $4.99 月卡立領 2 券（滿簽最高 5 券）';

export const CHAT_REFILL_AD_UI_COPY =
  '今天聊滿啦，看 5 秒短廣告補給 10 條小魚乾繼續聊，或升級月卡每天 40 則';

export const SEEN_BROADCAST_ID_STORAGE_KEY = 'chibimate_seen_broadcast_id_v1';

export interface PublicRuntimeConfig {
  enableGoogleBindBonus: boolean;
  isImageGenPaused: boolean;
  pausedAt?: string | null;
  broadcastId?: string | null;
  broadcastMessage?: string | null;
  restoredAt?: string | null;
  ssvRequired?: boolean;
  serverTimeUtc?: string;
  serverDateUtc?: string;
}

export interface AuthoritativeQuotaState {
  ok: boolean;
  userId: string;
  summonTickets: number;
  customGenCredits: number;
  fishCount: number;
  isVip: boolean;
  vipExpiresAt: number | null;
  lastVipMonthlyGrantMonth: string;
  adEnergyCount: number; // 0..5 (reaches 6 -> crafts 1 summon ticket)
  dailyAdWatchCount: number; // 0..2
  dailyAdWatchLimit: number; // 2
  lastAdWatchDate: string; // YYYY-MM-DD (UTC)
  energyAdCooldownRemainingSec: number;
  dailyChatCount: number;
  dailyChatBaseLimit: number; // 20 (free) or 40 (VIP)
  dailyChatEffectiveLimit: number; // 20 + min(2, dailyChatAdWatchCount)*10 or 40
  lastChatDate: string; // YYYY-MM-DD (UTC)
  dailyChatAdWatchCount: number; // 0..2 (separate from energy ads)
  dailyChatAdWatchLimit: number; // 2
  lastChatAdWatchDate: string; // YYYY-MM-DD (UTC)
  chatAdCooldownRemainingSec: number;
  hasCheckedInToday: boolean;
  lastCheckInDate: string;
  totalCheckInDays: number;
  hasClaimedGoogleBindReward: boolean;
  unlockedCharacters?: string[];
  hasSuperVvvvvip?: boolean;
  vipFreeRerollCredits?: number;
  dailySurpriseGiftCount?: number;
  dailyActivityFishEarned?: number;
  hasCheckInBannerBoostToday?: boolean;
  serverTimeUtc?: string;
  serverDateUtc?: string;
  runtimeConfig?: PublicRuntimeConfig;
}

export interface AdminOpsAlertItem {
  id: number;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  is_acknowledged?: boolean;
  created_at: string;
}

export interface AdminOpsDashboardResponse {
  ok: boolean;
  emailConfigured?: boolean;
  emailStatus?: { sent?: boolean; skipped?: boolean; reason?: string };
  broadcastId?: string;
  broadcastMessage?: string;
  config?: {
    enableGoogleBindBonus: boolean;
    isImageGenPaused: boolean;
    pauseReason: string | null;
    pausedAt: string | null;
    consecutiveImageFailures: number;
    budgetLimitUsd: number;
    budgetSpentUsd: number;
    budgetPercent: number;
    budgetCycleId: number;
    budget80AlertSent: boolean;
    broadcastId: string | null;
    broadcastMessage: string | null;
    restoredAt: string | null;
    ssvRequired: boolean;
    updatedAt: string;
  };
  stats?: {
    todayUtc: string;
    todayImages: number;
    todayChats: number;
    todayCostUsd: number;
    bindBonusesGranted24h: number;
  };
  alerts?: AdminOpsAlertItem[];
  error?: string;
}

async function getActiveBearerToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

async function invokeEconomyActions<T = Record<string, unknown>>(
  body: Record<string, unknown>,
  requireAuth = true,
  timeoutMs = 9000
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const endpoint = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/economy-actions`;
  const accessToken = await getActiveBearerToken();
  if (requireAuth && !accessToken) {
    return {
      ok: false,
      status: 401,
      data: { ok: false, error: 'AUTH_REQUIRED' } as unknown as T,
    };
  }
  const bearer = accessToken || SUPABASE_ANON_KEY;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? globalThis.setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${bearer}`,
      },
      body: JSON.stringify(body),
      signal: controller?.signal,
    });
    const parsed = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data: parsed };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    if (timer !== null) globalThis.clearTimeout(timer);
  }
}

export async function fetchPublicRuntimeStatus(): Promise<PublicRuntimeConfig | null> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    status?: PublicRuntimeConfig;
  }>({ action: 'getPublicStatus' }, false, 6000);
  if (res.ok && res.data?.ok && res.data.status) {
    return res.data.status;
  }
  return null;
}

export async function fetchAuthoritativeQuotaState(): Promise<AuthoritativeQuotaState | null> {
  const res = await invokeEconomyActions<AuthoritativeQuotaState>(
    { action: 'getQuotaState' },
    true,
    8000
  );
  if (res.ok && res.data?.ok) {
    return res.data;
  }
  return null;
}

export async function claimGoogleBindBonusServer(): Promise<{
  ok: boolean;
  granted: boolean;
  grantedTickets?: number;
  reason?: string;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    granted?: boolean;
    grantedTickets?: number;
    reason?: string;
    state?: AuthoritativeQuotaState;
  }>({ action: 'claimGoogleBindBonus' }, true, 9000);
  return {
    ok: Boolean(res.ok && res.data?.ok),
    granted: Boolean(res.data?.granted),
    grantedTickets: res.data?.grantedTickets,
    reason: res.data?.reason,
    state: res.data?.state,
  };
}

export async function claimEnergyAdServer(params?: {
  txId?: string;
  adUnitId?: string;
}): Promise<{
  ok: boolean;
  craftedTicket?: boolean;
  duplicate?: boolean;
  error?: string;
  retryAfterSeconds?: number;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    craftedTicket?: boolean;
    duplicate?: boolean;
    error?: string;
    retryAfterSeconds?: number;
    state?: AuthoritativeQuotaState;
  }>(
    {
      action: 'claimEnergyAd',
      txId: params?.txId,
      adUnitId: params?.adUnitId,
    },
    true,
    9000
  );
  return {
    ok: Boolean(res.ok && res.data?.ok),
    craftedTicket: Boolean(res.data?.craftedTicket),
    duplicate: Boolean(res.data?.duplicate),
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    retryAfterSeconds: res.data?.retryAfterSeconds,
    state: res.data?.state,
  };
}

export async function claimChatFishAdServer(params?: {
  txId?: string;
  adUnitId?: string;
}): Promise<{
  ok: boolean;
  fishAdded?: number;
  duplicate?: boolean;
  error?: string;
  retryAfterSeconds?: number;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    fishAdded?: number;
    duplicate?: boolean;
    error?: string;
    retryAfterSeconds?: number;
    state?: AuthoritativeQuotaState;
  }>(
    {
      action: 'claimChatFishAd',
      txId: params?.txId,
      adUnitId: params?.adUnitId,
    },
    true,
    9000
  );
  return {
    ok: Boolean(res.ok && res.data?.ok),
    fishAdded: res.data?.fishAdded,
    duplicate: Boolean(res.data?.duplicate),
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    retryAfterSeconds: res.data?.retryAfterSeconds,
    state: res.data?.state,
  };
}

export async function claimDailyCheckInServer(bannerBoost: boolean): Promise<{
  ok: boolean;
  error?: string;
  totalCheckInDays?: number;
  isMilestone10?: boolean;
  isVip?: boolean;
  bannerBoost?: boolean;
  grantedFish?: number;
  grantedTickets?: number;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    error?: string;
    totalCheckInDays?: number;
    isMilestone10?: boolean;
    isVip?: boolean;
    bannerBoost?: boolean;
    grantedFish?: number;
    grantedTickets?: number;
    state?: AuthoritativeQuotaState;
  }>({ action: 'claimDailyCheckIn', bannerBoost }, true, 9000);
  return {
    ok: Boolean(res.ok && res.data?.ok),
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    totalCheckInDays: res.data?.totalCheckInDays,
    isMilestone10: res.data?.isMilestone10,
    isVip: res.data?.isVip,
    bannerBoost: res.data?.bannerBoost,
    grantedFish: res.data?.grantedFish,
    grantedTickets: res.data?.grantedTickets,
    state: res.data?.state,
  };
}

export async function claimActivityFishServer(
  kind: 'surprise_gift' | 'level_up' | 'pomodoro' | 'banner_retro',
  amount: number
): Promise<{
  ok: boolean;
  grantedFish?: number;
  error?: string;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    grantedFish?: number;
    error?: string;
    state?: AuthoritativeQuotaState;
  }>({ action: 'claimActivityFish', kind, amount }, true, 7000);
  return {
    ok: Boolean(res.ok && res.data?.ok),
    grantedFish: res.data?.grantedFish,
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    state: res.data?.state,
  };
}

export async function consumeCacheSummonTicketServer(options?: {
  useSuperVip?: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  usedSuperVip?: boolean;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    error?: string;
    usedSuperVip?: boolean;
    state?: AuthoritativeQuotaState;
  }>(
    {
      action: 'consumeCacheSummonTicket',
      useSuperVip: Boolean(options?.useSuperVip),
    },
    true,
    8000
  );
  return {
    ok: Boolean(res.ok && res.data?.ok),
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    usedSuperVip: Boolean(res.data?.usedSuperVip),
    state: res.data?.state,
  };
}

export async function claimCacheSummonServer(params: {
  variantKeys: string[];
  sharedKeys: string[];
  ownedSpriteUrls?: string[];
  excludeVariantIds?: string[];
}): Promise<{
  ok: boolean;
  hit: boolean;
  ticketAlreadyConsumed?: boolean;
  sourceTable?: 'variant_pool' | 'shared_pool';
  poolRow?: Record<string, unknown> | null;
  chosenVariant?: Record<string, unknown> | null;
  sharedRow?: Record<string, unknown> | null;
  error?: string;
  state?: AuthoritativeQuotaState | null;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    hit?: boolean;
    ticketAlreadyConsumed?: boolean;
    sourceTable?: 'variant_pool' | 'shared_pool';
    poolRow?: Record<string, unknown> | null;
    chosenVariant?: Record<string, unknown> | null;
    sharedRow?: Record<string, unknown> | null;
    error?: string;
    state?: AuthoritativeQuotaState | null;
  }>(
    {
      action: 'claimCacheSummon',
      variantKeys: params.variantKeys,
      sharedKeys: params.sharedKeys,
      ownedSpriteUrls: params.ownedSpriteUrls || [],
      excludeVariantIds: params.excludeVariantIds || [],
    },
    true,
    9000
  );
  if (!res.ok || !res.data) {
    return {
      ok: false,
      hit: false,
      error: res.data?.error || 'NETWORK_ERROR',
    };
  }
  return {
    ok: Boolean(res.data.ok),
    hit: Boolean(res.data.hit),
    ticketAlreadyConsumed: Boolean(res.data.ticketAlreadyConsumed),
    sourceTable: res.data.sourceTable,
    poolRow: res.data.poolRow ?? null,
    chosenVariant: res.data.chosenVariant ?? null,
    sharedRow: res.data.sharedRow ?? null,
    error: res.data.error,
    state: res.data.state ?? null,
  };
}

export async function redeemGiftCodeServer(code: string): Promise<{
  ok: boolean;
  status?: number;
  error?: string;
  retryAfterSeconds?: number;
  code?: string;
  reward_type?: string;
  vip_days?: number;
  bonus_tickets?: number;
  bonus_fish?: number;
  unlock_character_id?: string | null;
  is_super_vvvvvip?: boolean;
  state?: AuthoritativeQuotaState;
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    error?: string;
    retryAfterSeconds?: number;
    code?: string;
    reward_type?: string;
    vip_days?: number;
    bonus_tickets?: number;
    bonus_fish?: number;
    unlock_character_id?: string | null;
    is_super_vvvvvip?: boolean;
    state?: AuthoritativeQuotaState;
  }>({ action: 'redeemGiftCode', code }, true, 9000);
  return {
    ok: Boolean(res.ok && res.data?.ok),
    status: res.status,
    error: res.data?.error || (!res.ok ? 'NETWORK_ERROR' : undefined),
    retryAfterSeconds: res.data?.retryAfterSeconds,
    code: res.data?.code,
    reward_type: res.data?.reward_type,
    vip_days: res.data?.vip_days,
    bonus_tickets: res.data?.bonus_tickets,
    bonus_fish: res.data?.bonus_fish,
    unlock_character_id: res.data?.unlock_character_id ?? null,
    is_super_vvvvvip: Boolean(res.data?.is_super_vvvvvip),
    state: res.data?.state,
  };
}

export async function adminFetchOpsDashboard(): Promise<AdminOpsDashboardResponse> {
  const res = await invokeEconomyActions<AdminOpsDashboardResponse>(
    { action: 'adminGetOpsDashboard' },
    true,
    9000
  );
  return res.data || { ok: false, error: 'NETWORK_ERROR' };
}

export async function adminUpdateRuntimeConfigServer(params: {
  enableGoogleBindBonus?: boolean;
  isImageGenPaused?: boolean;
  pauseReason?: string;
  budgetLimitUsd?: number;
  resetBudgetSpend?: boolean;
  ssvRequired?: boolean;
}): Promise<AdminOpsDashboardResponse> {
  const res = await invokeEconomyActions<AdminOpsDashboardResponse>(
    { action: 'adminUpdateRuntimeConfig', ...params },
    true,
    9000
  );
  return res.data || { ok: false, error: 'NETWORK_ERROR' };
}

export async function adminResumeAndBroadcastServer(params: {
  broadcastMessage: string;
  resetBudgetSpend?: boolean;
  addBudgetUsd?: number;
}): Promise<AdminOpsDashboardResponse> {
  const res = await invokeEconomyActions<AdminOpsDashboardResponse>(
    { action: 'adminResumeAndBroadcast', ...params },
    true,
    12000
  );
  return res.data || { ok: false, error: 'NETWORK_ERROR' };
}

export async function adminTestEmailAlertServer(): Promise<{
  ok: boolean;
  emailConfigured?: boolean;
  emailStatus?: { sent?: boolean; skipped?: boolean; reason?: string };
}> {
  const res = await invokeEconomyActions<{
    ok?: boolean;
    emailConfigured?: boolean;
    emailStatus?: { sent?: boolean; skipped?: boolean; reason?: string };
  }>({ action: 'adminTestEmailAlert' }, true, 10000);
  return {
    ok: Boolean(res.ok && res.data?.ok),
    emailConfigured: res.data?.emailConfigured,
    emailStatus: res.data?.emailStatus,
  };
}

function resolveSeenBroadcastKey(accountUid?: string | null): string {
  const cleanUid = (accountUid || '').trim();
  if (!cleanUid || cleanUid === 'guest-local') {
    return `${SEEN_BROADCAST_ID_STORAGE_KEY}_guest`;
  }
  return `${SEEN_BROADCAST_ID_STORAGE_KEY}_${cleanUid}`;
}

export function shouldShowRecoveryBroadcast(
  broadcastId?: string | null,
  accountUid?: string | null
): boolean {
  const cleanId = (broadcastId || '').trim();
  if (!cleanId) return false;
  try {
    const scoped = (localStorage.getItem(resolveSeenBroadcastKey(accountUid)) || '').trim();
    if (scoped === cleanId) return false;
    const legacy = (localStorage.getItem(SEEN_BROADCAST_ID_STORAGE_KEY) || '').trim();
    return legacy !== cleanId;
  } catch {
    return false;
  }
}

export function markRecoveryBroadcastSeen(
  broadcastId: string,
  accountUid?: string | null
): void {
  const cleanId = (broadcastId || '').trim();
  if (!cleanId) return;
  try {
    localStorage.setItem(resolveSeenBroadcastKey(accountUid), cleanId);
  } catch {
    // ignore
  }
}
