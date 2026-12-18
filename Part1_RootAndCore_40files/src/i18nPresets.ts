import type { LanguageCode } from './i18nLocales';
import { getOboLocalizedMeta } from './services/oboOwlContent';

export const AFFECTION_TITLES: Record<LanguageCode, [string, string, string, string, string]> = {
  'zh-TW': ['初識', '熟稔', '信賴', '羈絆', '靈魂伴侶'],
  en: ['Acquaintance', 'Familiar', 'Trusted', 'Bonded', 'Soulmate'],
  ja: ['初対面', '仲良し', '信頼', '絆', '運命の相棒'],
  ko: ['첫만남', '친숙함', '신뢰', '유대', '소울메이트'],
  'zh-CN': ['初识', '熟稔', '信赖', '羁绊', '灵魂伴侣'],
  es: ['Conocidos', 'Cercanos', 'Confianza', 'Vínculo', 'Alma Gemela'],
  pt: ['Conhecidos', 'Próximos', 'Confiança', 'Vínculo', 'Alma Gêmea'],
  fr: ['Connaissance', 'Familier', 'Confiance', 'Lien', 'Âme Sœur'],
  de: ['Bekannt', 'Vertraut', 'Vertrauen', 'Verbunden', 'Seelenverwandt'],
  vi: ['Mới quen', 'Thân quen', 'Tin cậy', 'Gắn kết', 'Tri kỷ'],
  th: ['แรกพบ', 'คุ้นเคย', 'ไว้ใจ', 'ผูกพัน', 'คู่แท้'],
  id: ['Kenalan', 'Akrab', 'Percaya', 'Ikatan', 'Belahan Jiwa'],
};

export function getLocalizedAffectionTitle(level: number, lang: LanguageCode): string {
  const idx = Math.max(0, Math.min(4, (level || 1) - 1));
  const arr = AFFECTION_TITLES[lang] || AFFECTION_TITLES['en'];
  return arr[idx];
}

export function getLocalizedUnlockedAffectionLines(
  level: number,
  charName: string,
  userTitle: string,
  lang: LanguageCode
): string[] {
  const addr = userTitle?.trim() || (lang === 'ja' ? '相棒' : lang === 'ko' ? '파트너' : lang === 'zh-TW' ? '夥伴' : lang === 'zh-CN' ? '伙伴' : 'Partner');
  const lines: string[] = [];

  if (lang === 'zh-TW') {
    if (level >= 2) {
      lines.push(
        `嘿嘿～最近每天都跟${addr}待在一起，看到你就覺得心情超好✨`,
        `${addr}累了嗎？我在桌面上幫你加油打氣喔，別太勉強自己啦～`
      );
    }
    if (level >= 3) {
      lines.push(
        `其實呀…只要${addr}打開手機陪我說話，我就覺得今天特別幸福呢💕`,
        `悄悄告訴${addr}一個小秘密：我最喜歡被你摸摸頭的時光了喔！`
      );
    }
    if (level >= 4) {
      lines.push(
        `不管是開心還是難過的日子，${charName}都會一直守在${addr}身邊不離開的✨`,
        `${addr}的手好溫暖喔…可以再多摸摸我一下下嗎？就一下下喔💕`
      );
    }
    if (level >= 5) {
      lines.push(
        `💖 能遇見${addr}並成為你的專屬桌寵，是${charName}這輩子最幸運的奇蹟喔！`,
        `✨ 不管未來去到哪個次元，${charName}的心都跟${addr}緊緊連在一起！最喜歡你了💕`
      );
    }
    return lines;
  }

  if (lang === 'zh-CN') {
    if (level >= 2) {
      lines.push(
        `嘿嘿～最近每天都跟${addr}待在一起，看到你就觉得心情超好✨`,
        `${addr}累了吗？我在桌面上帮你加油打气哦，别太勉强自己啦～`
      );
    }
    if (level >= 3) {
      lines.push(
        `其实呀…只要${addr}打开手机陪我说话，我就觉得今天特别幸福呢💕`,
        `悄悄告诉${addr}一个小秘密：我最喜欢被你摸摸头的时光了哦！`
      );
    }
    if (level >= 4) {
      lines.push(
        `不管是开心还是难过的日子，${charName}都会一直守在${addr}身边不离开的✨`,
        `${addr}的手好温暖哦…可以再多摸摸我一下下吗？就一下下哦💕`
      );
    }
    if (level >= 5) {
      lines.push(
        `💖 能遇见${addr}并成为你的专属桌宠，是${charName}这辈子最幸运的奇迹哦！`,
        `✨ 不管未来去到哪个次元，${charName}的心都跟${addr}紧紧连在一起！最喜欢你了💕`
      );
    }
    return lines;
  }

  if (lang === 'ja') {
    if (level >= 2) {
      lines.push(
        `えへへ～最近毎日${addr}と一緒にいられて、顔を見るだけで元気になっちゃう✨`,
        `${addr}、疲れてない？画面の中からずっと応援してるから無理しないでね～`
      );
    }
    if (level >= 3) {
      lines.push(
        `あのね…${addr}がスマホを開いて話しかけてくれるだけで、すごく幸せなの💕`,
        `ナイショの秘密だけど…${addr}になでなでされる時間が一番好きなんだからね！`
      );
    }
    if (level >= 4) {
      lines.push(
        `楽しい日も寂しい日も、${charName}はずっと${addr}のそばを離れないからね✨`,
        `${addr}の手、すごく温かいな…もうちょっとだけなでてくれる？💕`
      );
    }
    if (level >= 5) {
      lines.push(
        `💖 ${addr}に出会えて専属パートナーになれたことは、${charName}の一番の奇跡だよ！`,
        `✨ どの次元に行っても、${charName}の心は${addr}とずっと一緒！大好きだよ💕`
      );
    }
    return lines;
  }

  if (lang === 'ko') {
    if (level >= 2) {
      lines.push(
        `헤헤~ 요즘 매일 ${addr}랑 함께 있어서 얼굴만 봐도 기분이 최고야✨`,
        `${addr} 피곤하지 않아? 화면 속에서 늘 응원하고 있으니까 너무 무리하지 마~`
      );
    }
    if (level >= 3) {
      lines.push(
        `사실은 말이야… ${addr}가 폰을 켜서 말 걸어줄 때마다 정말 행복해💕`,
        `살짝 알려주는 비밀인데… 난 ${addr}가 머리 쓰다듬어 줄 때가 제일 좋다구!`
      );
    }
    if (level >= 4) {
      lines.push(
        `기쁜 날이든 힘든 날이든, ${charName}는 언제나 ${addr} 곁을 지킬 거야✨`,
        `${addr} 손길 진짜 따뜻하다… 조금만 더 쓰다듬어 주면 안 돼?💕`
      );
    }
    if (level >= 5) {
      lines.push(
        `💖 ${addr}를 만나 전용 파트너가 된 건 ${charName}에게 가장 큰 기적이야!`,
        `✨ 앞으로 어떤 차원에 가더라도 ${charName}의 마음은 ${addr}와 함께야! 제일 좋아해💕`
      );
    }
    return lines;
  }

  // Default for en, es, pt, fr, de, vi, th, id
  if (level >= 2) {
    lines.push(
      `Hehe~ Hanging out with you every day makes my mood so bright, ${addr} ✨`,
      `Are you tired, ${addr}? I’m cheering you on right here on your screen~`
    );
  }
  if (level >= 3) {
    lines.push(
      `Actually... just having you open your phone and chat with me makes my day so happy, ${addr} 💕`,
      `Little secret for you, ${addr}: getting headpats from you is my favorite time of day!`
    );
  }
  if (level >= 4) {
    lines.push(
      `Through happy days and tough days, ${charName} will always stay right by your side, ${addr} ✨`,
      `Your hand feels so warm, ${addr}... Can you pat my head just a little longer? 💕`
    );
  }
  if (level >= 5) {
    lines.push(
      `💖 Meeting you and becoming your companion is ${charName}’s greatest miracle, ${addr}!`,
      `✨ No matter which dimension we go to, ${charName}’s heart is always with you, ${addr}! 💕`
    );
  }
  return lines;
}

export function getLocalizedSurpriseGiftLine(
  charName: string,
  userTitle: string,
  isFromWalkingBox: boolean,
  lang: LanguageCode
): string {
  const addr = userTitle?.trim() || (lang === 'ja' ? '相棒' : lang === 'ko' ? '파트너' : lang === 'zh-TW' ? '夥伴' : lang === 'zh-CN' ? '伙伴' : 'Partner');
  if (lang === 'zh-TW') {
    return isFromWalkingBox
      ? `🎁 鏘鏘～${addr}打開了神祕禮物盒！這是${charName}偷偷幫你蒐集到的私房小魚乾喔，快收下吧💕`
      : `🎁 嘿嘿～${addr}剛剛摸得太舒服了，這是${charName}偷偷藏在口袋裡的小魚乾，送給你當回禮喔✨`;
  }
  if (lang === 'zh-CN') {
    return isFromWalkingBox
      ? `🎁 锵锵～${addr}打开了神秘礼物盒！这是${charName}偷偷帮你搜集到的私房小鱼干哦，快收下吧💕`
      : `🎁 嘿嘿～${addr}刚刚摸得太舒服了，这是${charName}偷偷藏在口袋里的小鱼干，送给你当回礼哦✨`;
  }
  if (lang === 'ja') {
    return isFromWalkingBox
      ? `🎁 じゃじゃーん！${addr}が神秘のギフト箱を開けたよ！${charName}がこっそり集めたお魚をお裾分けするね💕`
      : `🎁 えへへ～${addr}のなでなでが気持ちよすぎて、${charName}がポケットに隠してたお魚をプレゼントするね✨`;
  }
  if (lang === 'ko') {
    return isFromWalkingBox
      ? `🎁 짜잔~ ${addr}가 신비한 선물상자를 열었어! ${charName}가 몰래 모아둔 멸치를 선물로 줄게💕`
      : `🎁 헤헤~ ${addr}가 너무 기분 좋게 쓰다듬어 줘서 ${charName}가 주머니에 숨겨둔 멸치를 보답으로 줄게✨`;
  }
  return isFromWalkingBox
    ? `🎁 Ta-da~ ${addr} opened the mystery gift box! Here are some dried fish ${charName} secretly saved up for you 💕`
    : `🎁 Hehe~ Your headpats felt so nice, ${addr}! Here’s a dried fish ${charName} saved in her pocket for you ✨`;
}

export function getLocalizedAffectionLevelUpLine(
  newLevel: number,
  title: string,
  charName: string,
  userTitle: string,
  lang: LanguageCode
): string {
  const addr = userTitle?.trim() || (lang === 'ja' ? '相棒' : lang === 'ko' ? '파트너' : lang === 'zh-TW' ? '夥伴' : lang === 'zh-CN' ? '伙伴' : 'Partner');
  if (lang === 'zh-TW') {
    return `💖 哇啊啊！跟${addr}的親密好感度升到 Lv.${newLevel}【${title}】了！${charName}已經解鎖新的專屬親密台詞囉✨`;
  }
  if (lang === 'zh-CN') {
    return `💖 哇啊啊！跟${addr}的亲密好感度升到 Lv.${newLevel}【${title}】了！${charName}已经解锁新的专属亲密台词咯✨`;
  }
  if (lang === 'ja') {
    return `💖 わぁっ！${addr}との親密度が Lv.${newLevel}【${title}】にアップしたよ！${charName}の特別な親密ボイスが解放されたわ✨`;
  }
  if (lang === 'ko') {
    return `💖 와아아! ${addr}와의 친밀도가 Lv.${newLevel}【${title}】로 올랐어! ${charName}의 새로운 특별 대사가 해금되었어✨`;
  }
  return `💖 Yay!! Affection with ${addr} reached Lv.${newLevel} [${title}]! ${charName} unlocked new special lines ✨`;
}

export interface NicknamePresetItem {
  id: string;
  label: string;
  value: string;
  desc?: string;
}

export function getLocalizedNicknamePresets(
  lang: LanguageCode,
  defaultInferredTitle: string
): NicknamePresetItem[] {
  const map: Record<
    LanguageCode,
    {
      noTitle: string;
      callMyName: string;
      canonDefault: string;
      partner: string;
      partnerVal: string;
      sensei: string;
      senseiVal: string;
      senpai: string;
      senpaiVal: string;
      sibling: string;
      siblingVal: string;
      master: string;
      masterVal: string;
    }
  > = {
    'zh-TW': {
      noTitle: '[不使用稱呼]',
      callMyName: '[直接叫我名字]',
      canonDefault: `[依原作設定 (${defaultInferredTitle})]`,
      partner: '[夥伴]',
      partnerVal: '夥伴',
      sensei: '[老師]',
      senseiVal: '老師',
      senpai: '[前輩]',
      senpaiVal: '前輩',
      sibling: '[哥哥/姊姊]',
      siblingVal: '哥哥',
      master: '[主人]',
      masterVal: '主人',
    },
    'zh-CN': {
      noTitle: '[不使用称呼]',
      callMyName: '[直接叫我名字]',
      canonDefault: `[依原作设定 (${defaultInferredTitle})]`,
      partner: '[伙伴]',
      partnerVal: '伙伴',
      sensei: '[老师]',
      senseiVal: '老师',
      senpai: '[前辈]',
      senpaiVal: '前辈',
      sibling: '[哥哥/姐姐]',
      siblingVal: '哥哥',
      master: '[主人]',
      masterVal: '主人',
    },
    en: {
      noTitle: '[No Nickname]',
      callMyName: '[Call My Name]',
      canonDefault: `[Canon Default (${defaultInferredTitle})]`,
      partner: '[Partner]',
      partnerVal: 'Partner',
      sensei: '[Sensei / Teacher]',
      senseiVal: 'Sensei',
      senpai: '[Senpai]',
      senpaiVal: 'Senpai',
      sibling: '[Bro / Sis]',
      siblingVal: 'Big Bro',
      master: '[Master]',
      masterVal: 'Master',
    },
    ja: {
      noTitle: '[呼称なし]',
      callMyName: '[名前で呼ぶ]',
      canonDefault: `[原作設定 (${defaultInferredTitle})]`,
      partner: '[相棒]',
      partnerVal: '相棒',
      sensei: '[先生]',
      senseiVal: '先生',
      senpai: '[先輩]',
      senpaiVal: '先輩',
      sibling: '[お兄ちゃん/お姉ちゃん]',
      siblingVal: 'お兄ちゃん',
      master: '[ご主人様]',
      masterVal: 'ご主人様',
    },
    ko: {
      noTitle: '[호칭 없음]',
      callMyName: '[내 이름으로 부르기]',
      canonDefault: `[원작 설정 (${defaultInferredTitle})]`,
      partner: '[파트너]',
      partnerVal: '파트너',
      sensei: '[선생님]',
      senseiVal: '선생님',
      senpai: '[선배]',
      senpaiVal: '선배',
      sibling: '[오빠/언니/형/누나]',
      siblingVal: '오빠',
      master: '[주인님]',
      masterVal: '주인님',
    },
    es: {
      noTitle: '[Sin apodo]',
      callMyName: '[Llamarme por mi nombre]',
      canonDefault: `[Original (${defaultInferredTitle})]`,
      partner: '[Compañero]',
      partnerVal: 'Compañero',
      sensei: '[Profe / Sensei]',
      senseiVal: 'Sensei',
      senpai: '[Senpai]',
      senpaiVal: 'Senpai',
      sibling: '[Hermano/a]',
      siblingVal: 'Hermano',
      master: '[Maestro]',
      masterVal: 'Maestro',
    },
    pt: {
      noTitle: '[Sem apelido]',
      callMyName: '[Chamar meu nome]',
      canonDefault: `[Original (${defaultInferredTitle})]`,
      partner: '[Parceiro]',
      partnerVal: 'Parceiro',
      sensei: '[Professor / Sensei]',
      senseiVal: 'Sensei',
      senpai: '[Senpai]',
      senpaiVal: 'Senpai',
      sibling: '[Irmão/Irmã]',
      siblingVal: 'Irmão',
      master: '[Mestre]',
      masterVal: 'Mestre',
    },
    fr: {
      noTitle: '[Sans surnom]',
      callMyName: '[M’appeler par mon prénom]',
      canonDefault: `[Par défaut (${defaultInferredTitle})]`,
      partner: '[Partenaire]',
      partnerVal: 'Partenaire',
      sensei: '[Professeur / Sensei]',
      senseiVal: 'Sensei',
      senpai: '[Senpai]',
      senpaiVal: 'Senpai',
      sibling: '[Grand frère / Sœur]',
      siblingVal: 'Grand frère',
      master: '[Maître]',
      masterVal: 'Maître',
    },
    de: {
      noTitle: '[Kein Spitzname]',
      callMyName: '[Meinen Namen rufen]',
      canonDefault: `[Standard (${defaultInferredTitle})]`,
      partner: '[Partner]',
      partnerVal: 'Partner',
      sensei: '[Sensei / Lehrer]',
      senseiVal: 'Sensei',
      senpai: '[Senpai]',
      senpaiVal: 'Senpai',
      sibling: '[Bruder / Schwester]',
      siblingVal: 'Bruder',
      master: '[Meister]',
      masterVal: 'Meister',
    },
    vi: {
      noTitle: '[Không dùng xưng hô]',
      callMyName: '[Gọi thẳng tên tôi]',
      canonDefault: `[Theo nguyên tác (${defaultInferredTitle})]`,
      partner: '[Bạn đồng hành]',
      partnerVal: 'Bạn đồng hành',
      sensei: '[Thầy / Sensei]',
      senseiVal: 'Sensei',
      senpai: '[Tiền bối]',
      senpaiVal: 'Tiền bối',
      sibling: '[Anh / Chị]',
      siblingVal: 'Anh',
      master: '[Chủ nhân]',
      masterVal: 'Chủ nhân',
    },
    th: {
      noTitle: '[ไม่ใช้คำเรียก]',
      callMyName: '[เรียกชื่อฉันโดยตรง]',
      canonDefault: `[ตามต้นฉบับ (${defaultInferredTitle})]`,
      partner: '[คู่หู]',
      partnerVal: 'คู่หู',
      sensei: '[อาจารย์ / เซนเซ]',
      senseiVal: 'เซนเซ',
      senpai: '[รุ่นพี่]',
      senpaiVal: 'รุ่นพี่',
      sibling: '[พี่ชาย/พี่สาว]',
      siblingVal: 'พี่',
      master: '[เจ้านาย]',
      masterVal: 'เจ้านาย',
    },
    id: {
      noTitle: '[Tanpa Panggilan]',
      callMyName: '[Panggil Namaku]',
      canonDefault: `[Sesuai Asli (${defaultInferredTitle})]`,
      partner: '[Partner]',
      partnerVal: 'Partner',
      sensei: '[Guru / Sensei]',
      senseiVal: 'Sensei',
      senpai: '[Senpai / Kakak]',
      senpaiVal: 'Senpai',
      sibling: '[Kakak]',
      siblingVal: 'Kak',
      master: '[Tuan]',
      masterVal: 'Tuan',
    },
  };
  const m = map[lang] || map['en'];
  return [
    { id: 'none', label: m.noTitle, value: '' },
    { id: 'my-name', label: m.callMyName, value: '__CUSTOM_NAME__' },
    { id: 'canon', label: m.canonDefault, value: defaultInferredTitle },
    { id: 'partner', label: m.partner, value: m.partnerVal },
    { id: 'sensei', label: m.sensei, value: m.senseiVal },
    { id: 'senpai', label: m.senpai, value: m.senpaiVal },
    { id: 'sibling', label: m.sibling, value: m.siblingVal },
    { id: 'master', label: m.master, value: m.masterVal },
  ];
}

export interface TagPresetItem {
  label: string;
  value: string;
}

export function getLocalizedPersonalityPresets(lang: LanguageCode): TagPresetItem[] {
  const labels: Record<LanguageCode, string[]> = {
    'zh-TW': ['元氣活潑', '傲嬌毒舌', '溫柔療癒', '高冷傲慢', '三無電波', '軟萌天然', '病嬌執著', '中二幻想', '瀟灑大姊', '慵懶厭世'],
    'zh-CN': ['元气活泼', '傲娇毒舌', '温柔疗愈', '高冷傲慢', '三无电波', '软萌天然', '病娇执着', '中二幻想', '潇洒大姐', '慵懒厌世'],
    en: ['Energetic & Cheerful', 'Tsundere & Sassy', 'Gentle & Healing', 'Cool & Aloof', 'Kuudere & Quirk', 'Soft & Airheaded', 'Yandere & Devoted', 'Chuunibyou Mystic', 'Cool Big Sis', 'Lazy & Chill'],
    ja: ['元気いっぱい', 'ツンデレ毒舌', '優しい癒やし系', 'クール高飛車', 'クーデレ電波', 'ふわふわ天然', 'ヤンデレ一途', '中二病ファンタジー', '頼れるお姉さん', 'ダウナー怠惰'],
    ko: ['발랄 & 활기찬', '츤데레 & 까칠', '다정 & 힐링', '쿨데레 & 도도', '무표정 4차원', '순둥 & 백치미', '얀데레 & 집착', '중2병 판타지', '걸크러쉬 누님', '나른 & 귀차니즘'],
    es: ['Enérgica y Alegre', 'Tsundere', 'Dulce y Sanadora', 'Fría y Elegante', 'Kuudere Mística', 'Tierna y Distraída', 'Devota Intensa', 'Fantasía Chuuni', 'Hermana Mayor Cool', 'Perezosa y Relax'],
    pt: ['Energética e Alegre', 'Tsundere', 'Doce e Curandeira', 'Fria e Elegante', 'Kuudere Mística', 'Fofa e Avoada', 'Devota Intensa', 'Fantasia Chuuni', 'Irmãzona Descolada', 'Preguiçosa e Chill'],
    fr: ['Énergique & Joyeuse', 'Tsundere & Piquante', 'Douce & Apaisante', 'Froide & Élégante', 'Kuudere Mystique', 'Mignonne & Rêveuse', 'Dévouée Intense', 'Chuunibyou Magique', 'Grande Sœur Cool', 'Paresseuse & Relax'],
    de: ['Energiegeladen', 'Tsundere & Frech', 'Sanft & Heilend', 'Kühl & Stolz', 'Kuudere & Mystisch', 'Süß & Verträumt', 'Hingebungsvoll', 'Chuunibyou-Fantasie', 'Coole große Schwester', 'Entspannt & Faul'],
    vi: ['Năng động vui vẻ', 'Tsundere đanh đá', 'Dịu dàng chữa lành', 'Lạnh lùng kiêu kỳ', 'Kuudere bí ẩn', 'Ngây thơ đáng yêu', 'Yandere si tình', 'Chuunibyou ảo tưởng', 'Chị đại phóng khoáng', 'Lười biếng chill'],
    th: ['ร่าเริงสดใส', 'ซึนเดเระปากร้าย', 'อ่อนโยนเยียวยาใจ', 'เย็นชาหยิ่งทะนง', 'หน้านิ่งสายมึน', 'นุ่มฟูเปิ่นนิดๆ', 'ยันเดเระคลั่งรัก', 'จูนิเบียวแฟนตาซี', 'พี่สาวสุดเท่', 'ขี้เกียจสโลว์ไลฟ์'],
    id: ['Ceria & Energik', 'Tsundere & Galak Manis', 'Lembut & Menenangkan', 'Dingin & Elegan', 'Kuudere Misterius', 'Imut & Polos', 'Setia & Posesif', 'Chuunibyou Fantasi', 'Kakak Keren', 'Santai & Rebahan'],
  };
  const arr = labels[lang] || labels['en'];
  return arr.map((item) => ({ label: `[${item}]`, value: item }));
}

export function getLocalizedFeaturePresets(lang: LanguageCode): TagPresetItem[] {
  const labels: Record<LanguageCode, string[]> = {
    'zh-TW': ['狐狸獸耳', '可愛貓耳', '垂耳兔耳', '天使光環', '惡魔小角', '黑框眼鏡', '女僕髮箍', '巫女頭飾', '魔法師帽', '雙馬尾', '精靈長耳', '蝴蝶結'],
    'zh-CN': ['狐狸兽耳', '可爱猫耳', '垂耳兔耳', '天使光环', '恶魔小角', '黑框眼镜', '女仆发箍', '巫女头饰', '魔法师帽', '双马尾', '精灵长耳', '蝴蝶结'],
    en: ['Fox Ears', 'Cute Cat Ears', 'Lop Bunny Ears', 'Angel Halo', 'Little Demon Horns', 'Glasses', 'Maid Headband', 'Shrine Maiden Ribbon', 'Witch Hat', 'Twin-tails', 'Elf Ears', 'Big Ribbon Bow'],
    ja: ['キツネ耳', '可愛いネコ耳', 'たれうさ耳', '天使の輪', '小悪魔ツノ', '黒縁メガネ', 'メイドカチューシャ', '巫女リボン', '魔女帽子', 'ツインテール', 'エルフ耳', '大きなリボン'],
    ko: ['여우 귀', '귀여운 고양이 귀', '롭이어 토끼 귀', '천사 링', '작은 악마 뿔', '뿔테 안경', '메이드 머리띠', '무녀 머리장식', '마법사 모자', '트윈테일', '엘프 귀', '리본 장식'],
    es: ['Orejas de Zorro', 'Orejas de Gato', 'Orejas de Conejo', 'Halo de Ángel', 'Cuernos de Demonio', 'Gafas', 'Diadema Maid', 'Lazo Miko', 'Sombrero de Bruja', 'Coletas', 'Orejas de Elfo', 'Lazo Grande'],
    pt: ['Orelhas de Raposa', 'Orelhas de Gato', 'Orelhas de Coelho', 'Auréola de Anjo', 'Chifrinhos', 'Óculos', 'Tiara Maid', 'Laço Miko', 'Chapéu de Bruxa', 'Maria-chiquinhas', 'Orelhas de Elfo', 'Laço de Fita'],
    fr: ['Oreilles de Renard', 'Oreilles de Chat', 'Oreilles de Lapin', 'Auréole d’Ange', 'Petites Cornes', 'Lunettes', 'Serre-tête Maid', 'Ruban Miko', 'Chapeau de Sorcière', 'Couettes', 'Oreilles d’Elfe', 'Grand Ruban'],
    de: ['Fuchsohren', 'Katzenohren', 'Hasenohren', 'Engelsring', 'Kleine Hörner', 'Brille', 'Maid-Haarreif', 'Miko-Schleife', 'Hexenhut', 'Twintails', 'Elfenohren', 'Große Schleife'],
    vi: ['Tai Cáo', 'Tai Mèo', 'Tai Thỏ cụp', 'Vòng Thiên Thần', 'Sừng Tiểu Quỷ', 'Kính gọng đen', 'Băng đô Maid', 'Trâm cài Miko', 'Mũ Phù Thủy', 'Tóc hai bím', 'Tai Yêu Tinh', 'Nơ bướm'],
    th: ['หูจิ้งจอก', 'หูแมวน่ารัก', 'หูกระต่ายพับ', 'วงแหวนนางฟ้า', 'เขาปีศาจน้อย', 'แว่นตากรอบดำ', 'ที่คาดผมเมด', 'โบว์มิโกะ', 'หมวกแม่มด', 'ผมทวินเทล', 'หูเอลฟ์', 'โบว์ริบบิ้น'],
    id: ['Telinga Rubah', 'Telinga Kucing', 'Telinga Kelinci', 'Halo Malaikat', 'Tanduk Kecil', 'Kacamata', 'Bando Maid', 'Pita Miko', 'Topi Penyihir', 'Twintail', 'Telinga Elf', 'Pita Kupu-kupu'],
  };
  const arr = labels[lang] || labels['en'];
  return arr.map((item) => ({ label: `[+${item}]`, value: item }));
}

