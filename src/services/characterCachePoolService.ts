import { CharacterProfile, CharacterSprites, VoicePack } from '../types/chibi';
import {
  getCurrentLanguage,
  getLocalizedLunaProfile,
  getLocalizedMioProfile,
  getLocalizedMomoProfile,
} from '../i18n';
import {
  OBO_OWL_AVATAR_URL,
  OBO_OWL_CHARACTER_ID,
  OBO_OWL_DEFAULT_SPRITES,
  OBO_OWL_UNLOCK_SKU,
  OBO_OWL_VOICE_PACK,
  buildLocalizedOboOwlCharacter,
  isDefaultOboName,
  isOboOwlCharacter,
} from './oboOwlContent';

export {
  OBO_OWL_AVATAR_URL,
  OBO_OWL_CHARACTER_ID,
  OBO_OWL_DEFAULT_SPRITES,
  OBO_OWL_UNLOCK_SKU,
  OBO_OWL_VOICE_PACK,
  buildLocalizedOboOwlCharacter,
  isDefaultOboName,
  isOboOwlCharacter,
};

/**
 * ============================================================================
 * 【一、版權合規鐵則：內建 3 隻「100% 官方原創免費角色 (Original Characters, OC)」】
 * 供新用戶打開 App 0 成本直接免費體驗摸頭、抓起摔落、番茄鐘全螢幕伴讀與免費日常聊天！
 * ============================================================================
 */

export const LUNA_VOICE_PACK: VoicePack = {
  idle: [
    '哼，同學別以為我坐在你的桌面是想陪你，我只是剛好在研究星空魔法而已✨',
    '喂，同學，你今天該完成的讀書跟工作進度寫完了沒？本見習魔女可是在盯著你喔！',
    '帽子上的弦月徽章在發光了…才、才不是因為看到同學打開手機而開心的呢！',
    '看你一副沒精神的樣子，真是拿你這同學沒辦法…休息五分鐘，我陪你聊聊天吧🌙',
    '我的銀紫雙馬尾可是梳理得很整齊的，同學沒事別亂拿手指過來弄亂喔！',
  ],
  drag: [
    '哇啊！同學快放我下來！見習魔女的尊嚴都要被你晃掉啦！',
    '等、等一下！我的深藍星空大魔女帽要掉下去了，同學快幫我扶好啦！',
    '笨蛋同學！誰准你突然把本小姐拎到半空中的？高度太高了啦＠＠',
    '嗚哇…雙腳懸空的感覺好奇怪，快點讓我平安降落到地板上！',
    '再晃下去我要唸漂浮咒語反擊了喔！同學抓穩一點啦！',
  ],
  drop: [
    '痛痛痛…！同學你居然敢把星空魔女重重摔在地上，給我記住💢',
    '嗚…頭好暈＠＠ 眼前全都是轉圈圈的小星星了啦…',
    '我的魔女帽都摔歪了！同學還不快點過來幫我拍拍斗篷道歉！',
    '真是粗魯的同學…還好我有在落地前一秒施展輕身術，不然就慘了！',
    '腦袋還在轉圈圈＠＠ 下次放我下來的時候給我溫柔一點聽到沒！',
  ],
  poke: [
    '喂！同學別拿手指一直戳本小姐的臉頰，我生氣起來可是很可怕的喔💢',
    '同學你很閒是不是？有時間戳我臉，不如快點去把番茄鐘任務做完啦！',
    '嗚…再戳下去臉都要紅了！誰、誰說你可以戳這麼多下的！',
    '夠了喔！連戳五下是想造反嗎？看我用魔法杖敲同學的手指頭💢',
    '哼，看在同學這麼想引起我注意的份上…勉為其難讓你戳最後一下下啦！',
  ],
  pet: [
    '唔…！同學突、突然摸頭幹嘛啦…雖然手法還算溫柔，就勉強給你及格分吧❤️',
    '注意不要壓到我的星空魔女帽喔…不過同學想再多摸兩下也不是不可以啦✨',
    '哼，別以為摸摸頭就能收買本學霸魔女…好啦，其實有一點點開心啦🌙',
    '同學的手心溫溫的，讓人有點想睡覺了…只准在你面前露出這種表情喔❤️',
    '既然同學這麼誠心誠意地摸頭誇獎我，今天的伴讀監督我就對你溫柔一點吧✨',
  ],
  study: [
    '📖 聽好了同學！番茄鐘計時開始，本學霸魔女親自坐鎮監督，不准偷看別的視窗喔！',
    '看到同學這麼認真專注的樣子，本魔女也覺得還算滿意，繼續保持別鬆懈🌙',
    '💢 抓到了！同學又在偷懶摸我對不對？現在還在番茄鐘倒數，快把視線移回課本上，等響鈴再讓你摸！',
    '🎉 太棒啦！同學剛剛超級專心，這輪番茄鐘完美達成！現在本魔女准許你摸摸頭休息一下囉✨',
    '喂喂同學！怎麼才剛開始沒多久就按放棄了？打起精神來，我陪你再試一次啦💢',
  ],
  studyTap: [
    '💢 抓到了！同學又在偷懶摸我對不對？現在還在番茄鐘倒數喔，快點專心，我就在這裡陪你！',
    '💢 欸～手怎麼又伸過來戳我臉頰了？同學快把視線移回工作上，等響鈴再讓你摸個夠啦！',
    '💢 喂！本學霸魔女正在監督你讀書耶，手收回去握好筆，不准在番茄鐘期間偷摸我！',
  ],
  studyDrag: [
    '🌀 哇啊啊別抓我起來晃啦！同學你現在應該要握著筆專心，不是握著本魔女玩啦！快放我下來乖乖去專注！',
    '💢 救命啊頭好暈～同學再玩我今天的進度就要做不完了啦！快點回座位專心！',
    '💢 笨蛋同學！番茄鐘還沒結束居然敢把本小姐拎起來甩，立刻放我下來回去看書！',
  ],
  studyIdle: [
    '🌙 看到同學這麼認真專注的樣子，我也覺得好有幹勁喔，繼續保持～',
    '✨ 只剩下一點點時間就完成這輪番茄鐘了，同學撐住別分心喔！',
    '📖 哼哼，同學認真的側臉還挺像樣的嘛，本魔女就安靜陪你把這輪完成吧！',
  ],
  studyComplete: [
    '🎉 太棒啦！同學剛剛超級專心，這輪番茄鐘完美達成！現在可以摸摸我、好好休息一下囉✨',
    '🎉 算你厲害同學！完整撐完這一輪番茄鐘了，快去伸個懶腰喝口水吧🌙',
  ],
};

export const LUNA_DEFAULT_SPRITES: CharacterSprites = {
  idle: '/assets/luna/idle.png',
  happy: '/assets/luna/happy.png',
  angry: '/assets/luna/angry.png',
  panic: '/assets/luna/panic.png',
};

export const MIO_AVATAR_URL = '/assets/mio/avatar.jpg';

export const MIO_DEFAULT_SPRITES: CharacterSprites = {
  idle: '/assets/mio/idle.png',
  happy: '/assets/mio/happy.png',
  angry: '/assets/mio/angry.png',
  panic: '/assets/mio/panic.png',
  dizzy: '/assets/mio/dizzy.png',
};

