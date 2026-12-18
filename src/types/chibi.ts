/// <reference types="vite/client" />

export type PersonalityType =
  | 'tsundere'
  | 'gentle'
  | 'crybaby'
  | 'chuunibyou'
  | 'kuudere'
  | 'custom';

export type SoulPersonalityCapsule =
  | '傲嬌'
  | '溫柔'
  | '毒舌'
  | '呆萌'
  | '病嬌'
  | '自訂';

export type ChibiExpression =
  | 'NORMAL'
  | 'HAPPY'
  | 'PANIC'
  | 'DIZZY'
  | 'ANGRY'
  | 'SMUG'
  | 'CONFUSED'
  | 'SAD'
  | 'SHY'
  | 'SLEEPY'
  | 'PEACE'
  | 'MUSIC'
  | 'SPEECHLESS'
  | 'DISMISSIVE'
  | 'GRUMPY'
  | 'SIGH'
  | 'SWEAT';

export type ChibiBehaviorState =
  | 'IDLE'
  | 'WALK_LEFT'
  | 'WALK_RIGHT'
  | 'SIT'
  | 'DRAGGING'
  | 'AIRBORNE'
  | 'ANGRY_PROTEST';

export type ChibiActivityMode = 'locked' | 'calm' | 'lively';

export type PhysicsEventType =
  | 'GRABBED'
  | 'HEAVY_DROP'
  | 'POKE_WARN'
  | 'POKE_SPEECHLESS'
  | 'POKE_SPAM'
  | 'PETTING_LOVE'
  | 'IDLE_CHAT'
  | 'TELEPORT_MOVE'
  | 'OBO_AUTONOMOUS_MOOD'
  | 'USER_CHAT'
  | 'STUDY_DISTRACTED'
  | 'STUDY_TAP_PET'
  | 'STUDY_DRAG_START'
  | 'STUDY_DRAG_DROP';

export type AmbientSoundMode = 'off' | 'rain' | 'campfire';

export interface VoicePack {
  idle: string[];
  drag: string[];
  drop: string[];
  poke: string[];
  pet: string[];
  study?: string[];
  studyTap?: string[]; // 情境 A：番茄鐘期間玩家「摸頭 / 戳她 (Tap / Pet)」時的反應
  studyDrag?: string[]; // 情境 B：番茄鐘期間玩家「抓起她搖晃 / 拖曳 / 丟下她 (Drag / Shake / Drop)」時的反應
  studyIdle?: string[]; // 情境 C：番茄鐘期間定時安靜伴讀打氣台詞
  studyComplete?: string[]; // 情境 D：番茄鐘倒數結束達成專注目標的慶祝台詞
}

export interface ChibiFaceGeometry {
  skinColor: string; // Sampled HEX skin color of the chibi's face for seamless eye-masking
  faceCenterX: number; // % (0-100), default 50
  eyeLineY: number; // % (0-100), default 43
  eyeSpacing: number; // % of width between left and right eye centers, default 22
  eyeSize: number; // % of width for each eye cover patch, default 12
}

export interface SummonVisionResult {
  isRecognized: boolean;
  name: string;
  real_character_name?: string; // 辨識出的真實角色名稱（例如：芙莉蓮、戰慄的龍捲、蒙其·D·魯夫、初音未來）
  visual_tags?: string; // 外觀特徵標籤（方便後台管理與搜尋）
  work: string;
  romanizedName?: string;
  englishIdentityPrompt?: string;
  personalityTag: string;
  userTitle?: string; // AI 根據原作設定自動推斷的角色對玩家專屬稱呼（如：開拓者、漂泊者、旅行者、老師、夥伴）
  defaultUserTitle?: string;
  hasGreenElements?: boolean; // 是否包含綠色/青色/薄荷綠/翠綠特徵（自動切換洋紅幕 #FF00FF 或藍幕 #0000FF）
  recommendedChromaKey?: '#00FF00' | '#FF00FF' | '#0000FF';
  appearanceFeaturesZh?: string; // 中文外觀關鍵特徵（如：白色短髮、狐狸獸耳、青綠色眼睛、黑白水手服、白色大尾巴）
  appearancePrompt: string;
  voicePack: VoicePack;
  hairColor?: string;
  outfitColor?: string;
  eyeColor?: string;
}

export interface CharacterSprites {
  idle: string; // 動作1：平時乖乖坐姿 / 經典吐槽
  happy: string; // 動作2：開心舉手歡呼 / 呵呵呵奸笑
  angry: string; // 動作3：生氣鼓臉叉腰 / 暴怒摔耳機
  panic: string; // 動作4：被抓驚慌 / 蝦毀瞪眼
  dizzy?: string; // 動作5（選填）：摔落委屈跌坐 / 蚊香眼暈倒
  smug?: string; // 動作6（選填）：抱胸斜眼鄙視（北七逆！）
  confused?: string; // 動作7（選填）：歪頭裝傻（有事嘛？）
  sad?: string; // 動作8（選填）：倒地裝死（我難過）
  shy?: string; // 動作9（選填）：害羞臉紅（討厭啦!!）
  sleepy?: string; // 動作10（選填）：戴耳機打盹放空
  peace?: string; // 動作11（選填）：死魚眼慵懶比耶
  music?: string; // 動作12（選填）：戴耳機賞析音樂自言自語
  speechless?: string; // 動作13（選填）：極致無言翻白眼
  dismissive?: string; // 動作14（選填）：無奈擺手／隨便啦
  grumpy?: string; // 動作15（選填）：日常生氣叉腰瞪人（戴耳機）
  sigh?: string; // 動作16（選填）：大叔扶額嘆氣心累
  sweat?: string; // 動作17（選填）：冒冷汗心虛裝沒事
  normal?: string; // 相容舊版欄位
}