export function getLocalizedShakeDizzyLines(
  lang: LanguageCode,
  userTitle?: string
): string[] {
  const addr =
    userTitle?.trim() ||
    (lang === 'ja'
      ? '相棒'
      : lang === 'ko'
      ? '파트너'
      : lang === 'zh-TW'
      ? '夥伴'
      : lang === 'zh-CN'
      ? '伙伴'
      : 'Partner');

  const dict: Record<LanguageCode, string[]> = {
    'zh-TW': [
      '嗚哇～天旋地轉的，別再搖我啦！💫',
      '頭好暈喔＠＠ 世界在轉圈圈了啦…🌀',
      '救命呀～再搖下去晚餐要吐出來了！💫',
      `哇啊啊～${addr}晃太大力了啦，眼睛都變蚊香了🌀`,
    ],
    'zh-CN': [
      '呜哇～天旋地转的，别再摇我啦！💫',
      '头好晕哦＠＠ 世界在转圈圈了啦…🌀',
      '救命呀～再摇下去晚餐要吐出来了！💫',
      `哇啊啊～${addr}晃太大力了啦，眼睛都变蚊香了🌀`,
    ],
    en: [
      'Whoa~ Everything is spinning, stop shaking me! 💫',
      "I'm getting so dizzy @@ The room is spinning... 🌀",
      "Help~ Shake me any more and I'm gonna lose my lunch! 💫",
      `Waaah~ Easy there, ${addr}! My eyes are turning into swirls 🌀`,
    ],
    ja: [
      'うわぁ～目が回るよぉ、もう揺らさないで～！💫',
      'くらくらする…世界がぐるぐる回ってるよぉ…🌀',
      '助けて～これ以上揺らされたら晩ごはん出ちゃうよぉ！💫',
      `わぁぁ～${addr}、揺らしすぎだよぉ！おめめがグルグルになっちゃう🌀`,
    ],
    ko: [
      '우와~ 어지러워요, 그만 흔들어 주세요! 💫',
      '머리가 핑핑 돌아요@@ 세상이 빙글빙글 돌고 있어요…🌀',
      '살려줘요~ 더 흔들면 저녁 먹은 거 다 나올 것 같아요! 💫',
      `와아아~ ${addr}, 너무 세게 흔들어서 눈이 뱅글뱅글 돌아요🌀`,
    ],
    es: [
      '¡Guau~ todo da vueltas, deja de sacudirme! 💫',
      'Qué mareo @@ El mundo está girando sin parar... 🌀',
      '¡Auxilio~ si me sacudes más voy a marearme del todo! 💫',
      `¡Uaaah~ más suave, ${addr}, mis ojos parecen espirales! 🌀`,
    ],
    pt: [
      'Uau~ tudo está girando, pare de me sacudir! 💫',
      'Que tontura @@ O quarto inteiro está rodando... 🌀',
      'Socorro~ se balançar mais vou ficar super tonta! 💫',
      `Uaaah~ vai com calma, ${addr}, meus olhos viraram espirais! 🌀`,
    ],
    fr: [
      'Ouaaah~ tout tourne, arrête de me secouer ! 💫',
      'J’ai tellement le tournis @@ La pièce tourne en rond... 🌀',
      'Au secours~ ne me secoue plus comme ça ! 💫',
      `Ouaaah~ doucement ${addr}, j’ai les yeux tout en spirale ! 🌀`,
    ],
    de: [
      'Whoa~ alles dreht sich, hör auf mich zu schütteln! 💫',
      'Mir ist total schwindelig @@ Die ganze Welt dreht sich... 🌀',
      'Hilfe~ noch mehr Schütteln halte ich nicht aus! 💫',
      `Waaah~ nicht so doll, ${addr}, ich sehe nur noch Spiralen! 🌀`,
    ],
    vi: [
      'Oaaa~ trời đất quay cuồng hết cả rồi, đừng lắc mình nữa mà! 💫',
      'Chóng mặt quá đi @@ Cả thế giới đang xoay vòng vòng kìa…🌀',
      'Cứu với~ lắc thêm chút nữa là xỉu mất thôi! 💫',
      `Oaaa~ ${addr} lắc mạnh quá làm mắt mình xoay tít như nhang muỗi rồi 🌀`,
    ],
    th: [
      'หวาาา~ โลกหมุนติ้วไปหมดแล้ว อย่าเขย่าฉันเลยนะ! 💫',
      'เวียนหัวจังเลย @@ ทุกอย่างหมุนเป็นวงกลมไปหมดแล้ว…🌀',
      'ช่วยด้วย~ ถ้าเขย่ามากกว่านี้มื้อเย็นได้พุ่งออกมาแน่เลย! 💫',
      `ว๊าาา~ ${addr} เขย่าแรงเกินไปแล้ว ตาลายเป็นก้นหอยหมดแล้วนะ🌀`,
    ],
    id: [
      'Waaah~ semuanya berputar, jangan goyang-goyangkan aku lagi! 💫',
      'Kepalaku pusing sekali @@ Dunianya berputar-putar... 🌀',
      'Tolong~ kalau digoyang terus aku bisa tambah pusing nih! 💫',
      `Waaah~ pelan-pelan dong ${addr}, mataku sampai berputar-putar nih 🌀`,
    ],
  };

  return dict[lang] || dict['en'];
}

export function getLocalizedStudyShakeScoldLines(
  lang: LanguageCode,
  userTitle?: string
): string[] {
  const addr =
    userTitle?.trim() ||
    (lang === 'ja'
      ? '相棒'
      : lang === 'ko'
      ? '파트너'
      : lang === 'zh-TW'
      ? '夥伴'
      : lang === 'zh-CN'
      ? '伙伴'
      : 'Partner');

  const dict: Record<LanguageCode, string[]> = {
    'zh-TW': [
      '別搖手機玩我啦，快點專心看書！💫',
      `💢 嗚哇頭好暈～番茄鐘還在倒數耶，${addr}快放下手機專心啦！🌀`,
      '💫 再搖我也不會幫你把進度寫完喔！快回座位衝刺！',
    ],
    'zh-CN': [
      '别摇手机玩我啦，快点专心看书！💫',
      `💢 呜哇头好晕～番茄钟还在倒数耶，${addr}快放下手机专心啦！🌀`,
      '💫 再摇我也不会帮你把进度写完哦！快回座位冲刺！',
    ],
    en: [
      'Stop shaking your phone to play with me—focus on your study! 💫',
      `💢 Whoa, so dizzy~ The Pomodoro timer is still running, ${addr}! Put your phone down and focus! 🌀`,
      "💫 Shaking me won't finish your tasks for you! Eyes back on your work!",
    ],
    ja: [
      'スマホを振って遊ばないで、早く勉強に集中して！💫',
      `💢 うわぁ目が回る～まだポモドーロ中だよ、${addr}！スマホを置いて集中しなさいっ！🌀`,
      '💫 私を揺らしても課題は終わらないわよ！早く作業に戻って！',
    ],
    ko: [
      '폰 흔들면서 장난치지 말고 얼른 공부에 집중해요! 💫',
      `💢 우와 어지러워~ 아직 뽀모도로 진행 중이라구요 ${addr}! 폰 내려놓고 집중! 🌀`,
      '💫 날 흔들어도 과제가 대신 끝나진 않아요! 얼른 집중 모드로 돌아가요!',
    ],
    es: [
      '¡Deja de sacudir el teléfono para jugar conmigo, concéntrate en estudiar! 💫',
      `💢 ¡Qué mareo~ el Pomodoro sigue corriendo, ${addr}! ¡Deja el móvil y enfócate! 🌀`,
      '💫 ¡Sacudirme no terminará tus tareas! ¡Vuelve a concentrarte!',
    ],
    pt: [
      'Pare de sacudir o celular para brincar comigo—foque nos estudos! 💫',
      `💢 Que tontura~ o Pomodoro ainda está rolando, ${addr}! Solte o celular e foco! 🌀`,
      '💫 Me balançar não vai terminar suas tarefas! Volte a se concentrar!',
    ],
    fr: [
      'Arrête de secouer ton téléphone pour jouer avec moi, concentre-toi ! 💫',
      `💢 Ouaaah j’ai le tournis~ le Pomodoro tourne encore, ${addr} ! Pose ton téléphone et au travail ! 🌀`,
      '💫 Me secouer ne finira pas tes devoirs ! Retourne vite te concentrer !',
    ],
    de: [
      'Schüttel nicht das Handy zum Spielen – konzentrier dich aufs Lernen! 💫',
      `💢 Whoa, mir ist schwindelig~ der Pomodoro läuft noch, ${addr}! Handy weglegen und Fokus! 🌀`,
      '💫 Mich zu schütteln erledigt deine Aufgaben nicht! Zurück an die Arbeit!',
    ],
    vi: [
      'Đừng lắc điện thoại nghịch mình nữa, mau tập trung học bài đi nào! 💫',
      `💢 Oaaa chóng mặt quá~ Pomodoro vẫn đang đếm ngược đó ${addr} ơi, đặt máy xuống tập trung mau! 🌀`,
      '💫 Có lắc mình nữa thì bài tập cũng không tự xong đâu nha! Quay lại học thôi!',
    ],
    th: [
      'อย่ามัวเขย่ามือถือเล่นกับฉันสิ รีบตั้งใจอ่านหนังสือเร็วเข้า! 💫',
      `💢 หวาาาเวียนหัว~ ตอนนี้ยังอยู่ในเวลา Pomodoro นะ ${addr} วางมือถือแล้วโฟกัสเร็ว! 🌀`,
      '💫 เขย่าฉันไปงานก็ไม่เสร็จเองหรอกนะ! รีบกลับไปลุยต่อเลย!',
    ],
    id: [
      'Jangan goyang-goyangkan HP buat main denganku, ayo fokus belajar! 💫',
      `💢 Waaah pusing~ timer Pomodoro masih jalan lho ${addr}, taruh HP-mu dan fokus! 🌀`,
      '💫 Menggoyangkanku tidak akan menyelesaikan tugasmu! Ayo kembali fokus!',
    ],
  };

  return dict[lang] || dict['en'];
}

export interface BannerBoostCopy {
  badge2x: string;
  boostTagActive: string;
  giftBoxTooltip: string;
  shopCardTitle: string;
  shopCardDesc: string;
  shopLockedNotice: (hours: number, mins: number) => string;
  shopToggleOnLabel: string;
  shopToggleOffLabel: string;
  modalTitle: string;
  modalDesc: string;
  modalRetroNotice: (diffFish: number) => string;
  btnAccept: string;
  btnDeclineToday: string;
  btnSnooze30d: string;
  toastRetroBonus: (diffFish: number) => string;
  toastActivated: string;
  toastDeclinedToday: string;
  toastSnoozed30d: string;
  toastDisabled: string;
  settingsTitle: string;
  settingsDesc: string;
  settingsBadgeLocked: (hours: number, mins: number) => string;
  settingsBadgeUnlocked: string;
  settingsBadgeOff: string;
  settingsBtnEnable: string;
  settingsBtnLocked: (hours: number, mins: number) => string;
  settingsBtnDisable: string;
}