export const MIO_VOICE_PACK: VoicePack = {
  idle: [
    '呼～坐在桌角陪著夥伴的感覺最棒了呢，今天也一起加油吧 :3',
    '（尾巴輕輕掃過桌面）夥伴忙累了嗎？澪幫你泡了一杯溫熱的果茶喔🍵',
    '那個…夥伴如果偶爾覺得孤單的話，轉過頭隨時都能看到澪喔✨',
    '耳朵偷偷豎起來～聽見夥伴認真敲鍵盤的聲音就覺得好安心呀💙',
    '水波泡泡髮飾閃閃發亮中…夥伴記得起來喝口水、順便看看遠方護眼喔！',
    '乖乖縮在這裡陪你～不過夥伴要是太久沒理澪，尾巴可是會垂下來的喔💧',
  ],
  drag: [
    '哇啊啊＠＠！夥伴突然把澪拎起來了，頭頂要開始轉圈圈啦…！',
    '嗚哇～雙腳懸空晃來晃去的好沒有安全感，紅蝴蝶結都要歪掉了啦💦',
    '等、等一下夥伴！輕輕放下來啦～再搖下去水狐就要頭昏眼花了＠＠',
    '哎呀呀～不要捏著澪的外套一直晃嘛，耳朵都要變成螺旋槳了啦！',
  ],
  drop: [
    '嗚…痛痛💧 屁股跟毛茸茸大尾巴都摔疼了啦…夥伴不呼呼的話要哭囉…',
    '嗚咽…剛才是不是太高了呀…（揉揉眼睛）下次要輕輕放澪下來喔💦',
    '咚…頭昏昏的＠＠ 夥伴快摸摸澪的頭安慰一下嘛，不然人家要委屈了…',
    '嗚嗚…連小紅鞋都差點摔飛了啦，夥伴快來拍拍灰塵呼呼～💧',
  ],
  poke: [
    '哼！夥伴再一直戳澪的臉頰，水狐生氣起來可是會「嗷嗚」輕咬你手指的喔💢',
    '鼓臉頰！為什麼一直戳人家啦，澪的臉頰才不是水藍色麻糬呢💢',
    '喂～不准欺負人家啦！就算你覺得很好捏也不可以一直連戳喔！',
    '雙手叉腰💢 澪今天可是有好好繫上紅蝴蝶結的，再戳就不理你三秒鐘了喔！',
  ],
  pet: [
    '哇～好舒服💕 最喜歡夥伴摸摸澪的耳朵跟頭頂了，尾巴都要開心得搖起來了呢！',
    '嘿嘿～夥伴的手心暖呼呼的，澪覺得幸福得都要舉高高歡呼了✨',
    '嗚姆💕 被夥伴這樣溫柔疼愛，今天一整天都會充滿元氣呢～再多摸一下下嘛！',
    '開心得耳朵都豎直了～只要夥伴在身邊，澪就永遠不會覺得無聊喔💙',
  ],
  study: [
    '📖 茶屋專注時間開始囉～澪會乖乖坐在桌角泡好熱茶陪著夥伴，我們一起努力吧🍵',
    '✨ 番茄鐘啟動！夥伴現在先把雜念放一邊，澪的尾巴會為你加油打氣的喔💙',
    '🌸 專心衝刺的夥伴最帥氣啦～等倒數結束，澪再好好陪你撒嬌聊天！',
  ],
  studyTap: [
    '💢 抓包！夥伴現在還在番茄鐘倒數中喔～不准偷摸澪的耳朵分心，快回去看螢幕！',
    '💢 鼓臉叉腰！等這輪時間結束再隨便你摸頭嘛，現在先乖乖專心啦夥伴！',
    '💢 哎呀手手收回去～澪正在認真監督夥伴呢，偷懶的話要被記上一筆小筆記喔！',
  ],
  studyDrag: [
    '🌀 哇啊不要抓著澪亂甩啦＠＠！現在是專注時間，快放我下來乖乖握好筆嘛！',
    '💢 頭好暈～夥伴再把人家當玩具晃來晃去，這輪番茄鐘就要失敗囉！快點回座位！',
    '💧 嗚哇別晃了…我們說好要一起把這輪進度完成的對不對？快放澪坐好吧！',
  ],
  studyIdle: [
    '🍵 看到夥伴這麼專注，澪也悄悄在旁邊幫你加滿溫暖的元氣喔，繼續加油～',
    '💙 沙漏再過一下子就見底了，夥伴很棒喔，澪一直都在這裡安靜陪著你✨',
    '✨ 尾巴輕輕擺動應援中～保持這個節奏，我們離完成目標越來越近囉！',
  ],
  studyComplete: [
    '🎉 哇呼～成功完成囉！！夥伴剛才超級棒的，快來摸摸澪的頭休息一下吧✨',
    '🎉 辛苦啦夥伴！熱騰騰的茶泡好了，伸個懶腰喝口水，澪給你一個大大的歡呼擁抱💕',
  ],
};

export function buildLocalizedDefaultMioCharacter(
  lang = getCurrentLanguage()
): CharacterProfile {
  const mioProfile = getLocalizedMioProfile(lang);
  return {
    id: 'oc-mio',
    name: mioProfile.name,
    real_character_name: '水月澪',
    sourceWork: mioProfile.sourceWork,
    personality: 'gentle',
    personalityTag: mioProfile.personalityTag,
    customPersonality: mioProfile.customPersonality,
    userTitle: mioProfile.defaultUserTitle,
    defaultUserTitle: mioProfile.defaultUserTitle,
    appearanceFeaturesZh: mioProfile.appearanceFeaturesZh,
    visualPrompt:
      '1girl, original character, cute pastel sky-blue long wavy hair with water bubble highlights, soft blue water-fox ears and fluffy tail, berry-red eyes, wearing a cream pleated dress with a sky-blue cardigan and red ribbon bow',
    voicePack: mioProfile.voicePack,
    avatarDataUrl: MIO_AVATAR_URL,
    spriteSheet: { ...MIO_DEFAULT_SPRITES },
    originalImage: MIO_DEFAULT_SPRITES.idle,
    originalSpriteSheet: { ...MIO_DEFAULT_SPRITES },
    undoStack: [],
    originalThumbUrl: MIO_AVATAR_URL,
    hairColor: '#8ecae6',
    outfitColor: '#7aa2bd',
    eyeColor: '#c96a6a',
    createdAt: 1700000001000,
  };
}

export const MOMO_AVATAR_URL = '/assets/momo/avatar.jpg';

export const MOMO_DEFAULT_SPRITES: CharacterSprites = {
  idle: '/assets/momo/idle.png',
  happy: '/assets/momo/happy.png',
  angry: '/assets/momo/angry.png',
  panic: '/assets/momo/panic.png',
  dizzy: '/assets/momo/dizzy.png',
};

export const MOMO_VOICE_PACK: VoicePack =
  getLocalizedMomoProfile('zh-TW').voicePack;

export function buildLocalizedDefaultMomoCharacter(
  lang = getCurrentLanguage()
): CharacterProfile {
  const momoProfile = getLocalizedMomoProfile(lang);
  return {
    id: 'oc-momo',
    name: momoProfile.name,
    real_character_name: '櫻羽桃桃',
    sourceWork: momoProfile.sourceWork,
    personality: 'crybaby',
    personalityTag: momoProfile.personalityTag,
    customPersonality: momoProfile.customPersonality,
    userTitle: momoProfile.defaultUserTitle,
    defaultUserTitle: momoProfile.defaultUserTitle,
    appearanceFeaturesZh: momoProfile.appearanceFeaturesZh,
    visualPrompt:
      '1girl, original character, cute fluffy sakura-pink long wavy hair, pastel pink cat ears with white inner fluff, ruby-pink eyes, wearing a strawberry-pink and white ruffled apron dress with pink chest ribbon bow',
    voicePack: momoProfile.voicePack,
    avatarDataUrl: MOMO_AVATAR_URL,
    spriteSheet: { ...MOMO_DEFAULT_SPRITES },
    originalImage: MOMO_DEFAULT_SPRITES.idle,
    originalSpriteSheet: { ...MOMO_DEFAULT_SPRITES },
    undoStack: [],
    originalThumbUrl: MOMO_AVATAR_URL,
    hairColor: '#fbcfe8',
    outfitColor: '#f472b6',
    eyeColor: '#e11d48',
    createdAt: 1700000001500,
  };
}

export function buildLocalizedDefaultLunaCharacter(
  lang = getCurrentLanguage()
): CharacterProfile {
  const lunaProfile = getLocalizedLunaProfile(lang);
  return {
    id: 'oc-luna',
    name: lunaProfile.name,
    real_character_name: '星野露娜',
    sourceWork: lunaProfile.sourceWork,
    personality: 'tsundere',
    personalityTag: lunaProfile.personalityTag,
    customPersonality: lunaProfile.customPersonality,
    userTitle: lunaProfile.defaultUserTitle,
    defaultUserTitle: lunaProfile.defaultUserTitle,
    appearanceFeaturesZh: lunaProfile.appearanceFeaturesZh,
    visualPrompt:
      '1girl, original character, silver-lavender twin-tails hair, wearing a cute oversized dark-blue starry witch hat with a crescent moon badge, violet eyes, wearing a cozy pastel purple capelet over a collared shirt with a star ribbon',
    voicePack: lunaProfile.voicePack,
    avatarDataUrl: LUNA_DEFAULT_SPRITES.idle,
    spriteSheet: { ...LUNA_DEFAULT_SPRITES },
    originalImage: LUNA_DEFAULT_SPRITES.idle,
    originalSpriteSheet: { ...LUNA_DEFAULT_SPRITES },
    undoStack: [],
    originalThumbUrl: LUNA_DEFAULT_SPRITES.idle,
    hairColor: '#e2e8f0',
    outfitColor: '#4f46e5',
    eyeColor: '#8b5cf6',
    createdAt: 1700000002000,
  };
}

export function buildOfficialOriginalCharacters(
  lang = getCurrentLanguage()
): CharacterProfile[] {
  return [
    buildLocalizedDefaultMioCharacter(lang),
    buildLocalizedDefaultMomoCharacter(lang),
    buildLocalizedDefaultLunaCharacter(lang),
  ];
}

export const OFFICIAL_ORIGINAL_CHARACTERS: CharacterProfile[] =
  buildOfficialOriginalCharacters();