export type ChibiSpriteSheet = CharacterSprites;

export interface CharacterBgHistorySnapshot {
  avatarDataUrl: string | null;
  spriteSheet?: ChibiSpriteSheet | null;
}

export interface CharacterProfile {
  id: string;
  name: string;
  real_character_name?: string; // 辨識出的真實角色名稱（例如：芙莉蓮、戰慄的龍捲、蒙其·D·魯夫、初音未來）
  visual_tags?: string; // 外觀特徵標籤（方便後台管理）
  sourceWork?: string;
  personality: PersonalityType;
  personalityTag?: string;
  customPersonality: string;
  userTitle?: string; // 她對你的專屬稱呼（如：開拓者、漂泊者、旅行者、老師、夥伴、前輩、自訂暱稱）
  defaultUserTitle?: string; // 原作預設稱呼
  customDailyLines?: string; // 玩家自訂日常點擊/互動台詞（以換行或逗號分隔）
  isDirectOriginal?: boolean; // 是否為原圖直出模式角色（0 AI 重繪）
  isPaidCharacter?: boolean; // 是否為付費限定解鎖角色（例如歐波鷹）
  unlockSku?: IapProductSku; // 付費解鎖角色對應的 Google Play 內購商品 ID
  hasLive2DRig?: boolean; // 是否啟用 60fps Live2D / Spine 等級分層骨骼動態引擎
  affectionExp?: number; // ❤️ 累積好感經驗值
  affectionLevel?: number; // ❤️ 好感等級 Lv.1 ~ Lv.5（初識、朋友、依戀、摯愛、靈魂伴侶）
  appearanceFeaturesZh?: string;
  visualPrompt?: string;
  voicePack?: VoicePack | null;
  voicePackLang?: string; // 該角色預設台詞包目前對應的語系代碼（如 'zh-TW' | 'en' | 'ja'）
  avatarDataUrl: string | null; // null = built-in SVG Phoebe-style Chibi
  spriteSheet?: ChibiSpriteSheet | null; // Optional 4-state expression sprites (2x2 Grid mode)
  originalImage?: string | null; // 最初原圖永久備份（未經二次去背破壞的原始圖片）
  originalSpriteSheet?: ChibiSpriteSheet | null; // 最初 4 動作貼圖永久備份
  undoStack?: CharacterBgHistorySnapshot[]; // 上一步去背歷史堆疊（最多保留 10 步）
  originalThumbUrl?: string | null;
  faceGeometry?: ChibiFaceGeometry;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
  createdAt?: number;
}

export interface WallpaperConfig {
  id: string;
  name: string;
  type: 'preset' | 'custom';
  sceneKey?: 'dreamy_room' | 'sakura_sky' | 'neon_lofi';
  dataUrl?: string;
}

export interface HeartParticle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  symbol?: string;
}

export interface DustParticle {
  id: number;
  x: number;
  y: number;
  size: number;
  vx: number;
}

export interface SpeechBubbleData {
  id: number;
  text: string;
  expression?: ChibiExpression;
  isAiGenerated?: boolean;
  isThinking?: boolean;
  timestamp: number;
}

export interface UserCloudAccount {
  isLoggedIn: boolean;
  uid: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  provider: 'guest' | 'google';
  lastSyncedAt: number | null;
  hasClaimedGoogleBindReward?: boolean;
  isAdmin?: boolean;
}

export type IapProductSku =
  | 'mochi_vip_monthly'
  | 'char_obo_owl'
  | 'summon_ticket_1'
  | 'summon_ticket_5'
  | 'fish_pack_small'
  | 'fish_pack_large'
  | 'single_summon_ticket'
  | 'fish_pack_150'
  | 'luxury_canned_box_600';

export interface IapProductItem {
  sku: IapProductSku;
  title: string;
  subtitle: string;
  priceUsd: string;
  badge?: string;
  icon: string;
  rewardFish: number;
  rewardTickets: number;
  grantsVip: boolean;
  isNonConsumable?: boolean;
  unlockCharacterId?: string;
}

export interface MochiBackupPayload {
  format: 'CHIBIMATE_MOCHI_BACKUP_V1';
  exportedAt: number;
  appId: 'com.wilson.chibimate';
  fishCount: number;
  fishCoins?: number;
  isVip: boolean;
  vipExpiresAt: number | string | null;
  summonTickets?: number;
  hasClaimedGoogleBindReward?: boolean;
  lastCheckInDate?: string;
  totalCheckInDays?: number;
  lastVipMonthlyGrantMonth?: string;
  activeCharacterId: string;
  collection: CharacterProfile[];
  unlockedCharacters?: string[];
  deletedCharacterIds?: string[];
  customWallpapers: WallpaperConfig[];
  currentWallpaper: WallpaperConfig;
  chibiScale: number;
}