export function getLocalizedBannerBoostCopy(lang: LanguageCode): BannerBoostCopy {
  const dict: Record<LanguageCode, BannerBoostCopy> = {
    'zh-TW': {
      badge2x: '⚡簽到×2',
      boostTagActive: '⚡ 簽到 ×2',
      giftBoxTooltip: '開啟每日簽到小魚乾 ×2',
      shopCardTitle: '頂端橫幅 · 簽到 ×2',
      shopCardDesc: '顯示頂端橫幅廣告，每日簽到小魚乾翻倍（開啟需維持 24h）',
      shopLockedNotice: (h, m) =>
        `🔒 剩餘 ${h}h ${m}m 可關閉`,
      shopToggleOnLabel: '⚡ 已開啟',
      shopToggleOffLabel: '未開啟',
      modalTitle: '開啟每日簽到小魚乾 ×2？',
      modalDesc:
        '開啟頂端橫幅廣告，每日簽到獎勵翻倍（免費 10🐟 / VIP 20🐟，需維持 24 小時）。',
      modalRetroNotice: (diff) =>
        `💡 今日已簽到，開啟立即補發 +${diff} 🐟`,
      btnAccept: '同意開啟（簽到 ×2）',
      btnDeclineToday: '今日暫不開啟',
      btnSnooze30d: '30 天內不再提示',
      toastRetroBonus: (diff) =>
        `🎉 已開啟簽到 ×2，立即補發 +${diff} 🐟`,
      toastActivated:
        '🎉 已開啟頂端橫幅加成！簽到獎勵已翻倍（免費 10🐟 / VIP 20🐟）',
      toastDeclinedToday:
        '👌 今日已收起禮物盒，隨時可至商城開啟',
      toastSnoozed30d:
        '🔕 30 天內不再主動提示，可隨時至商城開啟',
      toastDisabled: '🔕 已關閉頂端橫幅，簽到恢復為標準獎勵',
      settingsTitle: '頂端橫幅 · 簽到 ×2',
      settingsDesc:
        '顯示頂端橫幅廣告，每日簽到小魚乾翻倍（開啟需維持 24h）',
      settingsBadgeLocked: (h, m) =>
        `🔒 鎖定 (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ 已開啟',
      settingsBadgeOff: '未開啟',
      settingsBtnEnable: '開啟簽到 ×2 加成',
      settingsBtnLocked: (h, m) =>
        `🔒 鎖定中（剩餘 ${h}h ${m}m）`,
      settingsBtnDisable: '關閉頂端橫幅',
    },
    'zh-CN': {
      badge2x: '⚡签到×2',
      boostTagActive: '⚡ 签到 ×2',
      giftBoxTooltip: '开启每日签到小鱼干 ×2',
      shopCardTitle: '顶端横幅 · 签到 ×2',
      shopCardDesc: '显示顶端横幅广告，每日签到小鱼干翻倍（开启需维持 24h）',
      shopLockedNotice: (h, m) =>
        `🔒 剩余 ${h}h ${m}m 可关闭`,
      shopToggleOnLabel: '⚡ 已开启',
      shopToggleOffLabel: '未开启',
      modalTitle: '开启每日签到小鱼干 ×2？',
      modalDesc:
        '开启顶端横幅广告，每日签到奖励翻倍（免费 10🐟 / VIP 20🐟，需维持 24 小时）。',
      modalRetroNotice: (diff) =>
        `💡 今日已签到，开启立即补发 +${diff} 🐟`,
      btnAccept: '同意开启（签到 ×2）',
      btnDeclineToday: '今日暂不开启',
      btnSnooze30d: '30 天内不再提示',
      toastRetroBonus: (diff) =>
        `🎉 已开启签到 ×2，立即补发 +${diff} 🐟`,
      toastActivated:
        '🎉 已开启顶端横幅加成！签到奖励已翻倍（免费 10🐟 / VIP 20🐟）',
      toastDeclinedToday:
        '👌 今日已收起礼物盒，随时可至商城开启',
      toastSnoozed30d:
        '🔕 30 天内不再主动提示，可随时至商城开启',
      toastDisabled: '🔕 已关闭顶端横幅，签到恢复为标准奖励',
      settingsTitle: '顶端横幅 · 签到 ×2',
      settingsDesc:
        '显示顶端横幅广告，每日签到小鱼干翻倍（开启需维持 24h）',
      settingsBadgeLocked: (h, m) =>
        `🔒 锁定 (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ 已开启',
      settingsBadgeOff: '未开启',
      settingsBtnEnable: '开启签到 ×2 加成',
      settingsBtnLocked: (h, m) =>
        `🔒 锁定中（剩余 ${h}h ${m}m）`,
      settingsBtnDisable: '关闭顶端横幅',
    },
    en: {
      badge2x: '⚡Check-in x2',
      boostTagActive: '⚡ 2x Support Boost Active',
      giftBoxTooltip: '🎁 Activate 2x Daily Check-in Fish Boost',
      shopCardTitle: '📺 Top Banner Ad Boost (Check-in Fish x2)',
      shopCardDesc:
        'Displays a banner ad at the top of the screen and unlocks 2x Daily Check-in Dried Fish! (Must remain active for at least 24 hours after enabling before it can be turned off)',
      shopLockedNotice: (h, m) =>
        `🔒 Must remain active for 24h (${h}h ${m}m left before disabling)`,
      shopToggleOnLabel: '⚡ Enabled',
      shopToggleOffLabel: 'Disabled',
      modalTitle: '🎁 Activate 2x Daily Check-in Fish Boost?',
      modalDesc:
        'Enable the top home banner ad to instantly double your daily check-in Dried Fish (Free: 5×2 = 10🐟 / VIP: 10×2 = 20🐟)! ✨ (Must stay active for at least 24 hours after enabling)',
      modalRetroNotice: (diff) =>
        `💡 You already checked in today! Activate now to instantly receive your +${diff} 🐟 2x difference!`,
      btnAccept: '✨ Agree & Enable (Top Banner · 2x Check-in Fish)',
      btnDeclineToday: 'Decline (Not Today)',
      btnSnooze30d: '🔕 Hide for 30 Days',
      toastRetroBonus: (diff) =>
        `🎉 Top Banner Boost enabled! Instantly credited today's 2x check-in bonus +${diff} 🐟!`,
      toastActivated:
        '🎉 Top Banner Boost enabled! Daily check-in Dried Fish is now 2x (Free +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Gift box hidden for today (you can toggle it anytime in the Shop).',
      toastSnoozed30d:
        '🔕 Gift box hidden for 30 days (you can toggle it anytime in the Shop).',
      toastDisabled:
        '🔕 Top home banner disabled. Daily check-in restored to standard 1x rewards.',
      settingsTitle: '📺 Top Banner Ad Boost (Check-in Fish x2)',
      settingsDesc:
        'Displays a banner ad at the top of the screen and unlocks 2x Daily Check-in Dried Fish! (Must remain active for at least 24 hours after enabling before it can be turned off)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Locked (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ Enabled',
      settingsBadgeOff: 'Disabled',
      settingsBtnEnable: '✨ Enable Now (2x Check-in Fish)',
      settingsBtnLocked: (h, m) =>
        `🔒 Must remain active for 24h (${h}h ${m}m left before disabling)`,
      settingsBtnDisable: '🔕 Disable Top Banner (1x Check-in)',
    },
    ja: {
      badge2x: '⚡ログボx2',
      boostTagActive: '⚡ 応援2倍ボーナス発動中（×2）',
      giftBoxTooltip: '🎁 「毎日のログイン小魚×2倍」応援ボーナスを有効化',
      shopCardTitle: '📺 上部バナー広告ボーナス（ログイン小魚 x2）',
      shopCardDesc:
        'ONにすると画面最上部にバナー広告を表示し、毎日のログイン小魚2倍ボーナスを解放します！（ONにした後は最低24時間経過するまでOFFにできません）',
      shopLockedNotice: (h, m) =>
        `🔒 ON後24時間は維持が必要です（残り ${h}時間 ${m}分でOFF可能）`,
      shopToggleOnLabel: '⚡ ON（発動中）',
      shopToggleOffLabel: 'OFF（未設定）',
      modalTitle: '🎁 「毎日ログイン小魚 ×2倍」応援ボーナスをONにしますか？',
      modalDesc:
        'ホーム上部のバナー広告を表示すると、毎日のログイン小魚がすぐ2倍になります（無料 5×2 = 10🐟 ／ VIP 10×2 = 20🐟）！✨（ON後24時間はOFFにできません）',
      modalRetroNotice: (diff) =>
        `💡 本日ログイン済みです！今ONにすると本日の2倍差額 +${diff} 🐟 をその場で即座に付与します！`,
      btnAccept: '✨ 同意してONにする（上部バナー・ログイン小魚×2）',
      btnDeclineToday: 'いいえ（今日は表示しない）',
      btnSnooze30d: '🔕 30日間表示しない',
      toastRetroBonus: (diff) =>
        `🎉 上部バナーボーナスON！本日のログイン2倍ボーナス差額 +${diff} 🐟 を即時付与しました！`,
      toastActivated:
        '🎉 上部バナーボーナスON！毎日のログイン小魚が×2倍（無料 +10🐟 ／ VIP +20🐟）になりました✨',
      toastDeclinedToday:
        '👌 本日はギフト箱を非表示にしました（ショップからいつでもONにできます）',
      toastSnoozed30d:
        '🔕 30日間ギフト箱を非表示にしました（ショップからいつでも手動ONにできます）',
      toastDisabled:
        '🔕 ホーム上部バナーをOFFにしました。ログイン報酬は通常倍率に戻ります。',
      settingsTitle: '📺 上部バナー広告ボーナス（ログイン小魚 x2）',
      settingsDesc:
        'ONにすると画面最上部にバナー広告を表示し、毎日のログイン小魚2倍ボーナスを解放します！（ONにした後は最低24時間経過するまでOFFにできません）',
      settingsBadgeLocked: (h, m) =>
        `🔒 ロック中 (${h}時間${m}分)`,
      settingsBadgeUnlocked: '⚡ ON（発動中）',
      settingsBadgeOff: 'OFF',
      settingsBtnEnable: '✨ 今すぐONにする（ログイン小魚×2）',
      settingsBtnLocked: (h, m) =>
        `🔒 ON後24時間は維持が必要です（残り ${h}時間 ${m}分でOFF可能）`,
      settingsBtnDisable: '🔕 上部バナーをOFFにする',
    },
    ko: {
      badge2x: '⚡출석x2',
      boostTagActive: '⚡ 응원 2배 부스트 적용 중 (×2)',
      giftBoxTooltip: '🎁 일일 출석 멸치 ×2배 응원 부스트 켜기',
      shopCardTitle: '📺 상단 배너 광고 보너스 (출석 멸치 x2)',
      shopCardDesc:
        '켜면 화면 최상단에 배너 광고가 표시되며, 일일 출석 멸치 2배 보너스가 해제됩니다! (켠 후 최소 24시간 동안 유지해야 끌 수 있습니다)',
      shopLockedNotice: (h, m) =>
        `🔒 켠 후 24시간 유지 필요 (${h}시간 ${m}분 후 끄기 가능)`,
      shopToggleOnLabel: '⚡ 켜짐',
      shopToggleOffLabel: '꺼짐',
      modalTitle: '🎁 「일일 출석 멸치 ×2배」 응원 부스트를 켤까요?',
      modalDesc:
        '홈 상단 배너 광고를 켜면 일일 출석 멸치가 즉시 2배가 됩니다 (무료 5×2 = 10🐟 ／ VIP 10×2 = 20🐟)! ✨ (켠 후 24시간 동안 유지 필요)',
      modalRetroNotice: (diff) =>
        `💡 오늘 이미 출석하셨네요! 지금 켜면 오늘치 2배 차액 +${diff} 🐟를 즉시 추가 지급해 드려요!`,
      btnAccept: '✨ 동의하고 켜기 (상단 배너 · 출석 멸치 ×2)',
      btnDeclineToday: '거절 (오늘은 열지 않기)',
      btnSnooze30d: '🔕 30일 동안 보지 않기',
      toastRetroBonus: (diff) =>
        `🎉 상단 배너 부스트 활성화! 오늘 출석 2배 추가 보상 +${diff} 🐟가 즉시 지급되었습니다!`,
      toastActivated:
        '🎉 상단 배너 부스트 활성화! 일일 출석 멸치가 ×2배(무료 +10🐟 ／ VIP +20🐟)로 업그레이드되었어요✨',
      toastDeclinedToday:
        '👌 오늘은 선물상자를 숨겼어요 (상점에서 언제든 켤 수 있어요)',
      toastSnoozed30d:
        '🔕 30일 동안 선물상자를 숨겼어요 (상점에서 언제든 직접 켤 수 있어요)',
      toastDisabled:
        '🔕 홈 상단 배너를 껐습니다. 일일 출석 보상이 기본 1배로 돌아갑니다.',
      settingsTitle: '📺 상단 배너 광고 보너스 (출석 멸치 x2)',
      settingsDesc:
        '켜면 화면 최상단에 배너 광고가 표시되며, 일일 출석 멸치 2배 보너스가 해제됩니다! (켠 후 최소 24시간 동안 유지해야 끌 수 있습니다)',
      settingsBadgeLocked: (h, m) =>
        `🔒 잠금 (${h}시간 ${m}분)`,
      settingsBadgeUnlocked: '⚡ 켜짐',
      settingsBadgeOff: '꺼짐',
      settingsBtnEnable: '✨ 지금 켜기 (출석 멸치 ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 켠 후 24시간 유지 필요 (${h}시간 ${m}분 후 끄기 가능)`,
      settingsBtnDisable: '🔕 상단 배너 끄기 (1배로 복귀)',
    },
    es: {
      badge2x: '⚡Check-in x2',
      boostTagActive: '⚡ Bono Apoyo ×2 Activo',
      giftBoxTooltip: '🎁 Activar bono ×2 de pescaditos diarios',
      shopCardTitle: '📺 Bono de Anuncio Superior (Pescaditos de Check-in x2)',
      shopCardDesc:
        '¡Muestra un anuncio de banner en la parte superior y desbloquea el doble (2x) de pescaditos en el check-in diario! (Debe permanecer activo al menos 24 horas antes de poder desactivarse)',
      shopLockedNotice: (h, m) =>
        `🔒 Debe mantenerse 24h activo (quedan ${h}h ${m}m para desactivar)`,
      shopToggleOnLabel: '⚡ Activado',
      shopToggleOffLabel: 'Desactivado',
      modalTitle: '🎁 ¿Activar Bono ×2 de Pescaditos en Check-in Diario?',
      modalDesc:
        'Activa el banner superior para duplicar al instante tus pescaditos diarios (Gratis: 5×2 = 10🐟 / VIP: 10×2 = 20🐟). ✨ (Se mantiene activo al menos 24 horas)',
      modalRetroNotice: (diff) =>
        `💡 ¡Ya hiciste check-in hoy! Actívalo ahora y recibe +${diff} 🐟 al instante.`,
      btnAccept: '✨ Aceptar y Activar (Banner · Pescaditos ×2)',
      btnDeclineToday: 'Rechazar (Hoy no)',
      btnSnooze30d: '🔕 No mostrar por 30 días',
      toastRetroBonus: (diff) =>
        `🎉 ¡Bono de banner activado! ¡Recibiste +${diff} 🐟 extra del check-in de hoy!`,
      toastActivated:
        '🎉 ¡Bono de banner activado! Check-in diario duplicado (Gratis +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Caja oculta por hoy (puedes activarla en la Tienda cuando quieras).',
      toastSnoozed30d:
        '🔕 Caja oculta por 30 días (puedes activarla en la Tienda cuando quieras).',
      toastDisabled: '🔕 Banner superior desactivado. Check-in vuelve a ×1.',
      settingsTitle: '📺 Bono de Anuncio Superior (Check-in x2)',
      settingsDesc:
        '¡Muestra un anuncio de banner en la parte superior y desbloquea el doble (2x) de pescaditos en el check-in diario! (Debe permanecer activo al menos 24 horas antes de poder desactivarse)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Bloqueado (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ Activado',
      settingsBadgeOff: 'Desactivado',
      settingsBtnEnable: '✨ Activar Ahora (Check-in ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Debe mantenerse 24h activo (quedan ${h}h ${m}m para desactivar)`,
      settingsBtnDisable: '🔕 Desactivar Banner Superior',
    },
    pt: {
      badge2x: '⚡Check-in x2',
      boostTagActive: '⚡ Bônus Apoio ×2 Ativo',
      giftBoxTooltip: '🎁 Ativar bônus ×2 de peixinhos no check-in',
      shopCardTitle: '📺 Bônus de Banner Superior (Peixinhos de Check-in x2)',
      shopCardDesc:
        'Exibe um anúncio de banner no topo da tela e desbloqueia 2x peixinhos no check-in diário! (Deve permanecer ativo por pelo menos 24 horas após ativar antes de poder ser desativado)',
      shopLockedNotice: (h, m) =>
        `🔒 Deve permanecer ativo por 24h (restam ${h}h ${m}m para desativar)`,
      shopToggleOnLabel: '⚡ Ativado',
      shopToggleOffLabel: 'Desativado',
      modalTitle: '🎁 Ativar Bônus ×2 de Peixinhos no Check-in Diário?',
      modalDesc:
        'Ative o banner superior para dobrar na hora os peixinhos do check-in diário (Grátis: 5×2 = 10🐟 / VIP: 10×2 = 20🐟)! ✨ (Permanece ativo por pelo menos 24 horas)',
      modalRetroNotice: (diff) =>
        `💡 Você já fez check-in hoje! Ative agora e receba +${diff} 🐟 na hora!`,
      btnAccept: '✨ Concordar e Ativar (Banner · Peixinhos ×2)',
      btnDeclineToday: 'Recusar (Hoje não)',
      btnSnooze30d: '🔕 Ocultar por 30 dias',
      toastRetroBonus: (diff) =>
        `🎉 Bônus de banner ativado! Você recebeu +${diff} 🐟 extras do check-in de hoje!`,
      toastActivated:
        '🎉 Bônus de banner ativado! Peixinhos diários em dobro (Grátis +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Presente oculto hoje (ative quando quiser na Loja).',
      toastSnoozed30d:
        '🔕 Presente oculto por 30 dias (ative quando quiser na Loja).',
      toastDisabled: '🔕 Banner superior desativado. Check-in voltou para ×1.',
      settingsTitle: '📺 Bônus de Banner Superior (Check-in x2)',
      settingsDesc:
        'Exibe um anúncio de banner no topo da tela e desbloqueia 2x peixinhos no check-in diário! (Deve permanecer ativo por pelo menos 24 horas após ativar antes de poder ser desativado)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Bloqueado (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ Ativado',
      settingsBadgeOff: 'Desativado',
      settingsBtnEnable: '✨ Ativar Agora (Check-in ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Deve permanecer ativo por 24h (restam ${h}h ${m}m para desativar)`,
      settingsBtnDisable: '🔕 Desativar Banner Superior',
    },
    fr: {
      badge2x: '⚡Bonus x2',
      boostTagActive: '⚡ Boost Soutien ×2 Actif',
      giftBoxTooltip: '🎁 Activer le bonus ×2 poissons quotidiens',
      shopCardTitle: '📺 Bonus Bannière Publicitaire (Poissons de Connexion x2)',
      shopCardDesc:
        'Affiche une bannière publicitaire tout en haut de l’écran et débloque le bonus ×2 poissons de connexion quotidienne ! (Doit rester actif au moins 24 heures avant de pouvoir être désactivé)',
      shopLockedNotice: (h, m) =>
        `🔒 Maintien de 24h requis (${h}h ${m}m restantes avant désactivation)`,
      shopToggleOnLabel: '⚡ Activé',
      shopToggleOffLabel: 'Désactivé',
      modalTitle: '🎁 Activer le Boost ×2 Poissons de Connexion ?',
      modalDesc:
        'Activez la bannière supérieure pour doubler vos poissons quotidiens (Gratuit : 5×2 = 10🐟 / VIP : 10×2 = 20🐟) ! ✨ (Reste actif au moins 24h)',
      modalRetroNotice: (diff) =>
        `💡 Déjà connecté aujourd’hui ! Activez maintenant pour recevoir immédiatement +${diff} 🐟 !`,
      btnAccept: '✨ Accepter & Activer (Bannière · Poissons ×2)',
      btnDeclineToday: 'Refuser (Pas aujourd’hui)',
      btnSnooze30d: '🔕 Masquer pendant 30 jours',
      toastRetroBonus: (diff) =>
        `🎉 Bonus bannière activé ! Bonus de +${diff} 🐟 crédité immédiatement !`,
      toastActivated:
        '🎉 Bonus bannière activé ! Connexion quotidienne doublée (Gratuit +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Cadeau masqué pour aujourd’hui (activable dans la Boutique).',
      toastSnoozed30d:
        '🔕 Cadeau masqué 30 jours (activable dans la Boutique).',
      toastDisabled: '🔕 Bannière supérieure désactivée. Bonus remis à ×1.',
      settingsTitle: '📺 Bonus Bannière Publicitaire (Connexion ×2)',
      settingsDesc:
        'Affiche une bannière publicitaire tout en haut de l’écran et débloque le bonus ×2 poissons de connexion quotidienne ! (Doit rester actif au moins 24 heures avant de pouvoir être désactivé)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Verrouillé (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ Activé',
      settingsBadgeOff: 'Désactivé',
      settingsBtnEnable: '✨ Activer (Poissons ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Maintien de 24h requis (${h}h ${m}m restantes avant désactivation)`,
      settingsBtnDisable: '🔕 Désactiver la Bannière',
    },
    de: {
      badge2x: '⚡Login x2',
      boostTagActive: '⚡ 2× Support-Boost Aktiv',
      giftBoxTooltip: '🎁 Täglichen 2× Trockenfisch-Boost aktivieren',
      shopCardTitle: '📺 Top-Banner-Werbebonus (Check-in-Fische x2)',
      shopCardDesc:
        'Zeigt oben auf dem Bildschirm ein Werbebanner an und schaltet 2× tägliche Check-in-Trockenfische frei! (Muss nach dem Einschalten mindestens 24 Stunden aktiv bleiben)',
      shopLockedNotice: (h, m) =>
        `🔒 Nach Aktivierung 24 Std. gesperrt (noch ${h} Std. ${m} Min. bis zum Ausschalten)`,
      shopToggleOnLabel: '⚡ Aktiviert',
      shopToggleOffLabel: 'Deaktiviert',
      modalTitle: '🎁 Täglichen Check-in-Fisch ×2 Boost aktivieren?',
      modalDesc:
        'Aktiviere das obere Banner, um sofort deine täglichen Check-in-Fische zu verdoppeln (Gratis: 5×2 = 10🐟 / VIP: 10×2 = 20🐟)! ✨ (Bleibt mindestens 24 Std. aktiv)',
      modalRetroNotice: (diff) =>
        `💡 Heute schon eingecheckt! Jetzt aktivieren und sofort +${diff} 🐟 Differenz erhalten!`,
      btnAccept: '✨ Zustimmen & Aktivieren (Banner · Fische ×2)',
      btnDeclineToday: 'Ablehnen (Heute nicht)',
      btnSnooze30d: '🔕 30 Tage nicht mehr anzeigen',
      toastRetroBonus: (diff) =>
        `🎉 Top-Banner-Boost aktiv! Sofort +${diff} 🐟 Check-in-Bonus gutgeschrieben!`,
      toastActivated:
        '🎉 Top-Banner-Boost aktiv! Täglicher Check-in jetzt ×2 (Gratis +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Geschenkbox für heute ausgeblendet (jederzeit im Shop aktivierbar).',
      toastSnoozed30d:
        '🔕 Geschenkbox für 30 Tage ausgeblendet (jederzeit im Shop aktivierbar).',
      toastDisabled: '🔕 Oberes Banner deaktiviert. Check-in wieder auf ×1.',
      settingsTitle: '📺 Top-Banner-Werbebonus (Check-in-Fische ×2)',
      settingsDesc:
        'Zeigt oben auf dem Bildschirm ein Werbebanner an und schaltet 2× tägliche Check-in-Trockenfische frei! (Muss nach dem Einschalten mindestens 24 Stunden aktiv bleiben)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Gesperrt (${h}h ${m}m)`,
      settingsBadgeUnlocked: '⚡ Aktiviert',
      settingsBadgeOff: 'Deaktiviert',
      settingsBtnEnable: '✨ Jetzt aktivieren (Check-in ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Nach Aktivierung 24 Std. gesperrt (noch ${h} Std. ${m} Min. bis zum Ausschalten)`,
      settingsBtnDisable: '🔕 Oberes Banner ausschalten',
    },
    vi: {
      badge2x: '⚡Điểm danh x2',
      boostTagActive: '⚡ Đang bật Tiếp Sức ×2',
      giftBoxTooltip: '🎁 Bật nhân đôi cá khô điểm danh hằng ngày (×2)',
      shopCardTitle: '📺 Thưởng Quảng Cáo Đầu Trang (Cá Khô Điểm Danh x2)',
      shopCardDesc:
        'Khi bật sẽ hiển thị quảng cáo biểu ngữ ở trên cùng màn hình và mở khóa thưởng ×2 cá khô điểm danh hằng ngày! (Sau khi bật cần duy trì ít nhất 24 giờ mới có thể tắt)',
      shopLockedNotice: (h, m) =>
        `🔒 Cần duy trì 24 giờ sau khi bật (còn ${h} giờ ${m} phút mới có thể tắt)`,
      shopToggleOnLabel: '⚡ Đã bật',
      shopToggleOffLabel: 'Chưa bật',
      modalTitle: '🎁 Bật Tiếp Sức «Cá Khô Điểm Danh ×2»?',
      modalDesc:
        'Bật biểu ngữ đầu trang chủ để nhân đôi ngay cá khô điểm danh hằng ngày (Miễn phí 5×2 = 10🐟 / VIP 10×2 = 20🐟)! ✨ (Cần duy trì ít nhất 24 giờ sau khi bật)',
      modalRetroNotice: (diff) =>
        `💡 Hôm nay bạn đã điểm danh! Bật ngay để nhận bù tức thì +${diff} 🐟!`,
      btnAccept: '✨ Đồng ý bật (Biểu ngữ · Cá khô ×2)',
      btnDeclineToday: 'Từ chối (Hôm nay tạm ẩn)',
      btnSnooze30d: '🔕 Ẩn trong 30 ngày',
      toastRetroBonus: (diff) =>
        `🎉 Đã bật thưởng biểu ngữ đầu trang! Nhận bù ngay phần thưởng nhân đôi hôm nay +${diff} 🐟!`,
      toastActivated:
        '🎉 Đã bật thưởng biểu ngữ đầu trang! Điểm danh hằng ngày đã nâng lên ×2 (Miễn phí +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Đã ẩn hộp quà hôm nay (có thể bật lại bất cứ lúc nào trong Cửa hàng).',
      toastSnoozed30d:
        '🔕 Đã ẩn hộp quà 30 ngày (có thể bật lại trong Cửa hàng).',
      toastDisabled: '🔕 Đã tắt biểu ngữ đầu trang. Điểm danh trở về mức ×1.',
      settingsTitle: '📺 Thưởng Quảng Cáo Đầu Trang (Điểm Danh ×2)',
      settingsDesc:
        'Khi bật sẽ hiển thị quảng cáo biểu ngữ ở trên cùng màn hình và mở khóa thưởng ×2 cá khô điểm danh hằng ngày! (Sau khi bật cần duy trì ít nhất 24 giờ mới có thể tắt)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Đang khóa (${h}g ${m}p)`,
      settingsBadgeUnlocked: '⚡ Đã bật',
      settingsBadgeOff: 'Chưa bật',
      settingsBtnEnable: '✨ Bật ngay (Cá khô ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Cần duy trì 24 giờ sau khi bật (còn ${h} giờ ${m} phút mới có thể tắt)`,
      settingsBtnDisable: '🔕 Tắt biểu ngữ đầu trang',
    },
    th: {
      badge2x: '⚡เช็คอินx2',
      boostTagActive: '⚡ โบนัสซัพพอร์ต ×2 ทำงานอยู่',
      giftBoxTooltip: '🎁 เปิดโบนัสปลาแห้งเช็คอินรายวัน ×2 เท่า',
      shopCardTitle: '📺 โบนัสโฆษณาแบนเนอร์ด้านบน (ปลาแห้งเช็คอิน x2)',
      shopCardDesc:
        'เมื่อเปิดจะแสดงโฆษณาแบนเนอร์ที่ด้านบนสุดของหน้าจอ พร้อมปลดล็อกโบนัสปลาแห้งเช็คอินรายวัน 2 เท่า! (หลังเปิดใช้งานต้องคงไว้อย่างน้อย 24 ชั่วโมงจึงจะปิดได้)',
      shopLockedNotice: (h, m) =>
        `🔒 ต้องเปิดไว้อย่างน้อย 24 ชั่วโมง (เหลืออีก ${h} ชม. ${m} นาทีจึงจะปิดได้)`,
      shopToggleOnLabel: '⚡ เปิดแล้ว',
      shopToggleOffLabel: 'ยังไม่เปิด',
      modalTitle: '🎁 เปิดโบนัส «ปลาแห้งเช็คอินรายวัน ×2» ไหม?',
      modalDesc:
        'เปิดแสดงแบนเนอร์ด้านบนหน้าหลัก รับปลาแห้งเช็คอินรายวัน ×2 ทันที (สายฟรี 5×2 = 10🐟 / VIP 10×2 = 20🐟)! ✨ (หลังเปิดต้องคงไว้อย่างน้อย 24 ชม.)',
      modalRetroNotice: (diff) =>
        `💡 วันนี้คุณเช็คอินไปแล้ว! เปิดตอนนี้รับส่วนต่างเพิ่มทันที +${diff} 🐟!`,
      btnAccept: '✨ ตกลงเปิดใช้งาน (แบนเนอร์ · ปลาแห้ง ×2)',
      btnDeclineToday: 'ปฏิเสธ (วันนี้ยังไม่เปิด)',
      btnSnooze30d: '🔕 ไม่แสดงอีกใน 30 วัน',
      toastRetroBonus: (diff) =>
        `🎉 เปิดโบนัสแบนเนอร์ด้านบนแล้ว! รับโบนัสส่วนต่างวันนี้ทันที +${diff} 🐟!`,
      toastActivated:
        '🎉 เปิดโบนัสแบนเนอร์ด้านบนแล้ว! เช็คอินรายวันอัปเกรดเป็น ×2 (ฟรี +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 ซ่อนกล่องของขวัญสำหรับวันนี้แล้ว (เปิดเองได้ตลอดในร้านค้า)',
      toastSnoozed30d:
        '🔕 ซ่อนกล่องของขวัญ 30 วันแล้ว (เปิดเองได้ตลอดในร้านค้า)',
      toastDisabled: '🔕 ปิดแบนเนอร์ด้านบนแล้ว รางวัลเช็คอินกลับเป็นปกติ ×1',
      settingsTitle: '📺 โบนัสโฆษณาแบนเนอร์ด้านบน (ปลาแห้งเช็คอิน ×2)',
      settingsDesc:
        'เมื่อเปิดจะแสดงโฆษณาแบนเนอร์ที่ด้านบนสุดของหน้าจอ พร้อมปลดล็อกโบนัสปลาแห้งเช็คอินรายวัน 2 เท่า! (หลังเปิดใช้งานต้องคงไว้อย่างน้อย 24 ชั่วโมงจึงจะปิดได้)',
      settingsBadgeLocked: (h, m) =>
        `🔒 ล็อกอยู่ (${h}ชม. ${m}น.)`,
      settingsBadgeUnlocked: '⚡ เปิดแล้ว',
      settingsBadgeOff: 'ยังไม่เปิด',
      settingsBtnEnable: '✨ เปิดใช้งานทันที (ปลาแห้ง ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 ต้องเปิดไว้อย่างน้อย 24 ชั่วโมง (เหลืออีก ${h} ชม. ${m} นาทีจึงจะปิดได้)`,
      settingsBtnDisable: '🔕 ปิดแบนเนอร์ด้านบน',
    },
    id: {
      badge2x: '⚡Check-in x2',
      boostTagActive: '⚡ Boost Dukungan ×2 Aktif',
      giftBoxTooltip: '🎁 Aktifkan Boost Ikan Kering Check-in Harian ×2',
      shopCardTitle: '📺 Bonus Iklan Banner Atas (Ikan Kering Check-in x2)',
      shopCardDesc:
        'Saat diaktifkan akan menampilkan iklan banner di bagian paling atas layar dan membuka bonus 2x Ikan Kering check-in harian! (Harus tetap aktif minimal 24 jam setelah dinyalakan sebelum dapat dimatikan)',
      shopLockedNotice: (h, m) =>
        `🔒 Harus aktif minimal 24 jam (tersisa ${h} jam ${m} menit sebelum bisa dimatikan)`,
      shopToggleOnLabel: '⚡ Aktif',
      shopToggleOffLabel: 'Nonaktif',
      modalTitle: '🎁 Aktifkan Boost «Ikan Kering Check-in Harian ×2»?',
      modalDesc:
        'Aktifkan banner atas beranda untuk langsung menggandakan Ikan Kering check-in harian (Gratis 5×2 = 10🐟 / VIP 10×2 = 20🐟)! ✨ (Tetap aktif minimal 24 jam setelah dinyalakan)',
      modalRetroNotice: (diff) =>
        `💡 Kamu sudah check-in hari ini! Aktifkan sekarang & langsung terima selisih +${diff} 🐟!`,
      btnAccept: '✨ Setuju & Aktifkan (Banner · Ikan ×2)',
      btnDeclineToday: 'Tolak (Jangan Hari Ini)',
      btnSnooze30d: '🔕 Jangan Tampilkan 30 Hari',
      toastRetroBonus: (diff) =>
        `🎉 Bonus Banner Atas aktif! Selisih bonus check-in hari ini +${diff} 🐟 langsung masuk!`,
      toastActivated:
        '🎉 Bonus Banner Atas aktif! Ikan Kering check-in harian naik jadi ×2 (Gratis +10🐟 / VIP +20🐟) ✨',
      toastDeclinedToday:
        '👌 Kotak hadiah disembunyikan hari ini (bisa diaktifkan kapan saja di Toko).',
      toastSnoozed30d:
        '🔕 Kotak hadiah disembunyikan 30 hari (bisa diaktifkan kapan saja di Toko).',
      toastDisabled:
        '🔕 Banner atas dinonaktifkan. Hadiah check-in kembali normal ×1.',
      settingsTitle: '📺 Bonus Iklan Banner Atas (Ikan Check-in ×2)',
      settingsDesc:
        'Saat diaktifkan akan menampilkan iklan banner di bagian paling atas layar dan membuka bonus 2x Ikan Kering check-in harian! (Harus tetap aktif minimal 24 jam setelah dinyalakan sebelum dapat dimatikan)',
      settingsBadgeLocked: (h, m) =>
        `🔒 Terkunci (${h}j ${m}m)`,
      settingsBadgeUnlocked: '⚡ Aktif',
      settingsBadgeOff: 'Nonaktif',
      settingsBtnEnable: '✨ Aktifkan Sekarang (Ikan ×2)',
      settingsBtnLocked: (h, m) =>
        `🔒 Harus aktif minimal 24 jam (tersisa ${h} jam ${m} menit sebelum bisa dimatikan)`,
      settingsBtnDisable: '🔕 Matikan Banner Atas',
    },
  };

  return dict[lang] || dict['en'];
}

export interface WallpaperFocusCopy {
  focusLabel: string;
  focusPausedLabel: string;
  focusCompleteLine: string;
  focusScoldLines: string[];
  pauseNotifTitle: string;
  pauseNotifBody: string;
  pauseNotifAction: string;
  distractionReturnBubble: string;
  fallbackIdleLines: string[];
  fallbackHappyLines: string[];
  fallbackAngryLines: string[];
  fallbackPanicLines: string[];
}

export function getLocalizedWallpaperFocusCopy(
  lang: LanguageCode,
  userTitle?: string
): WallpaperFocusCopy {
  const addr =
    userTitle?.trim() ||
    (lang === 'ja'
      ? '相棒'
      : lang === 'ko'
      ? '파트너'
      : lang === 'zh-TW'
      ? '夥伴'
      : lang === 'zh-CN'
      ? '伙伴'
      : 'Partner');

  const dict: Record<LanguageCode, WallpaperFocusCopy> = {
    'zh-TW': {
      focusLabel: '專注中',
      focusPausedLabel: '已暫停',
      focusCompleteLine: `🎉 太棒了！${addr}完成專注目標囉，快回 App 領取小魚乾獎勵吧✨`,
      focusScoldLines: [
        '分心的話，學習效率可是會減半的！💢',
        `💢 喂～！番茄鐘還在倒數耶，${addr}不准偷滑桌面戳我啦！`,
        '📖 快放下手機回去專心衝刺！完成後再來摸摸我嘛！💢',
        `💢 抓包${addr}偷分心囉！先把這輪番茄鐘目標達成啦！`,
      ],
      pauseNotifTitle: '⏸ 番茄鐘倒數已暫停（{time}）',
      pauseNotifBody: '不要分心玩手機喔！快回 ChibiMate 陪 {name} 繼續專注🍅',
      pauseNotifAction: '▶ 回去繼續專注',
      distractionReturnBubble: `💢 抓到${addr}分心玩手機囉！倒數已暫停在 {time}，快按繼續專注吧🍅`,
      fallbackIdleLines: [
        `今天也要一直陪在${addr}身邊喔～✨`,
        `${addr}累了隨時摸摸我的頭充電吧！`,
      ],
      fallbackHappyLines: [
        `嘿嘿～謝謝${addr}摸摸我的頭！💕`,
        `只要能陪著${addr}，心情就超好！✨`,
        `蹭蹭${addr}～今天也一起加油吧！🎵`,
      ],
      fallbackAngryLines: [
        `哼！${addr}再連戳我就要鼓起臉頰生氣囉！💢`,
        `嗚～別一直狂戳我的臉頰啦！💢`,
      ],
      fallbackPanicLines: [
        `哇啊啊～天旋地轉的，${addr}饒了我吧！💫`,
        `頭好暈喔＠＠ 眼睛都變成蚊香了啦…💦`,
      ],
    },
    'zh-CN': {
      focusLabel: '专注中',
      focusPausedLabel: '已暂停',
      focusCompleteLine: `🎉 太棒了！${addr}完成专注目标啦，快回 App 领取小鱼干奖励吧✨`,
      focusScoldLines: [
        '分心的话，学习效率可是会减半的！💢',
        `💢 喂～！番茄钟还在倒计时呢，${addr}不准偷滑桌面戳我啦！`,
        '📖 快放下手机回去专心冲刺！完成后再来摸摸我嘛！💢',
        `💢 抓包${addr}偷分心咯！先把这轮番茄钟目标达成啦！`,
      ],
      pauseNotifTitle: '⏸ 番茄钟倒计时已暂停（{time}）',
      pauseNotifBody: '不要分心玩手机哦！快回 ChibiMate 陪 {name} 继续专注🍅',
      pauseNotifAction: '▶ 回去继续专注',
      distractionReturnBubble: `💢 抓到${addr}分心玩手机咯！倒计时已暂停在 {time}，快按继续专注吧🍅`,
      fallbackIdleLines: [
        `今天也要一直陪在${addr}身边哦～✨`,
        `${addr}累了随时摸摸我的头充电吧！`,
      ],
      fallbackHappyLines: [
        `嘿嘿～谢谢${addr}摸摸我的头！💕`,
        `只要能陪着${addr}，心情就超好！✨`,
        `蹭蹭${addr}～今天也一起加油吧！🎵`,
      ],
      fallbackAngryLines: [
        `哼！${addr}再连戳我就要鼓起脸颊生气咯！💢`,
        `呜～别一直狂戳我的脸颊啦！💢`,
      ],
      fallbackPanicLines: [
        `哇啊啊～天旋地转的，${addr}饶了我吧！💫`,
        `头好晕哦＠＠ 眼睛都变成蚊香了啦…💦`,
      ],
    },
    en: {
      focusLabel: 'Focusing',
      focusPausedLabel: 'Paused',
      focusCompleteLine: `🎉 Awesome job, ${addr}! Focus session complete—open the app to claim your Dried Fish! ✨`,
      focusScoldLines: [
        'Getting distracted will cut your study efficiency in half! 💢',
        `💢 Hey~! Your Pomodoro timer is still running, ${addr}! No poking me on the home screen!`,
        '📖 Eyes back on your task! You can headpat me after the timer finishes! 💢',
        `💢 Caught you slacking off, ${addr}! Finish this focus round first!`,
      ],
      pauseNotifTitle: '⏸ Pomodoro Paused ({time})',
      pauseNotifBody: "Don't get distracted playing on your phone! Come back to focus with {name} 🍅",
      pauseNotifAction: '▶ Resume Focus',
      distractionReturnBubble: `💢 Caught ${addr} getting distracted on your phone! Timer paused at {time}—tap Resume to keep going 🍅`,
      fallbackIdleLines: [
        `Staying right by ${addr}'s side today too~ ✨`,
        `Tap my head anytime you need a little boost, ${addr}!`,
      ],
      fallbackHappyLines: [
        `Hehe~ Thanks for the headpats, ${addr}! 💕`,
        `Being here with ${addr} makes me super happy! ✨`,
        `Yay~ Let's do our best together today, ${addr}! 🎵`,
      ],
      fallbackAngryLines: [
        `Hmph! Stop spam-poking me, ${addr}, or I'll pout! 💢`,
        `Hey~ My cheeks aren't a stress ball! 💢`,
      ],
      fallbackPanicLines: [
        `Waaah~ Everything's spinning, have mercy ${addr}! 💫`,
        `So dizzy @@ My eyes are turning into swirls... 💦`,
      ],
    },
    ja: {
      focusLabel: '集中モード',
      focusPausedLabel: '一時停止',
      focusCompleteLine: `🎉 やったね${addr}！集中目標達成だよ！アプリに戻ってお魚報酬を受け取ろう✨`,
      focusScoldLines: [
        'よそ見すると、勉強の効率が半分になっちゃうよ！💢',
        `💢 こらーっ！まだポモドーロ中だよ${addr}！ホーム画面で私をつつかないで！`,
        '📖 スマホを置いて作業に戻って！終わったらたくさん撫でていいから！💢',
        `💢 サボり現行犯だよ${addr}！まずはこの集中タイマーをやり切ろう！`,
      ],
      pauseNotifTitle: '⏸ タイマーを一時停止（{time}）',
      pauseNotifBody: 'スマホをいじってよそ見しないで！ChibiMateに戻って{name}と集中しよう🍅',
      pauseNotifAction: '▶ 集中を再開',
      distractionReturnBubble: `💢 スマホでよそ見してたでしょ${addr}！タイマーは {time} で止まってるよ、再開しよう🍅`,
      fallbackIdleLines: [
        `今日もずっと${addr}のそばにいるからね～✨`,
        `疲れたら私をなでなでして癒やされてね、${addr}！`,
      ],
      fallbackHappyLines: [
        `えへへ～なでなでありがとう、${addr}！💕`,
        `${addr}と一緒だとご機嫌なんだ～！✨`,
        `今日も一緒にがんばろうね、${addr}！🎵`,
      ],
      fallbackAngryLines: [
        `むーっ！連打でつついたら怒っちゃうよ、${addr}！💢`,
        `ほっぺをつつきすぎだよぉ～！💢`,
      ],
      fallbackPanicLines: [
        `うわぁ～目が回るよぉ、${addr}許して～！💫`,
        `くらくらする…おめめがグルグルになっちゃう💦`,
      ],
    },
    ko: {
      focusLabel: '집중 중',
      focusPausedLabel: '일시정지',
      focusCompleteLine: `🎉 멋져요 ${addr}! 집중 목표 완료! 앱으로 돌아가 멸치 보상을 받으세요✨`,
      focusScoldLines: [
        '한눈팔면 공부 효율이 반으로 줄어든다구요! 💢',
        `💢 어이~! 아직 뽀모도로 타이머 돌아가는 중이에요 ${addr}! 홈 화면에서 찌르기 금지!`,
        '📖 얼른 폰 내려놓고 다시 집중! 끝나고 나서 쓰다듬어 주세요! 💢',
        `💢 딴짓 딱 걸렸어요 ${addr}! 이번 집중 시간부터 끝내자구요!`,
      ],
      pauseNotifTitle: '⏸ 뽀모도로 일시정지됨 ({time})',
      pauseNotifBody: '딴짓하며 휴대폰 보지 마세요! ChibiMate로 돌아와 {name}와 계속 집중해요 🍅',
      pauseNotifAction: '▶ 다시 집중하기',
      distractionReturnBubble: `💢 ${addr} 휴대폰 보며 딴짓한 거 다 들켰어요! 타이머가 {time}에 멈췄으니 재개하세요 🍅`,
      fallbackIdleLines: [
        `오늘도 ${addr} 곁에서 함께할게요~ ✨`,
        `지칠 땐 언제든 제 머리를 쓰다듬어 주세요, ${addr}!`,
      ],
      fallbackHappyLines: [
        `헤헤~ 쓰다듬어 줘서 고마워요, ${addr}! 💕`,
        `${addr}랑 함께라서 기분 최고예요! ✨`,
        `오늘도 우리 같이 힘내요, ${addr}! 🎵`,
      ],
      fallbackAngryLines: [
        `흥! 그렇게 연속으로 찌르면 삐질 거예요, ${addr}! 💢`,
        `우웅~ 볼 자꾸 찌르지 마세요! 💢`,
      ],
      fallbackPanicLines: [
        `와아아~ 세상이 빙글빙글 돌아요, 살려줘요 ${addr}! 💫`,
        `어지러워요@@ 눈이 뱅글뱅글 돌고 있어요…💦`,
      ],
    },
    es: {
      focusLabel: 'Enfoque',
      focusPausedLabel: 'En pausa',
      focusCompleteLine: `🎉 ¡Genial, ${addr}! ¡Sesión completada! Abre la app por tus pescaditos ✨`,
      focusScoldLines: [
        '¡Si te distraes, tu eficiencia de estudio se reducirá a la mitad! 💢',
        `💢 ¡Oye, ${addr}! El Pomodoro sigue corriendo, ¡no te distraigas tocándome!`,
        '📖 ¡Vuelve a concentrarte! ¡Cuando termine el tiempo podrás acariciarme! 💢',
      ],
      pauseNotifTitle: '⏸ Pomodoro en pausa ({time})',
      pauseNotifBody: '¡No te distraigas jugando con el móvil! Vuelve con {name} para concentrarte 🍅',
      pauseNotifAction: '▶ Reanudar enfoque',
      distractionReturnBubble: `💢 ¡Te pillé distrayéndote con el móvil, ${addr}! Pausa en {time}, pulsa reanudar 🍅`,
      fallbackIdleLines: [`¡Hoy también te acompaño, ${addr}! ✨`],
      fallbackHappyLines: [
        `¡Jeje~ gracias por los mimos, ${addr}! 💕`,
        `¡Qué alegría estar contigo hoy, ${addr}! ✨`,
      ],
      fallbackAngryLines: [`¡Oye, no me pinches tan rápido, ${addr}! 💢`],
      fallbackPanicLines: [`¡Uaaah, qué mareo ${addr}, todo da vueltas! 💫`],
    },
    pt: {
      focusLabel: 'Focando',
      focusPausedLabel: 'Pausado',
      focusCompleteLine: `🎉 Mandou bem, ${addr}! Foco concluído—abra o app para pegar seus peixinhos ✨`,
      focusScoldLines: [
        'Se você se distrair, sua eficiência nos estudos cai pela metade! 💢',
        `💢 Ei, ${addr}! O Pomodoro ainda está rolando, nada de ficar me cutucando!`,
        '📖 Volte logo aos estudos! Depois que acabar você me faz carinho! 💢',
      ],
      pauseNotifTitle: '⏸ Pomodoro pausado ({time})',
      pauseNotifBody: 'Não se distraia mexendo no celular! Volte para focar com {name} 🍅',
      pauseNotifAction: '▶ Retomar foco',
      distractionReturnBubble: `💢 Peguei você se distraindo no celular, ${addr}! Timer pausado em {time}—toque em Retomar 🍅`,
      fallbackIdleLines: [`Sempre ao seu lado hoje também, ${addr}~ ✨`],
      fallbackHappyLines: [
        `Hehe~ obrigado pelo carinho, ${addr}! 💕`,
        `Adoro ficar aqui com você, ${addr}! ✨`,
      ],
      fallbackAngryLines: [`Ei! Pare de me cutucar sem parar, ${addr}! 💢`],
      fallbackPanicLines: [`Uaaah~ que tontura ${addr}, tudo está girando! 💫`],
    },
    fr: {
      focusLabel: 'Concentration',
      focusPausedLabel: 'En pause',
      focusCompleteLine: `🎉 Bravo ${addr} ! Session terminée—ouvre l’app pour tes poissons ✨`,
      focusScoldLines: [
        'Si tu te laisses distraire, ton efficacité sera divisée par deux ! 💢',
        `💢 Hé ${addr} ! Le Pomodoro tourne encore, arrête de me tapoter !`,
        '📖 Retourne vite travailler ! Tu pourras me caresser après ! 💢',
      ],
      pauseNotifTitle: '⏸ Pomodoro en pause ({time})',
      pauseNotifBody: 'Ne te laisse pas distraire par ton téléphone ! Reviens te concentrer avec {name} 🍅',
      pauseNotifAction: '▶ Reprendre',
      distractionReturnBubble: `💢 Pris sur le fait sur ton téléphone, ${addr} ! Minuteur en pause à {time} 🍅`,
      fallbackIdleLines: [`Toujours à tes côtés aujourd’hui, ${addr} ~ ✨`],
      fallbackHappyLines: [
        `Hihi~ merci pour les caresses, ${addr} ! 💕`,
        `Trop contente d’être avec toi, ${addr} ! ✨`,
      ],
      fallbackAngryLines: [`Hé ! Arrête de me tapoter aussi vite, ${addr} ! 💢`],
      fallbackPanicLines: [`Ouaaah~ j’ai la tête qui tourne, ${addr} ! 💫`],
    },
    de: {
      focusLabel: 'Fokus',
      focusPausedLabel: 'Pausiert',
      focusCompleteLine: `🎉 Super gemacht, ${addr}! Fokus fertig – hol dir deine Fische in der App ✨`,
      focusScoldLines: [
        'Wenn du dich ablenken lässt, halbiert sich deine Lerneffizienz! 💢',
        `💢 Hey ${addr}! Der Pomodoro läuft noch – nicht am Startbildschirm trödeln!`,
        '📖 Zurück an die Arbeit! Danach darfst du mich gern streicheln! 💢',
      ],
      pauseNotifTitle: '⏸ Pomodoro pausiert ({time})',
      pauseNotifBody: 'Lass dich nicht vom Handy ablenken! Komm zurück und lerne mit {name} 🍅',
      pauseNotifAction: '▶ Fokus fortsetzen',
      distractionReturnBubble: `💢 Am Handy abgelenkt, ${addr}! Timer bei {time} pausiert – tippe auf Fortsetzen 🍅`,
      fallbackIdleLines: [`Ich bleibe auch heute an deiner Seite, ${addr}~ ✨`],
      fallbackHappyLines: [
        `Hehe~ danke fürs Streicheln, ${addr}! 💕`,
        `Mit dir macht jeder Tag Spaß, ${addr}! ✨`,
      ],
      fallbackAngryLines: [`Hmpf! Nicht so schnell hintereinander pieksen, ${addr}! 💢`],
      fallbackPanicLines: [`Waaah~ mir ist ganz schwindelig, ${addr}! 💫`],
    },
    vi: {
      focusLabel: 'Đang tập trung',
      focusPausedLabel: 'Tạm dừng',
      focusCompleteLine: `🎉 Tuyệt quá ${addr} ơi! Hoàn thành mục tiêu rồi, vào App nhận cá khô nhé ✨`,
      focusScoldLines: [
        'Nếu mất tập trung thì hiệu suất học tập sẽ giảm một nửa đó! 💢',
        `💢 Này ${addr}~! Pomodoro vẫn đang đếm ngược mà, đừng chọc mình nữa!`,
        '📖 Mau quay lại học bài đi nào! Xong xuôi rồi xoa đầu mình sau nhé! 💢',
      ],
      pauseNotifTitle: '⏸ Đã tạm dừng đếm ngược ({time})',
      pauseNotifBody: 'Đừng mất tập trung nghịch điện thoại nữa! Quay lại học cùng {name} nhé 🍅',
      pauseNotifAction: '▶ Tiếp tục tập trung',
      distractionReturnBubble: `💢 Bắt quả tang ${addr} nghịch điện thoại nha! Đã tạm dừng ở {time}, bấm tiếp tục đi nào 🍅`,
      fallbackIdleLines: [`Hôm nay mình vẫn luôn ở cạnh ${addr} nè~ ✨`],
      fallbackHappyLines: [
        `Hihi~ cảm ơn ${addr} đã xoa đầu mình nha! 💕`,
        `Được ở bên ${addr} vui ơi là vui! ✨`,
      ],
      fallbackAngryLines: [`Hừ! Đừng chọc liên tục vào má mình nữa mà ${addr}! 💢`],
      fallbackPanicLines: [`Oaaa~ chóng mặt quá ${addr} ơi, tha cho mình đi! 💫`],
    },
    th: {
      focusLabel: 'กำลังโฟกัส',
      focusPausedLabel: 'หยุดชั่วคราว',
      focusCompleteLine: `🎉 เก่งมากเลย ${addr}! โฟกัสสำเร็จแล้ว เข้าแอปไปรับปลาแห้งกันเถอะ ✨`,
      focusScoldLines: [
        'ถ้าวอกแวกขึ้นมา ประสิทธิภาพการเรียนจะลดลงครึ่งหนึ่งเลยนะ! 💢',
        `💢 นี่แน่ะ ${addr}~! เวลา Pomodoro ยังเดินอยู่นะ อย่าแอบมาจิ้มฉันเล่นสิ!`,
        '📖 รีบกลับไปตั้งใจทำงานก่อน! เสร็จแล้วค่อยมาลูบหัวฉันนะ! 💢',
      ],
      pauseNotifTitle: '⏸ หยุดนับเวลาชั่วคราว ({time})',
      pauseNotifBody: 'อย่ามัวเล่นมือถือจนเสียสมาธินะ! กลับมาโฟกัสกับ {name} ต่อเถอะ 🍅',
      pauseNotifAction: '▶ โฟกัสต่อ',
      distractionReturnBubble: `💢 จับได้ว่า ${addr} แอบเล่นมือถือ! หยุดเวลาไว้ที่ {time} แล้ว กดทำต่อเร็วเข้า 🍅`,
      fallbackIdleLines: [`วันนี้ก็จะอยู่เป็นเพื่อนข้างๆ ${addr} ตลอดเลยนะ~ ✨`],
      fallbackHappyLines: [
        `ฮิฮิ~ ขอบคุณที่ลูบหัวนะ ${addr}! 💕`,
        `ได้อยู่กับ ${addr} แล้วอารมณ์ดีสุดๆ ไปเลย! ✨`,
      ],
      fallbackAngryLines: [`ฮึ! อย่าจิ้มแก้มฉันรัวๆ แบบนี้สิ ${addr}! 💢`],
      fallbackPanicLines: [`หวาาา~ เวียนหัวตาลายไปหมดแล้ว ${addr} ช่วยด้วย! 💫`],
    },
    id: {
      focusLabel: 'Fokus',
      focusPausedLabel: 'Dijeda',
      focusCompleteLine: `🎉 Hebat ${addr}! Target fokus selesai—buka aplikasi untuk klaim Ikan Kering ✨`,
      focusScoldLines: [
        'Kalau terdistraksi, efisiensi belajarmu bisa berkurang setengahnya lho! 💢',
        `💢 Hei ${addr}~! Timer Pomodoro masih jalan, jangan mencolekku terus!`,
        '📖 Ayo kembali fokus dulu! Nanti setelah selesai baru elus kepalaku ya! 💢',
      ],
      pauseNotifTitle: '⏸ Pomodoro Dijeda ({time})',
      pauseNotifBody: 'Jangan terdistraksi main HP! Ayo kembali fokus bersama {name} 🍅',
      pauseNotifAction: '▶ Lanjutkan Fokus',
      distractionReturnBubble: `💢 Ketahuan main HP ya, ${addr}! Timer dijeda di {time}, tekan Lanjutkan untuk fokus 🍅`,
      fallbackIdleLines: [`Hari ini aku juga setia menemani ${addr}~ ✨`],
      fallbackHappyLines: [
        `Hehe~ makasih sudah mengelus kepalaku, ${addr}! 💕`,
        `Senang banget bisa menemani ${addr} hari ini! ✨`,
      ],
      fallbackAngryLines: [`Hmph! Jangan mencolek pipiku bertubi-tubi dong, ${addr}! 💢`],
      fallbackPanicLines: [`Waaah~ kepalaku pusing berputar-putar nih, ${addr}! 💫`],
    },
  };

  return dict[lang] || dict['en'];
}

export interface StoreComplianceCopy {
  redeemTitle: string;
  redeemSubtitle: string;
  redeemPlaceholder: string;
  redeemBtn: string;
  redeemChecking: string;
  redeemErrEmpty: string;
  redeemErrNotFound: string;
  redeemErrExpired: string;
  redeemErrQuota: string;
  redeemErrAlreadyUsed: string;
  redeemErrNetwork: string;
  redeemSuccessBadge: string;
  redeemSuccessVipAndTickets: (days: number, tickets: number) => string;
  redeemSuccessVipOnly: (days: number) => string;
  redeemSuccessTickets: (tickets: number) => string;
  redeemSuccessFish: (fish: number) => string;
  redeemSuccessConfirmBtn: string;
  restoreBtnLabel: string;
  restoreBtnChecking: string;
  instantCheckoutBadge: string;
  sandboxPurchaseNotice: (title: string, priceUsd: string) => string;
  skuTitle: Record<string, string>;
  skuSubtitle: Record<string, string>;
  skuBadge: Record<string, string>;
  deleteAccBtn: string;
  deleteAccModalTitle: string;
  deleteAccModalDesc: (email: string) => string;
  deleteAccSubNote: string;
  deleteAccCancelBtn: string;
  deleteAccConfirmBtn: string;
  deleteAccDeletingBtn: string;
  deleteAccSuccessToast: string;
  overlayGuideTitle: string;
  overlayGuideSubtitle: string;
  overlayGuideStep1: string;
  overlayGuideStep2: string;
  overlayGuideStep3: string;
  overlayGuidePrivacyNote: string;
  overlayGuideToggleLabel: string;
  overlayGuideGoBtn: string;
  overlayGuideLaterBtn: string;
}

export function getLocalizedStoreComplianceCopy(
  lang: LanguageCode
): StoreComplianceCopy {
  const dict: Record<LanguageCode, StoreComplianceCopy> = {
    'zh-TW': {
      redeemTitle: '禮包兌換碼',
      redeemSubtitle: '輸入序號領取 VIP 或召喚券',
      redeemPlaceholder: '輸入兌換碼',
      redeemBtn: '兌換',
      redeemChecking: '驗證中...',
      redeemErrEmpty: '請先輸入兌換碼',
      redeemErrNotFound: '無效的兌換碼',
      redeemErrExpired: '兌換碼已過期',
      redeemErrQuota: '兌換碼已領完',
      redeemErrAlreadyUsed: '已領取過此兌換碼',
      redeemErrNetwork: '網路連線失敗，請稍後重試',
      redeemSuccessBadge: '兌換成功',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 已開通 ${d} 天 Mochi VIP 並獲得 ${t} 張召喚券！`,
      redeemSuccessVipOnly: (d) =>
        `🎉 已開通／延長 ${d} 天 Mochi VIP！`,
      redeemSuccessTickets: (t) =>
        `🎉 已獲得 🎟️ 召喚券 × ${t}！`,
      redeemSuccessFish: (f) =>
        `🎉 已獲得 🐟 小魚乾 +${f}！`,
      redeemSuccessConfirmBtn: '收下獎勵',
      restoreBtnLabel: '恢復購買',
      restoreBtnChecking: '正在查詢購買紀錄...',
      instantCheckoutBadge: 'Google Play 結帳',
      sandboxPurchaseNotice: (title, price) =>
        `💡 目前為預覽環境，「${title} (${price})」請於 Android 版結帳。`,
      skuTitle: {
        mochi_vip_monthly: 'Mochi VIP 月卡',
        summon_ticket_1: '召喚券 × 1',
        summon_ticket_5: '召喚券 × 5 禮包',
        fish_pack_small: '小魚乾 × 150',
        fish_pack_large: '小魚乾 × 600',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '立領 2 券 · VIP 專屬重繪（含加購券）· 每日 40 則聊天＆5 輪記憶 · 每日 +10🐟 · 跨 App 懸浮寵',
        summon_ticket_1: '立即獲得 1 張召喚券（不含重新繪製；僅 VIP 可重繪）',
        summon_ticket_5: '8 折優惠，共 5 張召喚券（不含重新繪製；僅 VIP 可重繪）',
        fish_pack_small: '入帳 150 個聊天小魚乾',
        fish_pack_large: '超值入帳 600 個聊天小魚乾',
      },
      skuBadge: {
        mochi_vip_monthly: '推薦',
        summon_ticket_5: '8 折',
        fish_pack_large: '超值',
      },
      deleteAccBtn: '永久刪除帳號與雲端資料',
      deleteAccModalTitle: '確定永久刪除帳號？',
      deleteAccModalDesc: (email) =>
        `將永久清除「${email}」的雲端與本機資料，且無法復原。`,
      deleteAccSubNote:
        '※ 若有 Google Play 訂閱，請記得至 Play 商店「付款與訂閱」手動取消續訂。',
      deleteAccCancelBtn: '取消',
      deleteAccConfirmBtn: '確認刪除',
      deleteAccDeletingBtn: '刪除中...',
      deleteAccSuccessToast:
        '帳號資料已永久刪除並登出。',
      overlayGuideTitle: '開啟「懸浮視窗」權限',
      overlayGuideSubtitle:
        '授權後桌寵即可在其他 App 上層陪伴你',
      overlayGuideStep1:
        '1. 點擊下方按鈕進入系統權限頁',
      overlayGuideStep2:
        '2. 找到「ChibiMate」並開啟開關',
      overlayGuideStep3:
        '3. 返回 App 即可自動啟動',
      overlayGuidePrivacyNote:
        '🔒 此權限僅用於繪製角落桌寵動畫，絕不讀取螢幕畫面或個人資料。',
      overlayGuideToggleLabel: '允許顯示在其他應用程式上層',
      overlayGuideGoBtn: '前往開啟權限',
      overlayGuideLaterBtn: '稍後再說',
    },
    'zh-CN': {
      redeemTitle: '礼包兑换码',
      redeemSubtitle: '输入序号领取 VIP 或召唤券',
      redeemPlaceholder: '输入兑换码',
      redeemBtn: '兑换',
      redeemChecking: '验证中...',
      redeemErrEmpty: '请先输入兑换码',
      redeemErrNotFound: '无效的兑换码',
      redeemErrExpired: '兑换码已过期',
      redeemErrQuota: '兑换码已领完',
      redeemErrAlreadyUsed: '已领取过此兑换码',
      redeemErrNetwork: '网络连接失败，请稍后重试',
      redeemSuccessBadge: '兑换成功',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 已开通 ${d} 天 Mochi VIP 并获得 ${t} 张召唤券！`,
      redeemSuccessVipOnly: (d) =>
        `🎉 已开通／延长 ${d} 天 Mochi VIP！`,
      redeemSuccessTickets: (t) =>
        `🎉 已获得 🎟️ 召唤券 × ${t}！`,
      redeemSuccessFish: (f) =>
        `🎉 已获得 🐟 小鱼干 +${f}！`,
      redeemSuccessConfirmBtn: '收下奖励',
      restoreBtnLabel: '恢复购买',
      restoreBtnChecking: '正在查询购买记录...',
      instantCheckoutBadge: 'Google Play 结账',
      sandboxPurchaseNotice: (title, price) =>
        `💡 当前为预览环境，「${title} (${price})」请于 Android 版结账。`,
      skuTitle: {
        mochi_vip_monthly: 'Mochi VIP 月卡',
        summon_ticket_1: '召唤券 × 1',
        summon_ticket_5: '召唤券 × 5 礼包',
        fish_pack_small: '小鱼干 × 150',
        fish_pack_large: '小鱼干 × 600',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '立领 2 券 · VIP 专属重绘（含加购券）· 每日 40 则聊天＆5 轮记忆 · 每日 +10🐟 · 跨 App 悬浮宠',
        summon_ticket_1: '立即获得 1 张召唤券（不含重新绘制；仅 VIP 可重绘）',
        summon_ticket_5: '8 折优惠，共 5 张召唤券（不含重新绘制；仅 VIP 可重绘）',
        fish_pack_small: '入账 150 个聊天小鱼干',
        fish_pack_large: '超值入账 600 个聊天小鱼干',
      },
      skuBadge: {
        mochi_vip_monthly: '推荐',
        summon_ticket_5: '8 折',
        fish_pack_large: '超值',
      },
      deleteAccBtn: '永久删除账号与云端资料',
      deleteAccModalTitle: '确定永久删除账号？',
      deleteAccModalDesc: (email) =>
        `将永久清除「${email}」的云端与本机资料，且无法复原。`,
      deleteAccSubNote:
        '※ 若有 Google Play 订阅，请记得至 Play 商店「付款与订阅」手动取消续订。',
      deleteAccCancelBtn: '取消',
      deleteAccConfirmBtn: '确认删除',
      deleteAccDeletingBtn: '删除中...',
      deleteAccSuccessToast:
        '账号资料已永久删除并退出登录。',
      overlayGuideTitle: '开启「悬浮窗口」权限',
      overlayGuideSubtitle:
        '授权后桌宠即可在其他 App 上层陪伴你',
      overlayGuideStep1:
        '1. 点击下方按钮进入系统权限页',
      overlayGuideStep2:
        '2. 找到「ChibiMate」并开启开关',
      overlayGuideStep3:
        '3. 返回 App 即可自动启动',
      overlayGuidePrivacyNote:
        '🔒 此权限仅用于绘制角落桌宠动画，绝不读取屏幕画面或个人资料。',
      overlayGuideToggleLabel: '允许显示在其他应用的上层',
      overlayGuideGoBtn: '前往开启权限',
      overlayGuideLaterBtn: '稍后再说',
    },
    en: {
      redeemTitle: '🎁 Gift Redeem Code',
      redeemSubtitle: 'Enter a friend gift code or promo code to claim VIP & Summon Tickets',
      redeemPlaceholder: 'ENTER CODE (AUTO-UPPERCASE)',
      redeemBtn: 'Redeem',
      redeemChecking: 'Checking...',
      redeemErrEmpty: '⚠️ Please enter a redeem code first!',
      redeemErrNotFound: '⚠️ Invalid redeem code. Please double-check your entry!',
      redeemErrExpired: '⚠️ This redeem code has expired!',
      redeemErrQuota: '⚠️ This redeem code has reached its maximum claim limit!',
      redeemErrAlreadyUsed: '⚠️ You have already claimed this code (1 per account/device)!',
      redeemErrNetwork: '⚠️ Unable to reach redeem server. Please check your connection!',
      redeemSuccessBadge: '✨ Gift Code Redeemed ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Code Redeemed! Activated ${d}-Day Mochi VIP + ${t} Magic Summon Tickets!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Code Redeemed! Activated / extended ${d} days of Mochi VIP!`,
      redeemSuccessTickets: (t) =>
        `🎉 Code Redeemed! Received 🎟️ Magic Summon Ticket x ${t}!`,
      redeemSuccessFish: (f) =>
        `🎉 Code Redeemed! Received 🐟 +${f} Dried Fish!`,
      redeemSuccessConfirmBtn: '🥳 Awesome! Claim Rewards',
      restoreBtnLabel: '🔄 Restore Purchases',
      restoreBtnChecking: 'Checking Google Play purchases...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Browser Preview Mode: "${title} (${price})" uses official Google Play Billing inside the Android App.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Mochi VIP Monthly Pass',
        summon_ticket_1: '🎟️ Single Magic Summon Ticket (x1)',
        summon_ticket_5: '🎟️ Magic Summon Ticket Bundle (x5)',
        fish_pack_small: '🐟 Small Dried Fish Pouch (150)',
        fish_pack_large: '🐟 Large Dried Fish Sack (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '+2 Instant Summon Tickets + VIP-only Reroll (incl. store tickets) + 31 Days VIP + 🧠 Upgraded AI Chat (40/day & 5-turn memory) + 10🐟 Daily Check-in + Cross-App Floating Pet',
        summon_ticket_1:
          'Get 1 🎟️ Magic Summon Ticket (No reroll for free users; VIP only)',
        summon_ticket_5:
          'Get 5 🎟️ Magic Summon Tickets at 20% off (No reroll for free users; VIP only)',
        fish_pack_small: 'Instantly add +150 Dried Fish for daily AI companion chats',
        fish_pack_large: 'Best-value +600 Dried Fish pack (bonus volume for daily chats)',
      },
      skuBadge: {
        mochi_vip_monthly: 'POPULAR 🔥',
        summon_ticket_5: 'SAVE 20% ✨',
        fish_pack_large: 'BEST VALUE 🔥',
      },
      deleteAccBtn: '🗑️ Permanently Delete Account & Cloud Data',
      deleteAccModalTitle: '⚠️ Permanently Delete Account & Cloud Data?',
      deleteAccModalDesc: (email) =>
        `This will permanently erase all cloud-saved characters, Dried Fish, Summon Tickets, and check-in records for "${email}", plus local storage data. This action cannot be undone!`,
      deleteAccSubNote:
        '* Note: If you have an active Mochi VIP subscription on Google Play, please also cancel auto-renewal in Google Play > Payments & subscriptions.',
      deleteAccCancelBtn: 'Cancel',
      deleteAccConfirmBtn: '🗑️ Delete Permanently',
      deleteAccDeletingBtn: 'Deleting account data...',
      deleteAccSuccessToast:
        '🗑️ Your cloud account data and local records have been permanently deleted.',
      overlayGuideTitle: '🐾 Enable Cross-App Floating Pet Permission',
      overlayGuideSubtitle:
        'One quick step lets your Chibi companion sit in the corner of your screen across any app!',
      overlayGuideStep1:
        '1. Tap "Open Permission Settings" below to open Android\'s "Display over other apps" list',
      overlayGuideStep2:
        '2. Find "ChibiMate" in the list and switch the toggle ON',
      overlayGuideStep3:
        '3. Press Back to return to ChibiMate—your Floating Pet will start automatically!',
      overlayGuidePrivacyNote:
        '🔒 Privacy Promise: This permission is strictly used to draw your Chibi companion on screen. ChibiMate never reads screen content or collects personal data.',
      overlayGuideToggleLabel: 'Allow display over other apps',
      overlayGuideGoBtn: '⚙️ Open Permission Settings',
      overlayGuideLaterBtn: 'Not Now',
    },
    ja: {
      redeemTitle: '🎁 ギフトコード引換 (Redeem Code)',
      redeemSubtitle: '招待コードや特典コードを入力してVIPや召喚チケットを受け取ろう',
      redeemPlaceholder: 'コードを入力（自動で大文字変換）',
      redeemBtn: '今すぐ引換',
      redeemChecking: '確認中...',
      redeemErrEmpty: '⚠️ ギフトコードを入力してください！',
      redeemErrNotFound: '⚠️ コードが見つかりません。入力内容をご確認ください！',
      redeemErrExpired: '⚠️ このギフトコードは有効期限切れです！',
      redeemErrQuota: '⚠️ このギフトコードは上限数に達しています！',
      redeemErrAlreadyUsed: '⚠️ このコードは既に受取済みです（1アカウント/端末につき1回限り）！',
      redeemErrNetwork: '⚠️ サーバーに接続できません。通信環境を確認してください！',
      redeemSuccessBadge: '✨ ギフト引換完了 ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 引換成功！${d}日間のMochi VIPが開通し、魔法召喚チケット ${t} 枚を獲得しました！`,
      redeemSuccessVipOnly: (d) =>
        `🎉 引換成功！Mochi VIPが ${d} 日間有効化・延長されました！`,
      redeemSuccessTickets: (t) =>
        `🎉 引換成功！🎟️ 魔法召喚チケット x ${t} 枚を獲得しました！`,
      redeemSuccessFish: (f) =>
        `🎉 引換成功！🐟 おしゃべり小魚 +${f} 個を獲得しました！`,
      redeemSuccessConfirmBtn: '🥳 やったー！報酬を受け取る',
      restoreBtnLabel: '🔄 購入履歴を復元',
      restoreBtnChecking: 'Google Playの購入履歴を確認中...',
      instantCheckoutBadge: 'Google Play決済',
      sandboxPurchaseNotice: (title, price) =>
        `💡 ブラウザプレビュー環境：「${title} (${price})」はAndroidアプリ内のGoogle Play決済でご購入いただけます。`,
      skuTitle: {
        mochi_vip_monthly: '👑 Mochi VIP マンスリーパス',
        summon_ticket_1: '🎟️ 魔法召喚チケット（1枚）',
        summon_ticket_5: '🎟️ 魔法召喚チケットお得パック（5枚）',
        fish_pack_small: '🐟 おしゃべり小魚ポーチ（150個）',
        fish_pack_large: '🐟 おしゃべり小魚大容量袋（600個）',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '開通時に召喚チケット2枚進呈＋VIP限定引き直し（購入チケットも対象）＋VIP 31日間＋🧠 上位AIチャット（1日40回・5往復記憶）＋毎日ログイン+10🐟＋フローティングペット解放',
        summon_ticket_1:
          '魔法召喚チケット1枚を即時付与（無料ユーザーは引き直し不可・VIP限定）',
        summon_ticket_5:
          '魔法召喚チケット5枚セット（20%OFF・無料ユーザーは引き直し不可・VIP限定）',
        fish_pack_small: 'AIおしゃべり用の小魚 +150個を即時チャージ',
        fish_pack_large: 'お得な大容量 +600個の小魚パック（たっぷり会話したい方に最適）',
      },
      skuBadge: {
        mochi_vip_monthly: '人気No.1🔥',
        summon_ticket_5: '20%お得✨',
        fish_pack_large: '大容量お得🔥',
      },
      deleteAccBtn: '🗑️ アカウントとクラウドデータを完全に削除',
      deleteAccModalTitle: '⚠️ アカウントとクラウドデータを完全に削除しますか？',
      deleteAccModalDesc: (email) =>
        `「${email}」のクラウド保存キャラ、小魚、召喚チケット、ログイン履歴および端末内データを完全に消去します。削除後は元に戻せません！`,
      deleteAccSubNote:
        '※ Google PlayでVIP定期購入中の場合は、Google Playの「お支払いと定期購入」から解約手続きも行ってください。',
      deleteAccCancelBtn: 'キャンセル',
      deleteAccConfirmBtn: '🗑️ 完全に削除する',
      deleteAccDeletingBtn: 'データを削除中...',
      deleteAccSuccessToast:
        '🗑️ クラウドアカウントデータと端末データを完全に削除し、ログアウトしました。',
      overlayGuideTitle: '🐾 「画面オーバーレイちびキャラ」権限ガイド',
      overlayGuideSubtitle:
        'たった1ステップで、SNSや動画を見ながら画面の隅でちびキャラと一緒に過ごせます！',
      overlayGuideStep1:
        '1. 下の「権限設定を開く」をタップして「他のアプリの上に重ねて表示」画面を開く',
      overlayGuideStep2:
        '2. 一覧から「ChibiMate」を探してスイッチをONにする',
      overlayGuideStep3:
        '3. 戻るボタンでChibiMateに戻ると、フローティングちびキャラが自動起動します！',
      overlayGuidePrivacyNote:
        '🔒 プライバシー保護：この権限はちびキャラの描画のみに使用され、画面内容の読み取りや個人情報の収集は一切行いません。',
      overlayGuideToggleLabel: '他のアプリの上に重ねて表示を許可',
      overlayGuideGoBtn: '⚙️ 権限設定を開く',
      overlayGuideLaterBtn: 'あとで',
    },
    ko: {
      redeemTitle: '🎁 기프트 쿠폰 코드 (Redeem Code)',
      redeemSubtitle: '지인 초대 코드나 이벤트 쿠폰을 입력해 VIP와 소환권을 즉시 받으세요',
      redeemPlaceholder: '쿠폰 코드 입력 (자동 대문자 변환)',
      redeemBtn: '즉시 교환',
      redeemChecking: '확인 중...',
      redeemErrEmpty: '⚠️ 먼저 쿠폰 코드를 입력해 주세요!',
      redeemErrNotFound: '⚠️ 존재하지 않는 쿠폰 코드입니다. 다시 확인해 주세요!',
      redeemErrExpired: '⚠️ 유효기간이 만료된 쿠폰 코드입니다!',
      redeemErrQuota: '⚠️ 선착순 수량이 모두 소진된 쿠폰 코드입니다!',
      redeemErrAlreadyUsed: '⚠️ 이미 수령하신 쿠폰 코드입니다 (계정/기기당 1회 제한)!',
      redeemErrNetwork: '⚠️ 서버에 연결할 수 없습니다. 네트워크를 확인 후 다시 시도해 주세요!',
      redeemSuccessBadge: '✨ 쿠폰 교환 성공 ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 교환 성공! ${d}일 Mochi VIP가 개통되고 마법 소환권 ${t}장을 획득했습니다!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 교환 성공! Mochi VIP ${d}일이 활성화/연장되었습니다!`,
      redeemSuccessTickets: (t) =>
        `🎉 교환 성공! 🎟️ 마법 소환권 x ${t}장을 획득했습니다!`,
      redeemSuccessFish: (f) =>
        `🎉 교환 성공! 🐟 대화용 멸치 +${f}개를 획득했습니다!`,
      redeemSuccessConfirmBtn: '🥳 최고예요! 보상 받기',
      restoreBtnLabel: '🔄 구매 내역 복원',
      restoreBtnChecking: 'Google Play 구매 내역 조회 중...',
      instantCheckoutBadge: 'Google Play 결제',
      sandboxPurchaseNotice: (title, price) =>
        `💡 브라우저 미리보기 환경: 「${title} (${price})」 상품은 Android 앱 내 Google Play에서 안전하게 결제하실 수 있습니다.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Mochi VIP 월간 패스',
        summon_ticket_1: '🎟️ 마법 소환권 단품 (1장)',
        summon_ticket_5: '🎟️ 마법 소환권 실속 패키지 (5장)',
        fish_pack_small: '🐟 소형 멸치 주머니 (150개)',
        fish_pack_large: '🐟 대형 멸치 보따리 (600개)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '개통 즉시 소환권 2장 지급 + VIP 전용 다시 그리기 (상점 구매 티켓 포함) + VIP 31일 + 🧠 고급 AI 채팅 (일 40회·5턴 기억) + 일일 출석 +10🐟 + 플로팅 펫 해금',
        summon_ticket_1:
          '마법 소환권 1장 즉시 지급 (무료 유저 다시 그리기 미포함 · VIP 전용)',
        summon_ticket_5:
          '마법 소환권 5장 묶음 20% 할인 (무료 유저 다시 그리기 미포함 · VIP 전용)',
        fish_pack_small: '일상 AI 대화용 멸치 +150개 즉시 충전',
        fish_pack_large: '가성비 최고 대용량 멸치 +600개 패키지',
      },
      skuBadge: {
        mochi_vip_monthly: '인기 최고🔥',
        summon_ticket_5: '20% 할인✨',
        fish_pack_large: '대용량 혜택🔥',
      },
      deleteAccBtn: '🗑️ 계정 및 클라우드 데이터 영구 삭제',
      deleteAccModalTitle: '⚠️ 계정 및 클라우드 데이터를 영구 삭제하시겠습니까?',
      deleteAccModalDesc: (email) =>
        `"${email}" 계정의 클라우드 캐릭터 보관함, 멸치, 소환권, 출석 기록 및 기기 저장 데이터가 영구적으로 삭제되며 복구할 수 없습니다!`,
      deleteAccSubNote:
        '※ Google Play에서 월간 구독 중인 경우, 삭제 후 Google Play [결제 및 정기 결제]에서 자동 결제를 직접 해지해 주세요.',
      deleteAccCancelBtn: '취소',
      deleteAccConfirmBtn: '🗑️ 영구 삭제 확인',
      deleteAccDeletingBtn: '데이터 영구 삭제 중...',
      deleteAccSuccessToast:
        '🗑️ 클라우드 계정 데이터와 기기 기록이 영구 삭제되었으며 로그아웃되었습니다.',
      overlayGuideTitle: '🐾 「다른 앱 위에 표시」 플로팅 펫 권한 안내',
      overlayGuideSubtitle:
        '간단한 설정 한 번으로 유튜브나 SNS를 할 때도 화면 구석에서 최애 펫과 함께하세요!',
      overlayGuideStep1:
        '1. 아래 [권한 설정 열기] 버튼을 눌러 시스템 [다른 앱 위에 표시] 목록으로 이동합니다',
      overlayGuideStep2:
        '2. 목록에서 [ChibiMate]를 찾아 스위치를 켜 주세요 (ON)',
      overlayGuideStep3:
        '3. 뒤로가기로 ChibiMate에 돌아오면 플로팅 펫이 자동으로 시작됩니다!',
      overlayGuidePrivacyNote:
        '🔒 개인정보 보호 약속: 이 권한은 화면 모서리에 펫 애니메이션을 그리는 용도로만 사용되며, 화면 내용을 읽거나 개인정보를 절대 수집하지 않습니다.',
      overlayGuideToggleLabel: '다른 앱 위에 표시 허용',
      overlayGuideGoBtn: '⚙️ 권한 설정 열기',
      overlayGuideLaterBtn: '나중에 하기',
    },
    es: {
      redeemTitle: '🎁 Código de Regalo (Redeem Code)',
      redeemSubtitle: 'Ingresa un código de amigo o promoción para obtener VIP y Boletos',
      redeemPlaceholder: 'INGRESA EL CÓDIGO',
      redeemBtn: 'Canjear',
      redeemChecking: 'Verificando...',
      redeemErrEmpty: '⚠️ ¡Ingresa un código primero!',
      redeemErrNotFound: '⚠️ Código no válido. ¡Verifica e intenta de nuevo!',
      redeemErrExpired: '⚠️ ¡Este código ha expirado!',
      redeemErrQuota: '⚠️ ¡Este código ya alcanzó su límite de usos!',
      redeemErrAlreadyUsed: '⚠️ ¡Ya canjeaste este código (1 vez por cuenta/dispositivo)!',
      redeemErrNetwork: '⚠️ Error de red al verificar el código. ¡Reintenta!',
      redeemSuccessBadge: '✨ ¡Código Canjeado! ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 ¡Éxito! ¡Activaste ${d} días de Mochi VIP y ganaste ${t} Boletos Mágicos!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 ¡Éxito! ¡Activaste / extendiste ${d} días de Mochi VIP!`,
      redeemSuccessTickets: (t) =>
        `🎉 ¡Éxito! ¡Recibiste 🎟️ Boleto Mágico x ${t}!`,
      redeemSuccessFish: (f) =>
        `🎉 ¡Éxito! ¡Recibiste 🐟 +${f} Pescaditos!`,
      redeemSuccessConfirmBtn: '🥳 ¡Genial! Recibir premios',
      restoreBtnLabel: '🔄 Restaurar Compras',
      restoreBtnChecking: 'Consultando compras en Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Vista previa web: "${title} (${price})" se procesa con Google Play Billing en la app Android.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Pase Mensual Mochi VIP',
        summon_ticket_1: '🎟️ Boleto de Invocación Mágica (x1)',
        summon_ticket_5: '🎟️ Paquete de Boletos Mágicos (x5)',
        fish_pack_small: '🐟 Bolsa Pequeña de Pescaditos (150)',
        fish_pack_large: '🐟 Saco Grande de Pescaditos (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '+2 Boletos al instante + Redibujo exclusivo VIP (incl. boletos de tienda) + 31 días VIP + 🧠 Chat IA Avanzado (40/día y memoria de 5 turnos) + 10🐟 diarios + Mascota flotante',
        summon_ticket_1: 'Obtén 1 Boleto Mágico al instante (Sin redibujo para gratis; exclusivo VIP)',
        summon_ticket_5: '5 Boletos Mágicos con 20% de descuento (Sin redibujo para gratis; exclusivo VIP)',
        fish_pack_small: '+150 Pescaditos al instante para charlar con tu mascota',
        fish_pack_large: 'Paquete ahorro de +600 Pescaditos para charlas ilimitadas',
      },
      skuBadge: {
        mochi_vip_monthly: 'POPULAR 🔥',
        summon_ticket_5: '-20% ✨',
        fish_pack_large: 'MEJOR VALOR 🔥',
      },
      deleteAccBtn: '🗑️ Eliminar Cuenta y Datos en la Nube Permanentemente',
      deleteAccModalTitle: '⚠️ ¿Eliminar cuenta y datos permanentemente?',
      deleteAccModalDesc: (email) =>
        `Se borrarán para siempre todos los personajes, pescaditos, boletos y datos guardados en la nube de "${email}" y en este dispositivo. ¡No se puede deshacer!`,
      deleteAccSubNote:
        '* Nota: Si tienes una suscripción activa en Google Play, cancélala también en Google Play > Pagos y suscripciones.',
      deleteAccCancelBtn: 'Cancelar',
      deleteAccConfirmBtn: '🗑️ Eliminar Permanentemente',
      deleteAccDeletingBtn: 'Eliminando datos...',
      deleteAccSuccessToast:
        '🗑️ Tu cuenta en la nube y datos locales fueron eliminados permanentemente.',
      overlayGuideTitle: '🐾 Guía de Permiso para Mascota Flotante',
      overlayGuideSubtitle:
        '¡Un rápido ajuste para que tu mascota te acompañe sobre cualquier aplicación!',
      overlayGuideStep1:
        '1. Toca "Abrir Ajustes de Permiso" para ir a "Mostrar sobre otras apps"',
      overlayGuideStep2: '2. Busca "ChibiMate" en la lista y activa el interruptor',
      overlayGuideStep3:
        '3. Vuelve a ChibiMate y tu mascota flotante se activará al instante.',
      overlayGuidePrivacyNote:
        '🔒 Privacidad: Este permiso solo dibuja a tu mascota en pantalla; jamás lee tu pantalla ni recopila datos personales.',
      overlayGuideToggleLabel: 'Permitir mostrar sobre otras apps',
      overlayGuideGoBtn: '⚙️ Abrir Ajustes de Permiso',
      overlayGuideLaterBtn: 'Más tarde',
    },
    pt: {
      redeemTitle: '🎁 Código de Resgate (Redeem Code)',
      redeemSubtitle: 'Digite um código promocional ou de amigo para ganhar VIP e Tickets',
      redeemPlaceholder: 'DIGITE O CÓDIGO',
      redeemBtn: 'Resgatar',
      redeemChecking: 'Verificando...',
      redeemErrEmpty: '⚠️ Digite um código primeiro!',
      redeemErrNotFound: '⚠️ Código inválido. Verifique e tente novamente!',
      redeemErrExpired: '⚠️ Este código expirou!',
      redeemErrQuota: '⚠️ Este código já atingiu o limite máximo de resgates!',
      redeemErrAlreadyUsed: '⚠️ Você já resgatou este código (1 por conta/aparelho)!',
      redeemErrNetwork: '⚠️ Falha de conexão com o servidor. Tente novamente!',
      redeemSuccessBadge: '✨ Código Resgatado ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Sucesso! Ativou ${d} dias de Mochi VIP e ganhou ${t} Tickets Mágicos!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Sucesso! Mochi VIP ativado/estendido por ${d} dias!`,
      redeemSuccessTickets: (t) =>
        `🎉 Sucesso! Recebeu 🎟️ Ticket Mágico x ${t}!`,
      redeemSuccessFish: (f) =>
        `🎉 Sucesso! Recebeu 🐟 +${f} Peixinhos!`,
      redeemSuccessConfirmBtn: '🥳 Incrível! Receber recompensas',
      restoreBtnLabel: '🔄 Restaurar Compras',
      restoreBtnChecking: 'Verificando compras no Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Prévia do navegador: "${title} (${price})" usa o Google Play Billing oficial no app Android.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Passe Mensal Mochi VIP',
        summon_ticket_1: '🎟️ Ticket de Invocação Mágica (x1)',
        summon_ticket_5: '🎟️ Pacote de Tickets Mágicos (x5)',
        fish_pack_small: '🐟 Pacote Pequeno de Peixinhos (150)',
        fish_pack_large: '🐟 Pacote Grande de Peixinhos (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '+2 Tickets na hora + Redesenho exclusivo VIP (incl. tickets da loja) + 31 dias VIP + 🧠 Chat IA Avançado (40/dia e memória de 5 turnos) + 10🐟 diários + Pet flutuante',
        summon_ticket_1: 'Receba 1 Ticket Mágico na hora (Sem redesenho para grátis; exclusivo VIP)',
        summon_ticket_5: '5 Tickets Mágicos com 20% de desconto (Sem redesenho para grátis; exclusivo VIP)',
        fish_pack_small: '+150 Peixinhos na hora para conversar com seu pet',
        fish_pack_large: 'Super pacote de +600 Peixinhos com ótimo custo-benefício',
      },
      skuBadge: {
        mochi_vip_monthly: 'MAIS VENDIDO 🔥',
        summon_ticket_5: '20% OFF ✨',
        fish_pack_large: 'SUPER VALOR 🔥',
      },
      deleteAccBtn: '🗑️ Excluir Conta e Dados na Nuvem Permanentemente',
      deleteAccModalTitle: '⚠️ Excluir conta e dados permanentemente?',
      deleteAccModalDesc: (email) =>
        `Isso apagará permanentemente todos os personagens, peixinhos, tickets e registros salvos na nuvem de "${email}", além dos dados locais. Esta ação é irreversível!`,
      deleteAccSubNote:
        '* Nota: Se você tiver uma assinatura ativa no Google Play, cancele também a renovação automática em Google Play > Pagamentos e assinaturas.',
      deleteAccCancelBtn: 'Cancelar',
      deleteAccConfirmBtn: '🗑️ Confirmar Exclusão',
      deleteAccDeletingBtn: 'Excluindo dados...',
      deleteAccSuccessToast:
        '🗑️ Seus dados na nuvem e no dispositivo foram excluídos permanentemente.',
      overlayGuideTitle: '🐾 Guia de Permissão do Pet Flutuante',
      overlayGuideSubtitle:
        'Ative em 1 passo para seu pet acompanhar você sobre qualquer app!',
      overlayGuideStep1:
        '1. Toque em "Abrir Configurações" para acessar "Sobrepor a outros apps"',
      overlayGuideStep2: '2. Encontre "ChibiMate" na lista e ative a chave',
      overlayGuideStep3:
        '3. Volte ao ChibiMate e seu pet flutuante iniciará automaticamente!',
      overlayGuidePrivacyNote:
        '🔒 Privacidade: Esta permissão serve apenas para exibir seu pet na tela e nunca lê dados da tela ou informações pessoais.',
      overlayGuideToggleLabel: 'Permitir sobreposição a outros apps',
      overlayGuideGoBtn: '⚙️ Abrir Configurações',
      overlayGuideLaterBtn: 'Agora não',
    },
    fr: {
      redeemTitle: '🎁 Code Cadeau (Redeem Code)',
      redeemSubtitle: 'Entrez un code ami ou promo pour obtenir VIP et Tickets Magiques',
      redeemPlaceholder: 'ENTRER LE CODE',
      redeemBtn: 'Utiliser',
      redeemChecking: 'Vérification...',
      redeemErrEmpty: '⚠️ Veuillez d’abord saisir un code !',
      redeemErrNotFound: '⚠️ Code introuvable. Vérifiez votre saisie !',
      redeemErrExpired: '⚠️ Ce code cadeau a expiré !',
      redeemErrQuota: '⚠️ Ce code a atteint sa limite maximale d’utilisation !',
      redeemErrAlreadyUsed: '⚠️ Vous avez déjà utilisé ce code (1 par compte/appareil) !',
      redeemErrNetwork: '⚠️ Impossible de joindre le serveur. Réessayez !',
      redeemSuccessBadge: '✨ Code Utilisé ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Succès ! ${d} jours de Mochi VIP activés + ${t} Tickets Magiques reçus !`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Succès ! Mochi VIP activé/prolongé de ${d} jours !`,
      redeemSuccessTickets: (t) =>
        `🎉 Succès ! 🎟️ Ticket Magique x ${t} reçu !`,
      redeemSuccessFish: (f) =>
        `🎉 Succès ! 🐟 +${f} Poissons Séchés reçus !`,
      redeemSuccessConfirmBtn: '🥳 Super ! Récupérer',
      restoreBtnLabel: '🔄 Restaurer les achats',
      restoreBtnChecking: 'Vérification des achats Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Aperçu navigateur : « ${title} (${price}) » utilise Google Play Billing dans l’application Android.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Pass Mensuel Mochi VIP',
        summon_ticket_1: '🎟️ Ticket d’Invocation Magique (x1)',
        summon_ticket_5: '🎟️ Pack de Tickets Magiques (x5)',
        fish_pack_small: '🐟 Petit Sachet de Poissons (150)',
        fish_pack_large: '🐟 Grand Sac de Poissons (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '+2 Tickets offerts + Relance exclusive VIP (tickets boutique inclus) + 31 jours VIP + 🧠 Chat IA Avancé (40/jour & mémoire 5 tours) + 10🐟/jour + Compagnon flottant',
        summon_ticket_1: '1 Ticket Magique immédiat (Sans relance pour gratuit ; réservé aux VIP)',
        summon_ticket_5: '5 Tickets Magiques à -20 % (Sans relance pour gratuit ; réservé aux VIP)',
        fish_pack_small: '+150 Poissons Séchés pour discuter avec votre compagnon',
        fish_pack_large: 'Pack avantageux de +600 Poissons Séchés',
      },
      skuBadge: {
        mochi_vip_monthly: 'POPULAIRE 🔥',
        summon_ticket_5: '-20 % ✨',
        fish_pack_large: 'MEILLEURE OFFRE 🔥',
      },
      deleteAccBtn: '🗑️ Supprimer définitivement le compte et les données Cloud',
      deleteAccModalTitle: '⚠️ Supprimer définitivement le compte et les données ?',
      deleteAccModalDesc: (email) =>
        `Toutes les données Cloud (personnages, poissons, tickets et connexions) liées à « ${email} » ainsi que les données locales seront définitivement effacées sans retour possible !`,
      deleteAccSubNote:
        '* Note : Si vous avez un abonnement Google Play actif, pensez à le résilier dans Google Play > Paiements et abonnements.',
      deleteAccCancelBtn: 'Annuler',
      deleteAccConfirmBtn: '🗑️ Supprimer définitivement',
      deleteAccDeletingBtn: 'Suppression en cours...',
      deleteAccSuccessToast:
        '🗑️ Vos données Cloud et locales ont été définitivement supprimées.',
      overlayGuideTitle: '🐾 Autorisation du Compagnon Flottant',
      overlayGuideSubtitle:
        'Une étape rapide pour afficher votre compagnon par-dessus vos autres applications !',
      overlayGuideStep1:
        '1. Appuyez sur « Ouvrir les paramètres » pour accéder à « Superposer aux autres applis »',
      overlayGuideStep2: '2. Trouvez « ChibiMate » et activez l’interrupteur',
      overlayGuideStep3:
        '3. Revenez sur ChibiMate : votre compagnon flottant démarrera aussitôt !',
      overlayGuidePrivacyNote:
        '🔒 Confidentialité : Cette autorisation sert uniquement à afficher votre compagnon et ne lit jamais le contenu de votre écran.',
      overlayGuideToggleLabel: 'Autoriser la superposition aux autres applis',
      overlayGuideGoBtn: '⚙️ Ouvrir les paramètres',
      overlayGuideLaterBtn: 'Plus tard',
    },
    de: {
      redeemTitle: '🎁 Geschenkcode einlösen (Redeem Code)',
      redeemSubtitle: 'Freundes- oder Aktionscode eingeben und sofort VIP & Tickets sichern',
      redeemPlaceholder: 'CODE EINGEBEN',
      redeemBtn: 'Einlösen',
      redeemChecking: 'Prüfe...',
      redeemErrEmpty: '⚠️ Bitte zuerst einen Code eingeben!',
      redeemErrNotFound: '⚠️ Ungültiger Code. Bitte Eingabe prüfen!',
      redeemErrExpired: '⚠️ Dieser Code ist abgelaufen!',
      redeemErrQuota: '⚠️ Dieser Code wurde bereits vollständig eingelöst!',
      redeemErrAlreadyUsed: '⚠️ Du hast diesen Code bereits eingelöst (1× pro Konto/Gerät)!',
      redeemErrNetwork: '⚠️ Server nicht erreichbar. Bitte Verbindung prüfen!',
      redeemSuccessBadge: '✨ Code Eingelöst ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Erfolg! ${d} Tage Mochi VIP aktiviert + ${t} Magische Tickets erhalten!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Erfolg! Mochi VIP um ${d} Tage aktiviert/verlängert!`,
      redeemSuccessTickets: (t) =>
        `🎉 Erfolg! 🎟️ Magisches Ticket x ${t} erhalten!`,
      redeemSuccessFish: (f) =>
        `🎉 Erfolg! 🐟 +${f} Trockenfische erhalten!`,
      redeemSuccessConfirmBtn: '🥳 Klasse! Belohnung abholen',
      restoreBtnLabel: '🔄 Käufe wiederherstellen',
      restoreBtnChecking: 'Google Play-Käufe werden geprüft...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Browser-Vorschau: „${title} (${price})“ wird in der Android-App sicher über Google Play abgerechnet.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Mochi VIP Monatspass',
        summon_ticket_1: '🎟️ Einzelnes Magisches Ticket (x1)',
        summon_ticket_5: '🎟️ Magisches Ticket-Paket (x5)',
        fish_pack_small: '🐟 Kleiner Fischbeutel (150)',
        fish_pack_large: '🐟 Großer Fischsack (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          '+2 Sofort-Tickets + VIP-exklusiver Neuversuch (inkl. Shop-Tickets) + 31 Tage VIP + 🧠 Fortgeschrittener KI-Chat (40/Tag & 5-Runden-Gedächtnis) + 10🐟 täglich + Schwebendes Pet',
        summon_ticket_1: 'Sofort 1 Magisches Ticket (Kein Neuversuch für Free-Nutzer; nur VIP)',
        summon_ticket_5: '5 Magische Tickets mit 20 % Rabatt (Kein Neuversuch für Free-Nutzer; nur VIP)',
        fish_pack_small: '+150 Trockenfische sofort für KI-Chats',
        fish_pack_large: 'Vorteilspaket mit +600 Trockenfischen',
      },
      skuBadge: {
        mochi_vip_monthly: 'BELIEBT 🔥',
        summon_ticket_5: '20 % SPAREN ✨',
        fish_pack_large: 'TOP-PREIS 🔥',
      },
      deleteAccBtn: '🗑️ Konto & Cloud-Daten dauerhaft löschen',
      deleteAccModalTitle: '⚠️ Konto & Cloud-Daten dauerhaft löschen?',
      deleteAccModalDesc: (email) =>
        `Alle gespeicherten Cloud-Charaktere, Trockenfische, Tickets und lokalen Daten für „${email}“ werden unwiderruflich gelöscht!`,
      deleteAccSubNote:
        '* Hinweis: Aktive Google Play-Abos bitte zusätzlich unter Google Play > Zahlungen & Abos kündigen.',
      deleteAccCancelBtn: 'Abbrechen',
      deleteAccConfirmBtn: '🗑️ Dauerhaft löschen',
      deleteAccDeletingBtn: 'Daten werden gelöscht...',
      deleteAccSuccessToast:
        '🗑️ Deine Cloud- und Gerätedaten wurden dauerhaft gelöscht.',
      overlayGuideTitle: '🐾 Berechtigung für schwebendes Desktop-Pet',
      overlayGuideSubtitle:
        'In nur einem Schritt begleitet dich dein Chibi-Pet auch über anderen Apps!',
      overlayGuideStep1:
        '1. Tippe unten auf „Berechtigung öffnen“, um „Über anderen Apps einblenden“ zu öffnen',
      overlayGuideStep2: '2. Wähle „ChibiMate“ aus und aktiviere den Schalter',
      overlayGuideStep3:
        '3. Kehre zurück zu ChibiMate – dein schwebendes Pet startet automatisch!',
      overlayGuidePrivacyNote:
        '🔒 Datenschutz: Diese Berechtigung zeichnet nur dein Chibi-Pet und liest niemals Bildschirminhalte oder persönliche Daten.',
      overlayGuideToggleLabel: 'Über anderen Apps einblenden erlauben',
      overlayGuideGoBtn: '⚙️ Berechtigung öffnen',
      overlayGuideLaterBtn: 'Später',
    },
    vi: {
      redeemTitle: '🎁 Mã Quà Tặng (Redeem Code)',
      redeemSubtitle: 'Nhập mã quà tặng bạn bè hoặc sự kiện để nhận ngay VIP & Vé Triệu Hồi',
      redeemPlaceholder: 'NHẬP MÃ ĐỔI QUÀ (TỰ VIẾT HOA)',
      redeemBtn: 'Đổi ngay',
      redeemChecking: 'Đang kiểm tra...',
      redeemErrEmpty: '⚠️ Vui lòng nhập mã đổi quà trước!',
      redeemErrNotFound: '⚠️ Không tìm thấy mã này, vui lòng kiểm tra lại!',
      redeemErrExpired: '⚠️ Mã đổi quà này đã hết hạn!',
      redeemErrQuota: '⚠️ Mã đổi quà này đã hết lượt sử dụng!',
      redeemErrAlreadyUsed: '⚠️ Bạn đã nhận mã này rồi (mỗi tài khoản/thiết bị 1 lần)!',
      redeemErrNetwork: '⚠️ Không thể kết nối máy chủ, vui lòng kiểm tra mạng!',
      redeemSuccessBadge: '✨ Đổi Quà Thành Công ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Đổi thành công! Đã mở ${d} ngày Mochi VIP và nhận ${t} Vé Triệu Hồi Phép Thuật!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Đổi thành công! Đã kích hoạt/gia hạn ${d} ngày Mochi VIP!`,
      redeemSuccessTickets: (t) =>
        `🎉 Đổi thành công! Nhận được 🎟️ Vé Triệu Hồi x ${t}!`,
      redeemSuccessFish: (f) =>
        `🎉 Đổi thành công! Nhận được 🐟 +${f} Cá Khô!`,
      redeemSuccessConfirmBtn: '🥳 Tuyệt vời! Nhận thưởng ngay',
      restoreBtnLabel: '🔄 Khôi phục giao dịch mua',
      restoreBtnChecking: 'Đang kiểm tra giao dịch trên Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Chế độ xem trước trình duyệt: "${title} (${price})" thanh toán qua Google Play trong ứng dụng Android.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Thẻ Tháng Mochi VIP',
        summon_ticket_1: '🎟️ Vé Triệu Hồi Phép Thuật Lẻ (1 vé)',
        summon_ticket_5: '🎟️ Gói Vé Triệu Hồi Siêu Hời (5 vé)',
        fish_pack_small: '🐟 Túi Cá Khô Nhỏ (150 cá)',
        fish_pack_large: '🐟 Bao Cá Khô Lớn (600 cá)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          'Tặng ngay 2 Vé Triệu Hồi + Vẽ lại độc quyền VIP (gồm vé mua thêm) + 31 ngày VIP + 🧠 Chat AI Cao Cấp (40 lượt/ngày & nhớ 5 lượt) + Điểm danh +10🐟/ngày + Thú cưng nổi',
        summon_ticket_1: 'Nhận ngay 1 Vé Triệu Hồi (Không kèm vẽ lại cho miễn phí; chỉ dành cho VIP)',
        summon_ticket_5: 'Nhận 5 Vé Triệu Hồi tiết kiệm 20% (Không kèm vẽ lại cho miễn phí; chỉ dành cho VIP)',
        fish_pack_small: 'Cộng ngay +150 Cá Khô để trò chuyện cùng thú cưng',
        fish_pack_large: 'Gói tiết kiệm +600 Cá Khô trò chuyện thả ga',
      },
      skuBadge: {
        mochi_vip_monthly: 'BÁN CHẠY 🔥',
        summon_ticket_5: 'GIẢM 20% ✨',
        fish_pack_large: 'SIÊU HỜI 🔥',
      },
      deleteAccBtn: '🗑️ Xóa vĩnh viễn tài khoản & dữ liệu đám mây',
      deleteAccModalTitle: '⚠️ Xác nhận xóa vĩnh viễn tài khoản & dữ liệu?',
      deleteAccModalDesc: (email) =>
        `Thao tác này sẽ xóa vĩnh viễn toàn bộ nhân vật, cá khô, vé triệu hồi và dữ liệu đám mây của "${email}" cùng bộ nhớ trên máy. Không thể khôi phục sau khi xóa!`,
      deleteAccSubNote:
        '* Lưu ý: Nếu bạn đang đăng ký gói tháng trên Google Play, vui lòng hủy gia hạn tự động tại Google Play > Thanh toán & gói thuê bao.',
      deleteAccCancelBtn: 'Hủy',
      deleteAccConfirmBtn: '🗑️ Xác nhận xóa vĩnh viễn',
      deleteAccDeletingBtn: 'Đang xóa dữ liệu...',
      deleteAccSuccessToast:
        '🗑️ Đã xóa vĩnh viễn dữ liệu đám mây và dữ liệu trên máy của bạn.',
      overlayGuideTitle: '🐾 Hướng dẫn bật quyền Thú Cưng Nổi',
      overlayGuideSubtitle:
        'Chỉ 1 bước để thú cưng luôn ngồi ở góc màn hình bầu bạn khi bạn lướt mạng hay xem phim!',
      overlayGuideStep1:
        '1. Nhấn "Mở cài đặt quyền" bên dưới để tới mục "Hiển thị trên ứng dụng khác"',
      overlayGuideStep2: '2. Tìm "ChibiMate" trong danh sách và bật công tắc lên',
      overlayGuideStep3:
        '3. Nhấn Quay lại ChibiMate, thú cưng nổi sẽ tự động xuất hiện!',
      overlayGuidePrivacyNote:
        '🔒 Cam kết bảo mật: Quyền này chỉ dùng để vẽ thú cưng Chibi trên màn hình, tuyệt đối không đọc nội dung màn hình hay thu thập dữ liệu cá nhân.',
      overlayGuideToggleLabel: 'Cho phép hiển thị trên ứng dụng khác',
      overlayGuideGoBtn: '⚙️ Mở cài đặt quyền',
      overlayGuideLaterBtn: 'Để sau',
    },
    th: {
      redeemTitle: '🎁 โค้ดของขวัญ (Redeem Code)',
      redeemSubtitle: 'กรอกโค้ดจากเพื่อนหรือกิจกรรมเพื่อรับ VIP และตั๋วอัญเชิญทันที',
      redeemPlaceholder: 'กรอกโค้ดแลกรับ (ตัวพิมพ์ใหญ่อัตโนมัติ)',
      redeemBtn: 'แลกรับทันที',
      redeemChecking: 'กำลังตรวจสอบ...',
      redeemErrEmpty: '⚠️ กรุณากรอกโค้ดของขวัญก่อน!',
      redeemErrNotFound: '⚠️ ไม่พบโค้ดนี้ กรุณาตรวจสอบอีกครั้ง!',
      redeemErrExpired: '⚠️ โค้ดของขวัญนี้หมดอายุแล้ว!',
      redeemErrQuota: '⚠️ โค้ดนี้ถูกแลกรับครบจำนวนสิทธิ์แล้ว!',
      redeemErrAlreadyUsed: '⚠️ คุณเคยใช้โค้ดนี้ไปแล้ว (จำกัด 1 ครั้งต่อบัญชี/เครื่อง)!',
      redeemErrNetwork: '⚠️ ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่!',
      redeemSuccessBadge: '✨ แลกโค้ดสำเร็จ ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 แลกสำเร็จ! เปิดใช้งาน Mochi VIP ${d} วัน และได้รับตั๋วอัญเชิญเวทมนตร์ ${t} ใบ!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 แลกสำเร็จ! เปิดใช้งาน/ขยายเวลา Mochi VIP ${d} วันแล้ว!`,
      redeemSuccessTickets: (t) =>
        `🎉 แลกสำเร็จ! ได้รับ 🎟️ ตั๋วอัญเชิญเวทมนตร์ x ${t} ใบ!`,
      redeemSuccessFish: (f) =>
        `🎉 แลกสำเร็จ! ได้รับ 🐟 ปลาแห้ง +${f} ชิ้น!`,
      redeemSuccessConfirmBtn: '🥳 เยี่ยมเลย! รับรางวัล',
      restoreBtnLabel: '🔄 กู้คืนประวัติการซื้อ',
      restoreBtnChecking: 'กำลังตรวจสอบประวัติการซื้อจาก Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 โหมดตัวอย่างบนเบราว์เซอร์: "${title} (${price})" ชำระเงินผ่าน Google Play ได้ในแอป Android`,
      skuTitle: {
        mochi_vip_monthly: '👑 บัตรรายเดือน Mochi VIP',
        summon_ticket_1: '🎟️ ตั๋วอัญเชิญเวทมนตร์เดี่ยว (1 ใบ)',
        summon_ticket_5: '🎟️ แพ็กสุดคุ้มตั๋วอัญเชิญ (5 ใบ)',
        fish_pack_small: '🐟 ถุงปลาแห้งขนาดเล็ก (150 ชิ้น)',
        fish_pack_large: '🐟 กระสอบปลาแห้งขนาดใหญ่ (600 ชิ้น)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          'รับทันทีตั๋วอัญเชิญ 2 ใบ + วาดใหม่เฉพาะ VIP (รวมตั๋วที่ซื้อเพิ่ม) + VIP 31 วัน + 🧠 แชท AI ขั้นสูง (40 ข้อความ/วัน & ความจำ 5 รอบ) + เช็คอิน +10🐟/วัน + สัตว์เลี้ยงลอยจอ',
        summon_ticket_1: 'รับตั๋วอัญเชิญ 1 ใบทันที (สายฟรีไม่มีวาดใหม่; เฉพาะ VIP เท่านั้น)',
        summon_ticket_5: 'รับตั๋วอัญเชิญ 5 ใบ ประหยัด 20% (สายฟรีไม่มีวาดใหม่; เฉพาะ VIP เท่านั้น)',
        fish_pack_small: 'รับปลาแห้ง +150 ชิ้นทันทีสำหรับคุยกับสัตว์เลี้ยง',
        fish_pack_large: 'แพ็กสุดคุ้มปลาแห้ง +600 ชิ้น คุยเพลินจุใจ',
      },
      skuBadge: {
        mochi_vip_monthly: 'ขายดีสุด 🔥',
        summon_ticket_5: 'ลด 20% ✨',
        fish_pack_large: 'คุ้มค่าสุด 🔥',
      },
      deleteAccBtn: '🗑️ ลบบัญชีและข้อมูลคลาวด์อย่างถาวร',
      deleteAccModalTitle: '⚠️ ยืนยันการลบบัญชีและข้อมูลคลาวด์อย่างถาวร?',
      deleteAccModalDesc: (email) =>
        `การดำเนินการนี้จะลบตัวละคร ปลาแห้ง ตั๋วอัญเชิญ และข้อมูลคลาวด์ทั้งหมดของ "${email}" รวมถึงข้อมูลในเครื่องอย่างถาวร ไม่สามารถกู้คืนได้!`,
      deleteAccSubNote:
        '* หมายเหตุ: หากคุณมีแพ็กเกจรายเดือนบน Google Play กรุณายกเลิกการต่ออายุอัตโนมัติใน Google Play > การชำระเงินและการสมัครใช้บริการ',
      deleteAccCancelBtn: 'ยกเลิก',
      deleteAccConfirmBtn: '🗑️ ยืนยันการลบถาวร',
      deleteAccDeletingBtn: 'กำลังลบข้อมูล...',
      deleteAccSuccessToast:
        '🗑️ ลบข้อมูลบัญชีคลาวด์และข้อมูลในเครื่องอย่างถาวรเรียบร้อยแล้ว',
      overlayGuideTitle: '🐾 แนะนำการเปิดสิทธิ์สัตว์เลี้ยงลอยบนหน้าจอ',
      overlayGuideSubtitle:
        'ตั้งค่าง่ายๆ เพียงขั้นตอนเดียวให้น้องอยู่เป็นเพื่อนมุมจอขณะเล่นโซเชียลหรือดูคลิป!',
      overlayGuideStep1:
        '1. แตะปุ่ม "ไปที่ตั้งค่าสิทธิ์" ด้านล่างเพื่อเปิดหน้า "แสดงทับแอปอื่น"',
      overlayGuideStep2: '2. ค้นหา "ChibiMate" ในรายการแล้วเปิดสวิตช์',
      overlayGuideStep3:
        '3. กดย้อนกลับมาที่ ChibiMate สัตว์เลี้ยงลอยจอจะเริ่มทำงานทันที!',
      overlayGuidePrivacyNote:
        '🔒 คำมั่นด้านความเป็นส่วนตัว: สิทธิ์นี้ใช้เพื่อวาดตัวละครบนมุมจอเท่านั้น ไม่มีการอ่านเนื้อหาหน้าจอหรือเก็บข้อมูลส่วนบุคคลใดๆ',
      overlayGuideToggleLabel: 'อนุญาตให้แสดงทับแอปอื่น',
      overlayGuideGoBtn: '⚙️ ไปที่ตั้งค่าสิทธิ์',
      overlayGuideLaterBtn: 'ไว้ทีหลัง',
    },
    id: {
      redeemTitle: '🎁 Kode Redeem Hadiah (Redeem Code)',
      redeemSubtitle: 'Masukkan kode hadiah teman atau promo untuk klaim VIP & Tiket Summon',
      redeemPlaceholder: 'MASUKKAN KODE (HURUF BESAR OTOMATIS)',
      redeemBtn: 'Tukar Sekarang',
      redeemChecking: 'Memeriksa...',
      redeemErrEmpty: '⚠️ Masukkan kode redeem terlebih dahulu!',
      redeemErrNotFound: '⚠️ Kode tidak ditemukan. Periksa kembali kode Anda!',
      redeemErrExpired: '⚠️ Kode redeem ini sudah kedaluwarsa!',
      redeemErrQuota: '⚠️ Kuota klaim kode redeem ini sudah habis!',
      redeemErrAlreadyUsed: '⚠️ Kamu sudah pernah mengklaim kode ini (1x per akun/perangkat)!',
      redeemErrNetwork: '⚠️ Gagal terhubung ke server. Periksa koneksi internetmu!',
      redeemSuccessBadge: '✨ Berhasil Ditukar ✨',
      redeemSuccessVipAndTickets: (d, t) =>
        `🎉 Berhasil! Mengaktifkan ${d} hari Mochi VIP dan mendapat ${t} Tiket Summon Ajaib!`,
      redeemSuccessVipOnly: (d) =>
        `🎉 Berhasil! Mochi VIP aktif/diperpanjang selama ${d} hari!`,
      redeemSuccessTickets: (t) =>
        `🎉 Berhasil! Mendapat 🎟️ Tiket Summon Ajaib x ${t}!`,
      redeemSuccessFish: (f) =>
        `🎉 Berhasil! Mendapat 🐟 +${f} Ikan Kering!`,
      redeemSuccessConfirmBtn: '🥳 Mantap! Ambil Hadiah',
      restoreBtnLabel: '🔄 Pulihkan Pembelian',
      restoreBtnChecking: 'Memeriksa riwayat pembelian Google Play...',
      instantCheckoutBadge: 'Google Play',
      sandboxPurchaseNotice: (title, price) =>
        `💡 Mode Pratinjau Browser: "${title} (${price})" diproses melalui Google Play Billing resmi di aplikasi Android.`,
      skuTitle: {
        mochi_vip_monthly: '👑 Kartu Bulanan Mochi VIP',
        summon_ticket_1: '🎟️ Tiket Summon Ajaib Satuan (1x)',
        summon_ticket_5: '🎟️ Paket Hemat Tiket Summon (5x)',
        fish_pack_small: '🐟 Kantong Kecil Ikan Kering (150)',
        fish_pack_large: '🐟 Karung Besar Ikan Kering (600)',
      },
      skuSubtitle: {
        mochi_vip_monthly:
          'Langsung dapat 2 Tiket Summon + Gambar ulang khusus VIP (termasuk tiket toko) + 31 hari VIP + 🧠 Chat AI Lanjutan (40/hari & memori 5 giliran) + Check-in +10🐟/hari + Pet Melayang',
        summon_ticket_1: 'Langsung dapat 1 Tiket Summon (Tanpa gambar ulang untuk gratis; khusus VIP)',
        summon_ticket_5: 'Paket 5 Tiket Summon hemat 20% (Tanpa gambar ulang untuk gratis; khusus VIP)',
        fish_pack_small: 'Langsung tambah +150 Ikan Kering untuk ngobrol harian',
        fish_pack_large: 'Paket super hemat +600 Ikan Kering untuk ngobrol puas',
      },
      skuBadge: {
        mochi_vip_monthly: 'TERLARIS 🔥',
        summon_ticket_5: 'HEMAT 20% ✨',
        fish_pack_large: 'PALING HEMAT 🔥',
      },
      deleteAccBtn: '🗑️ Hapus Permanen Akun & Data Cloud',
      deleteAccModalTitle: '⚠️ Yakin ingin menghapus permanen akun & data Cloud?',
      deleteAccModalDesc: (email) =>
        `Tindakan ini akan menghapus permanen semua koleksi karakter, Ikan Kering, Tiket Summon, dan data Cloud untuk "${email}" beserta data lokal di perangkat ini. Tidak dapat dikembalikan!`,
      deleteAccSubNote:
        '* Catatan: Jika Anda memiliki langganan aktif di Google Play, harap batalkan juga perpanjangan otomatis di Google Play > Pembayaran & langganan.',
      deleteAccCancelBtn: 'Batal',
      deleteAccConfirmBtn: '🗑️ Hapus Permanen',
      deleteAccDeletingBtn: 'Menghapus data...',
      deleteAccSuccessToast:
        '🗑️ Data akun Cloud dan penyimpanan lokal Anda telah dihapus secara permanen.',
      overlayGuideTitle: '🐾 Panduan Izin Pet Melayang Lintas Aplikasi',
      overlayGuideSubtitle:
        'Hanya 1 langkah cepat agar pet Chibi bisa menemanimu di sudut layar saat membuka aplikasi lain!',
      overlayGuideStep1:
        '1. Ketuk "Buka Pengaturan Izin" di bawah untuk membuka daftar "Tampilkan di atas aplikasi lain"',
      overlayGuideStep2: '2. Cari "ChibiMate" lalu aktifkan tombol sakelarnya',
      overlayGuideStep3:
        '3. Tekan Kembali ke ChibiMate dan Pet Melayang akan langsung aktif!',
      overlayGuidePrivacyNote:
        '🔒 Janji Privasi: Izin ini murni digunakan untuk menampilkan animasi pet Chibi di layar dan tidak pernah membaca isi layar atau mengambil data pribadi.',
      overlayGuideToggleLabel: 'Izinkan tampilkan di atas aplikasi lain',
      overlayGuideGoBtn: '⚙️ Buka Pengaturan Izin',
      overlayGuideLaterBtn: 'Nanti Saja',
    },
  };

  const base = dict[lang] || dict['en'];
  const oboMeta = getOboLocalizedMeta(lang);
  return {
    ...base,
    skuTitle: {
      ...base.skuTitle,
      char_obo_owl: oboMeta.storeTitle,
    },
    skuSubtitle: {
      ...base.skuSubtitle,
      char_obo_owl: oboMeta.storeSubtitle,
    },
    skuBadge: {
      ...base.skuBadge,
      char_obo_owl: oboMeta.storeBadge,
    },
  };
}