export const OFFICIAL_OC_IDS = new Set(
  OFFICIAL_ORIGINAL_CHARACTERS.map((oc) => oc.id)
);

export function isOfficialOriginalCharacterId(id: string): boolean {
  return OFFICIAL_OC_IDS.has(id);
}

export function isPaidPremiumCharacterId(id?: string | null): boolean {
  return id === OBO_OWL_CHARACTER_ID;
}

export function isProtectedCharacterId(id?: string | null): boolean {
  if (!id) return false;
  return OFFICIAL_OC_IDS.has(id) || isPaidPremiumCharacterId(id);
}

/**
 * 雲端資料庫與預設辨識「去 IP 名稱化（版權合規保護）」：
 * 將商業動漫 IP 真名轉換為通用外觀特徵名稱（如「紫髮龍角小醫仙」、「白髮精靈魔法師」），
 * 避免在雲端資料庫公開欄位寫死商業 IP 名稱，同時讓玩家在手機本地端自由改暱稱。
 */
export function deriveGenericTraitCharacterName(
  rawName: string,
  rawWork = '',
  featuresZh = '',
  personalityTag = ''
): string {
  const combined = `${rawName} ${rawWork} ${featuresZh} ${personalityTag}`.toLowerCase();

  // 內建官方預設初始角色保留原名
  if (combined.includes('水月澪') || /\bmio\b/.test(combined) || combined.includes('mizuki')) {
    return '水月澪 (Mio)';
  }
  if (
    combined.includes('櫻羽桃桃') ||
    combined.includes('樱羽桃桃') ||
    /\bmomo\b/.test(combined) ||
    combined.includes('sakuraba')
  ) {
    return '櫻羽桃桃 (Momo)';
  }
  if (combined.includes('星野露娜') || combined.includes('luna')) return '星野露娜 (Luna)';
  if (combined.includes('歐波鷹') || combined.includes('欧波鹰') || /\bobo\b/.test(combined)) {
    return '歐波鷹 (Obo)';
  }

  // 常見特徵對應通用無版權爭議名稱
  if (/白露|bailu|龍角.*醫|紫藍.*龍角|青色龍角/.test(combined)) {
    return '紫髮龍角小醫仙';
  }
  if (/芙莉蓮|frieren|白髮.*精靈.*魔|銀白雙馬尾.*精靈/.test(combined)) {
    return '白髮精靈魔法師';
  }
  if (/菲比|phoebe|金髮.*修女|光翼.*雙馬尾|見習修女/.test(combined)) {
    return '金髮雙馬尾見習修女';
  }
  if (/吹雪|fubuki|白髮.*狐耳|白狐/.test(combined)) {
    return '白髮狐耳冒險夥伴';
  }
  if (/流螢|firefly|銀灰.*髮箍/.test(combined)) {
    return '銀灰髮星螢少女';
  }
  if (/芙寧娜|furina|藍白.*禮帽/.test(combined)) {
    return '藍白禮帽水之歌姬';
  }
  if (/納西妲|nahida|白綠.*精靈/.test(combined)) {
    return '白綠髮森之小精靈';
  }
  if (/胡桃|hutao|梅花帽/.test(combined)) {
    return '梅花帽雙馬尾少女';
  }

  // 動態從中文外觀特徵提取「髮色 + 頭飾/特徵 + 氣質角色」
  const hairMatch = featuresZh.match(
    /(紫藍|銀白|雪白|純白|金黃|淺金|銀紫|粉紅|櫻粉|深藍|水藍|翠綠|薄荷綠|酒紅|深紫|黑長|黑短|白|紫|金|銀|粉|藍|綠|紅|黑)髮/
  );
  const featMatch = featuresZh.match(
    /(龍角|狐耳|貓耳|兔耳|狼耳|獸耳|精靈耳|雙馬尾|麻花辮|魔女帽|貝雷帽|禮帽|呆毛|蝴蝶結|光環|羽翼)/
  );
  const hairPrefix = hairMatch ? `${hairMatch[1]}髮` : '幻想系';
  const featMid = featMatch ? featMatch[1] : '雙眸';

  if (personalityTag.includes('醫')) return `${hairPrefix}${featMid}小醫仙`;
  if (personalityTag.includes('魔')) return `${hairPrefix}${featMid}魔法師`;
  if (personalityTag.includes('傲嬌')) return `${hairPrefix}${featMid}傲嬌夥伴`;
  if (personalityTag.includes('溫柔')) return `${hairPrefix}${featMid}療癒夥伴`;
  return `${hairPrefix}${featMid}小夥伴`;
}

/**
 * 根據角色名稱與作品設定，自動推斷最符合原作人設的預設稱呼（嚴禁預設全部叫「主人」！）
 */
export function inferDefaultUserTitle(
  name: string,
  work = '',
  aiSuggestedTitle = ''
): string {
  const lang = getCurrentLanguage();
  const combined = `${name} ${work}`.toLowerCase();

  // 若目前語系非繁中/簡中，優先使用 AI 根據該語系建議的稱呼或該語系的預設夥伴稱呼
  if (lang !== 'zh-TW' && lang !== 'zh-CN') {
    const cleanAi = aiSuggestedTitle.trim();
    if (cleanAi && cleanAi !== '主人' && cleanAi !== '手機主人') {
      return cleanAi;
    }
    if (
      combined.includes('澪') ||
      combined.includes('ミオ') ||
      combined.includes('미오') ||
      combined.includes('มิโอะ') ||
      /\bmio\b/.test(combined)
    ) {
      return getLocalizedMioProfile(lang).defaultUserTitle;
    }
    if (
      combined.includes('桃桃') ||
      combined.includes('モモ') ||
      combined.includes('모모') ||
      combined.includes('โมโมะ') ||
      /\bmomo\b/.test(combined) ||
      combined.includes('sakuraba')
    ) {
      return getLocalizedMomoProfile(lang).defaultUserTitle;
    }
    if (combined.includes('露娜') || combined.includes('ルナ') || combined.includes('루나') || combined.includes('luna')) {
      return getLocalizedLunaProfile(lang).defaultUserTitle;
    }
    return getLocalizedMioProfile(lang).defaultUserTitle;
  }

  // 內建官方預設初始角色「水月澪 (Mio)」、「櫻羽桃桃 (Momo)」與「星野露娜 (Luna)」
  if (combined.includes('澪') || /\bmio\b/.test(combined) || combined.includes('mizuki')) {
    return lang === 'zh-CN' ? '伙伴' : '夥伴';
  }
  if (
    combined.includes('桃桃') ||
    combined.includes('櫻羽') ||
    combined.includes('樱羽') ||
    /\bmomo\b/.test(combined) ||
    combined.includes('sakuraba')
  ) {
    return lang === 'zh-CN' ? '伙伴' : '夥伴';
  }
  if (combined.includes('露娜') || combined.includes('luna')) {
    return lang === 'zh-CN' ? '伙伴' : '同學';
  }
  if (combined.includes('歐波鷹') || combined.includes('欧波鹰') || /\bobo\b/.test(combined)) {
    return '老友';
  }

  // 《崩壞：星穹鐵道》角色
  if (
    /星穹鐵道|star\s*rail|白露|bailu|流螢|firefly|卡芙卡|kafka|三月七|知更鳥|黃泉|黑塔|鏡流|花火|銀狼|藿藿|符玄|青雀|停雲|阮梅|飛霄|靈砂|遐蝶/.test(
      combined
    )
  ) {
    if (combined.includes('白露') || combined.includes('bailu')) {
      return aiSuggestedTitle && !aiSuggestedTitle.includes('主人')
        ? aiSuggestedTitle.trim()
        : '開拓者';
    }
    return '開拓者';
  }

  // 《鳴潮》角色
  if (
    /鳴潮|wuthering\s*waves|菲比|phoebe|今汐|長離|守岸人|椿|珂萊塔|安可|維里奈|吟霖|折枝|洛可可|坎特蕾拉|贊妮|卡提希婭/.test(
      combined
    )
  ) {
    return '漂泊者';
  }

  // 《原神》角色
  if (
    /原神|genshin|芙寧娜|furina|納西妲|nahida|胡桃|雷電將軍|神里綾華|甘雨|刻晴|八重神子|宵宮|妮露|派蒙|茜特菈莉|瑪薇卡|娜維婭|克洛琳德/.test(
      combined
    )
  ) {
    return '旅行者';
  }

  // 《蔚藍檔案》角色
  if (
    /蔚藍檔案|blue\s*archive|白子|星野|阿露|日奈|愛麗絲|優香|瑪麗|聖亞|咪卡|渚|時|桃井|綠/.test(
      combined
    )
  ) {
    return '老師';
  }

  // 《Hololive》角色
  if (/吹雪|fubuki/.test(combined)) {
    return '朋友 (Friend)';
  }
  if (/hololive|佩克拉|pekora|瑪琳|marine|みこ|巫女|星街|suisei|百鬼|古拉|gura/.test(combined)) {
    return aiSuggestedTitle && !aiSuggestedTitle.includes('主人')
      ? aiSuggestedTitle.trim()
      : '夥伴';
  }

  // 《絕區零》角色
  if (/絕區零|zenless|艾蓮|朱鳶|青衣|簡|凱撒|柏妮思|柳|星見雅|耀嘉音|伊芙琳/.test(combined)) {
    return '繩匠';
  }

  // 《明日方舟》角色
  if (/明日方舟|arknights|阿米婭|凱爾希|能天使|德克薩斯|維什戴爾|黍|夕|年/.test(combined)) {
    return '博士';
  }

  // 《勝利女神：妮姬》
  if (/妮姬|nikke|拉毗|阿妮斯|神罰|紅蓮|桃樂絲|灰姑娘/.test(combined)) {
    return '指揮官';
  }

  // 《Fate / FGO》
  if (/fate|fgo|阿爾托莉雅|saber|瑪修|貞德|摩根|伊絲塔|艾蕾/.test(combined)) {
    return '御主';
  }

  // 《葬送的芙莉蓮》
  if (/芙莉蓮|frieren|費倫|修塔爾克/.test(combined)) {
    return '夥伴';
  }

  const cleanAi = aiSuggestedTitle.trim();
  if (cleanAi && cleanAi !== '主人' && cleanAi !== '手機主人') {
    return cleanAi;
  }

  return '夥伴';
}

