import { getLocalDateKey, pickNonRepeatingLine, safeLocalStorageSetItem } from './dateUtils';
import {
  getCurrentLanguage,
  getLocalizedAffectionTitle,
  getLocalizedUnlockedAffectionLines,
  getLocalizedSurpriseGiftLine,
  getLocalizedAffectionLevelUpLine,
} from '../i18n';

export interface AffectionLevelInfo {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  fullLabel: string;
  totalExp: number;
  currentTierExp: number;
  nextTierNeed: number;
  progressPercent: number;
  isMax: boolean;
}

export const AFFECTION_COOLDOWN_MS = 5000; // 5 秒經驗值與掉寶冷卻時間（防止外掛連點刷經驗）
export const AFFECTION_EXP_PER_PET = 2; // 每次有效撫摸/點擊互動 +2 好感經驗
export const SURPRISE_GIFT_PROBABILITY = 0.15; // 15% 機率觸發撫摸驚喜送禮
export const MAX_DAILY_SURPRISE_GIFTS = 6; // 每日最多觸發 6 次免費驚喜送禮（跨日自動重置）
export const LEVEL_UP_BONUS_FISH = 10; // 好感度升級里程碑獎勵：+10 🐟 小魚乾

const DAILY_SURPRISE_GIFT_STORAGE_KEY = 'chibimate_daily_surprise_gifts_v1';
let activeAffectionAccountUid = 'guest';

export function setActiveAffectionAccountScope(uid?: string | null): void {
  const clean = (uid || '').trim();
  activeAffectionAccountUid =
    clean && clean !== 'guest-local' ? clean : 'guest';
}

function getScopedSurpriseGiftKey(uid?: string | null): string {
  const clean = (uid ?? activeAffectionAccountUid ?? '').trim();
  const scope = clean && clean !== 'guest-local' ? clean : 'guest';
  return `${DAILY_SURPRISE_GIFT_STORAGE_KEY}_${scope}`;
}

const AFFECTION_TIERS: Array<{
  level: 1 | 2 | 3 | 4 | 5;
  minExp: number;
  nextExp: number | null;
}> = [
  { level: 1, minExp: 0, nextExp: 20 },
  { level: 2, minExp: 20, nextExp: 60 },
  { level: 3, minExp: 60, nextExp: 120 },
  { level: 4, minExp: 120, nextExp: 200 },
  { level: 5, minExp: 200, nextExp: null },
];

/**
 * 根據累積好感經驗值計算當前好感度等級、稱號與進度條百分比
 */
export function getAffectionInfo(rawExp?: number): AffectionLevelInfo {
  const totalExp = Math.max(0, Math.floor(Number(rawExp) || 0));
  const lang = getCurrentLanguage();

  for (let i = AFFECTION_TIERS.length - 1; i >= 0; i--) {
    const tier = AFFECTION_TIERS[i];
    if (totalExp >= tier.minExp) {
      const localTitle = getLocalizedAffectionTitle(tier.level, lang);
      if (tier.nextExp === null) {
        return {
          level: 5,
          title: localTitle,
          fullLabel: `Lv.5 ${localTitle}`,
          totalExp,
          currentTierExp: 80,
          nextTierNeed: 80,
          progressPercent: 100,
          isMax: true,
        };
      }
      const nextTierNeed = tier.nextExp - tier.minExp;
      const currentTierExp = Math.max(0, totalExp - tier.minExp);
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.round((currentTierExp / nextTierNeed) * 100))
      );
      return {
        level: tier.level,
        title: localTitle,
        fullLabel: `Lv.${tier.level} ${localTitle}`,
        totalExp,
        currentTierExp,
        nextTierNeed,
        progressPercent,
        isMax: false,
      };
    }
  }

  const lv1Title = getLocalizedAffectionTitle(1, lang);
  return {
    level: 1,
    title: lv1Title,
    fullLabel: `Lv.1 ${lv1Title}`,
    totalExp: 0,
    currentTierExp: 0,
    nextTierNeed: 20,
    progressPercent: 0,
    isMax: false,
  };
}

/**
 * 讀取今日已觸發「撫摸／散步驚喜送禮」次數（依帳號隔離，跨日自動歸零）
 */
export function getDailySurpriseGiftCount(uid?: string | null): number {
  const today = getLocalDateKey();
  try {
    const raw = localStorage.getItem(getScopedSurpriseGiftKey(uid));
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date !== today) return 0;
    return Math.max(0, Math.min(MAX_DAILY_SURPRISE_GIFTS, Math.floor(Number(parsed.count) || 0)));
  } catch {
    return 0;
  }
}

export function syncDailySurpriseGiftCountFromServer(
  serverCount: number,
  uid?: string | null
): void {
  const today = getLocalDateKey();
  const clamped = Math.max(
    0,
    Math.min(MAX_DAILY_SURPRISE_GIFTS, Math.floor(Number(serverCount) || 0))
  );
  safeLocalStorageSetItem(
    getScopedSurpriseGiftKey(uid),
    JSON.stringify({ date: today, count: clamped })
  );
}

/**
 * 遞增並儲存今日已觸發「撫摸／散步驚喜送禮」次數
 */
export function incrementDailySurpriseGiftCount(uid?: string | null): number {
  const today = getLocalDateKey();
  const current = getDailySurpriseGiftCount(uid);
  const next = Math.min(MAX_DAILY_SURPRISE_GIFTS, current + 1);
  safeLocalStorageSetItem(
    getScopedSurpriseGiftKey(uid),
    JSON.stringify({ date: today, count: next })
  );
  return next;
}

/**
 * 依據好感度等級解鎖更親密的日常撫摸／撒嬌互動台詞
 */