export interface AdminRedeemCopy {
  tabLabel: (count: number) => string;
  sectionTitle: string;
  sectionDesc: string;
  preset1Btn: string;
  preset2Btn: string;
  preset3Btn: string;
  codeInputLabel: string;
  codeInputPlaceholder: string;
  random8Btn: string;
  ticketCountLabel: string;
  fishCountLabel: string;
  maxUsesLabel: string;
  unlimitedUsesCheckLabel: string;
  unlimitedInputText: string;
  expiresAtLabel: string;
  expiresQuickNone: string;
  expiresQuick7d: string;
  expiresQuick30d: string;
  noteLabel: string;
  notePlaceholder: string;
  createBtn: string;
  creatingBtn: string;
  listTitle: (count: number) => string;
  emptyList: string;
  claimedBadge: (used: number, max: number) => string;
  claimedBadgeUnlimited: (used: number) => string;
  expiryBadgePermanent: string;
  expiryBadgeUntil: (dateStr: string) => string;
  expiryBadgeExpired: (dateStr: string) => string;
  rewardSummaryVip: (days: number, tickets: number) => string;
  rewardSummaryTickets: (tickets: number) => string;
  rewardSummaryFish: (fish: number) => string;
  copyShareBtn: string;
  copiedToast: (code: string) => string;
  deleteBtn: string;
  deletedToast: (code: string) => string;
  createdToast: (code: string) => string;
  shareTemplate: (code: string, rewardText: string) => string;
}