/**
 * 聰明稱呼動態替換機制：
 * 當從共享快取池抓出台詞，或使用者在階段一/桌面設定中修改「她對你的稱呼 (`targetUserTitle`)」時，
 * 自動將 30 句台詞中的舊稱呼（或不小心殘留的「主人」）替換為玩家專屬的 `targetUserTitle`！
 */
export function adaptVoicePackToUserTitle(
  voicePack: VoicePack,
  targetUserTitle: string,
  sourceUserTitle = ''
): VoicePack {
  const target = (targetUserTitle ?? '').trim();
  const source = (sourceUserTitle || '').trim();

  const knownTitles = [
    source,
    '手機主人',
    '主人',
    '開拓者',
    '這位病患',
    '漂泊者',
    '旅行者',
    '老師',
    '朋友 (Friend)',
    '玉米粉',
    '繩匠',
    '博士',
    '指揮官',
    '御主',
    '夥伴',
    '伙伴',
    '同學',
    '前輩',
    '相棒',
    '파트너',
    'Partner',
    'Compañero',
    'Parceiro',
    'Partenaire',
    'Bạn đồng hành',
    'คู่หู',
  ].filter((t) => t && t.length > 0 && t !== '你' && t !== target);

  const stripTitleForNaturalMode = (input: string, oldTitle: string): string => {
    let s = input;
    if (!s.includes(oldTitle)) return s;

    // 1. 先移除句首或句中的「稱呼，」、「稱呼、」、「，稱呼」等純呼語片段
    s = s.split(`${oldTitle}，`).join('');
    s = s.split(`${oldTitle}、`).join('');
    s = s.split(`，${oldTitle}`).join('');
    s = s.split(`聽好了${oldTitle}！`).join('聽好了！');
    s = s.split(`喂喂${oldTitle}！`).join('喂喂！');
    s = s.split(`笨蛋${oldTitle}！`).join('笨蛋！');
    s = s.split(`算你厲害${oldTitle}！`).join('算你厲害！');
    s = s.split(`這${oldTitle}沒辦法`).join('你沒辦法');
    s = s.split(`粗魯的${oldTitle}`).join('粗魯的傢伙');
    s = s.split(`${oldTitle}你`).join('你');

    // 2. 若稱呼緊接在嘆詞之後且後面是動詞（如「哼，同學別以為」、「抓到了！同學又在」），平滑移除稱呼或替換為自然第二人稱「你」
    s = s.replace(
      new RegExp(
        `(^|[，。！？～…\\s])${oldTitle}(?=(別|快|沒事|還不|突|想|這麼|又在|怎麼|再|剛剛|撐住|認真|的))`,
        'g'
      ),
      '$1你'
    );

    // 3. 剩餘作為受詞/所有格的稱呼（如「看到同學」、「敲同學的手」）平滑替換為「你」，並避免「你你」重複
    if (s.includes(oldTitle)) {
      s = s.split(oldTitle).join('你');
    }
    s = s.replace(/你你+/g, '你');
    return s;
  };

  const transformLine = (line: string, index: number): string => {
    let out = line;
    if (target === '') {
      // 自然對話（無特定稱呼）：將句首或句中的「同學，」等稱呼平滑移除
      for (const oldTitle of knownTitles) {
        if (out.includes(oldTitle)) {
          out = stripTitleForNaturalMode(out, oldTitle);
        }
      }
      return out;
    }

    for (const oldTitle of knownTitles) {
      if (out.includes(oldTitle)) {
        out = out.split(oldTitle).join(target);
      }
    }
    // 若玩家自訂了明確稱呼（非空字串、非「你」），且該分類第 1 句完全沒有出現該稱呼，則自然補上稱呼前綴讓玩家立即感受到專屬感
    if (
      target !== '' &&
      target !== '你' &&
      index === 0 &&
      !out.includes(target) &&
      out.length > 0
    ) {
      // 保留開頭的 emoji（如 📖、💢、🎉）後插入稱呼
      const emojiMatch = out.match(/^([📖💢🎉✨🐾🌸🌙❤️]+\s*)/);
      if (emojiMatch) {
        const prefix = emojiMatch[1];
        out = `${prefix}${target}，${out.slice(prefix.length)}`;
      } else {
        out = `${target}，${out}`;
      }
    }
    return out;
  };

  const lang = getCurrentLanguage();
  const mioLocalized = getLocalizedMioProfile(lang);
  const addr = target || (lang === 'zh-TW' ? '你' : mioLocalized.defaultUserTitle);

  const fallbackStudyTap =
    lang !== 'zh-TW' && mioLocalized.voicePack.studyTap
      ? mioLocalized.voicePack.studyTap
      : [
          `💢 欸～手怎麼又伸過來摸我頭了？現在還在番茄鐘倒數喔，${addr}快把視線移回課本/工作上，等響鈴再讓你摸個夠！`,
          `💢 抓到了！${addr}又在偷懶摸我對不對？快點專心，我就在這裡陪你！`,
          `💢 喂喂！現在還在番茄鐘專注時間耶，${addr}的手收回去，不准偷戳我啦！`,
        ];

  const fallbackStudyDrag =
    lang !== 'zh-TW' && mioLocalized.voicePack.studyDrag
      ? mioLocalized.voicePack.studyDrag
      : [
          `🌀 哇啊啊別抓我起來晃啦！${addr === '你' ? '你' : `${addr}你`}現在應該要握著筆專心，不是握著我玩啦！快放我下來乖乖去專注！`,
          `💢 救命啊頭好暈～${addr}再玩我今天的進度就要做不完了啦！快點回座位專心！`,
          `💢 嗚哇別甩我啦！現在是番茄鐘專注時間，${addr}快放我下來乖乖回去努力！`,
        ];

  const fallbackStudyIdle =
    lang !== 'zh-TW' && mioLocalized.voicePack.studyIdle
      ? mioLocalized.voicePack.studyIdle
      : [
          `📖 看到${addr}這麼認真專注的樣子，我也覺得好有幹勁喔，繼續保持～`,
          `✨ 只剩下一點點時間就完成這輪番茄鐘了，${addr}撐住別分心喔！`,
          `🌟 我正乖乖坐在這裡陪著${addr}呢，保持這個節奏繼續專注吧！`,
        ];

  const fallbackStudyComplete =
    lang !== 'zh-TW' && mioLocalized.voicePack.studyComplete
      ? mioLocalized.voicePack.studyComplete
      : [
          `🎉 太棒啦！${addr}剛剛超級專心，這輪番茄鐘完美達成！現在可以摸摸我、好好休息一下囉！`,
          `🎉 恭喜${addr}順利完成這輪番茄鐘專注目標！快去喝口水、伸個懶腰放鬆一下吧✨`,
        ];

  return {
    idle: (voicePack.idle || []).map((s, i) => transformLine(s, i)),
    drag: (voicePack.drag || []).map((s, i) => transformLine(s, i)),
    drop: (voicePack.drop || []).map((s, i) => transformLine(s, i)),
    poke: (voicePack.poke || []).map((s, i) => transformLine(s, i)),
    pet: (voicePack.pet || []).map((s, i) => transformLine(s, i)),
    study: (voicePack.study || []).map((s, i) => transformLine(s, i)),
    studyTap: (
      voicePack.studyTap && voicePack.studyTap.length > 0
        ? voicePack.studyTap
        : fallbackStudyTap
    ).map((s, i) => transformLine(s, i)),
    studyDrag: (
      voicePack.studyDrag && voicePack.studyDrag.length > 0
        ? voicePack.studyDrag
        : fallbackStudyDrag
    ).map((s, i) => transformLine(s, i)),
    studyIdle: (
      voicePack.studyIdle && voicePack.studyIdle.length > 0
        ? voicePack.studyIdle
        : fallbackStudyIdle
    ).map((s, i) => transformLine(s, i)),
    studyComplete: (
      voicePack.studyComplete && voicePack.studyComplete.length > 0
        ? voicePack.studyComplete
        : fallbackStudyComplete
    ).map((s, i) => transformLine(s, i)),
  };
}