export function getUnlockedAffectionLines(
  level: number,
  charName: string,
  userTitle: string
): string[] {
  const lang = getCurrentLanguage();
  if (lang !== 'zh-TW') {
    return getLocalizedUnlockedAffectionLines(level, charName, userTitle, lang);
  }
  const safeName = (charName || '夥伴').trim();
  const rawTitle = (userTitle ?? '').trim();
  const safeTitle = rawTitle || '你';

  const lines: string[] = [
    `嘿嘿～被${safeTitle}摸頭好開心喔💕`,
    `${safeTitle}的手暖暖的，再多摸摸我嘛～✨`,
  ];

  if (level >= 2) {
    lines.push(
      `跟${safeTitle}越來越有默契了呢！今天也要一起加油喔❤️`,
      `只要看到${safeTitle}打開桌面，${safeName}心情就會瞬間變超好✨`
    );
  }
  if (level >= 3) {
    lines.push(
      `唔…已經開始習慣${safeTitle}每天摸摸我的溫度了，不准漏掉喔💕`,
      `在${safeTitle}身邊總是特別安心，再摸一下下嘛～❤️`,
      `${safeTitle}不在的時候，${safeName}都有乖乖守在桌面上等你回來喔✨`
    );
  }
  if (level >= 4) {
    lines.push(
      `最喜歡${safeTitle}了！就算只是靜靜待在一起，心裡也甜甜的💖`,
      `被${safeTitle}這樣溫柔地摸頭，感覺整顆心都要融化了啦～❤️`,
      `${safeTitle}是${safeName}最重要的人喔，今天也要一直陪著我💕`
    );
  }
  if (level >= 5) {
    lines.push(
      `不管過了多久，${safeName}永遠都是${safeTitle}專屬的靈魂伴侶喔💖✨`,
      `只要有${safeTitle}的摸摸充電，${safeName}就是全世界最幸福的桌寵了❤️`,
      rawTitle
        ? `嘿嘿～我們的心意早就100%相通了吧，最愛你了，${rawTitle}💕`
        : `嘿嘿～我們的心意早就100%相通了吧，最愛你了💕`
    );
  }

  return lines;
}

/**
 * 抽取「🎁 驚喜送禮」專屬台詞（區分「定時散步撿寶」與「撫摸隨機送禮」）
 */
export function pickSurpriseGiftDialogueLine(
  charName: string,
  userTitle: string,
  isFromWalkingBox: boolean
): string {
  const lang = getCurrentLanguage();
  if (lang !== 'zh-TW') {
    return getLocalizedSurpriseGiftLine(charName, userTitle, isFromWalkingBox, lang);
  }
  const safeName = (charName || '夥伴').trim();
  const rawTitle = (userTitle ?? '').trim();
  const safeTitle = rawTitle || '你';

  if (isFromWalkingBox) {
    const walkingLines = [
      `嘿嘿，這是我剛剛散步時偷偷藏起來的小魚乾，送給你喔！🎁✨`,
      `${rawTitle ? `${rawTitle}快看！` : '快看！'}我在桌面散步時撿到閃亮亮的小魚乾禮物盒，全部送給你！🎁💕`,
      `剛剛散步發現的好東西，第一時間就想拿來送給${safeTitle}喔！🎁✨`,
      `登登！${safeName}的散步尋寶大成功～這份驚喜小魚乾送給最喜歡的${safeTitle}！🎁❤️`,
    ];
    return pickNonRepeatingLine(walkingLines, 'surprise_gift_walking');
  }

  const pettingLines = [
    `摸得我好舒服喔～這個給你當謝禮！🎁✨`,
    `嘿嘿，這是我剛剛散步時偷偷藏起來的小魚乾，送給你喔！🎁✨`,
    `被${safeTitle}摸得太開心了，偷偷藏的小魚乾分給你喔！🎁💕`,
    `喜歡${safeTitle}溫柔的摸摸！這是${safeName}準備的小驚喜，快收下吧🎁❤️`,
  ];
  return pickNonRepeatingLine(pettingLines, 'surprise_gift_petting');
}

/**
 * 好感度升級里程碑專屬慶祝台詞
 */
export function getAffectionLevelUpDialogueLine(
  newLevel: 1 | 2 | 3 | 4 | 5,
  title: string,
  charName: string,
  userTitle: string
): string {
  const lang = getCurrentLanguage();
  if (lang !== 'zh-TW') {
    return getLocalizedAffectionLevelUpLine(newLevel, title, charName, userTitle, lang);
  }
  const safeName = (charName || '夥伴').trim();
  const safeTitle = (userTitle ?? '').trim() || '你';

  if (newLevel === 2) {
    return `太棒了！我跟${safeTitle}的好感度升到【Lv.2 ${title}】囉！這份 +10 🐟 升級禮包送給你✨`;
  }
  if (newLevel === 3) {
    return `臉紅紅…跟${safeTitle}的好感度達到【Lv.3 ${title}】了💕 送你 +10 🐟，以後也要天天摸我喔！`;
  }
  if (newLevel === 4) {
    return `心跳好快…我們已經是【Lv.4 ${title}】了💖 獻上 +10 🐟 小魚乾，${safeName}最喜歡${safeTitle}了！`;
  }
  if (newLevel === 5) {
    return `🎉 滿級達成！我跟${safeTitle}成為【Lv.5 ${title}】了💖✨ 送上 +10 🐟，永遠陪在你身邊！`;
  }
  return `好感度提升到 Lv.${newLevel} ${title} 囉！送給${safeTitle} +10 🐟 小魚乾✨`;
}