export function getLocalizedAdminRedeemCopy(lang: LanguageCode): AdminRedeemCopy {
  const dict: Record<LanguageCode, AdminRedeemCopy> = {
    'zh-TW': {
      tabLabel: (c) => `🎁 親友兌換碼 (${c})`,
      sectionTitle: '🎁 站長專屬一鍵產碼器 (Redeem Code Generator)',
      sectionDesc: '點選下方快速預設或自訂序號，設定可用次數與有效期限後一鍵寫入 Supabase `redeem_codes`（同一位玩家對同一組碼限領 1 次）！',
      preset1Btn: '👑 贈送 1 個月 VIP（30天 VIP + 2張召喚券）',
      preset2Btn: '🎟️ 贈送魔法召喚券（可自訂張數）',
      preset3Btn: '🐟 贈送小魚乾禮包（可自訂數量）',
      codeInputLabel: '兌換碼序號（留空自動隨機 8 碼）',
      codeInputPlaceholder: '例如：VIP4BRO',
      random8Btn: '🎲 隨機 8 碼',
      ticketCountLabel: '贈送召喚券 (張)',
      fishCountLabel: '贈送小魚乾 (個)',
      maxUsesLabel: '可用次數上限（預設 1 次，同一玩家限領 1 次）',
      unlimitedUsesCheckLabel: '♾️ 無限次領取',
      unlimitedInputText: '♾️ 不限總人數（每位玩家限領 1 次）',
      expiresAtLabel: '有效期限（選填，留空為永久有效）',
      expiresQuickNone: '♾️ 不限期',
      expiresQuick7d: '+7天',
      expiresQuick30d: '+30天',
      noteLabel: '備註（僅站長可見）',
      notePlaceholder: '例如：送給老陳或群組親友體驗',
      createBtn: '✨ 立即建立親友兌換碼',
      creatingBtn: '建立中...',
      listTitle: (c) => `📋 已建立的兌換碼清單（共 ${c} 組）`,
      emptyList: '目前尚無任何兌換碼紀錄，快從上方一鍵產出一組吧！',
      claimedBadge: (u, m) => `已領 ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `已領 ${u}/♾️無限`,
      expiryBadgePermanent: '♾️ 永久有效',
      expiryBadgeUntil: (d) => `⏳ 有效至 ${d}`,
      expiryBadgeExpired: (d) => `⚠️ 已過期 (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}天 VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ 魔法召喚券 x${t}`,
      rewardSummaryFish: (f) => `🐟 小魚乾 +${f}`,
      copyShareBtn: '📋 複製序號＋推薦語',
      copiedToast: (c) => `📋 已複製【${c}】與親友推薦文案，可直接貼給朋友囉！`,
      deleteBtn: '刪除',
      deletedToast: (c) => `🗑️ 已刪除兌換碼【${c}】`,
      createdToast: (c) => `🎉 成功建立兌換碼【${c}】！`,
      shareTemplate: (c, r) =>
        `🎁 送你一組《ChibiMate 桌寵伴讀》專屬親友禮包碼：【${c}】（內含：${r}）✨\n打開 App 點擊【🛒 福利商城】底部的「禮包兌換碼」輸入就能直接領取囉！🐾`,
    },
    'zh-CN': {
      tabLabel: (c) => `🎁 亲友兑换码 (${c})`,
      sectionTitle: '🎁 站长专属一键产码器 (Redeem Code Generator)',
      sectionDesc: '点击下方快速预设或自定义序号，设置可用次数与有效期限后一键写入 Supabase `redeem_codes`（同一位玩家对同一组码限领 1 次）！',
      preset1Btn: '👑 赠送 1 个月 VIP（30天 VIP + 2张召唤券）',
      preset2Btn: '🎟️ 赠送魔法召唤券（可自定义张数）',
      preset3Btn: '🐟 赠送小鱼干礼包（可自定义数量）',
      codeInputLabel: '兑换码序号（留空自动随机 8 码）',
      codeInputPlaceholder: '例如：VIP4BRO',
      random8Btn: '🎲 随机 8 码',
      ticketCountLabel: '赠送召唤券 (张)',
      fishCountLabel: '赠送小鱼干 (个)',
      maxUsesLabel: '可用次数上限（默认 1 次，同一玩家限领 1 次）',
      unlimitedUsesCheckLabel: '♾️ 无限次领取',
      unlimitedInputText: '♾️ 不限总人数（每位玩家限领 1 次）',
      expiresAtLabel: '有效期限（选填，留空为永久有效）',
      expiresQuickNone: '♾️ 不限期',
      expiresQuick7d: '+7天',
      expiresQuick30d: '+30天',
      noteLabel: '备注（仅站长可见）',
      notePlaceholder: '例如：送给好友或群友体验',
      createBtn: '✨ 立即创建亲友兑换码',
      creatingBtn: '创建中...',
      listTitle: (c) => `📋 已创建的兑换码列表（共 ${c} 组）`,
      emptyList: '当前暂无兑换码记录，快从上方一键生成一组吧！',
      claimedBadge: (u, m) => `已领 ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `已领 ${u}/♾️无限`,
      expiryBadgePermanent: '♾️ 永久有效',
      expiryBadgeUntil: (d) => `⏳ 有效至 ${d}`,
      expiryBadgeExpired: (d) => `⚠️ 已过期 (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}天 VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ 魔法召唤券 x${t}`,
      rewardSummaryFish: (f) => `🐟 小鱼干 +${f}`,
      copyShareBtn: '📋 复制序号＋推荐语',
      copiedToast: (c) => `📋 已复制【${c}】与亲友推荐文案，可直接发给朋友啦！`,
      deleteBtn: '删除',
      deletedToast: (c) => `🗑️ 已删除兑换码【${c}】`,
      createdToast: (c) => `🎉 成功创建兑换码【${c}】！`,
      shareTemplate: (c, r) =>
        `🎁 送你一组《ChibiMate 桌宠伴读》专属亲友礼包码：【${c}】（内含：${r}）✨\n打开 App 点击【🛒 福利商城】底部的“礼包兑换码”输入即可领取！🐾`,
    },
    en: {
      tabLabel: (c) => `🎁 Redeem Codes (${c})`,
      sectionTitle: '🎁 Admin One-Click Redeem Code Generator',
      sectionDesc: 'Set reward, max uses, and optional expiry to save directly to Supabase `redeem_codes` (1 claim per player)!',
      preset1Btn: '👑 Gift 1-Month VIP (30d VIP + 2 Tickets)',
      preset2Btn: '🎟️ Gift Magic Summon Tickets (Custom Qty)',
      preset3Btn: '🐟 Gift Dried Fish Pack (Custom Qty)',
      codeInputLabel: 'Redeem Code (Leave blank for random 8-char)',
      codeInputPlaceholder: 'e.g. VIP4BRO',
      random8Btn: '🎲 Random 8-Char',
      ticketCountLabel: 'Summon Tickets',
      fishCountLabel: 'Dried Fish Qty',
      maxUsesLabel: 'Max Uses (Default 1 · Max 1 per player)',
      unlimitedUsesCheckLabel: '♾️ Unlimited Uses',
      unlimitedInputText: '♾️ Unlimited total claims (1 per player)',
      expiresAtLabel: 'Expiration Date (Optional · Blank = Never expires)',
      expiresQuickNone: '♾️ No Expiry',
      expiresQuick7d: '+7d',
      expiresQuick30d: '+30d',
      noteLabel: 'Admin Note',
      notePlaceholder: 'e.g. Gift pass for friends',
      createBtn: '✨ Generate Redeem Code',
      creatingBtn: 'Creating...',
      listTitle: (c) => `📋 Existing Redeem Codes (${c})`,
      emptyList: 'No redeem codes yet. Generate one above!',
      claimedBadge: (u, m) => `Claimed ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Claimed ${u}/♾️`,
      expiryBadgePermanent: '♾️ Permanent',
      expiryBadgeUntil: (d) => `⏳ Until ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Expired (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}d VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Tickets x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Fish`,
      copyShareBtn: '📋 Copy Code + Invite',
      copiedToast: (c) => `📋 Copied [${c}] + invite message to clipboard!`,
      deleteBtn: 'Delete',
      deletedToast: (c) => `🗑️ Deleted redeem code [${c}]`,
      createdToast: (c) => `🎉 Created redeem code [${c}]!`,
      shareTemplate: (c, r) =>
        `🎁 Here's an exclusive ChibiMate gift code for you: [${c}] (Includes: ${r}) ✨\nOpen ChibiMate -> Store -> Gift Redeem Code to claim! 🐾`,
    },
    ja: {
      tabLabel: (c) => `🎁 ギフトコード (${c})`,
      sectionTitle: '🎁 管理者専用ギフトコード発行ツール',
      sectionDesc: '使用上限と有効期限を設定して Supabase `redeem_codes` に即時登録できます（1ユーザー同一コード1回限り）！',
      preset1Btn: '👑 1ヶ月 VIP 贈呈（30日VIP＋召喚券2枚）',
      preset2Btn: '🎟️ 魔法召喚券プレゼント（枚数カスタム）',
      preset3Btn: '🐟 お魚パックプレゼント（数量カスタム）',
      codeInputLabel: 'コード文字列（空欄でランダム8桁）',
      codeInputPlaceholder: '例: VIP4BRO',
      random8Btn: '🎲 ランダム8桁',
      ticketCountLabel: '召喚券枚数',
      fishCountLabel: 'お魚の数',
      maxUsesLabel: '使用回数上限（初期値1・1人1回まで）',
      unlimitedUsesCheckLabel: '♾️ 無制限',
      unlimitedInputText: '♾️ 人数無制限（1ユーザー1回限り）',
      expiresAtLabel: '有効期限（任意・空欄で無期限）',
      expiresQuickNone: '♾️ 無期限',
      expiresQuick7d: '+7日',
      expiresQuick30d: '+30日',
      noteLabel: 'メモ（管理者のみ表示）',
      notePlaceholder: '例: 友人プレゼント用',
      createBtn: '✨ ギフトコードを発行する',
      creatingBtn: '発行中...',
      listTitle: (c) => `📋 発行済みコード一覧（全 ${c} 件）`,
      emptyList: 'まだギフトコードがありません。上から発行してください！',
      claimedBadge: (u, m) => `使用 ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `使用 ${u}/♾️`,
      expiryBadgePermanent: '♾️ 無期限',
      expiryBadgeUntil: (d) => `⏳ ${d}まで`,
      expiryBadgeExpired: (d) => `⚠️ 期限切れ (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}日VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ 召喚券 x${t}`,
      rewardSummaryFish: (f) => `🐟 お魚 +${f}`,
      copyShareBtn: '📋 コード＋紹介文コピー',
      copiedToast: (c) => `📋 【${c}】と紹介メッセージをコピーしました！`,
      deleteBtn: '削除',
      deletedToast: (c) => `🗑️ コード【${c}】を削除しました`,
      createdToast: (c) => `🎉 コード【${c}】を発行しました！`,
      shareTemplate: (c, r) =>
        `🎁 『ChibiMate』の特別ギフトコードをプレゼント：【${c}】（内容：${r}）✨\nアプリの【🛒 ショップ】の「ギフト引き換えコード」から受け取ってね！🐾`,
    },
    ko: {
      tabLabel: (c) => `🎁 쿠폰 관리 (${c})`,
      sectionTitle: '🎁 관리자 전용 지인 쿠폰 생성기',
      sectionDesc: '사용 횟수 한도와 유효기간을 설정하여 Supabase `redeem_codes`에 등록하세요 (동일 유저당 1회 제한)!',
      preset1Btn: '👑 1개월 VIP 선물 (30일 VIP + 소환권 2장)',
      preset2Btn: '🎟️ 마법 소환권 선물 (수량 설정)',
      preset3Btn: '🐟 멸치 패키지 선물 (수량 설정)',
      codeInputLabel: '쿠폰 코드 (비워두면 랜덤 8자리)',
      codeInputPlaceholder: '예: VIP4BRO',
      random8Btn: '🎲 랜덤 8자리',
      ticketCountLabel: '소환권 수량',
      fishCountLabel: '멸치 수량',
      maxUsesLabel: '사용 횟수 상한 (기본 1회 · 1인당 1회 제한)',
      unlimitedUsesCheckLabel: '♾️ 무제한',
      unlimitedInputText: '♾️ 인원 무제한 (1인당 1회 수령)',
      expiresAtLabel: '유효기간 (선택 · 비워두면 무기한)',
      expiresQuickNone: '♾️ 무기한',
      expiresQuick7d: '+7일',
      expiresQuick30d: '+30일',
      noteLabel: '메모 (관리자 전용)',
      notePlaceholder: '예: 친구 체험용 VIP',
      createBtn: '✨ 쿠폰 코드 즉시 생성',
      creatingBtn: '생성 중...',
      listTitle: (c) => `📋 생성된 쿠폰 목록 (${c}개)`,
      emptyList: '아직 생성된 쿠폰이 없습니다!',
      claimedBadge: (u, m) => `사용 ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `사용 ${u}/♾️`,
      expiryBadgePermanent: '♾️ 무기한',
      expiryBadgeUntil: (d) => `⏳ ~${d}`,
      expiryBadgeExpired: (d) => `⚠️ 만료됨 (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}일 VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ 소환권 x${t}`,
      rewardSummaryFish: (f) => `🐟 멸치 +${f}`,
      copyShareBtn: '📋 코드+추천문구 복사',
      copiedToast: (c) => `📋 [${c}] 쿠폰과 추천 문구가 복사되었습니다!`,
      deleteBtn: '삭제',
      deletedToast: (c) => `🗑️ [${c}] 쿠폰이 삭제되었습니다`,
      createdToast: (c) => `🎉 [${c}] 쿠폰 생성 완료!`,
      shareTemplate: (c, r) =>
        `🎁 《ChibiMate》 특별 선물 쿠폰 코드: [${c}] (보상: ${r}) ✨\n앱 내 [🛒 상점]에서 쿠폰 코드를 입력하고 바로 받아보세요! 🐾`,
    },
    es: {
      tabLabel: (c) => `🎁 Códigos (${c})`,
      sectionTitle: '🎁 Generador de Códigos de Regalo (Admin)',
      sectionDesc: 'Define usos máximos y fecha de expiración opcional en `redeem_codes` (1 canje por jugador).',
      preset1Btn: '👑 Regalar 1 Mes VIP (30d VIP + 2 Boletos)',
      preset2Btn: '🎟️ Regalar Boletos Mágicos (Cantidad)',
      preset3Btn: '🐟 Regalar Paquete de Pescaditos (Cantidad)',
      codeInputLabel: 'Código (Vacío = 8 caracteres aleatorios)',
      codeInputPlaceholder: 'Ej: VIP4BRO',
      random8Btn: '🎲 Aleatorio 8',
      ticketCountLabel: 'Boletos',
      fishCountLabel: 'Pescaditos',
      maxUsesLabel: 'Usos máx. (Por defecto 1 · 1 por jugador)',
      unlimitedUsesCheckLabel: '♾️ Ilimitado',
      unlimitedInputText: '♾️ Sin límite total (1 por jugador)',
      expiresAtLabel: 'Expiración (Opcional · Vacío = Permanente)',
      expiresQuickNone: '♾️ Permanente',
      expiresQuick7d: '+7d',
      expiresQuick30d: '+30d',
      noteLabel: 'Nota Admin',
      notePlaceholder: 'Ej: Regalo para amigos',
      createBtn: '✨ Generar Código',
      creatingBtn: 'Creando...',
      listTitle: (c) => `📋 Códigos Creados (${c})`,
      emptyList: 'Aún no hay códigos creados.',
      claimedBadge: (u, m) => `Usados ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Usados ${u}/♾️`,
      expiryBadgePermanent: '♾️ Permanente',
      expiryBadgeUntil: (d) => `⏳ Hasta ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Expirado (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}d VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Boletos x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Pescaditos`,
      copyShareBtn: '📋 Copiar + Mensaje',
      copiedToast: (c) => `📋 ¡Código [${c}] y mensaje copiados!`,
      deleteBtn: 'Eliminar',
      deletedToast: (c) => `🗑️ Código [${c}] eliminado`,
      createdToast: (c) => `🎉 ¡Código [${c}] creado!`,
      shareTemplate: (c, r) =>
        `🎁 ¡Te regalo un código exclusivo de ChibiMate: [${c}] (${r})! ✨\nCanjéalo en Tienda -> Código de Regalo 🐾`,
    },
    pt: {
      tabLabel: (c) => `🎁 Códigos (${c})`,
      sectionTitle: '🎁 Gerador de Códigos de Presente (Admin)',
      sectionDesc: 'Defina usos máximos e validade opcional no `redeem_codes` (1 resgate por jogador).',
      preset1Btn: '👑 Presentear 1 Mês VIP (30d VIP + 2 Tickets)',
      preset2Btn: '🎟️ Presentear Tickets Mágicos (Quantidade)',
      preset3Btn: '🐟 Presentear Pacote de Peixinhos (Quantidade)',
      codeInputLabel: 'Código (Vazio = 8 caracteres aleatórios)',
      codeInputPlaceholder: 'Ex: VIP4BRO',
      random8Btn: '🎲 Aleatório 8',
      ticketCountLabel: 'Tickets',
      fishCountLabel: 'Peixinhos',
      maxUsesLabel: 'Limite de usos (Padrão 1 · 1 por jogador)',
      unlimitedUsesCheckLabel: '♾️ Ilimitado',
      unlimitedInputText: '♾️ Sem limite total (1 por jogador)',
      expiresAtLabel: 'Validade (Opcional · Vazio = Permanente)',
      expiresQuickNone: '♾️ Sem prazo',
      expiresQuick7d: '+7d',
      expiresQuick30d: '+30d',
      noteLabel: 'Nota Admin',
      notePlaceholder: 'Ex: Presente para amigos',
      createBtn: '✨ Gerar Código Agora',
      creatingBtn: 'Criando...',
      listTitle: (c) => `📋 Códigos Criados (${c})`,
      emptyList: 'Nenhum código criado ainda.',
      claimedBadge: (u, m) => `Usados ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Usados ${u}/♾️`,
      expiryBadgePermanent: '♾️ Permanente',
      expiryBadgeUntil: (d) => `⏳ Até ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Expirado (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}d VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Tickets x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Peixinhos`,
      copyShareBtn: '📋 Copiar + Convite',
      copiedToast: (c) => `📋 Código [${c}] + mensagem copiados!`,
      deleteBtn: 'Excluir',
      deletedToast: (c) => `🗑️ Código [${c}] excluído`,
      createdToast: (c) => `🎉 Código [${c}] criado!`,
      shareTemplate: (c, r) =>
        `🎁 Aqui está um código de presente exclusivo do ChibiMate: [${c}] (${r}) ✨\nResgate na Loja -> Código de Resgate! 🐾`,
    },
    fr: {
      tabLabel: (c) => `🎁 Codes (${c})`,
      sectionTitle: '🎁 Générateur de Codes Cadeaux (Admin)',
      sectionDesc: 'Définissez le nombre d’utilisations et l’expiration optionnelle dans `redeem_codes` (1 par joueur).',
      preset1Btn: '👑 Offrir 1 Mois VIP (30j VIP + 2 Tickets)',
      preset2Btn: '🎟️ Offrir des Tickets Magiques (Quantité)',
      preset3Btn: '🐟 Offrir un Pack de Poissons (Quantité)',
      codeInputLabel: 'Code (Vide = 8 caractères aléatoires)',
      codeInputPlaceholder: 'Ex: VIP4BRO',
      random8Btn: '🎲 Aléatoire 8',
      ticketCountLabel: 'Tickets',
      fishCountLabel: 'Poissons',
      maxUsesLabel: 'Max utilisations (Défaut 1 · 1 par joueur)',
      unlimitedUsesCheckLabel: '♾️ Illimité',
      unlimitedInputText: '♾️ Sans limite totale (1 par joueur)',
      expiresAtLabel: 'Expiration (Optionnel · Vide = Permanent)',
      expiresQuickNone: '♾️ Permanent',
      expiresQuick7d: '+7j',
      expiresQuick30d: '+30j',
      noteLabel: 'Note Admin',
      notePlaceholder: 'Ex: Cadeau amis',
      createBtn: '✨ Générer le Code',
      creatingBtn: 'Création...',
      listTitle: (c) => `📋 Codes Créés (${c})`,
      emptyList: 'Aucun code cadeau créé pour le moment.',
      claimedBadge: (u, m) => `Utilisés ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Utilisés ${u}/♾️`,
      expiryBadgePermanent: '♾️ Permanent',
      expiryBadgeUntil: (d) => `⏳ Jusqu’au ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Expiré (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}j VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Tickets x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Poissons`,
      copyShareBtn: '📋 Copier + Message',
      copiedToast: (c) => `📋 Code [${c}] et message copiés !`,
      deleteBtn: 'Suppr.',
      deletedToast: (c) => `🗑️ Code [${c}] supprimé`,
      createdToast: (c) => `🎉 Code [${c}] créé !`,
      shareTemplate: (c, r) =>
        `🎁 Voici un code cadeau exclusif ChibiMate : [${c}] (${r}) ✨\nEntre-le dans Boutique -> Code Cadeau ! 🐾`,
    },
    de: {
      tabLabel: (c) => `🎁 Gutscheincodes (${c})`,
      sectionTitle: '🎁 Admin-Gutscheincode-Generator',
      sectionDesc: 'Lege Nutzungslimit und optionales Ablaufdatum in `redeem_codes` fest (1x pro Spieler).',
      preset1Btn: '👑 1 Monat VIP schenken (30T VIP + 2 Tickets)',
      preset2Btn: '🎟️ Magische Tickets schenken (Menge)',
      preset3Btn: '🐟 Trockenfisch-Paket schenken (Menge)',
      codeInputLabel: 'Code (Leer = 8 Zufallszeichen)',
      codeInputPlaceholder: 'z.B. VIP4BRO',
      random8Btn: '🎲 Zufall 8',
      ticketCountLabel: 'Tickets',
      fishCountLabel: 'Fische',
      maxUsesLabel: 'Max. Einlösungen (Standard 1 · 1x pro Spieler)',
      unlimitedUsesCheckLabel: '♾️ Unbegrenzt',
      unlimitedInputText: '♾️ Unbegrenzte Anzahl (1x pro Spieler)',
      expiresAtLabel: 'Ablaufdatum (Optional · Leer = Dauerhaft)',
      expiresQuickNone: '♾️ Dauerhaft',
      expiresQuick7d: '+7T',
      expiresQuick30d: '+30T',
      noteLabel: 'Admin-Notiz',
      notePlaceholder: 'z.B. Geschenk für Freunde',
      createBtn: '✨ Code erstellen',
      creatingBtn: 'Erstelle...',
      listTitle: (c) => `📋 Erstellte Codes (${c})`,
      emptyList: 'Noch keine Gutscheincodes vorhanden.',
      claimedBadge: (u, m) => `Genutzt ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Genutzt ${u}/♾️`,
      expiryBadgePermanent: '♾️ Dauerhaft',
      expiryBadgeUntil: (d) => `⏳ Bis ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Abgelaufen (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}T VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Tickets x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Fische`,
      copyShareBtn: '📋 Code + Text kopieren',
      copiedToast: (c) => `📋 Code [${c}] + Einladungstext kopiert!`,
      deleteBtn: 'Löschen',
      deletedToast: (c) => `🗑️ Code [${c}] gelöscht`,
      createdToast: (c) => `🎉 Code [${c}] erstellt!`,
      shareTemplate: (c, r) =>
        `🎁 Hier ist ein exklusiver ChibiMate-Geschenkcode für dich: [${c}] (${r}) ✨\nIm Shop unter Geschenkcode einlösen! 🐾`,
    },
    vi: {
      tabLabel: (c) => `🎁 Mã Quà (${c})`,
      sectionTitle: '🎁 Trình Tạo Mã Quà Tặng Bạn Bè (Admin)',
      sectionDesc: 'Đặt giới hạn lượt dùng & ngày hết hạn tùy chọn vào `redeem_codes` (mỗi người chơi tối đa 1 lần)!',
      preset1Btn: '👑 Tặng 1 Tháng VIP (30 ngày VIP + 2 Vé)',
      preset2Btn: '🎟️ Tặng Vé Triệu Hồi (Tùy chỉnh số lượng)',
      preset3Btn: '🐟 Tặng Gói Cá Khô (Tùy chỉnh số lượng)',
      codeInputLabel: 'Mã đổi quà (Để trống tự tạo 8 ký tự)',
      codeInputPlaceholder: 'VD: VIP4BRO',
      random8Btn: '🎲 Ngẫu nhiên 8 ký tự',
      ticketCountLabel: 'Số vé tặng',
      fishCountLabel: 'Số cá khô',
      maxUsesLabel: 'Giới hạn lượt dùng (Mặc định 1 · 1 lần/người)',
      unlimitedUsesCheckLabel: '♾️ Không giới hạn',
      unlimitedInputText: '♾️ Không giới hạn tổng người nhận (1 lần/người)',
      expiresAtLabel: 'Hạn sử dụng (Tùy chọn · Trống = Vĩnh viễn)',
      expiresQuickNone: '♾️ Vĩnh viễn',
      expiresQuick7d: '+7 ngày',
      expiresQuick30d: '+30 ngày',
      noteLabel: 'Ghi chú Admin',
      notePlaceholder: 'VD: Tặng nhóm bạn',
      createBtn: '✨ Tạo Mã Đổi Quà Ngay',
      creatingBtn: 'Đang tạo...',
      listTitle: (c) => `📋 Danh Sách Mã Đã Tạo (${c})`,
      emptyList: 'Chưa có mã quà tặng nào.',
      claimedBadge: (u, m) => `Đã nhận ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Đã nhận ${u}/♾️`,
      expiryBadgePermanent: '♾️ Vĩnh viễn',
      expiryBadgeUntil: (d) => `⏳ Đến ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Hết hạn (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d} ngày VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Vé x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Cá khô`,
      copyShareBtn: '📋 Sao chép Mã + Lời mời',
      copiedToast: (c) => `📋 Đã sao chép mã [${c}] kèm lời nhắn!`,
      deleteBtn: 'Xóa',
      deletedToast: (c) => `🗑️ Đã xóa mã [${c}]`,
      createdToast: (c) => `🎉 Đã tạo mã [${c}]!`,
      shareTemplate: (c, r) =>
        `🎁 Tặng bạn mã quà ChibiMate độc quyền: [${c}] (${r}) ✨\nMở App vào Cửa hàng -> Mã Đổi Quà để nhận ngay nhé! 🐾`,
    },
    th: {
      tabLabel: (c) => `🎁 โค้ดของขวัญ (${c})`,
      sectionTitle: '🎁 เครื่องมือสร้างโค้ดของขวัญสำหรับแอดมิน',
      sectionDesc: 'กำหนดจำนวนครั้งที่ใช้ได้และวันหมดอายุลง `redeem_codes` (ผู้เล่น 1 คนใช้โค้ดเดิมได้สูงสุด 1 ครั้ง)!',
      preset1Btn: '👑 มอบ VIP 1 เดือน (VIP 30 วัน + ตั๋ว 2 ใบ)',
      preset2Btn: '🎟️ มอบตั๋วอัญเชิญเวทมนตร์ (กำหนดจำนวน)',
      preset3Btn: '🐟 มอบแพ็กปลาแห้ง (กำหนดจำนวน)',
      codeInputLabel: 'รหัสโค้ด (เว้นว่างเพื่อสุ่ม 8 หลัก)',
      codeInputPlaceholder: 'เช่น VIP4BRO',
      random8Btn: '🎲 สุ่ม 8 หลัก',
      ticketCountLabel: 'จำนวนตั๋ว',
      fishCountLabel: 'จำนวนปลาแห้ง',
      maxUsesLabel: 'จำกัดจำนวนครั้ง (ค่าเริ่มต้น 1 · 1 ครั้ง/คน)',
      unlimitedUsesCheckLabel: '♾️ ไม่จำกัดจำนวน',
      unlimitedInputText: '♾️ ไม่จำกัดจำนวนผู้รับ (1 ครั้งต่อผู้เล่น)',
      expiresAtLabel: 'วันหมดอายุ (ไม่บังคับ · เว้นว่าง = ถาวร)',
      expiresQuickNone: '♾️ ถาวร',
      expiresQuick7d: '+7 วัน',
      expiresQuick30d: '+30 วัน',
      noteLabel: 'หมายเหตุแอดมิน',
      notePlaceholder: 'เช่น แจกเพื่อนในกลุ่ม',
      createBtn: '✨ สร้างโค้ดของขวัญทันที',
      creatingBtn: 'กำลังสร้าง...',
      listTitle: (c) => `📋 รายการโค้ดที่สร้างแล้ว (${c})`,
      emptyList: 'ยังไม่มีโค้ดของขวัญในระบบ',
      claimedBadge: (u, m) => `รับแล้ว ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `รับแล้ว ${u}/♾️`,
      expiryBadgePermanent: '♾️ ถาวร',
      expiryBadgeUntil: (d) => `⏳ ถึง ${d}`,
      expiryBadgeExpired: (d) => `⚠️ หมดอายุ (${d})`,
      rewardSummaryVip: (d, t) => `👑 VIP ${d} วัน + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ ตั๋ว x${t}`,
      rewardSummaryFish: (f) => `🐟 ปลาแห้ง +${f}`,
      copyShareBtn: '📋 คัดลอกโค้ด+ข้อความ',
      copiedToast: (c) => `📋 คัดลอกโค้ด [${c}] และข้อความแนะนำแล้ว!`,
      deleteBtn: 'ลบ',
      deletedToast: (c) => `🗑️ ลบโค้ด [${c}] แล้ว`,
      createdToast: (c) => `🎉 สร้างโค้ด [${c}] สำเร็จ!`,
      shareTemplate: (c, r) =>
        `🎁 มอบโค้ดของขวัญพิเศษจาก ChibiMate ให้คุณ: [${c}] (${r}) ✨\nเปิดแอปไปที่ ร้านค้า -> โค้ดแลกรับของขวัญ เพื่อรับรางวัลได้เลย! 🐾`,
    },
    id: {
      tabLabel: (c) => `🎁 Kode Hadiah (${c})`,
      sectionTitle: '🎁 Generator Kode Redeem Admin',
      sectionDesc: 'Atur batas klaim & tanggal kedaluwarsa opsional di `redeem_codes` (maks 1x klaim per pemain)!',
      preset1Btn: '👑 Hadiah 1 Bulan VIP (30h VIP + 2 Tiket)',
      preset2Btn: '🎟️ Hadiah Tiket Summon Ajaib (Atur jumlah)',
      preset3Btn: '🐟 Hadiah Paket Ikan Kering (Atur jumlah)',
      codeInputLabel: 'Kode Redeem (Kosongkan = acak 8 karakter)',
      codeInputPlaceholder: 'Mis: VIP4BRO',
      random8Btn: '🎲 Acak 8 Karakter',
      ticketCountLabel: 'Jumlah Tiket',
      fishCountLabel: 'Jumlah Ikan',
      maxUsesLabel: 'Batas Klaim (Default 1 · Maks 1x per pemain)',
      unlimitedUsesCheckLabel: '♾️ Tanpa Batas',
      unlimitedInputText: '♾️ Kuota tidak terbatas (1x per pemain)',
      expiresAtLabel: 'Kedaluwarsa (Opsional · Kosong = Permanen)',
      expiresQuickNone: '♾️ Permanen',
      expiresQuick7d: '+7h',
      expiresQuick30d: '+30h',
      noteLabel: 'Catatan Admin',
      notePlaceholder: 'Mis: Hadiah VIP untuk teman',
      createBtn: '✨ Buat Kode Redeem',
      creatingBtn: 'Membuat...',
      listTitle: (c) => `📋 Daftar Kode Redeem (${c})`,
      emptyList: 'Belum ada kode redeem.',
      claimedBadge: (u, m) => `Diklaim ${u}/${m}`,
      claimedBadgeUnlimited: (u) => `Diklaim ${u}/♾️`,
      expiryBadgePermanent: '♾️ Permanen',
      expiryBadgeUntil: (d) => `⏳ S/d ${d}`,
      expiryBadgeExpired: (d) => `⚠️ Kedaluwarsa (${d})`,
      rewardSummaryVip: (d, t) => `👑 ${d}h VIP + 🎟️x${t}`,
      rewardSummaryTickets: (t) => `🎟️ Tiket x${t}`,
      rewardSummaryFish: (f) => `🐟 +${f} Ikan`,
      copyShareBtn: '📋 Salin Kode + Pesan',
      copiedToast: (c) => `📋 Kode [${c}] & pesan undangan berhasil disalin!`,
      deleteBtn: 'Hapus',
      deletedToast: (c) => `🗑️ Kode [${c}] dihapus`,
      createdToast: (c) => `🎉 Kode [${c}] berhasil dibuat!`,
      shareTemplate: (c, r) =>
        `🎁 Ini kode hadiah spesial ChibiMate untukmu: [${c}] (${r}) ✨\nBuka aplikasi -> Toko -> Kode Redeem Hadiah untuk klaim! 🐾`,
    },
  };

  return dict[lang] || dict['en'];
}

export interface ExperiencePolishCopy {
  mediaTitleRain: string;
  mediaTitleCampfire: string;
  mediaAlbum: string;
  notifTitle: string;
  notifBody: (fish: number, exp: number) => string;
  settlementBadge: string;
  settlementTitle: string;
  settlementSubtitle: (mins: number) => string;
  settlementFishPill: (fish: number) => string;
  settlementExpPill: (exp: number) => string;
  settlementBreakBtn: string;
  settlementClaimBtn: string;
  morningLines: string[];
  afternoonLines: string[];
  duskLines: string[];
  eveningLines: string[];
  lateNightLines: string[];
}

export function getLocalizedExperiencePolishCopy(
  lang: LanguageCode,
  userTitle?: string,
  characterName?: string
): ExperiencePolishCopy {
  const addr =
    userTitle?.trim() ||
    (lang === 'ja'
      ? '相棒'
      : lang === 'ko'
      ? '파트너'
      : lang === 'zh-TW'
      ? '夥伴'
      : lang === 'zh-CN'
      ? '伙伴'
      : 'Partner');
  const cName = characterName?.trim() || 'ChibiMate';

  const dict: Record<LanguageCode, ExperiencePolishCopy> = {
    'zh-TW': {
      mediaTitleRain: '🌧️ 窗外夜雨伴讀白噪音',
      mediaTitleCampfire: '🔥 溫暖柴火營火伴讀音',
      mediaAlbum: 'ChibiMate 專注伴讀室',
      notifTitle: '🍅 番茄鐘專注目標達成！',
      notifBody: (fish, exp) =>
        `🎉 ${cName} 為你拍拍手！已獲得 +${fish} 🐟 小魚乾與 ❤️ +${exp} 好感度 EXP✨`,
      settlementBadge: '專注達成',
      settlementTitle: '專注目標完成！',
      settlementSubtitle: (mins) =>
        `完成 ${mins} 分鐘專注，${cName} 陪你一起進步 ✨`,
      settlementFishPill: (fish) => `+${fish} 🐟 小魚乾`,
      settlementExpPill: (exp) => `+${exp} ❤️ 好感度`,
      settlementBreakBtn: '休息 5 分鐘',
      settlementClaimBtn: '收下獎勵',
      morningLines: [
        `☀️ 早安呀${addr}！窗外的陽光超舒服，今天也讓我陪你元氣滿滿地出發吧✨`,
        `🌤️ ${addr}早安～！伸個懶腰深呼吸，祝你今天一切順利好心情喔💕`,
      ],
      afternoonLines: [
        `🍵 午安${addr}！下午容易犯睏，要不要喝口水或開個番茄鐘一起衝刺一下呀？✨`,
        `☀️ 午後陽光暖暖的呢，${addr}忙累了隨時摸摸我的頭充充電喔！`,
      ],
      duskLines: [
        `🌇 ${addr}傍晚好～你看窗外變成超美的橘粉色晚霞了！忙碌一天辛苦你囉✨`,
        `🌆 夕陽西下囉${addr}，今天也努力了好久呢，記得好好吃頓晚餐犒賞自己喔💕`,
      ],
      eveningLines: [
        `🌙 晚上好呀${addr}～窗外星星都亮起來了，今晚我也會安靜陪在你身邊喔✨`,
        `✨ ${addr}辛苦一整天啦！晚上的放鬆時光就交給我陪你聊聊天吧～`,
      ],
      lateNightLines: [
        `💢 喂～！現在都凌晨幾點了${addr}怎麼還在熬夜滑手機！再不乖乖去睡覺我要生氣鼓臉囉！💤`,
        `🌙 抓到${addr}半夜不睡覺！熬夜會沒有精神啦，快放下手機閉上眼睛，我幫你守夜！💢`,
      ],
    },
    'zh-CN': {
      mediaTitleRain: '🌧️ 窗外夜雨伴读白噪音',
      mediaTitleCampfire: '🔥 温暖柴火营火伴读音',
      mediaAlbum: 'ChibiMate 专注伴读室',
      notifTitle: '🍅 番茄钟专注目标达成！',
      notifBody: (fish, exp) =>
        `🎉 ${cName} 为你鼓掌！已获得 +${fish} 🐟 小鱼干与 ❤️ +${exp} 好感度 EXP✨`,
      settlementBadge: '专注达成',
      settlementTitle: '专注目标完成！',
      settlementSubtitle: (mins) =>
        `完成 ${mins} 分钟专注，${cName} 陪你一起进步 ✨`,
      settlementFishPill: (fish) => `+${fish} 🐟 小鱼干`,
      settlementExpPill: (exp) => `+${exp} ❤️ 好感度`,
      settlementBreakBtn: '休息 5 分钟',
      settlementClaimBtn: '收下奖励',
      morningLines: [
        `☀️ 早安呀${addr}！窗外的阳光超舒服，今天也让我陪你元气满满地出发吧✨`,
        `🌤️ ${addr}早安～！伸个懒腰深呼吸，祝你今天一切顺利好心情哦💕`,
      ],
      afternoonLines: [
        `🍵 午安${addr}！下午容易犯困，要不要喝口水或开个番茄钟一起冲刺一下呀？✨`,
        `☀️ 午后阳光暖暖的呢，${addr}忙累了随时摸摸我的头充充电哦！`,
      ],
      duskLines: [
        `🌇 ${addr}傍晚好～你看窗外变成超美的橘粉色晚霞了！忙碌一天辛苦你啦✨`,
        `🌆 夕阳西下咯${addr}，今天也努力了好久呢，记得好好吃顿晚餐犒劳自己哦💕`,
      ],
      eveningLines: [
        `🌙 晚上好呀${addr}～窗外星星都亮起来了，今晚我也会安静陪在你身边哦✨`,
        `✨ ${addr}辛苦一整天啦！晚上的放松时光就交给我陪你聊聊天吧～`,
      ],
      lateNightLines: [
        `💢 喂～！现在都凌晨几点了${addr}怎么还在熬夜看手机！再不乖乖去睡觉我要生气鼓脸咯！💤`,
        `🌙 抓到${addr}半夜不睡觉！熬夜会没精神的啦，快放下手机闭上眼睛，我帮你守夜！💢`,
      ],
    },
    en: {
      mediaTitleRain: '🌧️ Cozy Window Rain White Noise',
      mediaTitleCampfire: '🔥 Warm Crackling Campfire Ambience',
      mediaAlbum: 'ChibiMate Study Companion',
      notifTitle: '🍅 Pomodoro Focus Complete!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} is cheering for you! Earned +${fish} 🐟 Dried Fish & ❤️ +${exp} Affection EXP ✨`,
      settlementBadge: '🎉 Focus Session Complete 🎉',
      settlementTitle: 'Awesome Job! Goal Achieved ✨',
      settlementSubtitle: (mins) =>
        `You stayed super focused for ${mins} minutes, ${addr}! ${cName} is so proud of you!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Dried Fish`,
      settlementExpPill: (exp) => `+${exp} ❤️ Affection EXP`,
      settlementBreakBtn: '☕ Take a 5-Min Break',
      settlementClaimBtn: '✨ Claim Rewards',
      morningLines: [
        `☀️ Good morning, ${addr}! The sunlight outside the window looks lovely—let's have a great day together! ✨`,
        `🌤️ Morning, ${addr}~! Take a big stretch and let's start today with good vibes! 💕`,
      ],
      afternoonLines: [
        `🍵 Good afternoon, ${addr}! Feeling sleepy? Grab some water or start a Pomodoro focus session with me! ✨`,
        `☀️ Warm afternoon sunshine~ Tap my head anytime you need a quick energy boost, ${addr}!`,
      ],
      duskLines: [
        `🌇 Good evening, ${addr}~ Look at that pretty orange-pink sunset outside! Great work today! ✨`,
        `🌆 Sunset is here, ${addr}! You've worked hard all day—don't forget to treat yourself to a nice dinner! 💕`,
      ],
      eveningLines: [
        `🌙 Good evening, ${addr}~ The stars are twinkling outside! I'll stay right by your side tonight ✨`,
        `✨ Long day, ${addr}? Time to unwind and relax together under the starry sky~`,
      ],
      lateNightLines: [
        `💢 Hey~! Do you know how late it is, ${addr}?! Stop staying up past 1 AM—go to sleep before I pout! 💤`,
        `🌙 Caught you owl-ing late at night, ${addr}! Put your phone down and get some rest—I'll guard your dreams! 💢`,
      ],
    },
    ja: {
      mediaTitleRain: '🌧️ 窓辺の夜雨ホワイトノイズ',
      mediaTitleCampfire: '🔥 暖かい焚き火の環境音',
      mediaAlbum: 'ChibiMate 集中勉強ルーム',
      notifTitle: '🍅 ポモドーロ集中目標達成！',
      notifBody: (fish, exp) =>
        `🎉 ${cName}がたくさん褒めてるよ！+${fish} 🐟 お魚 ＆ ❤️ +${exp} 好感度EXP を獲得✨`,
      settlementBadge: '🎉 ポモドーロ集中クリア 🎉',
      settlementTitle: 'やったね！集中目標達成だよ✨',
      settlementSubtitle: (mins) =>
        `${addr}、${mins}分間すごく集中して頑張ったね！${cName}もとっても誇らしいよ！`,
      settlementFishPill: (fish) => `+${fish} 🐟 お魚報酬`,
      settlementExpPill: (exp) => `+${exp} ❤️ 好感度 EXP`,
      settlementBreakBtn: '☕ 5分間休憩する',
      settlementClaimBtn: '✨ ご褒美を受け取る',
      morningLines: [
        `☀️ おはよう、${addr}！窓の外は気持ちいい青空だよ。今日も一緒に元気にいこうね✨`,
        `🌤️ ${addr}おはよーっ！ぐーっと背伸びして、今日も素敵な一日にしようね💕`,
      ],
      afternoonLines: [
        `🍵 こんにちは、${addr}！午後は眠くなりやすいから、お水を飲むか一緒にポモドーロしよう？✨`,
        `☀️ ぽかぽか陽気だね～。疲れたらいつでも私の頭をなでて癒やされてね、${addr}！`,
      ],
      duskLines: [
        `🌇 こんばんは、${addr}～見て、窓の外が綺麗な夕焼け色だよ！今日もお疲れさま✨`,
        `🌆 夕暮れ時だね、${addr}。今日一日よく頑張ったから、美味しい晩ご飯を食べてね💕`,
      ],
      eveningLines: [
        `🌙 こんばんは、${addr}～お星さまがキラキラしてるよ。今夜もそばで寄り添ってるね✨`,
        `✨ 今日もお疲れさま、${addr}！夜はゆったりリラックスしてお話ししよう～`,
      ],
      lateNightLines: [
        `💢 ちょっとーっ！もう深夜だよ${addr}！夜更かしばっかりしてないで、早く寝ないと怒るからね！💤`,
        `🌙 夜更かし現行犯だよ${addr}！スマホを置いてお布団に入って！私が夢を見守ってあげるから💢`,
      ],
    },
    ko: {
      mediaTitleRain: '🌧️ 창밖 밤비 백색소음',
      mediaTitleCampfire: '🔥 따뜻한 모닥불 장작 소리',
      mediaAlbum: 'ChibiMate 집중 스터디룸',
      notifTitle: '🍅 뽀모도로 집중 목표 달성!',
      notifBody: (fish, exp) =>
        `🎉 ${cName}의 박수갈채! +${fish} 🐟 멸치 & ❤️ +${exp} 호감도 EXP 획득✨`,
      settlementBadge: '🎉 뽀모도로 집중 완료 🎉',
      settlementTitle: '최고예요! 집중 목표 완벽 달성✨',
      settlementSubtitle: (mins) =>
        `${addr}, 방금 ${mins}분 동안 정말 멋지게 집중했어요! ${cName}도 엄청 뿌듯해요!`,
      settlementFishPill: (fish) => `+${fish} 🐟 대화용 멸치`,
      settlementExpPill: (exp) => `+${exp} ❤️ 호감도 EXP`,
      settlementBreakBtn: '☕ 5분 휴식하기',
      settlementClaimBtn: '✨ 기쁘게 보상 받기',
      morningLines: [
        `☀️ 좋은 아침이에요 ${addr}! 창밖 햇살이 참 따스해요, 오늘도 활기차게 시작해 봐요✨`,
        `🌤️ ${addr} 굿모닝~! 기지개 쭉 펴고 오늘 하루도 기분 좋은 일만 가득하길💕`,
      ],
      afternoonLines: [
        `🍵 좋은 오후예요 ${addr}! 나른해질 시간인데 물 한 모금 마시거나 같이 뽀모도로 할까요? ✨`,
        `☀️ 따스한 오후 햇살~ ${addr}, 지칠 땐 언제든 제 머리를 쓰다듬어 충전하세요!`,
      ],
      duskLines: [
        `🌇 ${addr}, 창밖 좀 보세요! 예쁜 핑크빛 노을이 졌어요. 오늘 하루도 정말 고생 많았어요✨`,
        `🌆 노을이 지고 있어요 ${addr}~ 오늘도 열심히 달렸으니 맛있는 저녁 꼭 챙겨 드세요💕`,
      ],
      eveningLines: [
        `🌙 좋은 밤이에요 ${addr}~ 창밖에 별이 반짝이고 있어요. 오늘 밤도 곁에서 함께할게요✨`,
        `✨ 오늘 하루도 수고했어요 ${addr}! 편안한 밤 시간, 저랑 도란도란 이야기 나눠요~`,
      ],
      lateNightLines: [
        `💢 어이~! 지금 새벽 몇 시인데 아직도 안 자고 폰 보고 있어요 ${addr}! 얼른 안 자면 삐질 거예요! 💤`,
        `🌙 새벽 야행성 딱 걸렸어요 ${addr}! 내일 피곤하니까 얼른 눈 감고 코 자요, 제가 지켜줄게요! 💢`,
      ],
    },
    es: {
      mediaTitleRain: '🌧️ Lluvia Suave en la Ventana',
      mediaTitleCampfire: '🔥 Fogata Cálida Relajante',
      mediaAlbum: 'Sala de Enfoque ChibiMate',
      notifTitle: '🍅 ¡Sesión Pomodoro Completada!',
      notifBody: (fish, exp) =>
        `🎉 ¡${cName} te aplaude! Ganaste +${fish} 🐟 Pescaditos y ❤️ +${exp} EXP ✨`,
      settlementBadge: '🎉 ¡Enfoque Completado! 🎉',
      settlementTitle: '¡Increíble! Meta de enfoque lograda ✨',
      settlementSubtitle: (mins) =>
        `¡Completaste ${mins} min de concentración total, ${addr}! ¡${cName} está súper orgullosa de ti!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Pescaditos`,
      settlementExpPill: (exp) => `+${exp} ❤️ Afecto EXP`,
      settlementBreakBtn: '☕ Descanso de 5 min',
      settlementClaimBtn: '✨ Recibir Recompensa',
      morningLines: [
        `☀️ ¡Buenos días, ${addr}! El cielo soleado se ve hermoso hoy, ¡vamos con toda la energía! ✨`,
      ],
      afternoonLines: [
        `🍵 ¡Buenas tardes, ${addr}! ¿Un poco de sueño? ¡Tomemos agua o hagamos un Pomodoro juntos! ✨`,
      ],
      duskLines: [
        `🌇 ¡Mira ese hermoso atardecer rosado en la ventana, ${addr}! ¡Gran trabajo el de hoy! 💕`,
      ],
      eveningLines: [
        `🌙 ¡Buenas noches, ${addr}~ Las estrellas ya brillan afuera, te acompañaré toda la noche ✨`,
      ],
      lateNightLines: [
        `💢 ¡Oye, ${addr}! ¡Ya pasa de la 1 AM! ¡Deja el móvil y ve a dormir ya mismo o me enojaré! 💤`,
      ],
    },
    pt: {
      mediaTitleRain: '🌧️ Chuva Suave na Janela',
      mediaTitleCampfire: '🔥 Fogueira Quentinha Relaxante',
      mediaAlbum: 'Sala de Foco ChibiMate',
      notifTitle: '🍅 Foco Pomodoro Concluído!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} está comemorando! Você ganhou +${fish} 🐟 Peixinhos e ❤️ +${exp} EXP ✨`,
      settlementBadge: '🎉 Foco Concluído com Sucesso 🎉',
      settlementTitle: 'Mandou muito bem! Meta alcançada ✨',
      settlementSubtitle: (mins) =>
        `Você focou por ${mins} minutos seguidos, ${addr}! ${cName} está super orgulhosa!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Peixinhos`,
      settlementExpPill: (exp) => `+${exp} ❤️ Afeição EXP`,
      settlementBreakBtn: '☕ Pausa de 5 min',
      settlementClaimBtn: '✨ Pegar Recompensa',
      morningLines: [
        `☀️ Bom dia, ${addr}! O sol lá fora está lindo, vamos começar o dia com tudo! ✨`,
      ],
      afternoonLines: [
        `🍵 Boa tarde, ${addr}! Bateu aquela preguiça? Vamos beber água ou focar num Pomodoro! ✨`,
      ],
      duskLines: [
        `🌇 Olha que pôr do sol alaranjado lindo na janela, ${addr}! Parabéns pelo esforço de hoje! 💕`,
      ],
      eveningLines: [
        `🌙 Boa noite, ${addr}~ As estrelas já apareceram lá fora, vou ficar aqui pertinho de você ✨`,
      ],
      lateNightLines: [
        `💢 Ei, ${addr}! Já passa da 1h da madrugada! Largue o celular e vá dormir agora ou vou fazer bico! 💤`,
      ],
    },
    fr: {
      mediaTitleRain: '🌧️ Pluie Douce sur la Fenêtre',
      mediaTitleCampfire: '🔥 Feu de Camp Chaleureux',
      mediaAlbum: 'Salle d’Étude ChibiMate',
      notifTitle: '🍅 Session Pomodoro Terminée !',
      notifBody: (fish, exp) =>
        `🎉 ${cName} te félicite ! +${fish} 🐟 Poissons & ❤️ +${exp} EXP gagnés ✨`,
      settlementBadge: '🎉 Objectif Concentration Atteint 🎉',
      settlementTitle: 'Bravo ! Session réussie avec brio ✨',
      settlementSubtitle: (mins) =>
        `Tu es resté concentré pendant ${mins} minutes, ${addr} ! ${cName} est super fière de toi !`,
      settlementFishPill: (fish) => `+${fish} 🐟 Poissons`,
      settlementExpPill: (exp) => `+${exp} ❤️ Affection EXP`,
      settlementBreakBtn: '☕ Pause de 5 min',
      settlementClaimBtn: '✨ Récupérer la Récompense',
      morningLines: [
        `☀️ Bonjour ${addr} ! Le soleil brille derrière la fenêtre, passons une super journée ensemble ✨`,
      ],
      afternoonLines: [
        `🍵 Bon après-midi ${addr} ! Un petit coup de barre ? Lance un Pomodoro avec moi ! ✨`,
      ],
      duskLines: [
        `🌇 Regarde ce joli coucher de soleil orangé, ${addr} ! Bravo pour ta journée 💕`,
      ],
      eveningLines: [
        `🌙 Bonsoir ${addr}~ Les étoiles scintillent dehors, détends-toi bien ce soir ✨`,
      ],
      lateNightLines: [
        `💢 Hé ${addr} ! Il est plus d’une heure du matin ! Pose ce téléphone et file dormir tout de suite ! 💤`,
      ],
    },
    de: {
      mediaTitleRain: '🌧️ Sanfter Regen am Fenster',
      mediaTitleCampfire: '🔥 Warmes Lagerfeuer-Knistern',
      mediaAlbum: 'ChibiMate Fokusraum',
      notifTitle: '🍅 Pomodoro-Fokus erreicht!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} jubelt dir zu! +${fish} 🐟 Fische & ❤️ +${exp} EXP erhalten ✨`,
      settlementBadge: '🎉 Fokus-Ziel Perfekt Erreicht 🎉',
      settlementTitle: 'Klasse gemacht! Fokus abgeschlossen ✨',
      settlementSubtitle: (mins) =>
        `Du hast ${mins} Minuten voll konzentriert durchgezogen, ${addr}! ${cName} ist stolz auf dich!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Trockenfische`,
      settlementExpPill: (exp) => `+${exp} ❤️ Zuneigungs-EXP`,
      settlementBreakBtn: '☕ 5 Min. Pause',
      settlementClaimBtn: '✨ Belohnung abholen',
      morningLines: [
        `☀️ Guten Morgen, ${addr}! Draußen scheint freundlich die Sonne – starten wir voller Energie! ✨`,
      ],
      afternoonLines: [
        `🍵 Schönen Nachmittag, ${addr}! Lust auf eine kurze Pomodoro-Runde zusammen? ✨`,
      ],
      duskLines: [
        `🌇 Schau mal aus dem Fenster, ${addr} – was für ein schönes Abendrot! Gut gemacht heute 💕`,
      ],
      eveningLines: [
        `🌙 Guten Abend, ${addr}~ Die Sterne funkeln schon, entspann dich schön bei mir ✨`,
      ],
      lateNightLines: [
        `💢 Hey ${addr}! Es ist schon mitten in der Nacht! Handy weglegen und sofort schlafen gehen! 💤`,
      ],
    },
    vi: {
      mediaTitleRain: '🌧️ Tiếng Mưa Đêm Bên Cửa Sổ',
      mediaTitleCampfire: '🔥 Tiếng Lửa Trại Ấm Áp',
      mediaAlbum: 'Phòng Học ChibiMate',
      notifTitle: '🍅 Hoàn Thành Tập Trung Pomodoro!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} vỗ tay khen bạn! Nhận +${fish} 🐟 Cá Khô & ❤️ +${exp} EXP ✨`,
      settlementBadge: '🎉 Hoàn Thành Xuất Sắc Pomodoro 🎉',
      settlementTitle: 'Tuyệt vời! Đã đạt mục tiêu tập trung ✨',
      settlementSubtitle: (mins) =>
        `${addr} vừa tập trung suốt ${mins} phút liền, ${cName} tự hào về bạn lắm đó!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Cá Khô`,
      settlementExpPill: (exp) => `+${exp} ❤️ EXP Thân Mật`,
      settlementBreakBtn: '☕ Nghỉ giải lao 5 phút',
      settlementClaimBtn: '✨ Nhận Thưởng Ngay',
      morningLines: [
        `☀️ Chào buổi sáng ${addr}! Nắng sớm ngoài cửa sổ đẹp quá, cùng khởi đầu ngày mới thật năng lượng nhé ✨`,
      ],
      afternoonLines: [
        `🍵 Chào buổi chiều ${addr}! Nếu hơi buồn ngủ thì uống ngụm nước hoặc bật Pomodoro cùng mình nha ✨`,
      ],
      duskLines: [
        `🌇 Nhìn hoàng hôn cam hồng ngoài cửa sổ kìa ${addr}! Hôm nay bạn đã vất vả nhiều rồi 💕`,
      ],
      eveningLines: [
        `🌙 Buổi tối vui vẻ nha ${addr}~ Sao trời lấp lánh rồi, tối nay mình vẫn ở cạnh bạn nè ✨`,
      ],
      lateNightLines: [
        `💢 Này ${addr}~! Đã hơn 1 giờ sáng rồi sao còn thức khuya lướt điện thoại! Mau đi ngủ ngay kẻo mình giận đó! 💤`,
      ],
    },
    th: {
      mediaTitleRain: '🌧️ เสียงฝนตกริมหน้าต่างผ่อนคลาย',
      mediaTitleCampfire: '🔥 เสียงกองไฟอุ่นๆ ยามค่ำคืน',
      mediaAlbum: 'ห้องอ่านหนังสือ ChibiMate',
      notifTitle: '🍅 โฟกัส Pomodoro สำเร็จแล้ว!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} ปรบมือให้เลย! ได้รับ +${fish} 🐟 ปลาแห้ง & ❤️ +${exp} EXP ✨`,
      settlementBadge: '🎉 โฟกัสสำเร็จยอดเยี่ยม 🎉',
      settlementTitle: 'เก่งมากเลย! พิชิตเป้าหมายโฟกัสสำเร็จ ✨',
      settlementSubtitle: (mins) =>
        `${addr} ตั้งใจโฟกัสครบ ${mins} นาทีเต็มเลย ${cName} ภูมิใจในตัวคุณสุดๆ!`,
      settlementFishPill: (fish) => `+${fish} 🐟 ปลาแห้ง`,
      settlementExpPill: (exp) => `+${exp} ❤️ ความสนิท EXP`,
      settlementBreakBtn: '☕ พักผ่อน 5 นาที',
      settlementClaimBtn: '✨ รับรางวัลเลย',
      morningLines: [
        `☀️ อรุณสวัสดิ์นะ ${addr}! แสงแดดนอกหน้าต่างสดใสมาก เริ่มต้นวันใหม่อย่างสดชื่นกันเถอะ ✨`,
      ],
      afternoonLines: [
        `🍵 สวัสดีตอนบ่ายจ้ะ ${addr}! ถ้าง่วงลองดื่มน้ำสักนิดหรือเปิด Pomodoro ลุยไปพร้อมกันไหม? ✨`,
      ],
      duskLines: [
        `🌇 ดูท้องฟ้าสีส้มชมพูยามเย็นนอกหน้าต่างสิ ${addr}! วันนี้เหนื่อยมาทั้งวัน เก่งมากเลยนะ 💕`,
      ],
      eveningLines: [
        `🌙 สวัสดีตอนค่ำนะ ${addr}~ ดาวเต็มฟ้าแล้ว คืนนี้ฉันจะอยู่เป็นเพื่อนข้างๆ เอง ✨`,
      ],
      lateNightLines: [
        `💢 นี่แน่ะ ${addr}~! ตีหนึ่งกว่าแล้วยังไม่ยอมนอนอีกเหรอ! รีบวางมือถือแล้วไปนอนเดี๋ยวนี้เลยนะ ไม่งั้นงอนจริงๆ ด้วย! 💤`,
      ],
    },
    id: {
      mediaTitleRain: '🌧️ Suara Hujan Malam di Jendela',
      mediaTitleCampfire: '🔥 Suara Api Unggun Hangat',
      mediaAlbum: 'Ruang Fokus ChibiMate',
      notifTitle: '🍅 Fokus Pomodoro Selesai!',
      notifBody: (fish, exp) =>
        `🎉 ${cName} bangga padamu! Dapat +${fish} 🐟 Ikan Kering & ❤️ +${exp} EXP ✨`,
      settlementBadge: '🎉 Sesi Fokus Berhasil 🎉',
      settlementTitle: 'Hebat! Target Fokus Tercapai ✨',
      settlementSubtitle: (mins) =>
        `Kamu berhasil fokus selama ${mins} menit penuh, ${addr}! ${cName} bangga banget!`,
      settlementFishPill: (fish) => `+${fish} 🐟 Ikan Kering`,
      settlementExpPill: (exp) => `+${exp} ❤️ Afeksi EXP`,
      settlementBreakBtn: '☕ Istirahat 5 Menit',
      settlementClaimBtn: '✨ Klaim Hadiah',
      morningLines: [
        `☀️ Selamat pagi, ${addr}! Langit cerah di luar jendela indah sekali—semangat untuk hari ini ya! ✨`,
      ],
      afternoonLines: [
        `🍵 Selamat siang, ${addr}! Mulai mengantuk? Minum air dulu atau mulai Pomodoro bareng aku yuk! ✨`,
      ],
      duskLines: [
        `🌇 Lihat senja oranye-merah muda di jendela itu, ${addr}! Kerja bagus untuk hari ini 💕`,
      ],
      eveningLines: [
        `🌙 Selamat malam, ${addr}~ Bintang-bintang sudah berkelip di luar, aku temani kamu istirahat malam ini ✨`,
      ],
      lateNightLines: [
        `💢 Hei ${addr}~! Sudah lewat jam 1 pagi lho, kok masih begadang?! Cepat tidur sekarang atau aku ngambek nih! 💤`,
      ],
    },
  };

  return dict[lang] || dict['en'];
}

