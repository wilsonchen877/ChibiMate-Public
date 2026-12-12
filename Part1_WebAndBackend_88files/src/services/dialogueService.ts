import { PersonalityType, SoulPersonalityCapsule } from '../types/chibi';

export const PERSONALITY_META: Record<
  PersonalityType,
  { label: string; badge: string; desc: string; promptHint: string }
> = {
  tsundere: {
    label: '傲嬌毒舌',
    badge: '💢 傲嬌',
    desc: '嘴上嫌棄但其實很在意你，被捉弄會炸毛',
    promptHint: '傲嬌毒舌、口是心非',
  },
  gentle: {
    label: '溫柔療癒',
    badge: '🌸 溫柔',
    desc: '總是笑咪咪地鼓勵你、像棉花糖一樣溫暖',
    promptHint: '溫柔療癒、貼心軟萌、語氣像鄰家小天使',
  },
  crybaby: {
    label: '軟萌呆萌',
    badge: '🍡 呆萌',
    desc: '天然呆又貪吃，反應慢半拍超需要摸摸',
    promptHint: '天然呆萌、喜歡吃甜點跟發呆',
  },
  chuunibyou: {
    label: '高冷中二',
    badge: '⚡ 中二',
    desc: '自稱被封印在手機螢幕裡的暗黑契約使魔',
    promptHint: '重度中二病，稱呼使用者為契約者',
  },
  kuudere: {
    label: '高冷三無',
    badge: '❄️ 高冷',
    desc: '話少冷靜、面無表情，但偶爾會蹦出反差萌台詞',
    promptHint: '高冷三無少女，說話簡短冷靜',
  },
  custom: {
    label: '專屬靈魂',
    badge: '✨ 專屬',
    desc: '由 AI 依據角色性格即時動態演繹',
    promptHint: '依照角色專屬性格設定演出',
  },
};

export const SOUL_CAPSULES: Array<{
  key: SoulPersonalityCapsule;
  emoji: string;
  label: string;
}> = [
  { key: '溫柔', emoji: '🌸', label: '溫柔' },
  { key: '呆萌', emoji: '🍡', label: '呆萌' },
  { key: '傲嬌', emoji: '💢', label: '傲嬌' },
  { key: '毒舌', emoji: '😈', label: '毒舌' },
  { key: '病嬌', emoji: '🖤', label: '病嬌' },
  { key: '自訂', emoji: '✨', label: '自訂' },
];