/**
 * ============================================================================
 * 【三、已生成角色永久共享快取池 (Shared Character Cache Pool — IndexedDB)】
 * 資料表名稱：`character_global_pool`
 * 1. 每當系統成功生成一組角色的 4 種動作去背圖與 30 句專屬台詞時，
 *    以標準化後的「角色名稱（忽略空白與大小寫）」作為索引 Key，永久存入共享角色池中。
 * 2. 同一個名稱可累積儲存多個歷史外觀版本（Version 1, Version 2...）。
 * ============================================================================
 */

const DB_NAME = 'chibimate_shared_pool_db';
const DB_VERSION = 6;
const STORE_NAME = 'character_global_pool';

export interface CachedCharacterVersion {
  versionId: string;
  createdAt: number;
  characterName: string;
  sourceWork: string;
  personalityTag: string;
  userTitle?: string;
  appearanceFeaturesZh: string;
  appearancePrompt: string;
  sprites: CharacterSprites;
  voicePack: VoicePack;
  status?: 'pending' | 'approved';
  is_approved?: boolean;
  fromCachePool?: boolean;
  submittedPendingRecordId?: string;
}

export interface CharacterGlobalPoolRecord {
  normalizedKey: string;
  displayName: string;
  versions: CachedCharacterVersion[];
  updatedAt: number;
}

/**
 * ============================================================================
 * 【後台統一繁體中文 Key 映射字典（Multilingual -> Traditional Chinese `zh-TW`）】
 * 無論玩家使用英文 (`Frieren`)、日文 (`フリーレン`)、韓文 (`프리렌`)、簡體中文 (`芙莉莲`) 或其他語言輸入，
 * 在送出查詢或寫入雲端快取池 (`character_key`) 與審核中心之前，一律自動標準化為統一的繁體中文名稱！
 * ============================================================================
 */