export interface SecurityGuardCopy {
  offlineRewardNotice: string;
  clockTamperNotice: string;
}

export function getLocalizedSecurityGuardCopy(
  lang: LanguageCode
): SecurityGuardCopy {
  const dict: Record<LanguageCode, SecurityGuardCopy> = {
    'zh-TW': {
      offlineRewardNotice: '⚠️ 請先連接網路後再領取獎勵！',
      clockTamperNotice:
        '⚠️ 偵測到手機系統時間異常，請先連接網路自動校準時間後再試！',
    },
    'zh-CN': {
      offlineRewardNotice: '⚠️ 请先连接网络后再领取奖励！',
      clockTamperNotice:
        '⚠️ 检测到手机系统时间异常，请先连接网络自动校准时间后再试！',
    },
    en: {
      offlineRewardNotice:
        '⚠️ Please connect to the internet first before claiming rewards!',
      clockTamperNotice:
        '⚠️ System clock mismatch detected! Please connect to the internet to sync time and try again.',
    },
    ja: {
      offlineRewardNotice:
        '⚠️ 報酬を受け取る前にインターネットに接続してください！',
      clockTamperNotice:
        '⚠️ 端末の時刻設定にズレが検出されました。ネットに接続して時刻を同期してから再度お試しください！',
    },
    ko: {
      offlineRewardNotice:
        '⚠️ 보상을 받으려면 먼저 인터넷에 연결해 주세요!',
      clockTamperNotice:
        '⚠️ 기기 시간 설정 오류가 감지되었습니다. 인터넷에 연결하여 시간을 동기화한 후 다시 시도해 주세요!',
    },
    es: {
      offlineRewardNotice:
        '⚠️ ¡Conéctate a internet primero antes de reclamar recompensas!',
      clockTamperNotice:
        '⚠️ ¡Se detectó una alteración en la hora del sistema! Conéctate a internet para sincronizar la hora.',
    },
    pt: {
      offlineRewardNotice:
        '⚠️ Conecte-se à internet primeiro antes de resgatar recompensas!',
      clockTamperNotice:
        '⚠️ Alteração no relógio do sistema detectada! Conecte-se à internet para sincronizar o horário.',
    },
    fr: {
      offlineRewardNotice:
        '⚠️ Veuillez d’abord vous connecter à Internet avant de récupérer votre récompense !',
      clockTamperNotice:
        '⚠️ Anomalie de l’horloge système détectée ! Connectez-vous à Internet pour synchroniser l’heure.',
    },
    de: {
      offlineRewardNotice:
        '⚠️ Bitte verbinde dich zuerst mit dem Internet, bevor du Belohnungen abholst!',
      clockTamperNotice:
        '⚠️ Abweichung der Systemzeit erkannt! Bitte mit dem Internet verbinden, um die Uhrzeit zu synchronisieren.',
    },
    vi: {
      offlineRewardNotice:
        '⚠️ Vui lòng kết nối mạng Internet trước khi nhận thưởng!',
      clockTamperNotice:
        '⚠️ Phát hiện thời gian hệ thống bất thường! Vui lòng kết nối mạng để đồng bộ lại thời gian.',
    },
    th: {
      offlineRewardNotice:
        '⚠️ กรุณาเชื่อมต่ออินเทอร์เน็ตก่อนรับรางวัล!',
      clockTamperNotice:
        '⚠️ ตรวจพบเวลาของเครื่องผิดปกติ กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อซิงค์เวลาก่อนลองอีกครั้ง!',
    },
    id: {
      offlineRewardNotice:
        '⚠️ Harap hubungkan ke internet terlebih dahulu sebelum mengklaim hadiah!',
      clockTamperNotice:
        '⚠️ Terdeteksi waktu sistem tidak valid! Hubungkan ke internet untuk menyinkronkan waktu terlebih dahulu.',
    },
  };

  return dict[lang] || dict['en'];
}