const MULTILINGUAL_CHARACTER_ALIAS_GROUPS: Array<{
  canonicalZhTW: string;
  aliases: string[];
}> = [
  {
    canonicalZhTW: '水月澪',
    aliases: [
      '水月澪',
      '水月澪(mio)',
      '澪',
      'miomizuki',
      'mizukimio',
      'mio',
      '水月ミオ',
      'ミオ',
      '미즈키미오',
      '미오',
      '水月澪mio',
    ],
  },
  {
    canonicalZhTW: '櫻羽桃桃',
    aliases: [
      '櫻羽桃桃',
      '櫻羽桃桃(momo)',
      '樱羽桃桃',
      '桃桃',
      'momosakuraba',
      'sakurabamomo',
      'momo',
      '桜羽モモ',
      'モモ',
      '사쿠라바모모',
      '모모',
      '櫻羽桃桃momo',
    ],
  },
  {
    canonicalZhTW: '星野露娜',
    aliases: [
      '星野露娜',
      '星野露娜(luna)',
      '露娜',
      'hoshinoluna',
      'luna',
      '星野ルナ',
      'ルナ',
      '호시노루나',
      '루나',
      '星野露娜luna',
    ],
  },
  {
    canonicalZhTW: '芙莉蓮',
    aliases: [
      '芙莉蓮',
      '芙莉莲',
      'frieren',
      'フリーレン',
      '프리렌',
      '葬送的芙莉蓮',
      '葬送的芙莉莲',
      '白髮精靈魔法師',
    ],
  },
  {
    canonicalZhTW: '費倫',
    aliases: ['費倫', '费伦', 'fern', 'フェルン', '페른'],
  },
  {
    canonicalZhTW: '修塔爾克',
    aliases: ['修塔爾克', '修塔尔克', 'stark', 'シュタルク', '슈타르크'],
  },
  {
    canonicalZhTW: '欣梅爾',
    aliases: ['欣梅爾', '欣梅尔', '辛美爾', '辛美尔', 'himmel', 'ヒンメル', '힘멜'],
  },
  {
    canonicalZhTW: '五條悟',
    aliases: [
      '五條悟',
      '五条悟',
      'gojo',
      'gojosatoru',
      'satorugojo',
      'ごじょうさとる',
      '고죠사토루',
      '고죠',
    ],
  },
  {
    canonicalZhTW: '兩面宿儺',
    aliases: [
      '兩面宿儺',
      '两面宿傩',
      '宿儺',
      '宿傩',
      'sukuna',
      'ryomensukuna',
      '両面宿儺',
      '료멘스쿠나',
      '스쿠나',
    ],
  },
  {
    canonicalZhTW: '虎杖悠仁',
    aliases: ['虎杖悠仁', 'itadoriyuji', 'yujiitadori', 'yuji', 'いたどりゆうじ', '이타도리유지'],
  },
  {
    canonicalZhTW: '伏黑惠',
    aliases: ['伏黑惠', '伏黒恵', 'fushiguromegumi', 'megumifushiguro', 'megumi', '후시구로메구미'],
  },
  {
    canonicalZhTW: '釘崎野薔薇',
    aliases: ['釘崎野薔薇', '钉崎野蔷薇', 'kugisakinobara', 'nobarakugisaki', 'nobara', '쿠기사키노바라'],
  },
  {
    canonicalZhTW: '初音未來',
    aliases: [
      '初音未來',
      '初音未来',
      '初音',
      'hatsunemiku',
      'miku',
      'mikuhatsune',
      '初音ミク',
      'ミク',
      '하츠네미쿠',
      '미쿠',
    ],
  },
  {
    canonicalZhTW: '蒙其·D·魯夫',
    aliases: [
      '蒙其·D·魯夫',
      '蒙其d魯夫',
      '魯夫',
      '路飛',
      '路飞',
      '蒙奇·d·路飞',
      '蒙奇d路飞',
      'luffy',
      'monkeydluffy',
      'モンキー・d・ルフィ',
      'モンキーdルフィ',
      'ルフィ',
      '루피',
      '몽키d루피',
    ],
  },
  {
    canonicalZhTW: '羅羅亞·索隆',
    aliases: ['羅羅亞·索隆', '索隆', 'zoro', 'roronoazoro', 'ロロノア・ゾロ', 'ゾロ', '조로', '로로노아조로'],
  },
  {
    canonicalZhTW: '娜美',
    aliases: ['娜美', 'nami', 'ナミ', '나미'],
  },
  {
    canonicalZhTW: '香吉士',
    aliases: ['香吉士', '山治', 'sanji', 'サンジ', '상디'],
  },
  {
    canonicalZhTW: '多尼多尼·喬巴',
    aliases: ['多尼多尼·喬巴', '喬巴', '乔巴', 'chopper', 'tonytonychopper', 'チョッパー', '쵸파'],
  },
  {
    canonicalZhTW: '戰慄的龍捲',
    aliases: [
      '戰慄的龍捲',
      '战栗的龙卷',
      '龍捲',
      '龙卷',
      'tatsumaki',
      '戦慄のタツマキ',
      'タツマキ',
      '타츠마키',
      '전율의타츠마키',
    ],
  },
  {
    canonicalZhTW: '埼玉',
    aliases: ['埼玉', 'saitama', 'サイタマ', '사이타마'],
  },
  {
    canonicalZhTW: '傑諾斯',
    aliases: ['傑諾斯', '杰诺斯', 'genos', 'ジェノス', '제노스'],
  },
  {
    canonicalZhTW: '白露',
    aliases: ['白露', 'bailu', 'びゃくろ', '백로', '紫髮龍角小醫仙'],
  },
  {
    canonicalZhTW: '流螢',
    aliases: ['流螢', '流萤', 'firefly', 'ホタル', '반디', '銀灰髮星螢少女'],
  },
  {
    canonicalZhTW: '卡芙卡',
    aliases: ['卡芙卡', 'kafka', 'カフカ', '카프카'],
  },
  {
    canonicalZhTW: '三月七',
    aliases: ['三月七', 'march7th', 'mar7th', '三月なのか', '삼월칠일'],
  },
  {
    canonicalZhTW: '黃泉',
    aliases: ['黃泉', '黄泉', 'acheron', '아케론'],
  },
  {
    canonicalZhTW: '知更鳥',
    aliases: ['知更鳥', '知更鸟', 'robin', 'ロビン', '로빈'],
  },
  {
    canonicalZhTW: '花火',
    aliases: ['花火', 'sparkle', '스파클'],
  },
  {
    canonicalZhTW: '銀狼',
    aliases: ['銀狼', '银狼', 'silverwolf', '은랑'],
  },
  {
    canonicalZhTW: '符玄',
    aliases: ['符玄', 'fuxuan', '부현'],
  },
  {
    canonicalZhTW: '鏡流',
    aliases: ['鏡流', '镜流', 'jingliu', '경류'],
  },
  {
    canonicalZhTW: '黑塔',
    aliases: ['黑塔', 'herta', 'theherta', 'ヘルタ', 'マダム・ヘルタ', '헤르타'],
  },
  {
    canonicalZhTW: '阮·梅',
    aliases: ['阮·梅', '阮梅', 'ruanmei', 'ルアン・メェイ', '완매'],
  },
  {
    canonicalZhTW: '飛霄',
    aliases: ['飛霄', '飞霄', 'feixiao', '비소'],
  },
  {
    canonicalZhTW: '靈砂',
    aliases: ['靈砂', '灵砂', 'lingsha', '영사'],
  },
  {
    canonicalZhTW: '遐蝶',
    aliases: ['遐蝶', 'castorice', 'キャストリス', '카스토리스'],
  },
  {
    canonicalZhTW: '芙寧娜',
    aliases: ['芙寧娜', '芙宁娜', 'furina', 'フリーナ', '푸리나', '藍白禮帽水之歌姬'],
  },
  {
    canonicalZhTW: '納西妲',
    aliases: ['納西妲', '纳西妲', 'nahida', 'ナヒーダ', '나히다', '白綠髮森之小精靈'],
  },
  {
    canonicalZhTW: '胡桃',
    aliases: ['胡桃', 'hutao', 'フータオ', '호두', '梅花帽雙馬尾少女'],
  },
  {
    canonicalZhTW: '雷電將軍',
    aliases: ['雷電將軍', '雷电将军', 'raidenshogun', 'raiden', 'raidenei', '雷電将軍', '라이덴쇼군', '라이덴'],
  },
  {
    canonicalZhTW: '神里綾華',
    aliases: ['神里綾華', '神里绫华', '綾華', '绫华', 'kamisatoayaka', 'ayaka', '카미사토아야카', '아야카'],
  },
  {
    canonicalZhTW: '甘雨',
    aliases: ['甘雨', 'ganyu', '감우'],
  },
  {
    canonicalZhTW: '刻晴',
    aliases: ['刻晴', 'keqing', '각청'],
  },
  {
    canonicalZhTW: '八重神子',
    aliases: ['八重神子', 'yaemiko', '야에미코'],
  },
  {
    canonicalZhTW: '派蒙',
    aliases: ['派蒙', 'paimon', 'パイモン', '페이몬'],
  },
  {
    canonicalZhTW: '瑪薇卡',
    aliases: ['瑪薇卡', '玛薇卡', 'mavuika', 'マーヴィカ', '마비카'],
  },
  {
    canonicalZhTW: '茜特菈莉',
    aliases: ['茜特菈莉', 'citlali', 'シトラリ', '시틀라리'],
  },
  {
    canonicalZhTW: '菲比',
    aliases: ['菲比', 'phoebe', 'フィービー', '페비', '金髮雙馬尾見習修女'],
  },
  {
    canonicalZhTW: '今汐',
    aliases: ['今汐', 'jinhsi', '금희'],
  },
  {
    canonicalZhTW: '長離',
    aliases: ['長離', '长离', 'changli', '장리'],
  },
  {
    canonicalZhTW: '守岸人',
    aliases: ['守岸人', 'shorekeeper', 'theshorekeeper', 'ショアキーパー', '파수인'],
  },
  {
    canonicalZhTW: '椿',
    aliases: ['椿', 'camellya', 'ツバキ', '카멜리아'],
  },
  {
    canonicalZhTW: '珂萊塔',
    aliases: ['珂萊塔', '珂莱塔', 'carlotta', 'カルロッタ', '카를로타'],
  },
  {
    canonicalZhTW: '洛可可',
    aliases: ['洛可可', 'roccia', 'ロココ', '로코코'],
  },
  {
    canonicalZhTW: '坎特蕾拉',
    aliases: ['坎特蕾拉', 'cantarella', 'カンタレラ', '칸타렐라'],
  },
  {
    canonicalZhTW: '贊妮',
    aliases: ['贊妮', '赞妮', 'zani', 'ザンニー', '젠니'],
  },
  {
    canonicalZhTW: '卡提希婭',
    aliases: ['卡提希婭', '卡提希娅', 'cartethyia', 'カルテジア', '카르티시아'],
  },
  {
    canonicalZhTW: '艾蓮',
    aliases: ['艾蓮', '艾莲', '艾蓮·喬', '艾莲·乔', 'ellen', 'ellenjoe', 'エレン・ジョー', '엘렌조', '엘렌'],
  },
  {
    canonicalZhTW: '星見雅',
    aliases: ['星見雅', '星见雅', 'miyabi', 'hoshimimiyabi', '호시미미야비', '미야비'],
  },
  {
    canonicalZhTW: '耀嘉音',
    aliases: ['耀嘉音', 'astrayao', 'アストラ・ヤオ', '아스트라야오'],
  },
  {
    canonicalZhTW: '伊芙琳',
    aliases: ['伊芙琳', 'evelyn', 'evelynchevalier', 'イヴリン', '이블린'],
  },
  {
    canonicalZhTW: '朱鳶',
    aliases: ['朱鳶', '朱鸢', 'zhuyuan', '주연'],
  },
  {
    canonicalZhTW: '青衣',
    aliases: ['青衣', 'qingyi', '청의'],
  },
  {
    canonicalZhTW: '簡',
    aliases: ['簡', '简', '簡·杜', '简·杜', 'janedoe', 'ジェーン・ドゥ', '제인도'],
  },
  {
    canonicalZhTW: '柏妮思',
    aliases: ['柏妮思', 'burnice', 'バーニス', '버니스'],
  },
  {
    canonicalZhTW: '白上吹雪',
    aliases: [
      '白上吹雪',
      '吹雪',
      'shirakamifubuki',
      'fubuki',
      '白上フブキ',
      'フブキ',
      '시라카미후부키',
      '후부키',
      '白髮狐耳冒險夥伴',
    ],
  },
  {
    canonicalZhTW: '兔田佩克拉',
    aliases: ['兔田佩克拉', '佩克拉', 'usadapekora', 'pekora', '兎田ぺこら', 'ぺこら', '우사다페코라', '페코라'],
  },
  {
    canonicalZhTW: '寶鐘瑪琳',
    aliases: ['寶鐘瑪琳', '宝钟玛琳', '瑪琳', '玛琳', 'houshoumarine', 'marine', '宝鐘マリン', 'マリン', '호쇼마린'],
  },
  {
    canonicalZhTW: '櫻巫女',
    aliases: ['櫻巫女', '樱巫女', 'sakuramiko', 'さくらみこ', 'みこ', '사쿠라미코'],
  },
  {
    canonicalZhTW: '星街彗星',
    aliases: ['星街彗星', 'hoshimachisuisei', 'suisei', '星街すいせい', 'すいせい', '호시마치스이세이', '스이세이'],
  },
  {
    canonicalZhTW: '噶嗚·古拉',
    aliases: ['噶嗚·古拉', '噶呜·古拉', '古拉', 'gawrgura', 'gura', 'がうる・ぐら', 'ぐら', '가우르구라', '구라'],
  },
  {
    canonicalZhTW: '安妮亞',
    aliases: ['安妮亞', '阿尼亞', '阿尼亚', 'anya', 'anyaforger', 'アーニャ', 'アーニャ・フォージャー', '아냐', '아냐포저'],
  },
  {
    canonicalZhTW: '約兒',
    aliases: ['約兒', '约尔', 'yor', 'yorforger', 'ヨル', '요르'],
  },
  {
    canonicalZhTW: '竈門禰豆子',
    aliases: ['竈門禰豆子', '灶门祢豆子', '禰豆子', '祢豆子', 'nezuko', 'kamadonezuko', '네즈코'],
  },
  {
    canonicalZhTW: '竈門炭治郎',
    aliases: ['竈門炭治郎', '灶门炭治郎', '炭治郎', 'tanjiro', 'kamadotanjiro', '탄지로'],
  },
  {
    canonicalZhTW: '我妻善逸',
    aliases: ['我妻善逸', '善逸', 'zenitsu', 'agatsumazenitsu', '젠이츠'],
  },
  {
    canonicalZhTW: '嘴平伊之助',
    aliases: ['嘴平伊之助', '伊之助', 'inosuke', 'hashibirainosuke', '이노스케'],
  },
  {
    canonicalZhTW: '胡蝶忍',
    aliases: ['胡蝶忍', '胡蝶しのぶ', 'shinobu', 'kochoshinobu', '시노부'],
  },
  {
    canonicalZhTW: '甘露寺蜜璃',
    aliases: ['甘露寺蜜璃', 'mitsuri', 'kanrojimitsuri', '미츠리'],
  },
  {
    canonicalZhTW: '煉獄杏壽郎',
    aliases: ['煉獄杏壽郎', '炼狱杏寿郎', '煉獄杏寿郎', 'rengoku', 'kyojurorengoku', '렌고쿠'],
  },
  {
    canonicalZhTW: '雷姆',
    aliases: ['雷姆', '蕾姆', 'rem', 'レム', '렘'],
  },
  {
    canonicalZhTW: '拉姆',
    aliases: ['拉姆', 'ram', 'ラム', '람'],
  },
  {
    canonicalZhTW: '愛蜜莉雅',
    aliases: ['愛蜜莉雅', '爱蜜莉雅', '艾米莉亞', '艾米莉亚', 'emilia', 'エミリア', '에밀리아'],
  },
  {
    canonicalZhTW: '亞絲娜',
    aliases: ['亞絲娜', '亚丝娜', '結城明日奈', '结城明日奈', 'asuna', 'アスナ', '아스나'],
  },
  {
    canonicalZhTW: '桐人',
    aliases: ['桐人', '桐谷和人', 'kirito', 'キリト', '키리토'],
  },
  {
    canonicalZhTW: '米卡莎',
    aliases: ['米卡莎', '三笠', 'mikasa', 'mikasaackerman', 'ミカサ', '미카사'],
  },
  {
    canonicalZhTW: '里維',
    aliases: ['里維', '利威爾', '利威尔', '兵長', 'levi', 'leviackerman', 'リヴァイ', '리바이'],
  },
  {
    canonicalZhTW: '真紀真',
    aliases: ['真紀真', '瑪奇瑪', '玛奇玛', 'makima', 'マキマ', '마키마'],
  },
  {
    canonicalZhTW: '帕瓦',
    aliases: ['帕瓦', 'power', 'パワー', '파워'],
  },
  {
    canonicalZhTW: '淀治',
    aliases: ['淀治', '電次', '电次', 'denji', 'デンジ', '덴지'],
  },
  {
    canonicalZhTW: '蕾潔',
    aliases: ['蕾潔', '蕾塞', 'reze', 'レゼ', '레제'],
  },
  {
    canonicalZhTW: '星野愛',
    aliases: ['星野愛', '星野爱', '星野アイ', 'aihoshino', 'hoshinoai', '호시노아이'],
  },
  {
    canonicalZhTW: '有馬佳奈',
    aliases: ['有馬佳奈', '有马加奈', '有馬かな', 'kanaarima', 'arimakana', '아리마카나'],
  },
  {
    canonicalZhTW: '後藤一里',
    aliases: ['後藤一里', '后藤一里', '後藤ひとり', '波奇', '波奇醬', 'bocchi', 'hitorigotoh', 'gotohhitori', 'ぼっち', '고토히토리', '봇치'],
  },
  {
    canonicalZhTW: '錦木千束',
    aliases: ['錦木千束', '锦木千束', '千束', 'chisato', 'nishikigichisato', '치사토'],
  },
  {
    canonicalZhTW: '井之上瀧奈',
    aliases: ['井之上瀧奈', '井之上泷奈', '井ノ上たきな', '瀧奈', '泷奈', 'takina', 'inouetakina', '타키나'],
  },
  {
    canonicalZhTW: '瑪露希爾',
    aliases: ['瑪露希爾', '玛露希尔', 'マルシル', 'marcille', '마르실'],
  },
  {
    canonicalZhTW: '貓貓',
    aliases: ['貓貓', '猫猫', 'maomao', 'マオマオ', '마오마오'],
  },
  {
    canonicalZhTW: '阿爾托莉雅',
    aliases: ['阿爾托莉雅', '阿尔托莉雅', 'saber', 'artoria', 'artoriapendragon', 'アルトリア', 'セイバー', '세이버', '아르토리아'],
  },
  {
    canonicalZhTW: '瑪修',
    aliases: ['瑪修', '玛修', 'mash', 'mashkyrielight', 'マシュ', '마슈'],
  },
  {
    canonicalZhTW: '摩根',
    aliases: ['摩根', 'morgan', 'モルガン', '모르간'],
  },
  {
    canonicalZhTW: '砂狼白子',
    aliases: ['砂狼白子', '白子', 'shiroko', 'sunaookamishiroko', '砂狼シロコ', 'シロコ', '시로코'],
  },
  {
    canonicalZhTW: '小鳥遊星野',
    aliases: ['小鳥遊星野', '小鸟游星野', 'takanashihoshino', '小鳥遊ホシノ', 'ホシノ', '타카나시호시노'],
  },
  {
    canonicalZhTW: '陸八魔阿露',
    aliases: ['陸八魔阿露', '陆八魔阿露', '阿露', 'rikuhachimaaru', 'aru', '陸八魔アル', 'アル', '아루'],
  },
  {
    canonicalZhTW: '空崎日奈',
    aliases: ['空崎日奈', '日奈', 'sorasakihina', 'hina', '空崎ヒナ', 'ヒナ', '히나'],
  },
  {
    canonicalZhTW: '天童愛麗絲',
    aliases: ['天童愛麗絲', '天童爱丽丝', 'tendouaris', 'aris', 'alice', '天童アリス', 'アリス', '아리스'],
  },
  {
    canonicalZhTW: '早瀨優香',
    aliases: ['早瀨優香', '早濑优香', '優香', '优香', 'hayaseyuuka', 'yuuka', '早瀬ユウカ', 'ユウカ', '유우카'],
  },
  {
    canonicalZhTW: '聖園未花',
    aliases: ['聖園未花', '圣园未花', '未花', '咪卡', 'misonomika', 'mika', '聖園ミカ', 'ミカ', '미카'],
  },
];

const ALIAS_TO_ZHTW_LOOKUP = new Map<string, string>();
for (const group of MULTILINGUAL_CHARACTER_ALIAS_GROUPS) {
  const cleanTarget = group.canonicalZhTW.trim();
  ALIAS_TO_ZHTW_LOOKUP.set(cleanTarget.toLowerCase(), cleanTarget);
  for (const alias of group.aliases) {
    const k = alias
      .trim()
      .replace(/[\s·・._\-'"`]+/g, '')
      .toLowerCase();
    if (k) {
      ALIAS_TO_ZHTW_LOOKUP.set(k, cleanTarget);
    }
  }
}

// 動態執行期快取（儲存由 AI 即時翻譯轉換出的繁體中文標準角色名）
const dynamicAliasToZhTwMap = new Map<string, string>();

export function registerDynamicZhTwCharacterMapping(
  rawAlias: string,
  canonicalZhTw: string
): void {
  const cleanTarget = convertSimplifiedToTraditionalZhName(
    (canonicalZhTw || '').replace(/[(（《].*?[)）》]/g, '').trim()
  );
  if (!cleanTarget) return;
  const k = (rawAlias || '')
    .replace(/[(（《].*?[)）》]/g, '')
    .trim()
    .replace(/[\s·・._\-'"`]+/g, '')
    .toLowerCase();
  if (k) {
    dynamicAliasToZhTwMap.set(k, cleanTarget);
  }
}

const SIMPLIFIED_TO_TRADITIONAL_CHAR_MAP: Record<string, string> = {
  莲: '蓮',
  费: '費',
  伦: '倫',
  尔: '爾',
  条: '條',
  两: '兩',
  傩: '儺',
  钉: '釘',
  蔷: '薔',
  来: '來',
  蒙: '蒙',
  鲁: '魯',
  飞: '飛',
  罗: '羅',
  亚: '亞',
  乔: '喬',
  战: '戰',
  栗: '慄',
  龙: '龍',
  卷: '捲',
  杰: '傑',
  诺: '諾',
  萤: '螢',
  黄: '黃',
  鸟: '鳥',
  银: '銀',
  镜: '鏡',
  灵: '靈',
  宁: '寧',
  纳: '納',
  电: '電',
  将: '將',
  军: '軍',
  绫: '綾',
  华: '華',
  玛: '瑪',
  长: '長',
  离: '離',
  莱: '萊',
  赞: '贊',
  娅: '婭',
  见: '見',
  鸢: '鳶',
  简: '簡',
  宝: '寶',
  钟: '鐘',
  樱: '櫻',
  呜: '嗚',
  约: '約',
  灶: '竈',
  门: '門',
  祢: '禰',
  炼: '煉',
  狱: '獄',
  寿: '壽',
  爱: '愛',
  丝: '絲',
  结: '結',
  维: '維',
  纪: '紀',
  洁: '潔',
  马: '馬',
  后: '後',
  酱: '醬',
  凉: '涼',
  锦: '錦',
  泷: '瀧',
  猫: '貓',
  托: '托',
  游: '遊',
  陆: '陸',
  濑: '瀨',
  优: '優',
  圣: '聖',
  园: '園',
  梦: '夢',
  风: '風',
  云: '雲',
  兰: '蘭',
  丽: '麗',
};

export function convertSimplifiedToTraditionalZhName(input: string): string {
  if (!input) return '';
  let out = '';
  for (const ch of input) {
    out += SIMPLIFIED_TO_TRADITIONAL_CHAR_MAP[ch] || ch;
  }
  return out;
}

/**
 * 檢查角色名稱是否仍包含外文（英文、日文假名、韓文諺文、泰文、越南文等非漢字字元）
 */
export function hasNonChineseCharacters(name: string): boolean {
  const stripped = (name || '')
    .replace(/[(（《].*?[)）》]/g, '')
    .replace(/[\s·・._\-'"`0-9]+/g, '')
    .trim();
  if (!stripped) return false;
  return /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u3040-\u30FF\uAC00-\uD7AF\u0E00-\u0E7F]/.test(
    stripped
  );
}

/**
 * 同步將任意語系角色名稱（如 `Frieren`, `フリーレン`, `프리렌`, `芙莉莲`）解析為統一的台灣繁體中文標準名稱（如 `芙莉蓮`）
 */
export function resolveCanonicalZhTwCharacterName(
  rawName: string,
  romanizedName = '',
  sourceWork = ''
): string {
  const candidates = [rawName, romanizedName]
    .map((s) => (s || '').replace(/[(（《].*?[)）》]/g, '').trim())
    .filter(Boolean);

  for (const cand of candidates) {
    const cleanKey = cand.replace(/[\s·・._\-'"`]+/g, '').toLowerCase();
    if (!cleanKey) continue;

    const dynHit = dynamicAliasToZhTwMap.get(cleanKey);
    if (dynHit) return dynHit;

    const dictHit = ALIAS_TO_ZHTW_LOOKUP.get(cleanKey);
    if (dictHit) return dictHit;
  }

  // 子字串模糊比對（例如 "Frieren: Beyond Journey's End" 或 "葬送的芙莉蓮 - 芙莉蓮"）
  const fullCombined = `${rawName} ${romanizedName} ${sourceWork}`
    .replace(/[\s·・._\-'"`]+/g, '')
    .toLowerCase();
  if (fullCombined) {
    for (const group of MULTILINGUAL_CHARACTER_ALIAS_GROUPS) {
      for (const alias of group.aliases) {
        const cleanAlias = alias.replace(/[\s·・._\-'"`]+/g, '').toLowerCase();
        if (cleanAlias.length >= 2 && fullCombined.includes(cleanAlias)) {
          return group.canonicalZhTW;
        }
      }
    }
  }

  const baseClean = (rawName || '')
    .replace(/[(（《].*?[)）》]/g, '')
    .trim();
  return convertSimplifiedToTraditionalZhName(baseClean || rawName || '').trim();
}

/**
 * 標準化角色名稱作為共享快取池 Key（先統一轉為繁體中文標準角色名，再忽略空白與大小寫）
 */
export function normalizeCharacterCacheKey(name: string): string {
  const canonicalZh = resolveCanonicalZhTwCharacterName(name);
  return (canonicalZh || name || '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

function openPoolDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (db.objectStoreNames.contains(STORE_NAME)) {
        db.deleteObjectStore(STORE_NAME);
      }
      db.createObjectStore(STORE_NAME, { keyPath: 'normalizedKey' });
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

/**
 * 從 `IndexedDB` 的 `character_global_pool` 查詢指定角色名稱的所有歷史生成版本
 * （同時嘗試完整名稱與去除括號後的基礎角色名，提高快取命中率）
 */
export async function getCachedCharacterVersionsFromPool(
  characterName: string
): Promise<CachedCharacterVersion[]> {
  const primaryKey = normalizeCharacterCacheKey(characterName);
  if (!primaryKey) return [];

  const baseWithoutParens = normalizeCharacterCacheKey(
    characterName.replace(/[(（《].*?[)）》]/g, '')
  );

  let db: IDBDatabase | null = null;
  try {
    db = await openPoolDatabase();
    const activeDb = db;
    return await new Promise<CachedCharacterVersion[]>((resolve) => {
      const tx = activeDb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(primaryKey);

      getReq.onsuccess = () => {
        const record = getReq.result as CharacterGlobalPoolRecord | undefined;
        const approvedPrimary = (record?.versions || []).filter(
          (v) => v.status === 'approved' && v.is_approved !== false
        );
        if (approvedPrimary.length > 0) {
          resolve(approvedPrimary);
          return;
        }

        if (baseWithoutParens && baseWithoutParens !== primaryKey) {
          const fallbackReq = store.get(baseWithoutParens);
          fallbackReq.onsuccess = () => {
            const fbRecord = fallbackReq.result as
              | CharacterGlobalPoolRecord
              | undefined;
            const approvedFallback = (fbRecord?.versions || []).filter(
              (v) => v.status === 'approved' && v.is_approved !== false
            );
            resolve(approvedFallback);
          };
          fallbackReq.onerror = () => resolve([]);
        } else {
          resolve([]);
        }
      };

      getReq.onerror = () => resolve([]);
      tx.onerror = () => resolve([]);
      tx.onabort = () => resolve([]);
    });
  } catch {
    return [];
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

/**
 * 將新生成的一組角色 4 動作去背圖與 30 句台詞永久歸檔至 `IndexedDB` 的 `character_global_pool`
 */
export async function saveCharacterVersionToPool(params: {
  characterName: string;
  sourceWork: string;
  personalityTag: string;
  userTitle?: string;
  appearanceFeaturesZh: string;
  appearancePrompt: string;
  sprites: CharacterSprites;
  voicePack: VoicePack;
  status?: 'pending' | 'approved';
  is_approved?: boolean;
  fromCachePool?: boolean;
  submittedPendingRecordId?: string;
}): Promise<CachedCharacterVersion> {
  const canonicalZhName =
    resolveCanonicalZhTwCharacterName(params.characterName, '', params.sourceWork) ||
    params.characterName.trim() ||
    '未命名角色';
  const resolvedStatus = params.status || 'pending';
  const resolvedIsApproved =
    typeof params.is_approved === 'boolean'
      ? params.is_approved
      : resolvedStatus === 'approved';
  const newVersion: CachedCharacterVersion = {
    versionId: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    characterName: canonicalZhName,
    sourceWork: params.sourceWork.trim(),
    personalityTag: params.personalityTag.trim() || '元氣活潑',
    userTitle: (params.userTitle || '').trim() || '夥伴',
    appearanceFeaturesZh: params.appearanceFeaturesZh.trim(),
    appearancePrompt: params.appearancePrompt.trim(),
    sprites: params.sprites,
    voicePack: params.voicePack,
    status: resolvedStatus,
    is_approved: resolvedIsApproved,
    fromCachePool: Boolean(params.fromCachePool),
    submittedPendingRecordId: params.submittedPendingRecordId,
  };

  const keysToSave = new Set<string>();
  const primaryKey = normalizeCharacterCacheKey(newVersion.characterName);
  if (primaryKey) keysToSave.add(primaryKey);

  const baseKey = normalizeCharacterCacheKey(
    newVersion.characterName.replace(/[(（《].*?[)）》]/g, '')
  );
  if (baseKey) keysToSave.add(baseKey);

  let db: IDBDatabase | null = null;
  try {
    db = await openPoolDatabase();
    const activeDb = db;
    for (const key of keysToSave) {
      await new Promise<void>((resolve) => {
        const tx = activeDb.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(key);

        getReq.onsuccess = () => {
          const existing = getReq.result as
            | CharacterGlobalPoolRecord
            | undefined;
          const prevVersions = Array.isArray(existing?.versions)
            ? existing!.versions
            : [];
          // 保留最多 8 個歷史版本，避免單一角色無限膨脹
          const updatedVersions = [...prevVersions, newVersion].slice(-8);
          const nextRecord: CharacterGlobalPoolRecord = {
            normalizedKey: key,
            displayName: newVersion.characterName,
            versions: updatedVersions,
            updatedAt: Date.now(),
          };
          store.put(nextRecord);
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    }
  } catch {
    // Ignore IndexedDB storage errors in restricted environments
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }

  return newVersion;
}
