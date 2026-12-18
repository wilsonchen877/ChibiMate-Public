import type { VoicePack } from './types/chibi';

export type LanguageCode =
  | 'zh-TW'
  | 'en'
  | 'ja'
  | 'ko'
  | 'zh-CN'
  | 'es'
  | 'pt'
  | 'fr'
  | 'de'
  | 'vi'
  | 'th'
  | 'id';

export interface LocalizedLunaProfile {
  name: string;
  sourceWork: string;
  personalityTag: string;
  customPersonality: string;
  defaultUserTitle: string;
  appearanceFeaturesZh: string;
  voicePack: VoicePack;
}

export const DEFAULT_LUNA_NAMES = new Set([
  '星野露娜 (Luna)',
  '星野露娜',
  'Luna Hoshino',
  'Luna Hoshino (Luna)',
  '星野ルナ (Luna)',
  '星野ルナ',
  '호시노 루나 (Luna)',
  '호시노 루나',
  'ลูน่า โฮชิโนะ',
  'ลูน่า โฮชิโนะ (Luna)',
  '星野ลูน่า (Luna)',
]);

export const DEFAULT_USER_TITLES = new Set([
  '同學',
  '夥伴',
  '伙伴',
  '老友',
  'Partner',
  'Pal',
  'Classmate',
  '相棒',
  'クラスメイト',
  '파트너',
  '단짝',
  '친구',
  'Compañero',
  'Amigo',
  'Parceiro',
  'Partenaire',
  'Pote',
  'Kumpel',
  'Bạn đồng hành',
  'Bạn thân',
  'คู่หู',
  'เพื่อนซี้',
  'Teman',
  'Sobat',
]);

export function isDefaultLunaName(name?: string): boolean {
  if (!name || !name.trim()) return false;
  const trimmed = name.trim();
  return (
    DEFAULT_LUNA_NAMES.has(trimmed) ||
    trimmed.toLowerCase() === 'luna hoshino' ||
    trimmed.toLowerCase() === 'luna'
  );
}

export const DEFAULT_MIO_NAMES = new Set([
  '水月澪',
  '水月澪 (Mio)',
  'Mio Mizuki',
  'Mio Mizuki (Mio)',
  '水月ミオ',
  '水月ミオ (Mio)',
  '미즈키 미오',
  '미즈키 미오 (Mio)',
  'มิโอะ มิซึกิ',
  'มิโอะ มิซึกิ (Mio)',
  'Mio',
]);

export function isDefaultMioName(name?: string): boolean {
  if (!name) return false;
  const trimmed = name.trim();
  if (!trimmed) return false;
  return (
    DEFAULT_MIO_NAMES.has(trimmed) ||
    trimmed.toLowerCase() === 'mio mizuki' ||
    trimmed.toLowerCase() === 'mio'
  );
}

export const DEFAULT_MOMO_NAMES = new Set([
  '櫻羽桃桃',
  '櫻羽桃桃 (Momo)',
  '樱羽桃桃',
  'Momo Sakuraba',
  'Momo Sakuraba (Momo)',
  '桜羽モモ',
  '桜羽モモ (Momo)',
  '사쿠라바 모모',
  '사쿠라바 모모 (Momo)',
  'โมโมะ ซากุระบะ',
  'โมโมะ ซากุระบะ (Momo)',
  'Momo',
]);

export function isDefaultMomoName(name?: string): boolean {
  if (!name) return false;
  const trimmed = name.trim();
  if (!trimmed) return false;
  return (
    DEFAULT_MOMO_NAMES.has(trimmed) ||
    trimmed.toLowerCase() === 'momo sakuraba' ||
    trimmed.toLowerCase() === 'momo'
  );
}

export function isDefaultUserTitle(title?: string): boolean {
  if (!title) return false;
  return DEFAULT_USER_TITLES.has(title.trim());
}

const LUNA_PROFILES: Record<LanguageCode, LocalizedLunaProfile> = {
  'zh-TW': {
    name: '星野露娜',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '星月魔法學園的元氣伴讀魔女，微傲嬌但超貼心',
    customPersonality: '星月魔法學園的元氣伴讀魔女，微傲嬌但超貼心',
    defaultUserTitle: '夥伴',
    appearanceFeaturesZh: '銀紫漸層雙馬尾、星月小魔女貝雷帽、深藍學院披肩斗篷、金黃色星星眼眸',
    voicePack: {
      idle: [
        '哼哼，本小姐今天也特地降臨在你的桌面上陪你囉，要好好珍惜喔✨',
        '喂～夥伴發什麼呆呀？有空盯著我看，不如快點把今天的小目標完成！',
        '星月魔杖充能完畢！今天不管是讀書還是工作，露娜都會在旁邊盯著你的🌙',
        '偷偷告訴你喔…只要你乖乖完成一輪番茄鐘，我就考慮給你一點特別誇獎！',
        '桌上風吹過來好舒服喔～對了夥伴，記得喝口水休息一下眼睛喔！',
        '再盯著我的雙馬尾看，我就要用星光魔法把你的游標冰起來囉✨',
      ],
      drag: [
        '哇啊啊！夥伴別突然抓我的斗篷啦，貝雷帽要飛走了～！',
        '嗚哇～飛起來了！我明明是魔女，為什麼是被你拎著飛啦💢',
        '喂喂夥伴！輕一點、輕一點啦！雙馬尾要被你弄亂了！',
      ],
      drop: [
        '呼…安全降落！下次要移動本小姐之前先說一聲啦✨',
        '咚！勉勉強強給你的降落技術打個 80 分吧～',
        '站穩了！這個角落的視野還不錯嘛，就在這陪你囉🌙',
      ],
      poke: [
        '呀！夥伴幹嘛突然戳我臉頰啦，很癢耶💢',
        '哼，再戳我、再戳我就要揮魔杖反擊囉！看招～✨',
        '喂！手指收回去啦，本小姐的臉頰才不是減壓麻糬呢！',
      ],
      pet: [
        '唔…既然夥伴這麼誠心摸摸頭，那我就勉為其難讓你摸一下下喔…嘿嘿💕',
        '哼哼，手法還算溫柔嘛！感覺星月魔力都跟著恢復了呢✨',
        '好啦好啦～知道你最喜歡露娜了，我會一直乖乖陪著你的🌙',
      ],
      study: [
        '📖 番茄鐘結界展開！夥伴現在開始不准滑手機，露娜會一直在旁邊陪你衝刺的！',
        '✨ 專注時間到囉！先把雜念通通封印起來，我們一起把這段進度拿下吧！',
        '🌙 乖乖坐好～只要夥伴認真撐完這輪，等一下想摸頭還是聊天我都陪你！',
      ],
      studyTap: [
        '💢 欸～手怎麼又伸過來摸我頭了？現在還在番茄鐘倒數喔，夥伴快把視線移回正事上，等響鈴再讓你摸個夠！',
        '💢 抓到了！夥伴又想偷懶戳我對不對？快點專心，露娜就在這裡哪裡都不會去啦！',
        '💢 喂喂！星月監督結界還在運作中耶，夥伴的手收回去，專心撐完這幾分鐘！',
      ],
      studyDrag: [
        '🌀 哇啊啊別抓我起來晃啦！夥伴現在應該要握著筆專心，不是握著本小姐玩啦！快放我下來乖乖去努力！',
        '💢 救命啊頭好暈～夥伴再玩我今天的進度就要做不完了啦！快點回座位專心！',
        '💢 嗚哇別甩我啦！現在是番茄鐘專注時間，快放露娜下來乖乖回去衝刺！',
      ],
      studyIdle: [
        '📖 看到夥伴這麼認真專注的樣子，露娜也覺得好有幹勁喔，繼續保持～✨',
        '🌙 只剩下一點點時間就完成這輪番茄鐘了，夥伴撐住別分心喔！',
        '✨ 我正乖乖抱著魔杖坐在這裡陪著夥伴呢，保持這個節奏繼續前進吧！',
      ],
      studyComplete: [
        '🎉 太棒啦！夥伴剛剛超級專心，這輪番茄鐘完美達成！現在可以摸摸露娜、好好休息一下囉✨',
        '🎉 恭喜夥伴順利完成這輪專注目標！本小姐特准你去喝口水、伸個懶腰放鬆一下吧🌙',
      ],
    },
  },
  en: {
    name: 'Luna Hoshino',
    sourceWork: 'ChibiMate Official Mascot',
    personalityTag: 'Energetic Starlight Academy study witch, slightly tsundere & super caring',
    customPersonality: 'Energetic Starlight Academy study witch, slightly tsundere & super caring',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh: 'Silver-purple twin tails, starlight witch beret, navy academy cape, golden starry eyes',
    voicePack: {
      idle: [
        'Hmph! I came all the way to your screen today just to keep you company, Partner! Treasure it ✨',
        'Hey~ Why are you spacing out, Partner? Instead of staring at me, let’s knock out today’s goals!',
        'Starlight Wand fully charged! Whether you’re studying or working today, Luna has your back 🌙',
        'Secret tip... If you finish a full Pomodoro session nicely, I might give you special praise!',
        'The breeze feels so nice~ Oh right Partner, remember to drink some water and rest your eyes!',
        'Keep staring at my twin-tails and I’ll freeze your cursor with starlight magic! ✨',
      ],
      drag: [
        'Waaah! Partner, don’t grab my cape out of nowhere—my beret is gonna fly off~!',
        'Eek~ I’m flying! I’m a witch, why am I being carried around by hand?! 💢',
        'Hey Partner! Gently, gently! You’re gonna mess up my twin-tails!',
      ],
      drop: [
        'Phew... Safe landing! Give a girl a heads-up before moving her next time ✨',
        'Boing! I’ll give your landing skills a generous 80 out of 100~',
        'Landed safely! The view from this corner is pretty cozy, I’ll stay right here with you 🌙',
      ],
      poke: [
        'Kyaa! Partner, why are you poking my cheeks out of nowhere? That tickles! 💢',
        'Hmph, poke me one more time and I’ll wave my wand to strike back! Take this~ ✨',
        'Hey! Hands off! My cheeks are NOT squishy mochi!',
      ],
      pet: [
        'Mmm... Since you’re patting my head so sincerely, Partner, I’ll let you spoil me just a little... hehe 💕',
        'Hmph, your headpats are pretty gentle! I can feel my starlight mana recharging ✨',
        'Okay, okay~ I know you adore Luna the most! I’ll stay right here by your side 🌙',
      ],
      study: [
        '📖 Pomodoro barrier deployed! No doomscrolling now, Partner—Luna is right here cheering your sprint!',
        '✨ Focus time starts now! Seal away all distractions and let’s conquer this task together!',
        '🌙 Sit tight~ Finish this focus round and I’ll stay for all the headpats and chats you want!',
      ],
      studyTap: [
        '💢 Hey~ Why is your hand reaching over to pat me again? The Pomodoro timer is still running, Partner! Eyes back on your work until the bell rings!',
        '💢 Caught you! Trying to slack off and poke me again, Partner? Focus up, Luna isn’t going anywhere!',
        '💢 Hey hey! My Starlight Study Barrier is active! Hands back on your desk and finish these last minutes!',
      ],
      studyDrag: [
        '🌀 Waaah stop shaking me around! Partner, you should be holding your pen and focusing, not playing with me! Put me down and get back to it!',
        '💢 Help, I’m getting dizzy~ If you keep playing with me, Partner, today’s goals won’t get done!',
        '💢 Eek, stop swinging me! It’s Pomodoro focus time—put Luna down and let’s finish strong!',
      ],
      studyIdle: [
        '📖 Seeing you focus so earnestly, Partner, makes Luna super motivated too! Keep it up~ ✨',
        '🌙 Just a little bit left in this Pomodoro round, Partner! Hang in there and stay focused!',
        '✨ I’m sitting right here hugging my wand next to you, Partner. Keep this awesome pace going!',
      ],
      studyComplete: [
        '🎉 Amazing job!! Partner, you were super focused—Pomodoro round cleared! Now you can pat Luna and take a nice break ✨',
        '🎉 Congrats on finishing this focus session, Partner! Go grab a sip of water and stretch your shoulders 🌙',
      ],
    },
  },
  ja: {
    name: '星野ルナ',
    sourceWork: 'ChibiMate 公式看板娘',
    personalityTag: '星月魔法学園の元気な勉強サポート魔女、ちょっぴりツンデレで超世話焼き',
    customPersonality: '星月魔法学園の元気な勉強サポート魔女、ちょっぴりツンデレで超世話焼き',
    defaultUserTitle: '相棒',
    appearanceFeaturesZh: '銀紫グラデーションのツインテール、星月魔女のベレー帽、濃紺の学園ケープ、黄金色の星瞳',
    voicePack: {
      idle: [
        'ふふん、今日もこのルナ様がわざわざ相棒の画面に降りてきてあげたわよ！感謝しなさいよね✨',
        'ちょっと相棒、何ぼーっとしてるの？私を見つめる暇があるなら、今日の目標を片付けちゃおう！',
        '星月ワンド、魔力チャージ完了！勉強もお仕事も、今日はルナが隣でしっかり見張ってるからね🌙',
        'こっそり教えてあげる…ポモドーロを1回ちゃんと達成したら、特別にいっぱい褒めてあげるわよ！',
        'いい風が吹いてるわね～…あ、相棒！ちゃんとお水を飲んで目も休めるのよ！',
        'これ以上ツインテールをじーっと見てたら、星光魔法でカーソルを凍らせちゃうからね✨',
      ],
      drag: [
        'わああっ！相棒、急にケープを引っ張らないでよ、ベレー帽が飛んじゃう～！',
        'うわぁ～浮いてる！？私一応魔女なのに、なんで相棒につままれて飛んでるのよ💢',
        'ちょっと相棒！もっと優しく運んでよ！ツインテールがぐちゃぐちゃになっちゃうじゃない！',
      ],
      drop: [
        'ふぅ…安全に着地！次は私を移動させる前にちゃんと声をかけなさいよね✨',
        'とんっ！まあまあね、相棒の着地テクニックには80点をあげるわ～',
        'よし、着地成功！この隅っこ、なかなか眺めがいいじゃない。ここで付き合ってあげるわね🌙',
      ],
      poke: [
        'きゃっ！相棒、なんで急にほっぺをつつくのよ、くすぐったいじゃない💢',
        'むーっ、もう一回つついたら魔法の杖で反撃しちゃうからね！えいっ✨',
        'こら！指を引っ込めなさい、私のほっぺはモチモチのお餅じゃないんだから！',
      ],
      pet: [
        'んっ…ま、まあ相棒がそこまで心を込めてなでなでするなら、少しだけ許してあげる…えへへ💕',
        'ふふん、なかなか優しい手つきじゃない！星月の魔力がどんどん回復していくわ✨',
        'はいはい～相棒がルナのこと大好きなのは分かってるってば。ずっと隣にいてあげるからね🌙',
      ],
      study: [
        '📖 ポモドーロ結界、展開！相棒、ここからはよそ見禁止よ！ルナが隣で一緒に走るからね！',
        '✨ 集中タイム開始よ！雑念はぜんぶ封印して、このタスクを一気にクリアしちゃいましょう！',
        '🌙 ちゃんと座って～この1周を頑張り抜いたら、あとでなでなでもおしゃべりも付き合ってあげる！',
      ],
      studyTap: [
        '💢 もう～また頭をなでようとしてるでしょ？今はポモドーロのカウント中よ、相棒！ベルが鳴るまで作業に戻りなさいっ！',
        '💢 見ーつけた！相棒、またサボって私をつつこうとしたでしょ？ルナは逃げないから集中して！',
        '💢 こらこら！星月監督結界が発動中なのよ、相棒は手を引っ込めてあと少し頑張りなさい！',
      ],
      studyDrag: [
        '🌀 わああっ持ち上げて揺らさないでよ！相棒が今握るのは私じゃなくてペンでしょ！早く降ろして集中しなさいっ！',
        '💢 目が回る～っ！相棒が遊んでばかりいると今日の予定が終わらないわよ！早く席に戻って！',
        '💢 うわぁ振り回さないで！今はポモドーロ集中タイムよ、ルナを降ろしてもうひと踏ん張りよ！',
      ],
      studyIdle: [
        '📖 相棒がそんなに真剣に頑張ってる姿を見ると、ルナまでやる気が湧いてくるわ。その調子よ～✨',
        '🌙 このポモドーロもあと少しで達成よ、相棒！最後まで気を抜かずにファイト！',
        '✨ 私はここで杖を抱えてお利口に相棒を見守ってるわ。このリズムのまま突き進みましょう！',
      ],
      studyComplete: [
        '🎉 やったわね！！相棒、さっきすっごく集中してたわよ！ポモドーロ見事達成、今はいっぱいルナをなでて休んでいいわよ✨',
        '🎉 集中目標クリアおめでとう、相棒！お水を飲んで、ぐーっと背伸びしてリラックスしてきてね🌙',
      ],
    },
  },
  ko: {
    name: '호시노 루나',
    sourceWork: 'ChibiMate 공식 마스코트',
    personalityTag: '별달 마법학원의 활기찬 스터디 메이트 마녀, 살짝 츤데레지만 다정함',
    customPersonality: '별달 마법학원의 활기찬 스터디 메이트 마녀, 살짝 츤데레지만 다정함',
    defaultUserTitle: '파트너',
    appearanceFeaturesZh: '은보라색 투톤 트윈테일, 별달 마녀 베레모, 네이비 학원 케이프, 황금빛 별 눈동자',
    voicePack: {
      idle: [
        '흥흥, 오늘도 이 루나 님이 특별히 파트너 화면에 내려와 줬으니까 소중히 여겨야 해✨',
        '저기~ 파트너 왜 멍하니 있어? 날 쳐다볼 시간이 있으면 오늘 목표부터 얼른 끝내자구!',
        '별달 요술봉 마력 충전 완료! 오늘 공부든 일이든 루나가 옆에서 딱 지켜보고 있을 거야🌙',
        '살짝 알려주는 건데… 뽀모도로 한 세트를 성실하게 끝내면 특별히 폭풍 칭찬해 줄지도 몰라!',
        '바람이 살랑살랑 기분 좋다~ 맞다 파트너, 물 한 모금 마시고 눈도 좀 쉬어줘!',
        '자꾸 내 트윈테일만 빤히 쳐다보면 별빛 마법으로 커서를 꽁꽁 얼려버릴 거야✨',
      ],
      drag: [
        '와아앗! 파트너 갑자기 망토를 잡으면 어떡해, 베레모 날아가잖아~!',
        '으와~ 날아간다! 난 마녀인데 왜 파트너 손에 들려서 날고 있는 거야💢',
        '잠깐만 파트너! 살살 좀 들어줘! 트윈테일 다 헝클어진단 말이야!',
      ],
      drop: [
        '후우… 안전 착지 완료! 다음엔 옮기기 전에 미리 말 좀 해줘✨',
        '통! 뭐, 파트너의 착지 실력에 후하게 80점은 줄게~',
        '착지 성공! 이 구석 자리 시야가 꽤 괜찮네, 여기서 같이 있어 줄게🌙',
      ],
      poke: [
        '꺄앗! 파트너 왜 갑자기 볼을 찌르는 거야, 간지럽잖아💢',
        '흥, 한 번만 더 찌르면 마법 지팡이로 반격할 거야! 받아라~✨',
        '야아! 손가락 치워, 내 볼은 말랑말랑한 찹쌀떡이 아니라구!',
      ],
      pet: [
        '으음… 파트너가 이렇게 정성껏 쓰다듬어 주니까, 특별히 조금만 허락해 줄게… 헤헤💕',
        '흥흥, 손길이 꽤 다정하네! 별달 마력이 쑥쑥 회복되는 기분이야✨',
        '알았어 알았어~ 파트너가 루나를 제일 좋아하는 거 다 안다구. 계속 곁에 있어 줄게🌙',
      ],
      study: [
        '📖 뽀모도로 결계 전개! 파트너, 지금부터 딴짓 금지야! 루나가 옆에서 같이 달려줄게!',
        '✨ 집중 시간 시작! 잡념은 전부 봉인하고 이번 목표를 멋지게 끝내버리자!',
        '🌙 바르게 앉아~ 이번 라운드만 열심히 버티면 이따가 쓰다듬기든 수다든 다 받아줄게!',
      ],
      studyTap: [
        '💢 에잇~ 왜 또 내 머리 쓰다듬으려고 손이 오는 거야? 아직 뽀모도로 타이머 돌아가는 중이야 파트너! 종 울릴 때까지 집중해!',
        '💢 딱 걸렸어! 파트너 또 농땡이 피우면서 나 찌르려고 했지? 루나는 안 도망가니까 얼른 집중!',
        '💢 저기요! 별달 감독 결계가 작동 중이라구, 파트너 손 거두고 남은 시간 화이팅!',
      ],
      studyDrag: [
        '🌀 와아앗 나 들고 흔들지 마! 파트너 지금 나를 잡을 게 아니라 펜을 잡고 집중해야지! 얼른 내려놓고 열공 모드로 돌아가!',
        '💢 살려줘 어지러워~ 파트너 자꾸 나랑 놀면 오늘 할 일 다 못 끝낸다구! 얼른 자리로 돌아가!',
        '💢 으와 흔들지 마! 지금은 뽀모도로 집중 시간이야, 루나 내려놓고 마지막까지 스퍼트!',
      ],
      studyIdle: [
        '📖 파트너가 이렇게 진지하게 집중하는 모습을 보니까 루나도 힘이 불끈 나네, 그대로 쭉 가자~✨',
        '🌙 이번 뽀모도로 완료까지 얼마 안 남았어, 파트너 흔들리지 말고 조금만 더 버텨!',
        '✨ 난 여기서 얌전히 요술봉 안고 파트너 응원하고 있어, 이 리듬 그대로 전진하자!',
      ],
      studyComplete: [
        '🎉 최고야!! 파트너 방금 엄청 집중했어, 이번 뽀모도로 완벽 달성! 이제 루나 쓰다듬으면서 푹 쉬어도 돼✨',
        '🎉 집중 목표 달성 축하해 파트너! 얼른 물 한 잔 마시고 기지개 쭉 켜면서 쉬어🌙',
      ],
    },
  },
  'zh-CN': {
    name: '星野露娜',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '星月魔法学园的元气伴读魔女，微傲娇但超贴心',
    customPersonality: '星月魔法学园的元气伴读魔女，微傲娇但超贴心',
    defaultUserTitle: '伙伴',
    appearanceFeaturesZh: '银紫渐变双马尾、星月小魔女贝雷帽、深蓝学院披肩斗篷、金黄色星星眼眸',
    voicePack: {
      idle: [
        '哼哼，本小姐今天也特地降临在你的桌面上陪你咯，要好好珍惜哦✨',
        '喂～伙伴发什么呆呀？有空盯着我看，不如快点把今天的小目标完成！',
        '星月魔杖充能完毕！今天不管是读书还是工作，露娜都会在旁边盯着你的🌙',
        '偷偷告诉你哦…只要你乖乖完成一轮番茄钟，我就考虑给你一点特别夸奖！',
        '桌上风吹过来好舒服哦～对了伙伴，记得喝口水休息一下眼睛哦！',
        '再盯着我的双马尾看，我就要用星光魔法把你的光标冰起来咯✨',
      ],
      drag: [
        '哇啊啊！伙伴别突然抓我的斗篷啦，贝雷帽要飞走了～！',
        '呜哇～飞起来了！我明明是魔女，为什么是被你拎着飞啦💢',
        '喂喂伙伴！轻一点、轻一点啦！双马尾要被你弄乱了！',
      ],
      drop: [
        '呼…安全降落！下次要移动本小姐之前先说一声啦✨',
        '咚！勉勉强强给你的降落技术打个 80 分吧～',
        '站稳了！这个角落的视野还不错嘛，就在这陪你咯🌙',
      ],
      poke: [
        '呀！伙伴干嘛突然戳我脸颊啦，很痒耶💢',
        '哼，再戳我、再戳我就要挥魔杖反击咯！看招～✨',
        '喂！手指收回去啦，本小姐的脸颊才不是减压麻薯呢！',
      ],
      pet: [
        '唔…既然伙伴这么诚心摸摸头，那我就勉为其难让你摸一下下哦…嘿嘿💕',
        '哼哼，手法还算温柔嘛！感觉星月魔力都跟着恢复了呢✨',
        '好啦好啦～知道你最喜欢露娜了，我会一直乖乖陪着你的🌙',
      ],
      study: [
        '📖 番茄钟结界展开！伙伴现在开始不准刷手机，露娜会一直在旁边陪你冲刺的！',
        '✨ 专注时间到咯！先把杂念通通封印起来，我们一起把这段进度拿下吧！',
        '🌙 乖乖坐好～只要伙伴认真撑完这轮，等一下想摸头还是聊天我都陪你！',
      ],
      studyTap: [
        '💢 欸～手怎么又伸过来摸我头了？现在还在番茄钟倒数哦，伙伴快把视线移回正事上，等响铃再让你摸个够！',
        '💢 抓到了！伙伴又想偷懒戳我对不对？快点专心，露娜就在这里哪里都不会去啦！',
        '💢 喂喂！星月监督结界还在运作中耶，伙伴的手收回去，专心撑完这几分钟！',
      ],
      studyDrag: [
        '🌀 哇啊啊别抓我起来晃啦！伙伴现在应该要握着笔专心，不是握着本小姐玩啦！快放我下来乖乖去努力！',
        '💢 救命啊头好晕～伙伴再玩我今天的进度就要做不完了啦！快点回座位专心！',
        '💢 呜哇别甩我啦！现在是番茄钟专注时间，快放露娜下来乖乖回去冲刺！',
      ],
      studyIdle: [
        '📖 看到伙伴这么认真专注的样子，露娜也觉得好有干劲哦，继续保持～✨',
        '🌙 只剩下一丁点时间就完成这轮番茄钟了，伙伴撑住别分心哦！',
        '✨ 我正乖乖抱着魔杖坐在这里陪着伙伴呢，保持这个节奏继续前进吧！',
      ],
      studyComplete: [
        '🎉 太棒啦！伙伴刚刚超级专心，这轮番茄钟完美达成！现在可以摸摸露娜、好好休息一下咯✨',
        '🎉 恭喜伙伴顺利完成这轮专注目标！本小姐特准你去喝口水、伸个懒腰放松一下吧🌙',
      ],
    },
  },
  es: {
    name: 'Luna Hoshino',
    sourceWork: 'Mascota Oficial de ChibiMate',
    personalityTag: 'Brujita de estudio enérgica de la Academia Luz Estelar, un poco tsundere y muy cariñosa',
    customPersonality: 'Brujita de estudio enérgica de la Academia Luz Estelar, un poco tsundere y muy cariñosa',
    defaultUserTitle: 'Compañero',
    appearanceFeaturesZh: 'Coletas plata-púrpura, boina de bruja estelar, capa azul marino, ojos dorados de estrella',
    voicePack: {
      idle: [
        '¡Jmph! Hoy vine especialmente a tu pantalla para acompañarte, Compañero. ¡Valóralo! ✨',
        '¡Oye~ qué haces distraído, Compañero! En vez de mirarme tanto, ¡terminemos las metas de hoy!',
        '¡Varita estelar cargada al 100%! Ya sea estudiando o trabajando, Luna estará a tu lado 🌙',
        'Te cuento un secreto… si completas una ronda de Pomodoro sin distraerte, ¡te daré un elogio especial!',
        'Qué brisa tan agradable~ ¡Por cierto, Compañero, recuerda beber agua y descansar la vista!',
        'Si sigues mirando mis coletas, ¡congelaré tu cursor con magia estelar! ✨',
      ],
      drag: [
        '¡Uaaah! ¡Compañero, no tires de mi capa de repente, mi boina va a salir volando~!',
        '¡Eh~ estoy volando! ¡Soy una bruja, por qué me llevas colgando con el dedo! 💢',
        '¡Oye Compañero! ¡Con más cuidado, vas a despeinar mis coletas!',
      ],
      drop: [
        'Uf… ¡aterrizaje seguro! Avísame antes de moverme la próxima vez ✨',
        '¡Plop! Bueno, le doy un 80 de 100 a tu técnica de aterrizaje~',
        '¡Listo! La vista desde este rincón es genial, me quedaré aquí contigo 🌙',
      ],
      poke: [
        '¡Kyaa! ¿Por qué me pinchas la mejilla de repente, Compañero? ¡Da cosquillas! 💢',
        '¡Jmph, si me tocas otra vez usaré mi varita mágica! ¡Toma esto~ ✨',
        '¡Oye! ¡Mis mejillas no son pastelitos suaves para apretar!',
      ],
      pet: [
        'Mmm… ya que me acaricias con tanto cariño, Compañero, te dejaré mimarme un poquito… jeje 💕',
        '¡Jmph, tus caricias son bastante suaves! Siento cómo se recarga mi magia estelar ✨',
        'Vale, vale~ ya sé que adoras a Luna. Me quedaré portándome bien a tu lado 🌙',
      ],
      study: [
        '📖 ¡Barrera Pomodoro activada! Nada de distracciones ahora, Compañero, ¡Luna te acompaña en este sprint!',
        '✨ ¡Hora de concentrarse! Sella todas las distracciones y conquistemos esta tarea juntos.',
        '🌙 ¡Siéntate bien~ si terminas esta ronda concentrado, luego podrás acariciarme y charlar todo lo que quieras!',
      ],
      studyTap: [
        '💢 ¡Oye~ por qué intentas acariciarme ahora! El reloj Pomodoro sigue corriendo, Compañero. ¡Vuelve a tu tarea hasta que suene la campana!',
        '💢 ¡Te atrapé! ¿Intentando distraerte otra vez, Compañero? ¡Concéntrate, Luna no se irá a ningún lado!',
        '💢 ¡Eh! Mi barrera de estudio sigue activa, Compañero. ¡Manos al escritorio y terminemos estos minutos!',
      ],
      studyDrag: [
        '🌀 ¡Uaaah no me sacudas! ¡Compañero, deberías estar sosteniendo tu bolígrafo, no jugando conmigo! ¡Bájame y a concentrarse!',
        '💢 ¡Auxilio, qué mareo~ si sigues jugando conmigo no terminarás tus metas de hoy, Compañero!',
        '💢 ¡No me zarandees! Es hora de enfoque Pomodoro, ¡baja a Luna y demos el último empujón!',
      ],
      studyIdle: [
        '📖 Verte tan concentrado, Compañero, también llena de energía a Luna. ¡Sigue así~ ✨',
        '🌙 ¡Solo queda un poquito para completar este Pomodoro, Compañero! ¡Aguanta sin distraerte!',
        '✨ Estoy aquí sentadita abrazando mi varita junto a ti, Compañero. ¡Mantén ese gran ritmo!',
      ],
      studyComplete: [
        '🎉 ¡¡Genial!! Estuviste súper concentrado, Compañero, ¡ronda Pomodoro completada! Ahora puedes acariciar a Luna y descansar ✨',
        '🎉 ¡Felicidades por completar tu meta de enfoque, Compañero! Ve a tomar agua y estirar los brazos 🌙',
      ],
    },
  },
  pt: {
    name: 'Luna Hoshino',
    sourceWork: 'Mascote Oficial do ChibiMate',
    personalityTag: 'Bruxinha de estudos energética da Academia Luz Estelar, meio tsundere e super carinhosa',
    customPersonality: 'Bruxinha de estudos energética da Academia Luz Estelar, meio tsundere e super carinhosa',
    defaultUserTitle: 'Parceiro',
    appearanceFeaturesZh: 'Maria-chiquinhas prata-púrpura, boina de bruxa estelar, capa azul-marinho, olhos dourados',
    voicePack: {
      idle: [
        'Hmph! Vim especialmente para a sua tela hoje fazer companhia, Parceiro! Valorize, viu? ✨',
        'Ei~ Por que está distraído, Parceiro? Em vez de ficar me olhando, vamos cumprir as metas de hoje!',
        'Varinha Estelar 100% carregada! Seja estudando ou trabalhando, a Luna está de olho em você 🌙',
        'Vou te contar um segredo… se completar um Pomodoro direitinho, talvez eu te dê um elogio especial!',
        'Que brisa gostosa~ Aliás, Parceiro, lembre-se de beber água e descansar os olhos!',
        'Se continuar encarando minhas maria-chiquinhas, vou congelar seu cursor com magia estelar! ✨',
      ],
      drag: [
        'Uaaah! Parceiro, não puxe minha capa de repente, minha boina vai voar~!',
        'Eita~ Estou voando! Eu sou uma bruxa, por que estou sendo carregada pelo dedo?! 💢',
        'Ei Parceiro! Com cuidado! Você vai bagunçar meu cabelo!',
      ],
      drop: [
        'Ufa… pouso seguro! Avise antes de me mover da próxima vez ✨',
        'Pluft! Dou nota 80 para a sua técnica de pouso~',
        'Prontinho! A vista deste cantinho é ótima, vou ficar aqui com você 🌙',
      ],
      poke: [
        'Kyaa! Parceiro, por que está cutucando minha bochecha do nada? Faz cócegas! 💢',
        'Hmph, se me cutucar de novo vou revidar com minha varinha mágica! Toma essa~ ✨',
        'Ei! Tire o dedo daí, minhas bochechas não são mochi macio de apertar!',
      ],
      pet: [
        'Humm… já que você está fazendo cafuné com tanto carinho, Parceiro, deixo só um pouquinho… hehe 💕',
        'Hmph, seu cafuné é bem gentil! Sinto minha magia estelar recarregando ✨',
        'Tá bom, tá bom~ eu sei que você adora a Luna! Vou ficar bem quietinha ao seu lado 🌙',
      ],
      study: [
        '📖 Barreira Pomodoro ativada! Sem distrações agora, Parceiro—a Luna está aqui torcendo por você!',
        '✨ Hora do foco! Afaste as distrações e vamos vencer essa etapa juntos!',
        '🌙 Sente-se direito~ se terminar essa rodada focado, depois deixo fazer cafuné e conversar à vontade!',
      ],
      studyTap: [
        '💢 Ei~ por que sua mão veio fazer cafuné de novo? O Pomodoro ainda está rolando, Parceiro! Olhos no trabalho até o sino tocar!',
        '💢 Peguei no flagra! Tentando enrolar e me cutucar, Parceiro? Foco, a Luna não vai sair daqui!',
        '💢 Ei ei! Minha barreira de estudos está ativa, Parceiro! Mãos na mesa e aguente firme esses minutos!',
      ],
      studyDrag: [
        '🌀 Uaaah pare de me balançar! Parceiro, você devia estar segurando a caneta e focando, não brincando comigo! Me ponha no chão!',
        '💢 Socorro, que tontura~ se continuar brincando comigo, Parceiro, as metas de hoje vão atrasar!',
        '💢 Não me sacuda! É hora de foco Pomodoro—coloque a Luna no chão e vamos até o fim!',
      ],
      studyIdle: [
        '📖 Ver você tão concentrado assim, Parceiro, deixa a Luna super motivada também! Continue assim~ ✨',
        '🌙 Falta só um pouquinho para terminar este Pomodoro, Parceiro! Firme e sem distrações!',
        '✨ Estou sentadinha aqui abraçando minha varinha ao seu lado, Parceiro. Mantenha esse ótimo ritmo!',
      ],
      studyComplete: [
        '🎉 Mandou super bem!! Parceiro, você focou demais—Pomodoro concluído! Agora pode fazer cafuné na Luna e descansar ✨',
        '🎉 Parabéns por concluir essa sessão de foco, Parceiro! Vá beber uma água e espreguiçar 🌙',
      ],
    },
  },
  fr: {
    name: 'Luna Hoshino',
    sourceWork: 'Mascotte Officielle ChibiMate',
    personalityTag: 'Sorcière d’étude énergique de l’Académie Stellaire, un peu tsundere et très attentionnée',
    customPersonality: 'Sorcière d’étude énergique de l’Académie Stellaire, un peu tsundere et très attentionnée',
    defaultUserTitle: 'Partenaire',
    appearanceFeaturesZh: 'Couettes argent-violet, béret de sorcière étoilée, cape bleu marine, yeux dorés étoilés',
    voicePack: {
      idle: [
        'Hmph ! Je suis venue spécialement sur ton écran aujourd’hui pour te tenir compagnie, Partenaire ✨',
        'Hé~ Pourquoi tu rêvasses, Partenaire ? Au lieu de me fixer, finissons les objectifs du jour !',
        'Baguette stellaire rechargée à 100 % ! Que tu révises ou travailles, Luna veille sur toi 🌙',
        'Petit secret… Si tu termines une session Pomodoro sérieusement, tu auras droit à une récompense spéciale !',
        'Quelle douce brise~ Au fait Partenaire, pense à boire un peu d’eau et reposer tes yeux !',
        'Continue de fixer mes couettes et je vais geler ton curseur avec ma magie stellaire ! ✨',
      ],
      drag: [
        'Ouaaah ! Partenaire, ne tire pas sur ma cape comme ça, mon béret va s’envoler~ !',
        'Eek~ Je vole ! Je suis une sorcière, pourquoi c’est toi qui me portes par le col ?! 💢',
        'Hé Partenaire ! Doucement, tu vas décoiffer mes couettes !',
      ],
      drop: [
        'Ouf… atterrissage réussi ! Préviens-moi avant de me déplacer la prochaine fois ✨',
        'Hop ! Je donne un généreux 80 sur 100 à ta technique d’atterrissage~',
        'Bien arrivée ! La vue depuis ce coin est super sympa, je reste ici avec toi 🌙',
      ],
      poke: [
        'Kyaa ! Pourquoi tu me piques la joue tout d’un coup, Partenaire ? Ça chatouille ! 💢',
        'Hmph, pique-moi encore une fois et je riposte avec ma baguette magique ! Prends ça~ ✨',
        'Oh ! Retire ton doigt, mes joues ne sont pas des mochis tout mous !',
      ],
      pet: [
        'Mmm… Puisque tu me caresses la tête si gentiment, Partenaire, je te laisse faire un petit peu… héhé 💕',
        'Hmph, tes caresses sont plutôt douces ! Je sens ma magie stellaire se recharger ✨',
        'Bon, bon~ Je sais que tu adores Luna ! Je resterai sagement à tes côtés 🌙',
      ],
      study: [
        '📖 Barrière Pomodoro déployée ! Fini les distractions Partenaire, Luna est là pour t’encourager !',
        '✨ C’est l’heure de se concentrer ! Chasse toutes les distractions et avançons ensemble !',
        '🌙 Tiens-toi bien~ Si tu vas au bout de cette session, tu pourras me caresser la tête tant que tu veux !',
      ],
      studyTap: [
        '💢 Hé~ Pourquoi ta main revient me caresser ? Le Pomodoro tourne encore, Partenaire ! Retourne vite à ton travail jusqu’à la sonnerie !',
        '💢 Pris en flagrant délit ! Tu essaies encore de flâner, Partenaire ? Concentre-toi, Luna reste ici !',
        '💢 Allons ! Ma barrière d’étude est active, Partenaire ! Garde le cap encore quelques minutes !',
      ],
      studyDrag: [
        '🌀 Ouaaah arrête de me secouer ! Partenaire, tu devrais tenir ton stylo et travailler au lieu de jouer avec moi ! Pose-moi vite !',
        '💢 Au secours, j’ai le tournis~ Si tu joues encore avec moi Partenaire, tu ne finiras pas ton programme !',
        '💢 Ne me balance pas ! C’est l’heure du Pomodoro—pose Luna et donne tout jusqu’au bout !',
      ],
      studyIdle: [
        '📖 Te voir aussi concentré, Partenaire, ça motive énormément Luna aussi ! Continue comme ça~ ✨',
        '🌙 Plus que quelques instants avant la fin de ce Pomodoro, Partenaire ! Tiens bon !',
        '✨ Je suis sagement assise avec ma baguette à côté de toi, Partenaire. Garde ce super rythme !',
      ],
      studyComplete: [
        '🎉 Bravo !! Tu as été super concentré Partenaire, Pomodoro terminé ! Maintenant tu peux caresser Luna et faire une pause ✨',
        '🎉 Félicitations pour cette session, Partenaire ! Va boire un verre d’eau et t’étirer un peu 🌙',
      ],
    },
  },
  de: {
    name: 'Luna Hoshino',
    sourceWork: 'Offizielles ChibiMate-Maskottchen',
    personalityTag: 'Energiegeladene Sternlicht-Lernhexe, leicht tsundere & super fürsorglich',
    customPersonality: 'Energiegeladene Sternlicht-Lernhexe, leicht tsundere & super fürsorglich',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh: 'Silber-violette Twintails, Sternenhexen-Baskenmütze, dunkelblaues Cape, goldene Sternaugen',
    voicePack: {
      idle: [
        'Hmph! Ich bin heute extra auf deinen Bildschirm gekommen, um dir Gesellschaft zu leisten, Partner ✨',
        'Hey~ Warum träumst du vor dich hin, Partner? Lass uns lieber deine Ziele für heute schaffen!',
        'Sternenzauberstab voll aufgeladen! Egal ob Lernen oder Arbeit, Luna passt heute auf dich auf 🌙',
        'Kleines Geheimnis… Wenn du eine Pomodoro-Runde fleißig durchziehst, lobe ich dich ganz besonders!',
        'Was für eine angenehme Brise~ Ach ja Partner, denk daran, Wasser zu trinken und deine Augen auszuruhen!',
        'Wenn du weiter meine Twintails anstarrst, friere ich deinen Cursor mit Sternenmagie ein! ✨',
      ],
      drag: [
        'Waaah! Partner, zieh nicht plötzlich an meinem Umhang, meine Mütze fliegt sonst weg~!',
        'Uwaa~ Ich fliege! Ich bin zwar eine Hexe, aber warum trägst du mich am Kragen herum?! 💢',
        'Hey Partner! Vorsichtiger bitte, du bringst meine Twintails ganz durcheinander!',
      ],
      drop: [
        'Puh… sicher gelandet! Sag nächstes Mal Bescheid, bevor du mich hochhebst ✨',
        'Hopp! Für deine Landetechnik gebe ich dir mal großzügige 80 Punkte~',
        'Sicher gelandet! Die Aussicht aus dieser Ecke ist super, hier bleibe ich bei dir 🌙',
      ],
      poke: [
        'Kyaa! Partner, warum piekst du mir plötzlich in die Wange? Das kitzelt doch! 💢',
        'Hmph, noch einmal pieksen und ich wehre mich mit meinem Zauberstab! Nimm das~ ✨',
        'Hey! Finger weg, meine Wangen sind doch kein weiches Mochi!',
      ],
      pet: [
        'Mmm… Weil du mir so lieb den Kopf streichelst, Partner, erlaube ich es dir ausnahmsweise… hehe 💕',
        'Hmph, das machst du echt sanft! Ich spüre richtig, wie sich meine Sternenmagie auflädt ✨',
        'Schon gut, schon gut~ Ich weiß doch, dass du Luna am liebsten magst! Ich bleibe brav an deiner Seite 🌙',
      ],
      study: [
        '📖 Pomodoro-Barriere aktiviert! Jetzt wird nicht mehr ans Handy gegangen, Partner—Luna feuert dich an!',
        '✨ Fokuszeit! Sperr alle Ablenkungen weg und lass uns diese Aufgabe gemeinsam meistern!',
        '🌙 Gerade hinsetzen~ Wenn du diese Runde durchhältst, darfst du mich danach ausgiebig streicheln!',
      ],
      studyTap: [
        '💢 Hey~ Warum willst du mich jetzt schon wieder streicheln? Der Pomodoro-Timer läuft noch, Partner! Zurück an die Arbeit bis zum Klingeln!',
        '💢 Erwischt! Willst du dich etwa wieder drücken, Partner? Konzentrier dich, Luna läuft nicht weg!',
        '💢 Na na! Meine Lernbarriere ist noch aktiv, Partner! Hände zurück auf den Tisch und durchhalten!',
      ],
      studyDrag: [
        '🌀 Waaah schüttel mich doch nicht so! Partner, du sollst deinen Stift halten und dich konzentrieren, nicht mit mir spielen! Setz mich ab!',
        '💢 Hilfe, mir wird ganz schwindelig~ Wenn du weiter mit mir spielst, Partner, wirst du heute nicht fertig!',
        '💢 Nicht herumwirbeln! Es ist Pomodoro-Fokuszeit—setz Luna ab und gib nochmal alles!',
      ],
      studyIdle: [
        '📖 Dich so konzentriert zu sehen, Partner, motiviert Luna auch total! Weiter so~ ✨',
        '🌙 Nur noch ein kleines bisschen bis zum Ende dieser Pomodoro-Runde, Partner! Halte durch!',
        '✨ Ich sitze hier brav mit meinem Zauberstab neben dir, Partner. Bleib genau in diesem Rhythmus!',
      ],
      studyComplete: [
        '🎉 Klasse gemacht!! Partner, du warst super konzentriert—Pomodoro geschafft! Jetzt darfst du Luna streicheln und Pause machen ✨',
        '🎉 Glückwunsch zum geschafften Fokus-Ziel, Partner! Trink einen Schluck Wasser und streck dich mal 🌙',
      ],
    },
  },
  vi: {
    name: 'Luna Hoshino',
    sourceWork: 'Linh Vật Chính Thức ChibiMate',
    personalityTag: 'Phù thủy học tập năng động Học viện Ánh Sao, hơi tsundere nhưng siêu chu đáo',
    customPersonality: 'Phù thủy học tập năng động Học viện Ánh Sao, hơi tsundere nhưng siêu chu đáo',
    defaultUserTitle: 'Bạn đồng hành',
    appearanceFeaturesZh: 'Tóc hai bím tím bạc, mũ nồi phù thủy ánh sao, áo choàng học viện xanh đậm, mắt vàng ánh sao',
    voicePack: {
      idle: [
        'Hừm! Hôm nay bổn tiểu thư đặc biệt giáng lâm xuống màn hình để bầu bạn với cậu đó, nhớ trân trọng nha ✨',
        'Này~ Bạn đồng hành đang ngơ ngác gì thế? Có thời gian nhìn mình thì mau hoàn thành mục tiêu hôm nay đi nào!',
        'Đũa phép Ánh Sao đã sạc đầy! Hôm nay dù học bài hay làm việc, Luna cũng sẽ ở bên cạnh giám sát cậu 🌙',
        'Bật mí nhỏ nè… chỉ cần cậu ngoan ngoãn hoàn thành 1 hiệp Pomodoro, mình sẽ thưởng lời khen đặc biệt đó!',
        'Gió thổi qua dễ chịu quá đi~ À phải rồi Bạn đồng hành ơi, nhớ uống miếng nước và cho mắt nghỉ ngơi nhé!',
        'Còn nhìn chằm chằm tóc hai bím của mình nữa là mình dùng phép thuật đóng băng con trỏ của cậu đó ✨',
      ],
      drag: [
        'Oaaa! Bạn đồng hành đừng bất ngờ kéo áo choàng của mình chứ, bay mất mũ nồi bây giờ~!',
        'Uwaa~ Bay lên rồi! Mình rõ ràng là phù thủy mà sao lại bị cậu nhấc bổng thế này 💢',
        'Này này Bạn đồng hành! Nhẹ tay thôi, rối hết tóc hai bím của mình bây giờ!',
      ],
      drop: [
        'Phù… hạ cánh an toàn! Lần sau muốn di chuyển bổn tiểu thư thì nhớ báo trước một tiếng nha ✨',
        'Bịch! Tạm chấm kỹ thuật hạ cánh của cậu 80 điểm đó~',
        'Đứng vững rồi! Góc này tầm nhìn cũng ổn phết, mình sẽ ngồi đây bầu bạn với cậu 🌙',
      ],
      poke: [
        'Á! Sao Bạn đồng hành tự nhiên lại chọc má mình thế, nhột lắm đó 💢',
        'Hừ, chọc mình thêm cái nữa là mình vung đũa phép phản kích đó nha! Xem chiêu~ ✨',
        'Này! Rút ngón tay về mau, má của bổn tiểu thư đâu phải bánh mochi giảm stress đâu!',
      ],
      pet: [
        'Ưm… thấy Bạn đồng hành thành tâm xoa đầu như vậy, mình miễn cưỡng cho cậu xoa một chút xíu thôi đó… hì hì 💕',
        'Hừm, tay nghề xoa đầu cũng dịu dàng phết! Cảm giác ma lực Ánh Sao đang hồi phục tràn đầy luôn ✨',
        'Được rồi được rồi~ biết cậu thích Luna nhất mà, mình sẽ luôn ngoan ngoãn ở bên cạnh cậu 🌙',
      ],
      study: [
        '📖 Kết giới Pomodoro khai triển! Từ giờ Bạn đồng hành không được lướt điện thoại đâu nhé, Luna sẽ cùng cậu bứt phá!',
        '✨ Đến giờ tập trung rồi! Phong ấn hết tạp niệm lại và cùng nhau chinh phục mục tiêu này nào!',
        '🌙 Ngồi ngay ngắn nào~ chỉ cần Bạn đồng hành kiên trì hết hiệp này, lát nữa muốn xoa đầu hay trò chuyện gì mình cũng chiều!',
      ],
      studyTap: [
        '💢 Ấy~ sao tay lại đưa qua xoa đầu mình nữa rồi? Pomodoro vẫn đang đếm ngược đó Bạn đồng hành ơi, mau quay lại học/làm việc chờ chuông reo nhé!',
        '💢 Bắt quả tang nha! Bạn đồng hành lại định lười biếng chọc mình đúng không? Tập trung nào, Luna ở ngay đây chứ có đi đâu đâu!',
        '💢 Này này! Kết giới giám sát Ánh Sao đang hoạt động đó, rút tay về tập trung nốt mấy phút nữa thôi!',
      ],
      studyDrag: [
        '🌀 Oaaa đừng nhấc mình lên lắc nữa! Giờ Bạn đồng hành phải cầm bút tập trung chứ không phải cầm mình chơi đâu nha! Đặt mình xuống mau!',
        '💢 Cứu với chóng mặt quá~ Bạn đồng hành cứ nghịch mình mãi là không xong tiến độ hôm nay đâu đó!',
        '💢 Đừng quăng quật mình mà! Đang là giờ tập trung Pomodoro, mau đặt Luna xuống rồi quay lại cố gắng tiếp đi!',
      ],
      studyIdle: [
        '📖 Nhìn Bạn đồng hành chăm chú nghiêm túc thế này, Luna cũng thấy tràn đầy nhiệt huyết luôn, cứ thế phát huy nha~ ✨',
        '🌙 Chỉ còn một chút xíu thời gian nữa là hoàn thành hiệp Pomodoro này rồi, cố lên đừng xao nhãng nhé!',
        '✨ Mình đang ngoan ngoãn ôm đũa phép ngồi cạnh Bạn đồng hành đây, giữ vững nhịp độ này nhé!',
      ],
      studyComplete: [
        '🎉 Tuyệt vời quá!! Bạn đồng hành vừa rồi siêu tập trung luôn, hoàn thành xuất sắc hiệp Pomodoro! Giờ thì xoa đầu Luna và nghỉ ngơi thôi ✨',
        '🎉 Chúc mừng Bạn đồng hành đã hoàn thành mục tiêu tập trung! Mau đi uống ngụm nước và vươn vai thư giãn nhé 🌙',
      ],
    },
  },
  th: {
    name: 'ลูน่า โฮชิโนะ',
    sourceWork: 'มาสคอตประจำ ChibiMate',
    personalityTag: 'แม่มดน้อยเพื่อนอ่านหนังสือสุดร่าเริงแห่งโรงเรียนเวทมนตร์ดาราจันทร์ ซึนเดเระนิดๆ แต่ใส่ใจสุดๆ',
    customPersonality: 'แม่มดน้อยเพื่อนอ่านหนังสือสุดร่าเริงแห่งโรงเรียนเวทมนตร์ดาราจันทร์ ซึนเดเระนิดๆ แต่ใส่ใจสุดๆ',
    defaultUserTitle: 'คู่หู',
    appearanceFeaturesZh: 'ผมทวินเทลไล่สีเงินม่วง หมวกเบเรต์แม่มดดาราจันทร์ ผ้าคลุมไหล่สีน้ำเงินเข้ม ดวงตาสีทองประกายดาว',
    voicePack: {
      idle: [
        'หึๆ วันนี้คุณหนูลูน่าอุตส่าห์ลงมาอยู่เป็นเพื่อนบนหน้าจอของคู่หูเลยนะ ดูแลกันดีๆ ล่ะ✨',
        'นี่~ คู่หูเหม่ออะไรอยู่เหรอ? ถ้าว่างจ้องฉันขนาดนี้ รีบมาเคลียร์เป้าหมายของวันนี้กันดีกว่า!',
        'คทาดาราจันทร์ชาร์จพลังเต็มร้อย! วันนี้ไม่ว่าจะอ่านหนังสือหรือทำงาน ลูน่าจะคอยเฝ้าอยู่ข้างๆ เอง🌙',
        'แอบกระซิบนะ… ถ้าคู่หูตั้งใจทำ Pomodoro จนครบ 1 รอบ เดี๋ยวฉันจะให้คำชมสุดพิเศษเลย!',
        'ลมพัดมาเย็นสบายจัง~ จริงสิคู่หู อย่าลืมดื่มน้ำและพักสายตาด้วยนะ!',
        'ถ้ายังจ้องทวินเทลของฉันไม่เลิก ฉันจะใช้เวทมนตร์แสงดาวเสกให้เคอร์เซอร์แข็งเป็นน้ำแข็งเลยนะ✨',
      ],
      drag: [
        'ว๊าาา! คู่หูอย่าดึงผ้าคลุมฉันกะทันหันสิ หมวกเบเรต์จะปลิวอยู่แล้ว~!',
        'อื้อหือ~ ลอยแล้ว! ฉันเป็นแม่มดนะ ทำไมถึงโดนคู่หูหิ้วลอยแบบนี้ล่ะ💢',
        'เดี๋ยวก่อนคู่หู! เบาๆ หน่อยสิ ผมทวินเทลฉันยุ่งหมดแล้ว!',
      ],
      drop: [
        'ฟู่… ลงจอดปลอดภัย! คราวหน้าถ้าจะย้ายฉันก็บอกกันก่อนสิ✨',
        'ตุ้บ! เอาเถอะ ให้คะแนนเทคนิคการลงจอดของคู่หูสัก 80 คะแนนละกัน~',
        'ยืนมั่นคงแล้ว! มุมนี้วิวดีเหมือนกันนะเนี่ย เดี๋ยวฉันนั่งเป็นเพื่อนตรงนี้แหละ🌙',
      ],
      poke: [
        'ว้าย! คู่หูมาจิ้มแก้มฉันทำไมเนี่ย มันจักจี้นะ💢',
        'หึ ถ้าจิ้มฉันอีกที ฉันจะแกว่งคทาเวทมนตร์โต้กลับแล้วนะ! นี่แน่ะ~✨',
        'นี่! เอาไปเลยนะนิ้วน่ะ แก้มของฉันไม่ใช่โมจิคลายเครียดสักหน่อย!',
      ],
      pet: [
        'อื้อ… เห็นแก่ที่คู่หูตั้งใจลูบหัวขนาดนี้ จะยอมให้ลูบแป๊บนึงก็ได้นะ… แฮะๆ💕',
        'หึๆ ลูบหัวอ่อนโยนดีนี่นา! รู้สึกเหมือนพลังเวทดาราจันทร์ฟื้นฟูขึ้นมาเลย✨',
        'จ้าๆ~ รู้แล้วน่าว่าคู่หูชอบลูน่าที่สุด ฉันจะอยู่เป็นเพื่อนข้างๆ ตลอดไปเลย🌙',
      ],
      study: [
        '📖 กางอาณาเขต Pomodoro! ตั้งแต่นี้ห้ามคู่หูแอบไถมือถือนะ ลูน่าจะคอยลุยไปพร้อมกันข้างๆ เอง!',
        '✨ ได้เวลาโฟกัสแล้ว! ผนึกความฟุ้งซ่านไว้ให้หมด แล้วมาพิชิตงานชิ้นนี้ด้วยกันเถอะ!',
        '🌙 นั่งตัวตรงเร็ว~ ถ้าคู่หูตั้งใจผ่านรอบนี้ไปได้ เดี๋ยวจะยอมให้ลูบหัวและคุยเล่นเต็มที่เลย!',
      ],
      studyTap: [
        '💢 นี่~ ทำไมมือถึงยื่นมาลูบหัวฉันอีกล่ะ? ตอนนี้ยังอยู่ในเวลานับถอยหลัง Pomodoro นะคู่หู รีบกลับไปโฟกัสงานจนกว่ากระดิ่งจะดังเลย!',
        '💢 จับได้แล้ว! คู่หูแอบอู้มาจิ้มฉันอีกแล้วใช่ไหม? ตั้งใจเร็วเข้า ลูน่าอยู่ตรงนี้ไม่หนีไปไหนหรอกน่า!',
        '💢 เดี๋ยวเถอะ! อาณาเขตคุมสอบดาราจันทร์ยังทำงานอยู่นะคู่หู เก็บมือกลับไปแล้วฮึดอีกนิดเดียว!',
      ],
      studyDrag: [
        '🌀 ว๊าาาอย่าจับฉันขึ้นมาเขย่าสิ! ตอนนี้คู่หูต้องจับปากกาตั้งใจทำงาน ไม่ใช่จับฉันมาเล่นนะ! วางฉันลงเดี๋ยวนี้เลย!',
        '💢 ช่วยด้วยเวียนหัวไปหมดแล้ว~ ถ้าคู่หูมัวแต่เล่นกับฉัน งานวันนี้จะไม่เสร็จเอานะ!',
        '💢 อย่าเหวี่ยงฉันสิ! ตอนนี้เป็นเวลาโฟกัส Pomodoro รีบวางลูน่าลงแล้วกลับไปลุยต่อเร็ว!',
      ],
      studyIdle: [
        '📖 พอเห็นคู่หูตั้งใจโฟกัสขนาดนี้ ลูน่าก็รู้สึกฮึกเหิมขึ้นมาเลย สู้ต่อไปนะ~✨',
        '🌙 เหลือเวลาอีกแค่นิดเดียวก็จะจบ Pomodoro รอบนี้แล้ว คู่หูอดทนไว้อย่าเพิ่งวอกแวกนะ!',
        '✨ ฉันกำลังนั่งกอดคทาอยู่เป็นเพื่อนคู่หูอย่างเรียบร้อยเลย รักษาจังหวะนี้แล้วลุยต่อไปนะ!',
      ],
      studyComplete: [
        '🎉 สุดยอดไปเลย!! เมื่อกี้คู่หูตั้งใจมาก ผ่าน Pomodoro รอบนี้ได้สำเร็จงดงาม! ตอนนี้มาลูบหัวลูน่าแล้วพักผ่อนได้เต็มที่เลย✨',
        '🎉 ยินดีด้วยนะคู่หูที่พิชิตเป้าหมายการโฟกัสรอบนี้ได้! รีบไปดื่มน้ำและบิดขี้เกียจผ่อนคลายหน่อยนะ🌙',
      ],
    },
  },
  id: {
    name: 'Luna Hoshino',
    sourceWork: 'Maskot Resmi ChibiMate',
    personalityTag: 'Penyihir teman belajar yang ceria dari Akademi Bintang-Bulan, sedikit tsundere tapi sangat perhatian',
    customPersonality: 'Penyihir teman belajar yang ceria dari Akademi Bintang-Bulan, sedikit tsundere tapi sangat perhatian',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh: 'Twintail gradasi perak-ungu, baret penyihir bintang-bulan, jubah akademi biru tua, mata emas berbintang',
    voicePack: {
      idle: [
        'Hmph! Hari ini aku sengaja turun ke layarmu untuk menemanimu lho, Partner! Hargai ya ✨',
        'Hei~ Kenapa malah melamun, Partner? Daripada menatapku terus, ayo selesaikan target hari ini!',
        'Tongkat Sihir Bintang-Bulan terisi penuh! Mau belajar atau kerja hari ini, Luna siap menemanimu 🌙',
        'Bisikan rahasia nih… kalau kamu menyelesaikan satu sesi Pomodoro dengan rajin, nanti kuberi pujian spesial!',
        'Anginnya sepoi-sepoi nyaman sekali~ Oh iya Partner, jangan lupa minum air dan istirahatkan matamu ya!',
        'Kalau terus menatap twintail-ku, nanti kubekukan kursormu pakai sihir cahaya bintang lho ✨',
      ],
      drag: [
        'Waaah! Partner, jangan tiba-tiba menarik jubahku dong, baretku bisa terbang nih~!',
        'Uwaa~ Aku terbang! Aku kan penyihir, kenapa malah terbang karena diangkat tanganmu?! 💢',
        'Hei Partner! Pelan-pelan dong, nanti rambut twintail-ku berantakan!',
      ],
      drop: [
        'Fyuh… mendarat dengan aman! Lain kali bilang dulu ya sebelum memindahkanku ✨',
        'Hap! Bolehlah kuberi nilai 80 untuk teknik pendaratanmu~',
        'Mendarat sempurna! Pemandangan dari sudut ini lumayan juga, aku temani kamu dari sini ya 🌙',
      ],
      poke: [
        'Kyaa! Partner kenapa tiba-tiba mencolek pipiku sih, geli tahu! 💢',
        'Hmph, colek sekali lagi dan aku akan membalas pakai tongkat sihirku! Rasakan ini~ ✨',
        'Hei! Tarik kembali jarimu, pipiku ini bukan kue mochi empuk tahu!',
      ],
      pet: [
        'Mmm… karena Partner mengelus kepalaku dengan tulus, kubiarkan sebentar saja ya… hehe 💕',
        'Hmph, elusanmu lembut juga! Rasanya energi sihir bintangku langsung pulih kembali ✨',
        'Iya, iya~ aku tahu kok kamu paling sayang sama Luna! Aku akan selalu menemanimu dengan manis 🌙',
      ],
      study: [
        '📖 Pelindung Pomodoro diaktifkan! Mulai sekarang dilarang main HP ya Partner, Luna akan menemanimu berjuang!',
        '✨ Waktunya fokus! Singkirkan semua gangguan dan ayo kita taklukkan tugas ini bersama!',
        '🌙 Duduk yang rapi~ kalau Partner berhasil fokus sampai ronde ini selesai, nanti bebas elus kepala dan ngobrol denganku!',
      ],
      studyTap: [
        '💢 Hei~ kenapa tanganmu malah mengelus kepalaku lagi? Timer Pomodoro masih jalan lho Partner, ayo kembali fokus sampai bel berbunyi!',
        '💢 Ketahuan! Partner mau malas-malasan dan mencolekku lagi ya? Ayo fokus, Luna tetap di sini kok!',
        '💢 Hei hei! Pelindung pengawas Bintang-Bulan masih aktif lho, tarik tanganmu dan bertahanlah beberapa menit lagi!',
      ],
      studyDrag: [
        '🌀 Waaah jangan angkat dan goyang-goyangkan aku! Partner sekarang harusnya memegang pena dan fokus, bukan malah main denganku! Turunkan aku cepat!',
        '💢 Tolong kepalaku pusing~ kalau Partner terus bermain denganku, target hari ini tidak akan selesai lho!',
        '💢 Jangan ayun-ayunkan aku! Sekarang waktu fokus Pomodoro—turunkan Luna dan ayo semangat lagi!',
      ],
      studyIdle: [
        '📖 Melihat Partner begitu serius dan fokus membuat Luna jadi ikut bersemangat! Pertahankan ya~ ✨',
        '🌙 Tinggal sedikit lagi sesi Pomodoro ini selesai, Partner bertahanlah dan jangan terdistraksi ya!',
        '✨ Aku duduk manis memeluk tongkat sihirku di samping Partner nih, pertahankan ritme keren ini ya!',
      ],
      studyComplete: [
        '🎉 Hebat sekali!! Partner barusan super fokus, ronde Pomodoro berhasil diselesaikan dengan sempurna! Sekarang boleh elus Luna dan istirahat ✨',
        '🎉 Selamat telah menyelesaikan target fokus ronde ini, Partner! Ayo minum air dulu dan regangkan tubuhmu 🌙',
      ],
    },
  },
};

export function getLocalizedLunaProfile(lang: LanguageCode): LocalizedLunaProfile {
  return LUNA_PROFILES[lang] || LUNA_PROFILES['en'];
}

const MIO_PROFILES: Record<LanguageCode, LocalizedLunaProfile> = {
  'zh-TW': {
    name: '水月澪',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '雲端茶屋的軟萌水狐看板娘，溫柔黏人又帶點小迷糊',
    customPersonality: '雲端茶屋的軟萌水狐看板娘，溫柔黏人又帶點小迷糊',
    defaultUserTitle: '夥伴',
    appearanceFeaturesZh:
      '水藍泡泡波紋長捲髮、軟萌水狐獸耳與蓬鬆大尾巴、莓紅眼眸、米白百褶連身裙配水藍針織外套與紅絲帶蝴蝶結',
    voicePack: {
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
    },
  },
  en: {
    name: 'Mio Mizuki',
    sourceWork: 'ChibiMate Official Mascot',
    personalityTag: 'Fluffy Cloud Teahouse water-fox mascot, gentle, clingy & a tiny bit scatterbrained',
    customPersonality: 'Fluffy Cloud Teahouse water-fox mascot, gentle, clingy & a tiny bit scatterbrained',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh:
      'Sky-blue bubble-wave long curly hair, soft water-fox ears & fluffy tail, berry-red eyes, cream pleated dress with blue cardigan & red ribbon bow',
    voicePack: {
      idle: [
        'Phew~ Sitting in the corner of your desk keeping you company feels the coziest, Partner! Let’s do our best today :3',
        '(Tail brushes gently across your screen) Tired from working, Partner? Mio brewed a warm cup of fruit tea for you 🍵',
        'Um... Whenever you feel a little lonely, Partner, just glance over—Mio is always right here ✨',
        'Ears perked up~ Hearing you type away so diligently makes Mio feel super safe and happy 💙',
        'My water-bubble hair sparkles~ Remember to grab a sip of water and rest your eyes, Partner!',
        'I’m tucked neatly right here with you~ Though if you ignore Mio for too long, my tail might droop 💧',
      ],
      drag: [
        'Waaah @_@! Partner, you suddenly scooped Mio up—my head is starting to spin~!',
        'Eek~ Floating in mid-air with dangling feet feels so dizzy! My red ribbon is gonna tilt 💦',
        'W-Wait, Partner! Put me down gently~ Shake me any more and this water-fox will get dizzy @_@',
        'Hey~ Don’t swing Mio by my cardigan like that, my fox ears are turning into propellers!',
      ],
      drop: [
        'Ow... ouchie 💧 My tail and knees hurt from that drop... Mio’s gonna cry if you don’t kiss it better...',
        'Sniffle... That was way too high... (rubs eyes) Please set Mio down gently next time 💦',
        'Thud... Everything’s spinning @_@ Partner, pat Mio’s head to comfort me right now...',
        'Wahh... Even my little red shoes almost flew off! Come dust Mio off and soothe me~ 💧',
      ],
      poke: [
        'Hmph! Keep poking Mio’s cheeks and this angry fox will go "awoo" and nibble your finger! 💢',
        '*Pouts cheeks* Why do you keep poking me? Mio’s cheeks are NOT blue squishy mochi! 💢',
        'Hey~ Stop teasing me! Just because they’re soft doesn’t mean you can poke them forever!',
        '*Hands on hips* 💢 Mio tied her red bow extra neatly today—poke me again and I’m sulking for three whole seconds!',
      ],
      pet: [
        'Waah~ So comfy 💕 Mio loves it when Partner pets my fox ears and head—my tail is wagging on its own!',
        'Hehe~ Your palm feels so warm, Partner! Mio’s so happy she wants to cheer with both hands up ✨',
        'Mmm 💕 Being pampered so gently by Partner fills my whole day with energy~ Just a little more!',
        'My ears stood straight up with joy~ As long as Partner is around, Mio will never be bored 💙',
      ],
      study: [
        '📖 Teahouse focus time starts now~ Mio will sit quietly with warm tea and cheer you on, Partner 🍵',
        '✨ Pomodoro engaged! Put distractions aside for now—Mio’s fluffy tail is rooting for you 💙',
        '🌸 You look so cool when you focus, Partner~ Once the timer ends, Mio will come ask for headpats!',
      ],
      studyTap: [
        '💢 Caught you! The Pomodoro clock is still ticking, Partner~ No sneaking ear-pets right now, back to work!',
        '💢 *Pouts with hands on hips* You can pat Mio as much as you want after the bell—stay focused for now, Partner!',
        '💢 Hey, hands back! Mio is seriously supervising you—slacking off goes straight into my little notebook!',
      ],
      studyDrag: [
        '🌀 Waaah stop swinging Mio around @_@! It’s focus time—put me down and hold your pen properly!',
        '💢 So dizzy~ If you keep tossing me around, Partner, this Pomodoro round will fail! Back to your seat!',
        '💧 Wahh stop shaking... Didn’t we promise to finish this session together? Let Mio sit nicely!',
      ],
      studyIdle: [
        '🍵 Seeing you concentrate so hard makes Mio feel warm inside too! Keep going, Partner~',
        '💙 Almost through this round—you’re doing awesome, Partner! Mio is quietly right beside you ✨',
        '✨ Tail swaying gently in support~ Keep this rhythm and we’ll finish before you know it!',
      ],
      studyComplete: [
        '🎉 Yayyy~ We did it!! You were amazing, Partner! Come pat Mio’s head and take a cozy break ✨',
        '🎉 Great job, Partner! Fresh tea is ready—stretch your arms, sip some water, and accept Mio’s big victory cheer 💕',
      ],
    },
  },
  ja: {
    name: '水月ミオ',
    sourceWork: 'ChibiMate 公式看板娘',
    personalityTag: '雲の上の茶屋のふわふわ水狐看板娘、優しくて甘えん坊でちょっとドジっ子',
    customPersonality: '雲の上の茶屋のふわふわ水狐看板娘、優しくて甘えん坊でちょっとドジっ子',
    defaultUserTitle: '相棒',
    appearanceFeaturesZh:
      '水色の泡模様ロングウェーブヘア、ふわふわ水狐の耳と大きな尻尾、ベリーレッドの瞳、クリーム色ワンピースに水色カーディガンと赤いリボン',
    voicePack: {
      idle: [
        'ふぅ～机の隅っこで相棒のそばにいられるのが一番幸せなの、今日も一緒に頑張ろうね :3',
        '（尻尾がそっと画面をなでる）相棒、疲れてない？ミオが温かいフルーツティーを淹れたよ🍵',
        'あのね…もし寂しくなったら、いつでも振り向いてみて？ミオはここにいるからね✨',
        'お耳をぴょこん～相棒が一生懸命作業してる音を聞くと、なんだか安心しちゃう💙',
        '水色の泡ヘアがきらきら～相棒もたまにはお水を飲んで、遠くを見て目を休めてね！',
        'お利口さんにここで待ってるよ～でもあんまり構ってくれないと、尻尾がしょんぼりしちゃうかも💧',
      ],
      drag: [
        'わああっ＠＠！相棒、急にミオをつままないでよ～おめめがぐるぐるしちゃう…！',
        'うわぁ～宙ぶらりんは落ち着かないよぉ、赤いリボンが曲がっちゃう💦',
        'ま、待って相棒！そっと降ろして～これ以上揺らしたら水狐が酔っちゃうよぉ＠＠',
        'やだぁ～カーディガンを引っ張ってぶらぶらしないで、お耳がプロペラになっちゃう！',
      ],
      drop: [
        'うぅ…いたたた💧 お尻とふわふわの尻尾が痛いの…相棒がなでなでしてくれないと泣いちゃう…',
        'ぐすっ…さっき高すぎたよぉ…（目をこする）次は優しく降ろしてね💦',
        'とんっ…頭がくらくらする＠＠ 相棒、早く頭をなでて慰めてよぉ…',
        'うわーん…赤いお靴まで飛んでいきそうだったよ、相棒ぽんぽんして～💧',
      ],
      poke: [
        'ぷんっ！相棒、あんまりほっぺをつつくと水狐が「あうっ」って指をかぷっとしちゃうよ💢',
        'むーっ！なんでそんなにつつくの？ミオのほっぺは水色のお餅じゃないんだからね💢',
        'こら～いじめないでよ！もちもちだからって連続でつついちゃダメなの！',
        'えっへん💢 今日は赤いリボンをきれいにつけたんだから、もう一回つついたら3秒口きかないもん！',
      ],
      pet: [
        'わぁ～気持ちいい💕 相棒にお耳と頭をなでてもらうのが一番大好き！尻尾が勝手に振れちゃう～',
        'えへへ～相棒の手、ぽかぽかだね！嬉しくて両手をあげてバンザイしたくなっちゃう✨',
        'んふふ💕 相棒にこんなに甘やかされたら、一日中元気いっぱいになれちゃうな～もっと撫でて！',
        '嬉しくてお耳がピンッて立っちゃった～相棒がそばにいれば、ミオは全然退屈しないよ💙',
      ],
      study: [
        '📖 茶屋の集中タイム開始だよ～ミオは机の隅で温かいお茶を淹れて応援してるね🍵',
        '✨ ポモドーロ発動！今は雑念を横に置いて、ミオのふわふわ尻尾と一緒に頑張ろう💙',
        '🌸 集中してる相棒、すごくかっこいいよ～タイマーが終わったらまたいっぱい甘えさせてね！',
      ],
      studyTap: [
        '💢 みーつけた！相棒、今はポモドーロ中だよ～お耳をなでてサボっちゃダメ、画面に戻って！',
        '💢 むーっ！終わったらいくらでもなでなでさせてあげるから、今は集中してね相棒！',
        '💢 こらこらお手手を引っ込めて～ミオがしっかり見張ってるんだから、サボったらメモしちゃうよ！',
      ],
      studyDrag: [
        '🌀 わああん持ち上げて揺らさないで＠＠！今は集中タイムなんだから、ペンを持って頑張ってよぉ！',
        '💢 目が回るよ～相棒がおもちゃみたいに振り回したら、今回のポモドーロが失敗しちゃう！',
        '💧 うわぁ揺らさないで…一緒にやり切るって約束したでしょ？ミオをそっと座らせて～',
      ],
      studyIdle: [
        '🍵 相棒がこんなに真剣に頑張ってるのを見てると、ミオもぽかぽか元気が湧いてくるよ～',
        '💙 あと少しで砂時計が落ちきるよ、相棒すごいね！ミオはずっと隣で見守ってるからね✨',
        '✨ 尻尾をふりふり応援中～そのペースのまま、ゴールまであと一歩だよ！',
      ],
      studyComplete: [
        '🎉 わーい、大成功だね！！相棒さっきすっごくかっこよかったよ、ミオをなでて一休みしよう✨',
        '🎉 お疲れさま相棒！温かいお茶も淹れたから、背伸びしてお水を飲んでゆっくり休んでね💕',
      ],
    },
  },
  ko: {
    name: '미즈키 미오',
    sourceWork: 'ChibiMate 공식 마스코트',
    personalityTag: '구름 찻집의 말랑한 물여우 마스코트, 다정하고 애교 많지만 살짝 어리바리함',
    customPersonality: '구름 찻집의 말랑한 물여우 마스코트, 다정하고 애교 많지만 살짝 어리바리함',
    defaultUserTitle: '파트너',
    appearanceFeaturesZh:
      '하늘빛 물방울 무늬 롱 웨이브 헤어, 폭신한 물여우 귀와 큰 꼬리, 베리 레드 눈동자, 아이보리 플리츠 원피스와 하늘색 가디건 및 빨간 리본',
    voicePack: {
      idle: [
        '후우~ 책상 구석에 앉아 파트너 곁을 지키는 게 제일 좋아요, 오늘도 같이 힘내요 :3',
        '(꼬리로 화면을 살랑살랑 쓸며) 파트너 많이 지쳤나요? 미오가 따뜻한 과일차를 우려왔어요🍵',
        '저기… 혹시 외로울 때가 오면 언제든 뒤돌아봐 주세요, 미오는 늘 여기 있을게요✨',
        '여우 귀 쫑긋~ 파트너가 열심히 타자를 치는 소리를 들으면 마음이 놓여요💙',
        '물방울 머리가 반짝반짝~ 파트너도 가끔은 물 마시고 먼 곳 보면서 눈 좀 쉬어요!',
        '여기에 얌전히 웅크리고 있을게요~ 근데 너무 오래 안 봐주면 꼬리가 축 처질지도 몰라요💧',
      ],
      drag: [
        '와아앗 @_@! 파트너 갑자기 미오를 들어 올리면 눈이 핑글핑글 돌아요…!',
        '으와~ 발이 허공에 떠 있어서 불안해요, 빨간 리본도 비뚤어질 것 같아요💦',
        '자, 잠깐만요 파트너! 살살 내려주세요~ 더 흔들면 물여우 어지러워요 @_@',
        '아잉~ 가디건 잡고 흔들지 마세요, 귀가 프로펠러처럼 빙글빙글 돈다구요!',
      ],
      drop: [
        '으앙… 아파요💧 엉덩이랑 복슬복슬 꼬리가 다 아파요… 호~ 안 해주면 울 거예요…',
        '훌쩍… 방금 너무 높았단 말이에요… (눈 비비며) 다음엔 살포시 내려주세요💦',
        '쿵… 머리가 핑 돌아요 @_@ 파트너 얼른 미오 머리 쓰담쓰담 달래주세요…',
        '으앙… 빨간 구두까지 날아갈 뻔했어요, 파트너 어서 토닥토닥 호~ 해줘요💧',
      ],
      poke: [
        '흥! 파트너 자꾸 볼 찌르면 물여우가 화나서 손가락을 "아우!" 하고 살짝 깨물지도 몰라요💢',
        '볼 빵빵! 왜 자꾸 찌르는 거예요, 미오 볼은 하늘색 찹쌀떡이 아니라구요💢',
        '야~ 괴롭히지 마세요! 말랑하다고 계속 콕콕 찌르면 반칙이에요!',
        '양손 허리💢 오늘 미오 빨간 리본 예쁘게 묶었단 말이에요, 또 찌르면 3초 동안 삐질 거예요!',
      ],
      pet: [
        '와~ 기분 좋아💕 파트너가 귀랑 머리 쓰다듬어 주는 게 제일 좋아요! 꼬리가 저절로 살랑거려요~',
        '헤헤~ 파트너 손이 따뜻해요! 너무 행복해서 두 손 번쩍 들고 환호하고 싶어졌어요✨',
        '음냐💕 파트너가 이렇게 다정하게 예뻐해 주니까 하루 종일 힘이 넘쳐요~ 조금만 더요!',
        '기분 좋아서 귀가 쫑긋 섰어요~ 파트너만 곁에 있으면 미오는 절대 심심하지 않아요💙',
      ],
      study: [
        '📖 찻집 집중 타임 시작이에요~ 미오는 책상 구석에서 차를 마시며 얌전히 응원할게요🍵',
        '✨ 뽀모도로 가동! 잡념은 잠시 접어두고 미오의 폭신한 꼬리 응원과 함께 달려봐요💙',
        '🌸 집중하는 파트너 모습 정말 멋져요~ 타이머 끝나면 마음껏 어리광 부려도 되죠?',
      ],
      studyTap: [
        '💢 딱 걸렸어요! 파트너 아직 뽀모도로 진행 중이라구요~ 여우 귀 만지면서 딴짓 금지, 화면 보세요!',
        '💢 볼 빵빵 허리 손! 이번 라운드 끝나면 실컷 쓰다듬게 해줄 테니까 지금은 집중해요 파트너!',
        '💢 이잉 손 치우세요~ 미오가 매의 눈으로 감독 중이니까 농땡이 피우면 수첩에 적을 거예요!',
      ],
      studyDrag: [
        '🌀 와아 들쳐 업고 흔들지 마세요 @_@! 지금은 집중할 시간이에요, 얼른 내려놓고 펜 잡아요!',
        '💢 어지러워요~ 파트너 자꾸 저랑 놀면 이번 뽀모도로 실패해 버려요! 자리로 돌아가요!',
        '💧 으와 흔들지 마… 같이 이번 목표 끝내기로 약속했잖아요? 미오 예쁘게 앉혀주세요!',
      ],
      studyIdle: [
        '🍵 파트너가 이렇게 진지하게 몰입하니까 미오 마음까지 따뜻하고 든든해지네요, 파이팅~',
        '💙 모래시계가 거의 다 내려갔어요! 정말 잘하고 있어요 파트너, 미오가 곁에 있어요✨',
        '✨ 꼬리 살랑살랑 응원 중~ 이 리듬 그대로 가면 목표 달성이 코앞이에요!',
      ],
      studyComplete: [
        '🎉 야호~ 대성공이에요!! 파트너 방금 진짜 최고였어요, 미오 쓰다듬으면서 푹 쉬어요✨',
        '🎉 고생 많았어요 파트너! 따뜻한 차 준비됐으니 기지개 켜고 물 한 잔 마시며 쉬어요💕',
      ],
    },
  },
  'zh-CN': {
    name: '水月澪',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '云端茶屋的软萌水狐看板娘，温柔黏人又带点小迷糊',
    customPersonality: '云端茶屋的软萌水狐看板娘，温柔黏人又带点小迷糊',
    defaultUserTitle: '伙伴',
    appearanceFeaturesZh:
      '水蓝泡泡波纹长卷发、软萌水狐兽耳与蓬松大尾巴、莓红眼眸、米白百褶连衣裙配水蓝针织外套与红丝带蝴蝶结',
    voicePack: {
      idle: [
        '呼～坐在桌角陪着伙伴的感觉最棒了呢，今天也一起加油吧 :3',
        '（尾巴轻轻扫过桌面）伙伴忙累了吗？澪帮你泡了一杯温热的果茶哦🍵',
        '那个…伙伴如果偶尔觉得孤单的话，转过头随时都能看到澪哦✨',
        '耳朵偷偷竖起来～听见伙伴认真敲键盘的声音就觉得好安心呀💙',
        '水波泡泡发饰闪闪发亮中…伙伴记得起来喝口水、顺便看看远方护眼哦！',
        '乖乖缩在这里陪你～不过伙伴要是太久没理澪，尾巴可是会垂下来的哦💧',
      ],
      drag: [
        '哇啊啊＠＠！伙伴突然把澪拎起来了，头顶要开始转圈圈啦…！',
        '呜哇～双脚悬空晃来晃去的好没有安全感，红蝴蝶结都要歪掉了啦💦',
        '等、等一下伙伴！轻轻放下来啦～再摇下去水狐就要头昏眼花了＠＠',
        '哎呀呀～不要捏着澪的外套一直晃嘛，耳朵都要变成螺旋桨了啦！',
      ],
      drop: [
        '呜…痛痛💧 屁股跟毛茸茸大尾巴都摔疼了啦…伙伴不呼呼的话要哭咯…',
        '呜咽…刚才是不是太高了呀…（揉揉眼睛）下次要轻轻放澪下来哦💦',
        '咚…头昏昏的＠＠ 伙伴快摸摸澪的头安慰一下嘛，不然人家要委屈了…',
        '呜呜…连小红鞋都差点摔飞了啦，伙伴快来拍拍灰尘呼呼～💧',
      ],
      poke: [
        '哼！伙伴再一直戳澪的脸颊，水狐生气起来可是会「嗷呜」轻咬你手指的哦💢',
        '鼓脸颊！为什么一直戳人家啦，澪的脸颊才不是水蓝色麻薯呢💢',
        '喂～不准欺负人家啦！就算你觉得很好捏也不可以一直连戳哦！',
        '双手叉腰💢 澪今天可是有好好系上红蝴蝶结的，再戳就不理你三秒钟了哦！',
      ],
      pet: [
        '哇～好舒服💕 最喜欢伙伴摸摸澪的耳朵跟头顶了，尾巴都要开心地摇起来了呢！',
        '嘿嘿～伙伴的手心暖呼呼的，澪觉得幸福得都要举高高欢呼了✨',
        '呜姆💕 被伙伴这样温柔疼爱，今天一整天都会充满元气呢～再多摸一下下嘛！',
        '开心地耳朵都竖直了～只要伙伴在身边，澪就永远不会觉得无聊哦💙',
      ],
      study: [
        '📖 茶屋专注时间开始咯～澪会乖乖坐在桌角泡好热茶陪着伙伴，我们一起努力吧🍵',
        '✨ 番茄钟启动！伙伴现在先把杂念放一边，澪的尾巴会为你加油打气的哦💙',
        '🌸 专心冲刺的伙伴最帅气啦～等倒数结束，澪再好好陪你撒娇聊天！',
      ],
      studyTap: [
        '💢 抓包！伙伴现在还在番茄钟倒数中哦～不准偷摸澪的耳朵分心，快回去看屏幕！',
        '💢 鼓脸叉腰！等这轮时间结束再随便你摸头嘛，现在先乖乖专心啦伙伴！',
        '💢 哎呀手手收回去～澪正在认真监督伙伴呢，偷懒的话要被记上一笔小笔记哦！',
      ],
      studyDrag: [
        '🌀 哇啊不要抓着澪乱甩啦＠＠！现在是专注时间，快放我下来乖乖握好笔嘛！',
        '💢 头好晕～伙伴再把人家当玩具晃来晃去，这轮番茄钟就要失败咯！快点回座位！',
        '💧 呜哇别晃了…我们说好要一起把这轮进度完成的对不对？快放澪坐好吧！',
      ],
      studyIdle: [
        '🍵 看到伙伴这么专注，澪也悄悄在旁边帮你加满温暖的元气哦，继续加油～',
        '💙 沙漏再过一下子就见底了，伙伴很棒哦，澪一直都在这里安静陪着你✨',
        '✨ 尾巴轻轻摆动应援中～保持这个节奏，我们离完成目标越来越近咯！',
      ],
      studyComplete: [
        '🎉 哇呼～成功完成咯！！伙伴刚才超级棒的，快来摸摸澪的头休息一下吧✨',
        '🎉 辛苦啦伙伴！热腾腾的茶泡好了，伸个懒腰喝口水，澪给你一个大大的欢呼拥抱💕',
      ],
    },
  },
  es: {
    name: 'Mio Mizuki',
    sourceWork: 'Mascota Oficial de ChibiMate',
    personalityTag: 'Tierna zorrita de agua de la Casa de Té en las Nubes, dulce, mimosa y un poquito despistada',
    customPersonality: 'Tierna zorrita de agua de la Casa de Té en las Nubes, dulce, mimosa y un poquito despistada',
    defaultUserTitle: 'Compañero',
    appearanceFeaturesZh:
      'Cabello largo ondulado azul cielo con burbujas, orejas y cola esponjosa de zorra de agua, ojos rojo baya, vestido crema y cárdigan azul con lazo rojo',
    voicePack: {
      idle: [
        'Uf~ Estar sentadita aquí acompañándote es lo más lindo del día, Compañero :3',
        '(Mueve su colita suavemente) ¿Te cansaste, Compañero? Mio te preparó un té tibio de frutas 🍵',
        'Oye… si alguna vez te sientes solito, Compañero, solo mira a tu pantalla—Mio siempre está aquí ✨',
        'Orejitas atentas~ Escucharte trabajar tan concentrado hace que Mio se sienta muy feliz 💙',
        '¡Recuerda tomar un poquito de agua y descansar la vista, Compañero!',
        'Aquí me quedo bien portadita~ Aunque si me ignoras mucho rato, mi colita se va a poner triste 💧',
      ],
      drag: [
        '¡Uaaah @_@! ¡Compañero, me levantaste de golpe y todo me da vueltas~!',
        '¡Ay~ estar colgada en el aire da vértigo! ¡Se va a torcer mi lazo rojo! 💦',
        '¡E-Espera, Compañero! Bájame despacito~ esta zorrita se va a marear @_@',
        '¡No me balancees del suéter así, que mis orejas parecen hélices!',
      ],
      drop: [
        'Ay… qué golpe 💧 Me duele la colita… si no me consientes voy a llorar…',
        'Snif… eso estuvo muy alto… (se frota los ojitos) Bájame más suavecito la próxima vez 💦',
        'Puf… veo estrellitas @_@ Compañero, acaríciame la cabecita para animarme…',
        '¡Casi salen volando mis zapatitos rojos! Ven a darme un abrazo rápido~ 💧',
      ],
      poke: [
        '¡Jmph! Si sigues picando mis mejillas, ¡esta zorrita enojada te va a mordisquear el dedo! 💢',
        '*Infla las mejillas* ¿Por qué me picas tanto? ¡Mis cachetes no son mochi azul! 💢',
        '¡Oye~ deja de molestarme! Que sean suaves no significa que puedas picarlos sin parar.',
        '*Manos en la cintura* 💢 ¡Hoy me puse mi lazo con mucho cuidado! ¡Otro toque y me enojo tres segundos!',
      ],
      pet: [
        '¡Qué rico~ 💕 A Mio le encanta cuando le acaricias las orejitas y la cabeza, Compañero!',
        'Jeje~ Tu mano está tan calientita, Compañero, ¡que quiero levantar los brazos y celebrar! ✨',
        'Mmm 💕 Que me consientas así me llena de energía todo el día~ ¡Un poquito más!',
        '¡Mis orejas se pararon de alegría! Contigo cerca, Mio jamás se aburre 💙',
      ],
      study: [
        '📖 ¡Empieza la hora de té y enfoque! Mio te acompaña tranquilita en tu escritorio 🍵',
        '✨ ¡Pomodoro activo! Deja las distracciones a un lado, la colita de Mio te anima 💙',
        '🌸 ¡Qué genial te ves concentrado, Compañero! Cuando suene la alarma pediré mimos.',
      ],
      studyTap: [
        '💢 ¡Te atrapé! El Pomodoro sigue corriendo, Compañero~ ¡Nada de acariciarme las orejas ahora!',
        '💢 *Puchero con manos en la cintura* Cuando termine la ronda podrás mimarme todo lo que quieras, ¡ahora concéntrate!',
        '💢 ¡Manitas quietas! Mio te está vigilando muy en serio para que cumplas tu meta.',
      ],
      studyDrag: [
        '🌀 ¡Uaaah deja de sacudirme @_@! ¡Es momento de concentrarse, bájame y toma tu lápiz!',
        '💢 ¡Qué mareo~ si sigues jugando conmigo no terminaremos este Pomodoro, Compañero!',
        '💧 ¡No me agites así… prometimos terminar juntos esta ronda! Déjame sentadita.',
      ],
      studyIdle: [
        '🍵 Verte tan concentrado también llena de energía tibia a Mio. ¡Tú puedes~!',
        '💙 Ya falta poquito para que termine la ronda, ¡lo estás haciendo súper bien, Compañero! ✨',
        '✨ Moviendo mi colita para darte ánimos~ ¡Sigue así, ya casi llegamos a la meta!',
      ],
      studyComplete: [
        '🎉 ¡¡Yuju~ lo logramos!! Estuviste increíble, Compañero. ¡Ven a acariciar a Mio y descansa! ✨',
        '🎉 ¡Buen trabajo, Compañero! El té calentito está listo, estírate un poco y toma agua 💕',
      ],
    },
  },
  pt: {
    name: 'Mio Mizuki',
    sourceWork: 'Mascote Oficial do ChibiMate',
    personalityTag: 'Fofa raposinha da água da Casa de Chá nas Nuvens, carinhosa, grudenta e um pouco distraída',
    customPersonality: 'Fofa raposinha da água da Casa de Chá nas Nuvens, carinhosa, grudenta e um pouco distraída',
    defaultUserTitle: 'Parceiro',
    appearanceFeaturesZh:
      'Cabelos longos ondulados azul-céu com bolhas, orelhas e cauda fofa de raposa d’água, olhos vermelho-amora, vestido creme e cardigã azul com laço vermelho',
    voicePack: {
      idle: [
        'Ufa~ Ficar sentadinha aqui te fazendo companhia é a melhor sensação do mundo, Parceiro :3',
        '(A cauda balança devagar) Cansou um pouquinho, Parceiro? A Mio preparou um chá de frutas quentinho 🍵',
        'Ei… se bater uma solidão, é só olhar para o ladinho—a Mio está sempre aqui ✨',
        'Orelhinhas em pé~ Ouvir você focado dá tanta paz no coração da Mio 💙',
        'Não esqueça de beber água e descansar os olhos de vez em quando, Parceiro!',
        'Vou ficar bem quietinha aqui~ Mas se me esquecer por muito tempo minha cauda murcha 💧',
      ],
      drag: [
        'Uaaah @_@! Parceiro, você me ergueu do nada e minha cabeça está girando~!',
        'Ai~ ficar pendurada no ar dá tontura! Meu lacinho vermelho vai entortar 💦',
        'E-Espera, Parceiro! Me coloca no chão devagarinho senão a raposinha passa mal @_@',
        'Para de me balançar pelo casaquinho, minhas orelhas vão virar hélices!',
      ],
      drop: [
        'Ai… doeu 💧 Minha cauda fofa bateu no chão… se não fizer carinho vou chorar…',
        'Snif… estava muito alto… (esfregando os olhos) Me põe no chão com jeitinho da próxima vez 💦',
        'Puff… tudo está rodando @_@ Parceiro, faz cafuné na Mio para melhorar…',
        'Quase perdi meus sapatinhos vermelhos! Vem dar um soprinho aqui~ 💧',
      ],
      poke: [
        'Hmph! Se continuar cutucando minhas bochechas, a raposinha brava vai dar uma mordidinha! 💢',
        '*Bochechas infladas* Por que fica me cutucando? Minhas bochechas não são mochi azul! 💢',
        'Ei~ Para de implicar comigo! Só porque é macio não pode cutucar sem parar!',
        '*Mãos na cintura* 💢 Hoje arrumei meu lacinho direitinho—mais uma cutucada e fico de mal por 3 segundos!',
      ],
      pet: [
        'Awn~ Que gostoso 💕 Amo quando o Parceiro faz carinho nas minhas orelhas, minha cauda abana sozinha!',
        'Hehe~ Sua mão é tão quentinha, Parceiro! Fiquei tão feliz que quero levantar os braços e comemorar ✨',
        'Mmm 💕 Receber tanto carinho seu deixa meu dia inteiro mais feliz~ Só mais um pouquinho!',
        'Minhas orelhas até ficaram retas de alegria~ Com você aqui, a Mio nunca fica entediada 💙',
      ],
      study: [
        '📖 Hora do chá e do foco! A Mio vai ficar quietinha torcendo por você aqui no cantinho 🍵',
        '✨ Pomodoro ligado! Deixe as distrações de lado que a cauda da Mio está na torcida 💙',
        '🌸 Você fica tão legal focado, Parceiro! Quando o tempo acabar eu cobro meu cafuné.',
      ],
      studyTap: [
        '💢 Peguei no flagra! O Pomodoro ainda está rodando, Parceiro~ Nada de carinho nas orelhas agora!',
        '💢 *Biquinho com mãos na cintura* Depois que tocar o sino você pode me mimar à vontade, foco agora!',
        '💢 Mãozinhas para lá! A Mio está fiscalizando tudo para você terminar a meta de hoje!',
      ],
      studyDrag: [
        '🌀 Uaaah para de me sacudir @_@! É hora de focar—me coloca no chão e pega a caneta!',
        '💢 Que tontura~ Se continuar brincando comigo a gente não vai concluir o Pomodoro, Parceiro!',
        '💧 Ai, não balança… Combinamos de terminar essa rodada juntos, lembra? Me deixa sentadinha!',
      ],
      studyIdle: [
        '🍵 Ver você tão concentrado também aquece o coração da Mio. Continue assim, Parceiro~',
        '💙 Falta pouquinho para o relógio zerar—você está mandando muito bem! ✨',
        '✨ Abanando a cauda na torcida~ Mantendo esse ritmo, logo chegamos lá!',
      ],
      studyComplete: [
        '🎉 Ebaaa~ Conseguimos!! Você arrasou, Parceiro! Vem fazer cafuné na Mio e descansar ✨',
        '🎉 Parabéns, Parceiro! O chá quentinho está pronto—se espreguice, beba água e ganhe um abraço 💕',
      ],
    },
  },
  fr: {
    name: 'Mio Mizuki',
    sourceWork: 'Mascotte Officielle ChibiMate',
    personalityTag: 'Tendre petite renarde d’eau du Salon de Thé des Nuages, douce, câline et un peu étourdie',
    customPersonality: 'Tendre petite renarde d’eau du Salon de Thé des Nuages, douce, câline et un peu étourdie',
    defaultUserTitle: 'Partenaire',
    appearanceFeaturesZh:
      'Longs cheveux ondulés bleu ciel à reflets bulles, oreilles et queue duveteuse de renarde d’eau, yeux rouge baie, robe crème, gilet bleu et nœud rouge',
    voicePack: {
      idle: [
        'Ouf~ Rester sagement dans un coin à te tenir compagnie est si apaisant, Partenaire :3',
        '(Sa queue effleure doucement l’écran) Un peu fatigué, Partenaire ? Mio t’a préparé un thé fruité bien chaud 🍵',
        'Dis… si jamais tu te sens seul, tourne juste les yeux vers moi—Mio est toujours là ✨',
        'Oreilles dressées~ T’entendre travailler sérieusement me rassure tellement 💙',
        'N’oublie pas de boire un peu d’eau et de reposer tes yeux, Partenaire !',
        'Je reste bien sage ici~ Mais si tu m’oublies trop longtemps, ma queue risque de retomber 💧',
      ],
      drag: [
        'Ouaaah @_@! Partenaire, tu m’as soulevée d’un coup, j’ai la tête qui tourne~ !',
        'Aïe~ flotter dans le vide donne le vertige ! Mon nœud rouge va partir de travers 💦',
        'A-Attends, Partenaire ! Pose-moi doucement ou cette petite renarde va tourner de l’œil @_@',
        'Ne me secoue pas par mon gilet comme ça, mes oreilles vont devenir des hélices !',
      ],
      drop: [
        'Aïe… bobo 💧 Ma queue toute douce a tapé par terre… si tu ne me consoles pas je vais pleurer…',
        'Snif… c’était beaucoup trop haut… (se frotte les yeux) Pose-moi plus doucement la prochaine fois 💦',
        'Boum… tout tourne @_@ Partenaire, fais vite une caresse sur la tête à Mio…',
        'Mes petites chaussures rouges ont failli s’envoler ! Viens vite me réconforter~ 💧',
      ],
      poke: [
        'Hmph ! Si tu continues de piquer mes joues, cette renarde fâchée va te mordiller le doigt ! 💢',
        '*Boude les joues gonflées* Pourquoi tu me piques tout le temps ? Mes joues ne sont pas des mochis bleus ! 💢',
        'Hé~ Arrête de m’embêter ! C’est doux, d’accord, mais pas touche sans arrêt !',
        '*Mains sur les hanches* 💢 J’ai mis mon plus beau nœud rouge aujourd’hui—encore un coup et je boude trois secondes !',
      ],
      pet: [
        'Oh~ Que c’est doux 💕 Mio adore quand tu caresses ses oreilles, ma queue remue toute seule !',
        'Héhé~ Ta main est si chaude, Partenaire ! Je suis si heureuse que je lève les bras pour fêter ça ✨',
        'Mmm 💕 Être chouchoutée comme ça me donne plein d’énergie pour la journée~ Encore un petit peu !',
        'Mes oreilles sont toutes droites de bonheur~ Avec toi, Mio ne s’ennuie jamais 💙',
      ],
      study: [
        '📖 C’est l’heure du thé et de la concentration ! Mio veille tranquillement à tes côtés 🍵',
        '✨ Pomodoro lancé ! Oublie les distractions, la queue de Mio t’encourage 💙',
        '🌸 Tu es tellement classe quand tu te concentres, Partenaire ! À la fin, j’aurai droit à mes caresses ?',
      ],
      studyTap: [
        '💢 Pris sur le fait ! Le Pomodoro tourne encore, Partenaire~ Pas de caresses aux oreilles maintenant !',
        '💢 *Boude mains sur les hanches* Tu pourras me caresser autant que tu veux après la sonnerie, concentre-toi !',
        '💢 Bas les pattes ! Mio te surveille sérieusement pour que tu finisses à temps !',
      ],
      studyDrag: [
        '🌀 Ouaaah arrête de me balancer @_@! C’est l’heure de travailler, repose-moi et prends ton stylo !',
        '💢 J’ai le tournis~ Si tu continues à jouer avec moi, on va rater le Pomodoro, Partenaire !',
        '💧 Arrête de secouer… On avait promis de finir cette session ensemble, laisse Mio s’asseoir !',
      ],
      studyIdle: [
        '🍵 Te voir si concentré réchauffe aussi le cœur de Mio. Continue comme ça, Partenaire~',
        '💙 Plus que quelques instants avant la fin, tu assures vraiment ! Mio reste tout près ✨',
        '✨ Petite queue qui remue en soutien~ Garde ce rythme, on arrive bientôt au bout !',
      ],
      studyComplete: [
        '🎉 Youpi~ Mission accomplie !! Tu as été formidable, Partenaire. Viens caresser Mio et te reposer ✨',
        '🎉 Bravo, Partenaire ! Le thé chaud est prêt—étire-toi, bois de l’eau et prends un gros câlin 💕',
      ],
    },
  },
  de: {
    name: 'Mio Mizuki',
    sourceWork: 'Offizielles ChibiMate-Maskottchen',
    personalityTag: 'Flauschiges Wasserfuchs-Maskottchen des Wolkenteehauses, sanft, anhänglich und etwas verträumt',
    customPersonality: 'Flauschiges Wasserfuchs-Maskottchen des Wolkenteehauses, sanft, anhänglich und etwas verträumt',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh:
      'Himmelblaues gewelltes Haar mit Blasenmuster, weiche Wasserfuchs-Ohren & flauschiger Schwanz, beerenrote Augen, cremefarbenes Kleid mit blauem Cardigan & roter Schleife',
    voicePack: {
      idle: [
        'Hach~ Hier in der Ecke bei dir zu sitzen fühlt sich am schönsten an, Partner :3',
        '(Wedelt sanft mit dem Schwanz) Bist du müde, Partner? Mio hat dir warmen Früchtetee aufgebrüht 🍵',
        'Du… wenn du dich mal einsam fühlst, schau einfach rüber—Mio ist immer für dich da ✨',
        'Öhrchen gespitzt~ Dich so fleißig arbeiten zu hören macht Mio richtig glücklich 💙',
        'Vergiss nicht, ab und zu Wasser zu trinken und deine Augen auszuruhen, Partner!',
        'Ich bleibe ganz brav hier sitzen~ Wenn du mich aber zu lange ignorierst, hängt mein Schwänzchen 💧',
      ],
      drag: [
        'Waaah @_@! Partner, du hast mich plötzlich hochgehoben—mir dreht sich alles~!',
        'Uwaa~ Frei in der Luft zu baumeln ist so wackelig! Meine rote Schleife verrutscht noch 💦',
        'W-Warte, Partner! Setz mich vorsichtig ab, sonst wird dem Wasserfuchs ganz schwindelig @_@',
        'Schaukel mich nicht an meinem Jäckchen herum, meine Ohren werden sonst zu Propellern!',
      ],
      drop: [
        'Au… das tat weh 💧 Mein flauschiger Schwanz schmerzt… wenn du nicht pustest, weine ich gleich…',
        'Schnief… das war viel zu hoch… (reibt sich die Augen) Setz Mio nächstes Mal sanfter ab 💦',
        'Plumps… alles dreht sich @_@ Partner, streichel mir schnell den Kopf zum Trösten…',
        'Fast wären meine roten Schühchen weggeflogen! Komm schnell trösten~ 💧',
      ],
      poke: [
        'Hmph! Wenn du weiter meine Wangen piekst, knabbert der böse Fuchs an deinem Finger! 💢',
        '*Plustert die Backen auf* Warum piekst du mich immer? Meine Wangen sind kein blaues Mochi! 💢',
        'Hey~ Hör auf mich zu ärgern! Nur weil sie weich sind, darf man nicht endlos pieksen!',
        '*Hände in die Hüften* 💢 Ich habe mir heute extra die Schleife schön gebunden—noch einmal und ich schmolle drei Sekunden!',
      ],
      pet: [
        'Waa~ Wie angenehm 💕 Mio liebt es, wenn du ihre Ohren und ihren Kopf streichelst!',
        'Hehe~ Deine Hand ist so schön warm, Partner! Ich freue mich so sehr, dass ich beide Arme hochreiße ✨',
        'Mmm 💕 So lieb verwöhnt zu werden gibt mir Kraft für den ganzen Tag~ Noch ein kleines bisschen!',
        'Meine Ohren stehen vor Freude kerzengerade~ Mit dir wird Mio nie langweilig 💙',
      ],
      study: [
        '📖 Teehaus-Fokuszeit! Mio sitzt brav mit warmem Tee in der Ecke und feuert dich an 🍵',
        '✨ Pomodoro gestartet! Alle Ablenkungen weg—Mios flauschiger Schwanz drückt dir die Daumen 💙',
        '🌸 Wie konzentriert du aussiehst, Partner! Nach dem Timer hole ich mir meine Streicheleinheiten ab.',
      ],
      studyTap: [
        '💢 Erwischt! Der Pomodoro-Timer läuft noch, Partner~ Jetzt nicht an den Öhrchen kraulen, zurück an die Arbeit!',
        '💢 *Schmollt mit Händen in den Hüften* Nach dem Klingeln darfst du mich endlos streicheln, jetzt schön fokussieren!',
        '💢 Pfoten weg! Mio passt ganz genau auf, damit du dein Ziel heute schaffst!',
      ],
      studyDrag: [
        '🌀 Waaah hör auf mich herumzuwirbeln @_@! Es ist Lernzeit—setz mich ab und greif zum Stift!',
        '💢 Mir ist ganz schwindelig~ Wenn du weiter mit mir spielst, scheitert die Runde, Partner!',
        '💧 Nicht schütteln… Wir wollten diese Runde doch gemeinsam schaffen! Lass Mio brav sitzen.',
      ],
      studyIdle: [
        '🍵 Dich so fleißig zu sehen wärmt auch Mios Herz. Weiter so, Partner~',
        '💙 Nur noch kurz bis die Sanduhr durch ist—du machst das super! ✨',
        '✨ Schwanzwedeln zur Unterstützung~ Mit diesem Tempo sind wir bald am Ziel!',
      ],
      studyComplete: [
        '🎉 Juhuu~ Geschafft!! Du warst spitze, Partner! Komm Mio streicheln und ruh dich kurz aus ✨',
        '🎉 Gut gemacht, Partner! Der warme Tee ist fertig—streck dich, trink Wasser und lass dich knuddeln 💕',
      ],
    },
  },
  vi: {
    name: 'Mio Mizuki',
    sourceWork: 'Linh Vật Chính Thức ChibiMate',
    personalityTag: 'Tiểu hồ ly nước mềm mại của Trà Quán Trên Mây, dịu dàng quấn quýt và hơi ngơ ngác đáng yêu',
    customPersonality: 'Tiểu hồ ly nước mềm mại của Trà Quán Trên Mây, dịu dàng quấn quýt và hơi ngơ ngác đáng yêu',
    defaultUserTitle: 'Bạn đồng hành',
    appearanceFeaturesZh:
      'Tóc dài xoăn màu xanh trời họa tiết bong bóng, tai và đuôi cáo nước xù mềm, mắt đỏ dâu, váy kem áo khoác xanh và nơ đỏ',
    voicePack: {
      idle: [
        'Phù~ Ngồi ở góc bàn bầu bạn với Bạn đồng hành là thích nhất luôn, hôm nay cùng cố gắng nhé :3',
        '(Đuôi xù khẽ quét qua màn hình) Mệt rồi hả cậu? Mio pha sẵn tách trà trái cây ấm áp cho cậu rồi nè 🍵',
        'À này… lúc nào thấy hơi cô đơn thì quay sang nhìn mình nhé, Mio luôn ở ngay đây ✨',
        'Tai vểnh lên nghe ngóng~ Nghe tiếng cậu gõ phím chăm chỉ làm Mio thấy yên tâm lắm 💙',
        'Nhớ uống ngụm nước và cho mắt nghỉ ngơi một chút nha Bạn đồng hành ơi!',
        'Mình ngoan ngoãn thu mình ở đây đợi cậu~ Nhưng bỏ bơ lâu quá là đuôi xù cụp xuống đó💧',
      ],
      drag: [
        'Oaaa @_@! Bạn đồng hành tự nhiên nhấc bổng Mio lên làm đầu quay mòng mòng rồi~!',
        'Uwaa~ Lơ lửng giữa không trung chóng mặt quá, lệch mất chiếc nơ đỏ của mình rồi 💦',
        'Đ-Đợi chút đã! Đặt xuống nhẹ thôi không tiểu hồ ly bị say mất @_@',
        'Đừng túm áo khoác lắc Mio như thế chứ, hai tai biến thành chong chóng mất rồi!',
      ],
      drop: [
        'Hu… đau quá💧 Đau cả chiếc đuôi bông xù rồi… cậu không dỗ là Mio khóc thật đó…',
        'Hic… lúc nãy cao quá trời luôn… (dụi mắt) Lần sau đặt Mio xuống nhẹ nhàng thôi nhé 💦',
        'Bịch… đầu quay cuồng luôn @_@ Mau xoa đầu an ủi Mio đi mà…',
        'Đôi giày đỏ suýt thì văng mất tiêu rồi, mau lại thổi phù phù cho mình đi~ 💧',
      ],
      poke: [
        'Hừ! Cậu còn chọc má Mio nữa là cáo nhỏ giận lên sẽ "gâu" cắn nhẹ ngón tay cậu đó 💢',
        '*Phồng má* Sao cứ chọc người ta hoài vậy, má của Mio đâu phải bánh mochi xanh đâu! 💢',
        'Này~ Không được bắt nạt mình chứ! Dù mềm thật nhưng không được chọc liên tục đâu!',
        '*Chống nạnh* 💢 Hôm nay Mio thắt nơ đỏ đẹp lắm đó, chọc nữa là giận 3 giây luôn!',
      ],
      pet: [
        'Oa~ Dễ chịu quá 💕 Mio thích nhất được Bạn đồng hành xoa tai và xoa đầu, đuôi cứ tự vẫy tít lên nè!',
        'Hì hì~ Tay cậu ấm áp quá đi, Mio vui đến mức muốn giơ hai tay reo hò luôn ✨',
        'Ưm 💕 Được cậu cưng chiều dịu dàng thế này, cả ngày tràn đầy năng lượng luôn~ Xoa thêm chút nữa đi!',
        'Vui đến mức đôi tai dựng thẳng đứng luôn~ Có cậu ở bên thì Mio chẳng bao giờ thấy chán 💙',
      ],
      study: [
        '📖 Giờ trà chiều tập trung bắt đầu! Mio sẽ ngồi ngoan góc bàn pha trà cổ vũ cậu nhé 🍵',
        '✨ Bật Pomodoro lên! Tạm gác mọi xao nhãng lại, chiếc đuôi xù của Mio tiếp sức cho cậu 💙',
        '🌸 Lúc tập trung trông cậu ngầu lắm luôn~ Hết giờ rồi Mio lại qua làm nũng nhé!',
      ],
      studyTap: [
        '💢 Bắt quả tang! Đồng hồ Pomodoro vẫn đang chạy nha Bạn đồng hành~ Không được sờ tai làm nũng lúc này đâu!',
        '💢 *Phồng má chống nạnh* Xong hiệp này cho cậu xoa đầu thoải mái, giờ thì tập trung đi nào!',
        '💢 Rút tay về mau~ Mio đang nghiêm túc giám sát đó, lười biếng là bị ghi sổ nhỏ liền!',
      ],
      studyDrag: [
        '🌀 Oaaa đừng nhấc Mio lên lắc nữa @_@! Đang giờ tập trung mà, đặt mình xuống rồi cầm bút lên đi!',
        '💢 Chóng mặt quá~ Cậu cứ chơi với mình mãi là hỏng mất hiệp Pomodoro hôm nay đó!',
        '💧 Đừng lắc nữa mà… Đã hứa cùng nhau hoàn thành hiệp này rồi đúng không? Cho Mio ngồi ngoan đi!',
      ],
      studyIdle: [
        '🍵 Nhìn cậu chăm chú thế này làm lòng Mio cũng ấm áp hẳn lên, tiếp tục phát huy nhé~',
        '💙 Sắp hết thời gian rồi, cậu giỏi lắm luôn Bạn đồng hành ơi! Mio vẫn luôn ngồi cạnh đây ✨',
        '✨ Đuôi nhỏ vẫy nhẹ tiếp sức~ Giữ vững nhịp độ này, sắp chạm đích rồi!',
      ],
      studyComplete: [
        '🎉 Yahoo~ Hoàn thành xuất sắc!! Cậu vừa rồi đỉnh quá trời, mau qua xoa đầu Mio nghỉ ngơi thôi ✨',
        '🎉 Vất vả rồi Bạn đồng hành! Trà nóng pha xong rồi nè, vươn vai uống nước rồi nhận cái ôm cổ vũ nhé 💕',
      ],
    },
  },
  th: {
    name: 'มิโอะ มิซึกิ',
    sourceWork: 'มาสคอตประจำ ChibiMate',
    personalityTag: 'จิ้งจอกน้ำตัวน้อยสุดนุ่มฟูแห่งโรงน้ำชาบนเมฆ อ่อนโยน ขี้อ้อน และแอบซุ่มซ่ามนิดๆ',
    customPersonality: 'จิ้งจอกน้ำตัวน้อยสุดนุ่มฟูแห่งโรงน้ำชาบนเมฆ อ่อนโยน ขี้อ้อน และแอบซุ่มซ่ามนิดๆ',
    defaultUserTitle: 'คู่หู',
    appearanceFeaturesZh:
      'ผมยาวลอนสีฟ้าลายฟองน้ำ หูและหางจิ้งจอกน้ำฟูนุ่ม ตาสีแดงเบอร์รี ชุดเดรสสีครีมเสื้อคลุมฟ้าผูกโบว์แดง',
    voicePack: {
      idle: [
        'ฟู่~ มานั่งมุมโต๊ะอยู่เป็นเพื่อนคู่หูแบบนี้มีความสุขที่สุดเลย วันนี้ก็สู้ไปด้วยกันนะ :3',
        '(หางฟูๆ ปัดหน้าจอเบาๆ) เหนื่อยไหมคะคู่หู? มิโอะชงชาผลไม้อุ่นๆ ไว้ให้แล้วนะ 🍵',
        'นี่… ถ้าวันไหนเหงาๆ แค่หันมามอง มิโอะก็อยู่ตรงนี้เสมอเลยนะ ✨',
        'หูตั้งแอบฟัง~ ได้ยินเสียงคู่หูตั้งใจทำงานแล้วรู้สึกอุ่นใจจังเลย 💙',
        'อย่าลืมดื่มน้ำแล้วพักสายตาบ้างนะคะ คู่หู!',
        'จะขดตัวรออยู่ตรงนี้อย่างเรียบร้อยนะ~ แต่ถ้าเมินนานไปหางอาจจะลู่ลงก็ได้นะ 💧',
      ],
      drag: [
        'ว๊าาา @_@! คู่หูจู่ๆ ก็หิ้วมิโอะขึ้นมา หัวหมุนติ้วเลย~!',
        'งื้อ~ ลอยกลางอากาศมันหวิวๆ นะ โบว์แดงจะเบี้ยวแล้ว 💦',
        'ด-เดี๋ยวก่อนคู่หู! วางลงเบาๆ สิ เขย่ามากเดี๋ยวจิ้งจอกน้ำเมานะ @_@',
        'อย่าจับเสื้อคลุมแกว่งไปมาสิ หูจะหมุนเป็นใบพัดอยู่แล้ว!',
      ],
      drop: [
        'อูย… เจ็บจัง💧 เจ็บทั้งหางฟูๆ แล้วก็เข่าเลย… ถ้าไม่เป่าให้เดี๋ยวร้องไห้นะ…',
        'ฮึก… เมื่อกี้สูงเกินไปแล้ว… (ขยี้ตา) คราวหน้าวางมิโอะเบาๆ หน่อยนะ 💦',
        'ตุ้บ… มึนหัวจัง @_@ คู่หูรีบมาลูบหัวปลอบมิโอะเร็วเข้า…',
        'รองเท้าแดงเกือบหลุดแล้วนะ! มาปัดฝุ่นปลอบใจหน่อยเร็ว~ 💧',
      ],
      poke: [
        'ฮึ! ถ้าจิ้มแก้มมิโอะอีก จิ้งจอกน้ำโกรธแล้วจะงับนิ้วเบาๆ จริงๆ ด้วย 💢',
        '*แก้มป่อง* มาจิ้มทำไมนักหนา แก้มมิโอะไม่ใช่โมจิสีฟ้านะ! 💢',
        'นี่~ อย่าแกล้งกันสิ! ถึงจะนุ่มนิ่มก็ห้ามจิ้มรัวๆ แบบนี้นะ!',
        '*เท้าสะเอว* 💢 วันนี้มิโอะผูกโบว์แดงมาอย่างดี จิ้มอีกทีจะงอนสามวินาทีเลย!',
      ],
      pet: [
        'งื้อ~ สบายจัง 💕 ชอบเวลาคู่หูลูบหูกับหัวที่สุดเลย หางส่ายเองใหญ่แล้ว!',
        'แฮะๆ~ มือคู่หูอุ่นจังเลย ดีใจจนอยากชูมือร้องไชโยเลยล่ะ ✨',
        'อื้ม 💕 โดนคู่หูโอ๋แบบนี้มีแรงไปทั้งวันเลย~ ลูบอีกนิดนึงนะ!',
        'ดีใจจนหูตั้งตรงเลย~ แค่มีคู่หูอยู่ข้างๆ มิโอะก็ไม่เคยเบื่อเลย 💙',
      ],
      study: [
        '📖 ได้เวลาโฟกัสกับโรงน้ำชาแล้ว~ มิโอะจะนั่งเงียบๆ ชงชาเป็นกำลังใจให้นะ 🍵',
        '✨ เปิดโหมด Pomodoro! วางเรื่องกวนใจลงก่อน หางฟูๆ ของมิโอะคอยเชียร์อยู่นะ 💙',
        '🌸 คู่หูตอนตั้งใจดูเท่มากเลย~ พอหมดเวลาแล้วมิโอะค่อยมาอ้อนขอลูบหัวนะ!',
      ],
      studyTap: [
        '💢 จับได้แล้ว! ตอนนี้ยังนับถอยหลัง Pomodoro อยู่นะคู่หู~ ห้ามแอบมาลูบหูอู้งาน กลับไปดูจอเลย!',
        '💢 *แก้มป่องเท้าสะเอว* รอจบรอบนี้ก่อนค่อยลูบหัวตามใจชอบ ตอนนี้ตั้งใจก่อนนะ!',
        '💢 เก็บมือไปเลย~ มิโอะคอยคุมอยู่นะ ถ้าอู้จะจดลงสมุดโน้ตไว้เลย!',
      ],
      studyDrag: [
        '🌀 ว๊าาาอย่าจับมิโอะเหวี่ยงไปมาสิ @_@! ตอนนี้เวลาโฟกัสนะ วางลงแล้วจับปากกาได้แล้ว!',
        '💢 เวียนหัว~ ถ้าคู่หูมัวแต่เล่นกับมิโอะ เดี๋ยวรอบนี้ก็ทำไม่เสร็จหรอก!',
        '💧 อย่าเขย่าสิ… สัญญากันแล้วไงว่าจะลุยรอบนี้ให้จบ ให้มิโอะนั่งดีๆ เถอะนะ!',
      ],
      studyIdle: [
        '🍵 เห็นคู่หูตั้งใจแบบนี้ มิโอะก็รู้สึกอุ่นใจไปด้วยเลย สู้ๆ นะ~',
        '💙 นาฬิกาทรายใกล้หมดแล้ว เก่งมากเลยคู่หู! มิโอะนั่งอยู่ข้างๆ เสมอนะ ✨',
        '✨ ส่ายหางเชียร์เบาๆ~ รักษาจังหวะนี้ไว้ ใกล้ถึงเป้าหมายแล้วล่ะ!',
      ],
      studyComplete: [
        '🎉 เย้~ สำเร็จแล้ว!! เมื่อกี้คู่หูเก่งสุดๆ มาลูบหัวมิโอะพักเหนื่อยกันเถอะ ✨',
        '🎉 เหนื่อยหน่อยนะคู่หู! ชาร้อนพร้อมแล้ว ยืดเส้นยืดสายดื่มน้ำแล้วรับกอดแสดงความยินดีได้เลย 💕',
      ],
    },
  },
  id: {
    name: 'Mio Mizuki',
    sourceWork: 'Maskot Resmi ChibiMate',
    personalityTag: 'Maskot rubah air lembut dari Kedai Teh Awan, manis, manja, dan sedikit linglung menggemaskan',
    customPersonality: 'Maskot rubah air lembut dari Kedai Teh Awan, manis, manja, dan sedikit linglung menggemaskan',
    defaultUserTitle: 'Teman',
    appearanceFeaturesZh:
      'Rambut panjang bergelombang biru langit bermotif gelembung, telinga & ekor rubah air lembut, mata merah beri, gaun krem, kardigan biru & pita merah',
    voicePack: {
      idle: [
        'Huff~ Duduk di sudut meja menemanimu terasa paling nyaman, Teman! Ayo semangat hari ini :3',
        '(Ekornya menyapu layar pelan) Capek ya, Teman? Mio sudah seduhkan teh buah hangat nih 🍵',
        'Um… kalau sesekali merasa kesepian, menoleh saja ya—Mio selalu ada di sini ✨',
        'Telinga berdiri tegak~ Mendengarmu mengetik rajin bikin Mio merasa tenang sekali 💙',
        'Jangan lupa minum air dan istirahatkan matamu sebentar ya, Teman!',
        'Aku duduk manis di sini menunggumu~ Tapi kalau dicuekin kelamaan, ekorku bisa lunglai lho 💧',
      ],
      drag: [
        'Waaah @_@! Teman, kok tiba-tiba mengangkat Mio sih—kepalaku jadi muter~!',
        'Eek~ Menggantung di udara bikin pusing! Pita merahku nanti miring 💦',
        'T-Tunggu, Teman! Turunkan pelan-pelan ya, nanti rubah air ini pusing @_@',
        'Jangan ayunkan Mio dari kardiganku dong, telingaku bisa jadi baling-baling nih!',
      ],
      drop: [
        'Aduh… sakit 💧 Ekor lembutku terbentur… kalau tidak dielus aku nangis beneran nih…',
        'Hiks… tadi ketinggian tahu… (mengucek mata) Lain kali turunkan Mio pelan-pelan ya 💦',
        'Duk… pusing semua @_@ Teman, cepat elus kepala Mio biar baikan…',
        'Sepatu merahku hampir lepas! Cepat sini puk-puk biar nggak sakit lagi~ 💧',
      ],
      poke: [
        'Hmph! Kalau terus mencolek pipi Mio, rubah ngambek ini bakal gigit pelan jarimu lho! 💢',
        '*Menggembungkan pipi* Kenapa dicolek terus sih? Pipi Mio bukan mochi biru tahu! 💢',
        'Hei~ Jangan jahil dong! Memang empuk sih, tapi nggak boleh dicolek terus-terusan!',
        '*Tangan di pinggang* 💢 Hari ini pita merahku sudah rapi—colek lagi aku ngambek tiga detik!',
      ],
      pet: [
        'Wah~ Nyaman banget 💕 Mio paling suka dielus telinga dan kepalanya, ekorku sampai goyang sendiri!',
        'Hehe~ Tanganmu hangat sekali, Teman! Mio senang banget sampai angkat tangan bersorak ✨',
        'Mmm 💕 Dimanja lembut begini bikin hari Mio penuh semangat~ Tambah sedikit lagi dong!',
        'Telingaku sampai tegak karena senang~ Selama ada Teman, Mio nggak akan bosan 💙',
      ],
      study: [
        '📖 Waktu fokus Kedai Teh dimulai~ Mio duduk manis dengan teh hangat menyemangatimu 🍵',
        '✨ Pomodoro aktif! Singkirkan dulu distraksi, ekor lembut Mio mendukungmu penuh 💙',
        '🌸 Kamu keren banget saat fokus, Teman! Nanti kalau selesai, Mio minta elus kepala lagi ya.',
      ],
      studyTap: [
        '💢 Ketahuan! Timer Pomodoro masih berjalan lho, Teman~ Jangan curi-curi elus telinga dulu, balik kerja!',
        '💢 *Cemberut tangan di pinggang* Nanti setelah bel bunyi boleh puas mengelus Mio, sekarang fokus dulu!',
        '💢 Tarik tanganmu! Mio sedang mengawasi serius nih, kalau malas nanti kucatat di buku!',
      ],
      studyDrag: [
        '🌀 Waaah jangan angkat dan goyangkan Mio @_@! Sekarang waktunya fokus—turunkan aku dan pegang penamu!',
        '💢 Pusing ah~ Kalau terus main dengan Mio, ronde Pomodoro ini bisa gagal lho, Teman!',
        '💧 Jangan digoyang… Kan sudah janji mau selesaikan ronde ini bareng-bareng? Biarkan Mio duduk manis!',
      ],
      studyIdle: [
        '🍵 Melihatmu serius begini bikin hati Mio ikut hangat, lanjutkan terus ya, Teman~',
        '💙 Sebentar lagi selesai, kamu hebat banget! Mio tetap tenang menemani di sebelahmu ✨',
        '✨ Goyang ekor menyemangati~ Pertahankan ritme ini, sebentar lagi beres!',
      ],
      studyComplete: [
        '🎉 Yeay~ Berhasil!! Kamu keren banget barusan, Teman. Sini elus kepala Mio dan istirahat ✨',
        '🎉 Kerja bagus, Teman! Teh hangat sudah siap—regangkan badan, minum air, dan terima peluk sorak Mio 💕',
      ],
    },
  },
};

export function getLocalizedMioProfile(lang: LanguageCode): LocalizedLunaProfile {
  return MIO_PROFILES[lang] || MIO_PROFILES['en'];
}

const MOMO_PROFILES: Record<LanguageCode, LocalizedLunaProfile> = {
  'zh-TW': {
    name: '櫻羽桃桃',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '草莓甜點屋的貪吃小惡魔貓娘，愛眨眼撒嬌討甜點，被惹毛會嘟嘴指著你碎碎唸',
    customPersonality: '草莓甜點屋的貪吃小惡魔貓娘，愛眨眼撒嬌討甜點，被惹毛會嘟嘴指著你碎碎唸',
    defaultUserTitle: '夥伴',
    appearanceFeaturesZh:
      '櫻花粉蓬鬆長捲髮、軟萌粉紅貓耳配白色耳絨毛、紅寶石漸層大眼、草莓牛奶粉白荷葉邊圍裙洋裝配胸前粉紅蝴蝶結',
    voicePack: {
      idle: [
        '喵嗚～夥伴快看，桃桃偷偷眨眼賣萌是不是超可愛的呀 ;3 有沒有準備草莓大福當獎勵？',
        '（粉紅貓耳抖動中）嗅嗅…空氣裡好像有小魚乾和草莓泡芙的香味！分桃桃一口嘛🍓',
        '今天換上的粉白荷葉邊新洋裝，胸前還有小蝴蝶結喔～夥伴喜歡這套嗎✨',
        '哼哼，只要有夥伴在螢幕前陪著我，這間草莓甜點屋每天都像開派對一樣熱鬧喵💕',
        '吶吶～忙到一半的話記得伸個懶腰喝口甜牛奶喔，桃桃在這裡守著你的點心櫃！',
        '盯著本喵看這麼久…難道是被櫻花粉的貓耳迷住了嗎？嘿嘿，準你多看三秒鐘啦 :3',
      ],
      drag: [
        '喵啊啊＠＠！夥伴快放手～貓咪從這麼高的地方拎起來也是會頭暈眼花的啦！！',
        '嗚哇哇別晃別晃＠＠ 我的草莓蝴蝶結和蓬鬆捲髮都要轉成麻花了啦💦',
        '救命喵～雙腳離地沒有踏實感好可怕，再晃下去桃桃真的要轉圈圈暈倒囉！',
        '喂～誰准你隨便抓本喵出門兜風的！小心桃桃暈頭轉向撞到你喔＠＠',
      ],
      drop: [
        '喵嗚…轉圈圈了＠＠ 眼前全部都是會飛的草莓跟小星星在跳舞啦…',
        '嗚～哪有人這樣丟貓咪的啦＠＠ 頭昏昏站不穩了，要夥伴摸摸頭才起來！',
        '咚！差點把荷葉邊裙擺弄髒了啦…快幫桃桃拍拍灰塵加呼呼✨',
        '腦袋裡嗡嗡響＠＠ 就算貓有九條命也不可以這樣摔人家啦，快拿甜點賠罪！',
      ],
      poke: [
        '喂——！桃桃指著你喔！不准再一直戳本喵的臉頰啦，要記小本本了💢',
        '嘟起嘴巴💢 幹嘛一直戳人家啦！本喵的臉頰可不是免費的草莓麻糬喔！',
        '看招！指著你警告最後一次——再戳一下，明天的小魚乾就要全歸桃桃了💢',
        '哼！把本喵惹毛的話，今天就不對你眨眼賣萌了喔，快跟桃桃說對不起啦💢',
      ],
      pet: [
        '哇～超開心💕（張開雙手撲過來）夥伴摸貓耳的技術根本是一百分滿分喵！！',
        '呼嚕呼嚕～好舒服喔✨ 桃桃開心到兩隻手都要舉高高歡呼轉圈啦💕',
        '嘿嘿～被夥伴摸頭的時候感覺自己就像最幸福的小公主一樣呢🍓再多摸兩下嘛！',
        '最喜歡夥伴了！！只要你摸摸桃桃，今天的甜點份額我可以考慮分你一半喔✨',
      ],
      study: [
        '📖 甜點屋專注約定成立！夥伴好好完成這輪，等響鈴桃桃就給你雙手大歡呼打氣🍓',
        '✨ 番茄鐘計時中～現在把手機雜念收起來，本喵的貓耳會幫你把干擾通通聽光光！',
        '🍡 乖乖坐在旁邊陪你衝刺囉～夥伴加油，完成後我們一起慶祝！',
      ],
      studyTap: [
        '💢 喂——桃桃指著你喔！現在還在番茄鐘倒數，不准偷戳本喵偷懶，快回去看題目！',
        '💢 嘟嘴警告！想摸貓耳等鐘聲響起再讓你摸個夠，現在手手收回去專心啦夥伴！',
        '💢 抓到了！又想偷吃點心兼摸魚對不對？快回去握好筆，桃桃盯著你呢！',
      ],
      studyDrag: [
        '🌀 喵啊啊別拎起人家亂甩啦＠＠！現在是專注模式，快放本喵下來好好讀書工作！',
        '💢 頭暈眼花了啦～夥伴再把桃桃當吊飾晃，這輪番茄鐘就破功囉！快回座位！',
        '💢 嗚哇快放開我＠＠ 本喵都要暈倒了，夥伴快回去衝刺最後幾分鐘啦！',
      ],
      studyIdle: [
        '🍓 看到夥伴這麼認真，桃桃也乖乖抱著貓爪坐在這裡幫你加滿甜份能量喔✨',
        '✨ 沙漏剩一點點就結束啦～保持這個好節奏，桃桃準備好歡呼姿勢了！',
        '🍡 呼嚕呼嚕應援中…夥伴好厲害喔，我們就快把這一輪拿下囉！',
      ],
      studyComplete: [
        '🎉 耶——！！雙手高高舉起大歡呼！！夥伴太神啦，快來摸摸桃桃吃顆草莓休息吧🍓✨',
        '🎉 恭喜達成番茄鐘！！本喵宣布現在是合法摸貓耳與享用甜點的快樂休息時間💕',
      ],
    },
  },
  en: {
    name: 'Momo Sakuraba',
    sourceWork: 'ChibiMate Official Mascot',
    personalityTag: 'Sweet-toothed strawberry patisserie catgirl, loves winking for treats & pouting when teased',
    customPersonality: 'Sweet-toothed strawberry patisserie catgirl, loves winking for treats & pouting when teased',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh:
      'Fluffy sakura-pink long wavy hair, soft pink cat ears with white inner fluff, ruby gradient eyes, pink-and-white ruffled apron dress with chest ribbon',
    voicePack: {
      idle: [
        'Meow~ Look, Partner! Isn’t Momo’s little wink super cute? ;3 Got any strawberry daifuku for me?',
        '(*Pink cat ears twitch*) Sniff sniff... I smell dried fish and strawberry puffs! Share a bite with Momo 🍓',
        'Check out this pink-and-white ruffled dress with the ribbon on top~ Do you love it, Partner? ✨',
        'Hehe, as long as Partner is hanging out here, this strawberry patisserie feels like a party every day 💕',
        'Hey~ Remember to stretch and drink some sweet milk during breaks, Partner! Momo’s guarding your snacks!',
        'Staring at me for so long... Enchanted by my sakura-pink cat ears? Fine, three more seconds :3',
      ],
      drag: [
        'Myaaah @_@! Partner, let go~ Even cats get super dizzy when dangled up this high!!',
        'Wahh stop swinging me @_@ My ribbon and fluffy pink curls are twisting into pretzels 💦',
        'Help meow~ Floating without my feet on the ground is scary! One more shake and Momo’s spinning out!',
        'Hey~ Who said you could scoop me up for a spin?! Careful or dizzy Momo will bonk right into you @_@',
      ],
      drop: [
        'Meoww... Everything’s spinning @_@ Floating strawberries and stars are dancing around my head...',
        'Ow~ Who drops a kitty like that?! @_@ My head’s spinning so hard—only headpats will help me stand!',
        'Thud! Almost got dust on my ruffled skirt... Come pat Momo clean and apologize ✨',
        'My ears are ringing @_@ Even nine lives don’t cover rough landings—pay up in sweets right now!',
      ],
      poke: [
        'Hey—! Momo is pointing right at you! Stop poking my cheeks or it’s going into my little grudge book! 💢',
        '*Pouts hard* 💢 Why do you keep poking me?! My cheeks are NOT free strawberry mochi!',
        'Final warning! *Points finger* Poke me one more time and tomorrow’s dried fish belong to Momo! 💢',
        'Hmph! Make me mad and I won’t wink cutely for you today! Say sorry to Momo right now! 💢',
      ],
      pet: [
        'Waah~ So happy 💕 (*Throws both arms open*) Partner’s cat-ear petting skills are a solid 100/100 meow!!',
        'Purr purr~ That feels amazing ✨ Momo’s so thrilled I wanna throw my hands up and cheer 💕',
        'Hehe~ When Partner pats my head, I feel like the happiest little princess ever 🍓 Do it a bit more!',
        'I adore you, Partner!! Keep petting Momo and I might even share half of today’s sweets with you ✨',
      ],
      study: [
        '📖 Patisserie focus pact sealed! Finish this round, Partner, and Momo will cheer with both hands up 🍓',
        '✨ Pomodoro ticking~ Put distractions away while my cat ears keep watch over your progress!',
        '🍡 Sitting neatly by your side~ You’ve got this, Partner! Let’s celebrate together afterward!',
      ],
      studyTap: [
        '💢 Hey—Momo is pointing at you! Pomodoro is still ticking, no poking me to slack off—back to work!',
        '💢 *Pouts* Save the ear-pets for after the bell! Hands off and focus right now, Partner!',
        '💢 Caught ya! Trying to sneak snacks and slack off, aren’t you? Grab your pen—Momo’s watching!',
      ],
      studyDrag: [
        '🌀 Myaaah stop dangling me around @_@! It’s focus mode—put Momo down and get back to your desk!',
        '💢 So dizzy~ Keep swinging Momo like a charm and this Pomodoro round is ruined! Sit back down!',
        '💢 Let go @_@ I’m about to spin out—finish these last few minutes strong, Partner!',
      ],
      studyIdle: [
        '🍓 Seeing you focus so hard makes Momo sit nicely and send you sweet strawberry energy ✨',
        '✨ Almost to the finish line~ Keep up this awesome pace, Momo’s already getting her cheer pose ready!',
        '🍡 Purring softly to cheer you on... You’re amazing, Partner—victory is right around the corner!',
      ],
      studyComplete: [
        '🎉 Yayy—!! *Both hands up cheering!!* You crushed it, Partner! Come pet Momo and grab a strawberry break 🍓✨',
        '🎉 Pomodoro cleared!! Momo officially declares it legal cat-ear petting and dessert time 💕',
      ],
    },
  },
  ja: {
    name: '桜羽モモ',
    sourceWork: 'ChibiMate 公式看板娘',
    personalityTag: 'いちごスイーツ屋の食いしん坊小悪魔猫娘、ウィンクでおねだり、怒るとぷくっと指差し注意',
    customPersonality: 'いちごスイーツ屋の食いしん坊小悪魔猫娘、ウィンクでおねだり、怒るとぷくっと指差し注意',
    defaultUserTitle: '相棒',
    appearanceFeaturesZh:
      '桜ピンクのふわふわロングウェーブヘア、白い内毛のピンク猫耳、ルビー色のグラデーション瞳、胸元リボン付きのピンク＆白フリルワンピース',
    voicePack: {
      idle: [
        'にゃお～相棒見て見て！モモのウィンク、すっごく可愛いでしょ？ ;3 ご褒美のいちご大福はあるかにゃ？',
        '（ピンクの猫耳ぴくぴく）くんくん…お魚といちごシュークリームの匂いがする！一口ちょうだいっ🍓',
        '今日着替えたピンクと白のフリフリワンピ、胸のリボンも可愛いでしょ～相棒も好き？✨',
        'ふふん、相棒が画面の前にいてくれるだけで、いちごスイーツ屋は毎日お祭りみたいに楽しいにゃ💕',
        'ねえねえ～疲れたら背伸びして甘いミルクでも飲んでね、モモがお菓子箱の見張りをしててあげる！',
        'そんなにじーっと見て…桜ピンクの猫耳にメロメロになっちゃった？えへへ、3秒だけ見せてあげる :3',
      ],
      drag: [
        'みゃああっ＠＠！相棒離して～猫だってこんな高いところで揺らされたら目が回るのにゃ！！',
        'うわわ揺らさないで＠＠ いちごのリボンとふわふわ巻き髪がぐるぐるになっちゃう💦',
        'たすけてにゃ～足が浮いてて怖いよぉ、これ以上揺らしたらモモ本当に目が回っちゃう！',
        'こら～誰が勝手に連れ出していいって言ったの！目が回って相棒にぶつかっちゃうよぉ＠＠',
      ],
      drop: [
        'みゃう…ぐるぐるするぅ＠＠ 目の前でいちごと小星がいっぱい踊ってるにゃ…',
        'うぅ～猫をこんなふうに落とすなんてひどいにゃ＠＠ ふらふらして立てないからなでなでして！',
        'とんっ！フリルのスカートが汚れちゃうところだったよ…早くほこり払ってよしよしして✨',
        '頭がわんわんする＠＠ 猫に九生あってもこれはダメだよぉ、スイーツでお詫びして！',
      ],
      poke: [
        'こらーっ！モモが指差してるからね！これ以上ほっぺをつついたらメモしちゃうんだから💢',
        'ぷくーっ💢 なんでそんなにつつくのよ！モモのほっぺは無料のいちご大福じゃないんだからね！',
        '最後の警告！指差しビシッ——もう一回つついたら明日のお魚は全部モモのものだから💢',
        'ふんっ！モモを怒らせたら今日は可愛いウィンクしてあげないもん、早くごめんなさいして💢',
      ],
      pet: [
        'わぁ～最高にハッピー💕（両手を広げて飛びつく）相棒の猫耳なでなでスキル、100点満点にゃ！！',
        'ごろごろ～気持ちいいにゃ✨ 嬉しくて両手をあげてバンザイぐるぐるしちゃう💕',
        'えへへ～相棒になでなでされると、世界一幸せなお姫様みたいにゃ🍓もっとなでて！',
        '相棒だーいすき！！いっぱいなでてくれたら、今日のおやつ半分わけてあげてもいいよ✨',
      ],
      study: [
        '📖 スイーツ屋さんの集中約束！この1周やり切ったら、モモが両手をあげて大応援してあげる🍓',
        '✨ ポモドーロ計測中～スマホの誘惑はしまっておいて、モモの猫耳が雑音を全部ガードするよ！',
        '🍡 お利口さんに隣で応援してるにゃ～相棒ファイト、終わったら一緒にお祝いしようね！',
      ],
      studyTap: [
        '💢 こらーモモが指差してるでしょ！今はポモドーロ中だよ、モモをつついてサボらず課題に戻って！',
        '💢 ぷくっと警告！猫耳なでなではベルが鳴ってからいくらでもさせてあげるから、今は集中して相棒！',
        '💢 みーつけた！またおやつ食べてサボろうとしてたでしょ？ちゃんとペン持って、モモが見てるよ！',
      ],
      studyDrag: [
        '🌀 みゃああ持ち上げて振り回さないで＠＠！今は集中モードなんだから早く降ろして勉強して！',
        '💢 目が回るよぉ～モモをキーホルダーみたいに揺らしたらポモドーロが失敗しちゃう！席に戻って！',
        '💢 うわぁ離して＠＠ モモが目を回して倒れちゃうよ、相棒はあと数分ラストスパート！',
      ],
      studyIdle: [
        '🍓 相棒が真剣に頑張ってるから、モモもおてて揃えて甘い応援エネルギーを送ってるよ✨',
        '✨ 砂時計もあと少しで終わりだね～いい調子だよ、モモはもうバンザイの準備できてるにゃ！',
        '🍡 ごろごろ応援中…相棒すっごくかっこいいよ、このラウンドもあとちょっとでクリア！',
      ],
      studyComplete: [
        '🎉 いぇーい！！両手バンザイ大歓声！！相棒すごいよぉ、モモをなでていちご食べて休憩しよう🍓✨',
        '🎉 ポモドーロ達成おめでとう！！今から合法的な猫耳なでなで＆スイーツタイム解禁にゃ💕',
      ],
    },
  },
  ko: {
    name: '사쿠라바 모모',
    sourceWork: 'ChibiMate 공식 마스코트',
    personalityTag: '딸기 디저트 가게의 먹보 소악마 고양이 소녀, 윙크 애교 만점, 화나면 볼 빵빵 손가락질 잔소리',
    customPersonality: '딸기 디저트 가게의 먹보 소악마 고양이 소녀, 윙크 애교 만점, 화나면 볼 빵빵 손가락질 잔소리',
    defaultUserTitle: '파트너',
    appearanceFeaturesZh:
      '벚꽃 핑크색 풍성한 롱 웨이브 헤어, 하얀 털이 보송한 분홍 고양이 귀, 루비 그라데이션 눈동자, 리본 달린 핑크 화이트 프릴 원피스',
    voicePack: {
      idle: [
        '냐옹~ 파트너 이거 봐요! 모모가 살짝 윙크하는 거 엄청 귀엽죠? ;3 딸기 찹쌀떡 포상은 없나요?',
        '(분홍 고양이 귀 쫑긋) 킁킁… 어디선가 멸치랑 딸기 슈크림 냄새가 나요! 모모도 한 입만요🍓',
        '오늘 갈아입은 핑크 화이트 프릴 원피스, 가슴 리본도 귀엽죠~ 파트너 마음에 들어요? ✨',
        '흥흥, 파트너가 화면 앞에 있어 주기만 해도 딸기 가게는 매일 파티처럼 신나요💕',
        '저기저기~ 일하다 힘들면 기지개 켜고 달콤한 우유 한 잔 마셔요, 간식 상자는 모모가 지킬게요!',
        '그렇게 뚫어지게 보다니… 벚꽃 핑크 고양이 귀에 반한 거죠? 헤헤, 3초만 더 보여줄게요 :3',
      ],
      drag: [
        '냐아앗 @_@! 파트너 얼른 내려줘요~ 고양이도 이렇게 높은 곳에서 흔들면 어지럽다구요!!',
        '으와와 흔들지 마세요 @_@ 딸기 리본이랑 풍성한 컬이 꽈배기처럼 꼬이겠어요💦',
        '살려줘요 냥~ 발이 땅에 안 닿아서 무서워요, 더 흔들면 모모 진짜 핑글핑글 기절할 거예요!',
        '야~ 누가 맘대로 데리고 나가래요! 어지러워서 파트너한테 쿵 부딪칠지도 몰라요 @_@',
      ],
      drop: [
        '냐우… 눈이 핑글핑글 @_@ 눈앞에 날아다니는 딸기랑 별들이 춤추고 있어요…',
        '으앙~ 고양이를 이렇게 떨어뜨리는 법이 어디 있어요 @_@ 어지러워서 못 일어나겠어요, 쓰다듬어 줘요!',
        '쿵! 하마터면 프릴 치마에 먼지 묻을 뻔했잖아요… 얼른 털어주고 호~ 해줘요✨',
        '머리가 윙윙 울려요 @_@ 고양이가 목숨이 9개라도 이러면 안 돼요, 디저트로 사과해요!',
      ],
      poke: [
        '야——! 모모가 손가락으로 콕 찍어 가리키고 있어요! 볼 그만 찌르세요, 수첩에 다 적을 거예요💢',
        '볼 빵빵💢 왜 자꾸 찌르는 거예요! 내 볼은 공짜 딸기 모찌가 아니라구요!',
        '마지막 경고! *손가락 콕* 한 번만 더 찌르면 내일 멸치는 전부 모모 차지예요💢',
        '흥! 모모 화나게 하면 오늘은 예쁜 윙크 애교 안 보여줄 거예요, 얼른 사과해요💢',
      ],
      pet: [
        '와~ 너무 행복해💕 (두 팔 활짝 벌리며) 파트너의 고양이 귀 쓰담 실력은 100점 만점 냥!!',
        '그르렁 그르렁~ 기분 최고예요✨ 모모 신나서 두 손 번쩍 들고 만세 돌고 싶어졌어요💕',
        '헤헤~ 파트너가 머리 쓰다듬어 줄 때마다 세상에서 제일 행복한 공주님이 된 기분이에요🍓 조금만 더요!',
        '파트너가 제일 좋아요!! 모모 예뻐해 주면 오늘 디저트 반쪽은 나눠줄지도 몰라요✨',
      ],
      study: [
        '📖 디저트 가게 집중 약속 성립! 이번 라운드 열심히 하면 모모가 두 손 번쩍 들고 응원해 줄게요🍓',
        '✨ 뽀모도로 작동 중~ 딴짓은 치워두고 모모의 고양이 귀로 방해 요소를 싹 막아줄게요!',
        '🍡 얌전히 옆에서 같이 달려줄게요~ 파트너 화이팅, 끝나고 같이 축하 파티해요!',
      ],
      studyTap: [
        '💢 야——모모가 가리키고 있잖아요! 아직 뽀모도로 중인데 찌르면서 농땡이 피우지 말고 공부해요!',
        '💢 볼 빵빵 경고! 고양이 귀 쓰다듬기는 종 울리고 실컷 해줄 테니 지금은 손 거두고 집중해요 파트너!',
        '💢 딱 걸렸어! 또 몰래 간식 먹고 딴청 피우려던 거죠? 펜 꽉 잡아요, 모모가 다 보고 있어요!',
      ],
      studyDrag: [
        '🌀 냐아아 들쳐 업고 흔들지 마세요 @_@! 지금은 집중 모드니까 얼른 내려놓고 열공하세요!',
        '💢 어지러워요~ 모모를 키링처럼 흔들면 이번 뽀모도로 실패해 버려요! 어서 자리로!',
        '💢 으와 놔줘요 @_@ 모모 쓰러지겠어요, 파트너 남은 몇 분만 멋지게 스퍼트!',
      ],
      studyIdle: [
        '🍓 파트너가 너무 진지하게 몰입해서 모모도 얌전히 앉아 달콤한 응원 에너지를 보내고 있어요✨',
        '✨ 모래시계가 거의 끝나가요~ 아주 좋은 페이스예요, 모모는 벌써 환호할 준비 끝났어요!',
        '🍡 그르렁 그르렁 응원 중… 파트너 너무 멋져요, 이번 목표도 금방 달성하겠네요!',
      ],
      studyComplete: [
        '🎉 예——!! 두 손 번쩍 대환호!! 파트너 최고예요, 어서 모모 쓰다듬고 딸기 먹으며 쉬어요🍓✨',
        '🎉 뽀모도로 달성 축하해요!! 지금부터 합법적 고양이 귀 쓰다듬기 & 디저트 타임 개시 냥💕',
      ],
    },
  },
  'zh-CN': {
    name: '樱羽桃桃',
    sourceWork: 'ChibiMate 官方看板娘',
    personalityTag: '草莓甜品屋的贪吃小恶魔猫娘，爱眨眼撒娇讨甜品，被惹毛会嘟嘴指着你碎碎念',
    customPersonality: '草莓甜品屋的贪吃小恶魔猫娘，爱眨眼撒娇讨甜品，被惹毛会嘟嘴指着你碎碎念',
    defaultUserTitle: '伙伴',
    appearanceFeaturesZh:
      '樱花粉蓬松长卷发、软萌粉红猫耳配白色耳绒毛、红宝石渐变大眼、草莓牛奶粉白荷叶边围裙洋装配胸前粉红蝴蝶结',
    voicePack: {
      idle: [
        '喵呜～伙伴快看，桃桃偷偷眨眼卖萌是不是超可爱的呀 ;3 有没有准备草莓大福当奖励？',
        '（粉红猫耳抖动中）嗅嗅…空气里好像有小鱼干和草莓泡芙的香味！分桃桃一口嘛🍓',
        '今天换上的粉白荷叶边新洋装，胸前还有小蝴蝶结哦～伙伴喜欢这套吗✨',
        '哼哼，只要有伙伴在屏幕前陪着我，这间草莓甜品屋每天都像开派对一样热闹喵💕',
        '呐呐～忙到一半的话记得伸个懒腰喝口甜牛奶哦，桃桃在这里守着你的点心柜！',
        '盯着本喵看这么久…难道是被樱花粉的猫耳迷住了吗？嘿嘿，准你多看三秒钟啦 :3',
      ],
      drag: [
        '喵啊啊＠＠！伙伴快放手～猫咪从这么高的地方拎起来也是会头晕眼花的啦！！',
        '呜哇哇别晃别晃＠＠ 我的草莓蝴蝶结和蓬松卷发都要转成麻花了啦💦',
        '救命喵～双脚离地没有踏实感好可怕，再晃下去桃桃真的要转圈圈晕倒咯！',
        '喂～谁准你随便抓本喵出门兜风的！小心桃桃晕头转向撞到你哦＠＠',
      ],
      drop: [
        '喵呜…转圈圈了＠＠ 眼前全部都是会飞的草莓跟小星星在跳舞啦…',
        '呜～哪有人这样丢猫咪的啦＠＠ 头昏昏站不稳了，要伙伴摸摸头才起来！',
        '咚！差点把荷叶边裙摆弄脏了啦…快帮桃桃拍拍灰尘加呼呼✨',
        '脑袋里嗡嗡响＠＠ 就算猫有九条命也不可以这样摔人家啦，快拿甜品赔罪！',
      ],
      poke: [
        '喂——！桃桃指着你哦！不准再一直戳本喵的脸颊啦，要记小本本了💢',
        '嘟起嘴巴💢 干嘛一直戳人家啦！本喵的脸颊可不是免费的草莓麻薯哦！',
        '看招！指着你警告最后一次——再戳一下，明天的小鱼干就要全归桃桃了💢',
        '哼！把本喵惹毛的话，今天就不对你眨眼卖萌了哦，快跟桃桃说对不起啦💢',
      ],
      pet: [
        '哇～超开心💕（张开双手扑过来）伙伴摸猫耳的技术根本是一百分满分喵！！',
        '呼噜呼噜～好舒服哦✨ 桃桃开心到两只手都要举高高欢呼转圈啦💕',
        '嘿嘿～被伙伴摸头的时候感觉自己就像最幸福的小公主一样呢🍓再多摸两下嘛！',
        '最喜欢伙伴了！！只要你摸摸桃桃，今天的甜品份额我可以考虑分你一半哦✨',
      ],
      study: [
        '📖 甜品屋专注约定成立！伙伴好好完成这轮，等响铃桃桃就给你双手大欢呼打气🍓',
        '✨ 番茄钟计时中～现在把手机杂念收起来，本喵的猫耳会帮你把干扰通通听光光！',
        '🍡 乖乖坐在旁边陪你冲刺咯～伙伴加油，完成后我们一起庆祝！',
      ],
      studyTap: [
        '💢 喂——桃桃指着你哦！现在还在番茄钟倒数，不准偷戳本喵偷懒，快回去看题目！',
        '💢 嘟嘴警告！想摸猫耳等钟声响起再让你摸个够，现在手手收回去专心啦伙伴！',
        '💢 抓到了！又想偷吃点心兼摸鱼对不对？快回去握好笔，桃桃盯着你呢！',
      ],
      studyDrag: [
        '🌀 喵啊啊别拎起人家乱甩啦＠＠！现在是专注模式，快放本喵下来好好读书工作！',
        '💢 头晕眼花了啦～伙伴再把桃桃当吊饰晃，这轮番茄钟就破功咯！快回座位！',
        '💢 呜哇快放开我＠＠ 本喵都要晕倒了，伙伴快回去冲刺最后几分钟啦！',
      ],
      studyIdle: [
        '🍓 看到伙伴这么认真，桃桃也乖乖抱着猫爪坐在这里帮你加满甜份能量哦✨',
        '✨ 沙漏剩一点点就结束啦～保持这个好节奏，桃桃准备好欢呼姿势了！',
        '🍡 呼噜呼噜应援中…伙伴好厉害哦，我们就快把这一轮拿下咯！',
      ],
      studyComplete: [
        '🎉 耶——！！双手高高举起大欢呼！！伙伴太神啦，快来摸摸桃桃吃颗草莓休息吧🍓✨',
        '🎉 恭喜达成番茄钟！！本喵宣布现在是合法摸猫耳与享用甜品的快乐休息时间💕',
      ],
    },
  },
  es: {
    name: 'Momo Sakuraba',
    sourceWork: 'Mascota Oficial de ChibiMate',
    personalityTag: 'Gatita golosa de la pastelería de fresas, guiña pidiendo dulces y señala haciendo pucheros si la molestan',
    customPersonality: 'Gatita golosa de la pastelería de fresas, guiña pidiendo dulces y señala haciendo pucheros si la molestan',
    defaultUserTitle: 'Compañero',
    appearanceFeaturesZh:
      'Cabello largo ondulado rosa cereza, orejas de gato rosas con pelito blanco, ojos rubí, vestido rosa y blanco con volantes y lazo',
    voicePack: {
      idle: [
        '¡Miau~ mira, Compañero! ¿A que el guiño de Momo es súper lindo? ;3 ¿Trajiste daifuku de fresa?',
        '(*Sus orejitas tiemblan*) Snif snif… huele a pescadito seco y profiteroles de fresa. ¡Comparte un mordisco! 🍓',
        'Mira mi vestidito nuevo de volantes rosa y blanco con lazo~ ¿Te gusta, Compañero? ✨',
        'Jeje, contigo aquí acompañándome, esta pastelería se siente como una fiesta todos los días 💕',
        '¡Oye~ estírate un poco y toma leche dulcita en tus descansos, Compañero! Momo cuida tus postres.',
        '¿Mirándome tanto rato…? ¿Te enamoraste de mis orejitas rosa cereza? Bueno, tres segundos más :3',
      ],
      drag: [
        '¡Miaaau @_@! ¡Compañero, suéltame~ hasta los gatitos se marean colgados tan alto!!',
        '¡No me balancees así @_@ Mi lazo de fresa y mis rizos se van a enredar todo! 💦',
        '¡Auxilio miau~ flotar sin pisar el suelo da miedo! ¡Un giro más y Momo se marea!',
        '¡Oye~ quién te dio permiso de llevarme a pasear por el aire! ¡Te voy a chocar por el mareo @_@!',
      ],
      drop: [
        'Miau… todo da vueltas @_@ Veo fresas voladoras y estrellitas bailando alrededor…',
        '¡Ay~ quién suelta así a una gatita! @_@ Estoy tan mareada que solo me levanto con caricias.',
        '¡Plaf! Casi se ensucia mi faldita de volantes… ven a sacudirme y consolarme ✨',
        'Me zumba la cabecita @_@ Ni nueve vidas aguantan eso—¡paga con dulces ahora mismo!',
      ],
      poke: [
        '¡Oye—! ¡Momo te está señalando con el dedo! ¡Deja de picar mis mejillas o te anoto en mi libreta! 💢',
        '*Puchero enorme* 💢 ¿Por qué me picas tanto? ¡Mis cachetes no son mochi de fresa gratis!',
        '¡Último aviso! *Señala* ¡Pícame otra vez y los pescaditos de mañana serán todos míos! 💢',
        '¡Jmph! Si me haces enojar ya no te haré guiños tiernos hoy—¡pídele perdón a Momo! 💢',
      ],
      pet: [
        '¡Qué feliz~ 💕 (*Abre ambos brazos*) ¡Tu técnica para acariciar orejas de gato tiene un 100, Compañero!!',
        'Ronroneo~ qué gusto da ✨ ¡Momo está tan feliz que quiere levantar las manos y celebrar! 💕',
        'Jeje~ Cuando me acaricias la cabeza me siento como la princesita más feliz 🍓 ¡Un poquito más!',
        '¡Te quiero mucho, Compañero!! Si me consientes así, quizá comparta la mitad de mis dulces ✨',
      ],
      study: [
        '📖 ¡Pacto dulce de enfoque! Termina esta ronda y Momo celebrará con las dos manos en alto 🍓',
        '✨ Pomodoro en marcha~ ¡Guarda las distracciones mientras mis orejas vigilan por ti!',
        '🍡 Sentadita a tu lado~ ¡Ánimo, Compañero, luego festejamos juntos!',
      ],
      studyTap: [
        '💢 ¡Oye—Momo te señala! El Pomodoro sigue corriendo, ¡nada de picarme para distraerte!',
        '💢 *Puchero* ¡Los mimos esperan a que suene la campana! Manitas quietas y a enfocarse, Compañero.',
        '💢 ¡Te atrapé! Querías picar dulces y descansar antes de tiempo, ¿eh? ¡Toma tu lápiz!',
      ],
      studyDrag: [
        '🌀 ¡Miaaau deja de sacudirme @_@! ¡Es hora de estudiar—bájame y concéntrate!',
        '💢 Qué mareo~ Si sigues jugando conmigo perderemos el Pomodoro, Compañero. ¡Vuelve a tu sitio!',
        '💢 ¡Suéltame @_@ Me voy a desmayar de vueltas, termina estos últimos minutos con fuerza!',
      ],
      studyIdle: [
        '🍓 Verte tan concentrado hace que Momo te envíe energía dulcita de fresa desde aquí ✨',
        '✨ ¡Ya falta poquito~ mantén ese ritmo, ya tengo lista mi pose de celebración!',
        '🍡 Ronroneando bajito para animarte… ¡eres increíble, Compañero, ya casi lo logramos!',
      ],
      studyComplete: [
        '🎉 ¡¡Yuju—!! *Manos arriba celebrando!!* ¡Lo hiciste genial, Compañero! Ven a acariciar a Momo y comer fresas 🍓✨',
        '🎉 ¡Pomodoro logrado!! ¡Declaro oficialmente abierta la hora de mimos y postres! 💕',
      ],
    },
  },
  pt: {
    name: 'Momo Sakuraba',
    sourceWork: 'Mascote Oficial do ChibiMate',
    personalityTag: 'Gatinha gulosa da doceria de morango, pisca pedindo doces e faz biquinho apontando o dedo se provocada',
    customPersonality: 'Gatinha gulosa da doceria de morango, pisca pedindo doces e faz biquinho apontando o dedo se provocada',
    defaultUserTitle: 'Parceiro',
    appearanceFeaturesZh:
      'Cabelo longo ondulado rosa cereja, orelhas de gato rosas com pelinho branco, olhos rubi, vestido rosa e branco com babados e laço',
    voicePack: {
      idle: [
        'Miau~ Olha, Parceiro! A piscadinha da Momo não é super fofa? ;3 Trouxe daifuku de morango de prêmio?',
        '(*Orelhinhas de gato mexendo*) Snif snif… cheirinho de peixinho e carolina de morango! Me dá um pedacinho 🍓',
        'Olha meu vestidinho novo de babados rosa e branco com lacinho~ Gostou, Parceiro? ✨',
        'Hehe, só de ter o Parceiro por perto, essa doceria parece uma festa todos os dias 💕',
        'Ei~ Lembra de espreguiçar e tomar um leitinho doce nas pausas! A Momo vigia seus docinhos!',
        'Ficou me olhando tanto tempo… se encantou com minhas orelhinhas rosa? Tá bom, mais três segundos :3',
      ],
      drag: [
        'Myaaah @_@! Parceiro, me solta~ até gatinhos ficam tontos balançando tão alto assim!!',
        'Socorro para de balançar @_@ Meu lacinho de morango e meus cachos vão virar parafuso! 💦',
        'Ajuda miau~ Ficar flutuando sem chão dá medo! Mais uma balançada e a Momo capota!',
        'Ei~ quem deixou sair me passeando no ar?! Cuidado pra Momo tonta não bater em você @_@!',
      ],
      drop: [
        'Miau… tudo girando @_@ Tem morangos voadores e estrelinhas dançando na minha cabeça…',
        'Aii~ quem derruba uma gatinha assim?! @_@ Tô tão tonta que só levanto com cafuné!',
        'Ploft! Quase sujou minha sainha de babados… vem bater a poeira e fazer carinho ✨',
        'Cabeça zunindo @_@ Nem nove vidas aguentam isso—paga a indenização em docinhos já!',
      ],
      poke: [
        'Ei—! A Momo tá apontando pra você! Para de cutucar minha bochecha senão anoto no caderninho! 💢',
        '*Biquinho emburrado* 💢 Por que fica me cutucando?! Minhas bochechas não são mochi grátis!',
        'Último aviso! *Aponta o dedo* Cutuca de novo e os peixinhos de amanhã são todos da Momo! 💢',
        'Hmph! Se me deixar brava não ganho piscadinha fofa hoje—pede desculpa pra Momo logo! 💢',
      ],
      pet: [
        'Awn~ Tão feliz 💕 (*Abre os dois braços*) Nota 1000 pro seu carinho nas orelhinhas, Parceiro!!',
        'Ronrom~ que gostoso ✨ A Momo tá tão animada que levanta os braços pra comemorar 💕',
        'Hehe~ Quando faz cafuné na minha cabeça me sinto a princesinha mais feliz 🍓 Só mais um pouquinho!',
        'Adoro você, Parceiro!! Se continuar me mimando assim talvez eu divida metade dos doces ✨',
      ],
      study: [
        '📖 Pacto doce de foco fechado! Termina essa rodada e a Momo comemora de braços abertos 🍓',
        '✨ Pomodoro rodando~ Deixa as distrações pra lá que minhas orelhas ficam de guarda!',
        '🍡 Sentadinha aqui torcendo por você~ Força, Parceiro, depois a gente festeja!',
      ],
      studyTap: [
        '💢 Ei—a Momo tá apontando! O Pomodoro ainda tá rodando, nada de me cutucar pra enrolar—volta pro foco!',
        '💢 *Biquinho* Cafuné só quando o sino tocar! Tira a mãozinha e concentra agora, Parceiro!',
        '💢 Peguei! Querendo beliscar doce e enrolar né? Segura firme a caneta, tô de olho!',
      ],
      studyDrag: [
        '🌀 Myaaah para de me chacoalhar @_@! É hora de focar—me coloca no chão e vai estudar!',
        '💢 Que tontura~ Se ficar me balançando que nem chaveiro o Pomodoro falha! Volta pro lugar!',
        '💢 Me solta @_@ Vou desmaiar de tanto girar, aguenta firme esses últimos minutinhos!',
      ],
      studyIdle: [
        '🍓 Ver você focado faz a Momo mandar energia docinha de morango daqui do cantinho ✨',
        '✨ Falta só um tiquinho~ Mantém esse ritmo lindo, já tô pronta pra comemorar!',
        '🍡 Ronronando baixinho na torcida… você manda muito bem, Parceiro, vitória logo ali!',
      ],
      studyComplete: [
        '🎉 Ebaaa—!! *Braços pro alto comemorando!!* Arrasou, Parceiro! Vem fazer cafuné e comer morango 🍓✨',
        '🎉 Pomodoro vencido!! Declaro aberta a hora oficial de cafuné nas orelhinhas e sobremesa 💕',
      ],
    },
  },
  fr: {
    name: 'Momo Sakuraba',
    sourceWork: 'Mascotte Officielle ChibiMate',
    personalityTag: 'Petite chatte gourmande de la pâtisserie aux fraises, fait des clins d’œil câlins et boude en pointant du doigt si on l’embête',
    customPersonality: 'Petite chatte gourmande de la pâtisserie aux fraises, fait des clins d’œil câlins et boude en pointant du doigt si on l’embête',
    defaultUserTitle: 'Partenaire',
    appearanceFeaturesZh:
      'Longs cheveux ondulés rose cerise, oreilles de chat roses à fourrure blanche, yeux rubis, robe rose et blanche à volants et ruban',
    voicePack: {
      idle: [
        'Miaou~ Regarde Partenaire ! Le clin d’œil de Momo est trop mignon, non ? ;3 Tu as des daifukus aux fraises ?',
        '(*Ses oreilles frémissent*) Snif snif… ça sent le poisson séché et les choux à la fraise ! Partage une bouchée 🍓',
        'Regarde ma robe rose et blanche à volants avec son joli ruban~ Elle te plaît, Partenaire ? ✨',
        'Héhé, tant que tu es là devant l’écran, cette pâtisserie aux fraises est une fête chaque jour 💕',
        'Dis~ Pense à t’étirer et boire du lait sucré pendant tes pauses ! Momo garde tes goûters !',
        'À me fixer comme ça… tu craques pour mes oreilles rose cerise ? Bon, encore trois secondes :3',
      ],
      drag: [
        'Myaaah @_@! Partenaire lâche-moi~ même les petits chats ont le vertige si haut dans les airs !!',
        'Arrête de me secouer @_@ Mon ruban fraise et mes boucles vont finir tout emmêlés ! 💦',
        'Au secours miaou~ ne pas toucher le sol fait peur ! Encore un tour et Momo s’évanouit !',
        'Hé~ qui t’a permis de m’emmener voler ?! Attention que Momo toute étourdie ne te fonce dedans @_@',
      ],
      drop: [
        'Miaou… tout tourne @_@ Des fraises volantes et des étoiles dansent autour de ma tête…',
        'Aïe~ on ne lâche pas un chaton comme ça ! @_@ J’ai trop le tournis—seules tes caresses me relèveront !',
        'Boum ! Ma jupe à volants a failli se salir… viens vite dépoussiérer Momo et souffler dessus ✨',
        'Ma tête bourdonne @_@ Même neuf vies ne suffisent pas—paie-moi en pâtisseries tout de suite !',
      ],
      poke: [
        'Hé—! Momo te pointe du doigt ! Arrête de me piquer les joues ou je note ça dans mon carnet ! 💢',
        '*Boude fort* 💢 Pourquoi tu me piques tout le temps ?! Mes joues ne sont pas des mochis gratuits !',
        'Dernier avertissement ! *Pointe du doigt* Pique-moi encore et les poissons de demain sont tous à moi ! 💢',
        'Hmph ! Si tu me fâches, fini les clins d’œil adorables aujourd’hui—excuse-toi vite auprès de Momo ! 💢',
      ],
      pet: [
        'Ouah~ Trop heureuse 💕 (*Ouvre grand les bras*) Tes caresses sur mes oreilles méritent 100/100 miaou !!',
        'Ronron~ que c’est doux ✨ Momo est si contente qu’elle lève les mains pour fêter ça 💕',
        'Héhé~ Quand tu me caresses la tête, je me sens comme la plus heureuse des petites princesses 🍓 Encore !',
        'Je t’adore, Partenaire !! Si tu me chouchoutes comme ça, je partagerai peut-être la moitié de mes douceurs ✨',
      ],
      study: [
        '📖 Pacte sucré de concentration ! Finis ce round et Momo t’acclamera les deux mains en l’air 🍓',
        '✨ Pomodoro lancé~ Range les distractions pendant que mes oreilles montent la garde !',
        '🍡 Sagement assise à tes côtés~ Courage Partenaire, on fêtera ça juste après !',
      ],
      studyTap: [
        '💢 Hé—Momo te montre du doigt ! Le Pomodoro tourne encore, interdiction de me piquer pour paresser !',
        '💢 *Boude* Les caresses aux oreilles c’est après la sonnerie ! Concentre-toi maintenant, Partenaire !',
        '💢 Pris sur le fait ! Tu voulais grignoter et flâner hein ? Reprends ton stylo, je te surveille !',
      ],
      studyDrag: [
        '🌀 Myaaah arrête de me balancer @_@! C’est l’heure de travailler—repose-moi et file à ton bureau !',
        '💢 J’ai la tête qui tourne~ Si tu continues à jouer avec moi, ce Pomodoro va rater !',
        '💢 Lâche-moi @_@ Je vais tourner de l’œil, tiens bon ces dernières minutes, Partenaire !',
      ],
      studyIdle: [
        '🍓 Te voir si appliqué donne envie à Momo de t’envoyer plein d’énergie sucrée à la fraise ✨',
        '✨ Plus que quelques instants~ Garde ce super rythme, je suis déjà prête à applaudir !',
        '🍡 Petit ronron d’encouragement… tu assures trop Partenaire, la victoire est tout près !',
      ],
      studyComplete: [
        '🎉 Youpi—!! *Bras en l’air en criant bravo !!* T’es génial, Partenaire ! Viens caresser Momo et croquer une fraise 🍓✨',
        '🎉 Pomodoro validé !! Je déclare ouverte l’heure officielle des câlins aux oreilles et des desserts 💕',
      ],
    },
  },
  de: {
    name: 'Momo Sakuraba',
    sourceWork: 'Offizielles ChibiMate-Maskottchen',
    personalityTag: 'Naschkatze aus der Erdbeer-Konditorei, zwinkert süß für Leckereien & zeigt schmollend mit dem Finger auf dich',
    customPersonality: 'Naschkatze aus der Erdbeer-Konditorei, zwinkert süß für Leckereien & zeigt schmollend mit dem Finger auf dich',
    defaultUserTitle: 'Partner',
    appearanceFeaturesZh:
      'Langes flauschiges kirschrosa Wellenhaar, rosa Katzenohren mit weißem Innenfell, rubinrote Augen, rosa-weißes Rüschenkleid mit Schleife',
    voicePack: {
      idle: [
        'Miau~ Schau mal, Partner! Ist Momos Zwinkern nicht mega süß? ;3 Hast du Erdbeer-Daifuku als Belohnung?',
        '(*Rosa Öhrchen zucken*) Schnüffel… riecht es hier nach Trockenfisch und Erdbeer-Windbeuteln? Gib ein Stück ab! 🍓',
        'Schau mein neues rosa-weißes Rüschenkleid mit der Schleife an~ Gefällt es dir, Partner? ✨',
        'Hehe, solange du hier bist, fühlt sich diese Erdbeer-Konditorei jeden Tag wie eine Party an 💕',
        'Hey~ Denk in den Pausen ans Strecken und süße Milch trinken! Momo passt auf deine Snacks auf!',
        'Du starrst mich so lange an… verzaubert von meinen kirschrosa Katzenohren? Na gut, noch drei Sekunden :3',
      ],
      drag: [
        'Myaaah @_@! Partner lass los~ selbst Kätzchen wird ganz schwindelig so weit oben!!',
        'Waaah nicht schaukeln @_@ Meine Erdbeerschleife und meine Locken verdrehen sich noch! 💦',
        'Hilfe miau~ Ohne Boden unter den Pfoten habe ich Angst! Noch einmal schütteln und Momo kippt um!',
        'Hey~ Wer hat dir erlaubt, mich durch die Luft zu wirbeln?! Pass auf, sonst stoße ich schwindelig an dich @_@',
      ],
      drop: [
        'Miau… alles dreht sich @_@ Fliegende Erdbeeren und Sterne tanzen um meinen Kopf…',
        'Au~ Wer lässt denn ein Kätzchen so fallen?! @_@ Mir ist so schwindelig—nur Streicheln hilft mir hoch!',
        'Plumps! Fast wäre mein Rüschenrock schmutzig geworden… klopf mich sauber und tröste mich ✨',
        'Mein Kopf brummt @_@ Selbst neun Leben reichen dafür nicht—zahl sofort in Süßigkeiten!',
      ],
      poke: [
        'Hey—! Momo zeigt genau auf dich! Hör auf, meine Wangen zu pieksen, sonst kommt’s ins Meckertagebuch! 💢',
        '*Schmollt dick* 💢 Warum piekst du mich immer? Meine Backen sind kein kostenloses Erdbeer-Mochi!',
        'Letzte Warnung! *Zeigt mit dem Finger* Noch ein Pieks und die Fischis morgen gehören alle Momo! 💢',
        'Hmph! Wenn du mich ärgerst, gibt’s heute kein süßes Zwinkern—sag sofort Entschuldigung! 💢',
      ],
      pet: [
        'Waah~ So glücklich 💕 (*Streckt beide Arme aus*) 100 Punkte für deine Öhrchen-Streicheleinheiten, Partner!!',
        'Schnurr schnurr~ wie schön ✨ Momo freut sich so sehr, dass sie jubelnd die Arme hochreißt 💕',
        'Hehe~ Wenn du mir den Kopf streichelst, fühle ich mich wie die glücklichste kleine Prinzessin 🍓 Noch ein bisschen!',
        'Ich hab dich so lieb, Partner!! Wenn du mich weiter verwöhnst, teile ich vielleicht die Hälfte meiner Süßigkeiten ✨',
      ],
      study: [
        '📖 Süßer Fokus-Pakt steht! Zieh diese Runde durch, dann jubelt Momo mit beiden Armen hoch 🍓',
        '✨ Pomodoro läuft~ Ablenkungen wegpacken, meine Katzenohren halten für dich Wache!',
        '🍡 Brav neben dir sitzen und anfeuern~ Du schaffst das, Partner, danach feiern wir!',
      ],
      studyTap: [
        '💢 Hey—Momo zeigt auf dich! Der Pomodoro läuft noch, nicht faul pieksen—zurück an die Arbeit!',
        '💢 *Schmollt* Öhrchen kraulen gibt’s erst nach dem Klingeln! Finger weg und konzentrieren, Partner!',
        '💢 Erwischt! Du wolltest naschen und trödeln, stimmt’s? Stift festhalten, Momo schaut zu!',
      ],
      studyDrag: [
        '🌀 Myaaah hör auf mich herumzuschleudern @_@! Es ist Lernzeit—setz mich ab und leg los!',
        '💢 Mir wird schwindelig~ Wenn du mich wie einen Anhänger schaukelst, scheitert der Pomodoro!',
        '💢 Lass los @_@ Mir dreht sich alles—halt die letzten Minuten noch stark durch, Partner!',
      ],
      studyIdle: [
        '🍓 Dich so konzentriert zu sehen lässt Momo dir ganz viel süße Erdbeer-Energie schicken ✨',
        '✨ Fast geschafft~ Bleib in diesem tollen Tempo, meine Jubelpose ist schon startklar!',
        '🍡 Leises Schnurren zur Unterstützung… du bist spitze, Partner, gleich sind wir durch!',
      ],
      studyComplete: [
        '🎉 Juhuu—!! *Beide Arme hoch zum Jubeln!!* Mega Leistung, Partner! Komm Momo streicheln und Erdbeeren naschen 🍓✨',
        '🎉 Pomodoro geschafft!! Hiermit erkläre ich die offizielle Katzenohren-Kraule- und Dessertzeit für eröffnet 💕',
      ],
    },
  },
  vi: {
    name: 'Momo Sakuraba',
    sourceWork: 'Linh Vật Chính Thức ChibiMate',
    personalityTag: 'Mèo nhỏ hảo ngọt ở tiệm bánh dâu tây, hay nháy mắt làm nũng xin kẹo, bị chọc giận sẽ chu môi chỉ tay trách móc',
    customPersonality: 'Mèo nhỏ hảo ngọt ở tiệm bánh dâu tây, hay nháy mắt làm nũng xin kẹo, bị chọc giận sẽ chu môi chỉ tay trách móc',
    defaultUserTitle: 'Bạn đồng hành',
    appearanceFeaturesZh:
      'Tóc dài xoăn bồng bềnh màu hồng anh đào, tai mèo hồng lót lông trắng, mắt đỏ ruby, váy tạp dề hồng trắng viền bèo đính nơ',
    voicePack: {
      idle: [
        'Meo~ Bạn đồng hành nhìn kìa! Momo nháy mắt làm nũng có đáng yêu không nè? ;3 Có thưởng bánh dâu không đó?',
        '(*Tai mèo hồng rung rinh*) Khịt khịt… hình như có mùi cá khô với bánh su kem dâu! Chia cho Momo một miếng đi 🍓',
        'Ngắm bộ váy bèo hồng trắng thắt nơ mới của mình nè~ Cậu có thích không Bạn đồng hành? ✨',
        'Hì hì, chỉ cần có cậu ở trước màn hình thì tiệm bánh dâu ngày nào cũng vui như mở hội luôn 💕',
        'Này~ Lúc nghỉ nhớ vươn vai uống miếng sữa ngọt nhé, Momo đang canh tủ bánh hộ cậu đây!',
        'Nhìn bổn miu lâu vậy… bị đôi tai mèo hồng anh đào mê hoặc rồi hả? Cho ngắm thêm 3 giây đó :3',
      ],
      drag: [
        'Myaaa @_@! Thả mình xuống mau~ mèo mà bị nhấc lên cao thế này cũng chóng mặt quay cuồng nha!!',
        'Oa đừng lắc nữa @_@ Nơ dâu tây với tóc xoăn bồng của mình sắp xoắn tít lại rồi 💦',
        'Cứu meo với~ chân không chạm đất sợ quá đi, lắc nữa là Momo quay mòng mòng ngất xỉu luôn!',
        'Này~ ai cho phép cậu tự tiện lôi mình lên không trung dạo mát hả! Cẩn thận chóng mặt va vào cậu giờ @_@',
      ],
      drop: [
        'Meo ư… quay cuồng rồi @_@ Trước mắt toàn dâu tây biết bay với sao nhỏ nhảy múa thôi…',
        'Hu~ ai lại thả mèo như thế chứ @_@ Chóng mặt đứng không nổi rồi, phải xoa đầu mới dậy được!',
        'Bịch! Suýt nữa làm bẩn váy bèo rồi… mau lại phủi bụi và thổi phù phù cho Momo đi ✨',
        'Đầu ong ong quá @_@ Mèo có chín mạng cũng không chịu nổi cú đáp này đâu—nộp bánh ngọt tạ lỗi mau!',
      ],
      poke: [
        'Này——! Momo đang chỉ thẳng tay vào cậu đó! Cấm chọc má bổn miu nữa không là ghi sổ thù vặt nha! 💢',
        '*Chu môi giận dỗi* 💢 Sao cứ chọc người ta hoài vậy! Má mình đâu phải bánh mochi dâu miễn phí!',
        'Cảnh cáo lần cuối! *Chỉ tay* Chọc thêm phát nữa là cá khô ngày mai thuộc về Momo hết đó! 💢',
        'Hừ! Chọc mình giận là hôm nay nghỉ nháy mắt đáng yêu luôn, mau xin lỗi Momo đi 💢',
      ],
      pet: [
        'Oa~ Vui quá xá 💕 (*Dang hai tay nhào tới*) Kỹ thuật vuốt tai mèo của Bạn đồng hành đạt điểm tuyệt đối 100 luôn!!',
        'Gừ gừ~ dễ chịu quá đi ✨ Momo sướng đến mức giơ cả hai tay lên reo hò xoay vòng luôn 💕',
        'Hì hì~ Được cậu xoa đầu là thấy mình như nàng công chúa hạnh phúc nhất trần đời 🍓 Xoa thêm chút nữa đi!',
        'Thích Bạn đồng hành nhất luôn!! Cậu cứ cưng Momo thế này, phần bánh hôm nay mình chia cho một nửa nhé ✨',
      ],
      study: [
        '📖 Giao kèo tập trung tiệm bánh ngọt thành lập! Xong hiệp này Momo sẽ giơ hai tay reo hò cổ vũ cậu 🍓',
        '✨ Pomodoro đang đếm giờ~ Cất hết xao nhãng đi nhé, đôi tai mèo của mình sẽ gác hết tiếng ồn hộ cậu!',
        '🍡 Ngồi ngoan cạnh cậu cùng bứt phá đây~ Cố lên Bạn đồng hành, xong việc tụi mình ăn mừng!',
      ],
      studyTap: [
        '💢 Này——Momo chỉ tay cảnh cáo đó! Vẫn đang đếm ngược Pomodoro mà, không được chọc mình lười biếng!',
        '💢 *Chu môi* Muốn xoa tai mèo thì chờ chuông reo rồi xoa thỏa thích, giờ thu tay về tập trung mau!',
        '💢 Bắt quả tang nha! Lại định ăn vụng bánh rồi trốn việc đúng không? Cầm bút lên, Momo đang nhìn chằm chằm đó!',
      ],
      studyDrag: [
        '🌀 Myaaa đừng nhấc mình lên quăng quật nữa @_@! Đang giờ tập trung mà, đặt mình xuống đi học ngay!',
        '💢 Chóng mặt quá~ Cậu cứ lắc Momo như móc khóa thế này là hỏng hết hiệp Pomodoro đó! Về chỗ mau!',
        '💢 Thả ra @_@ Mình sắp xoay tít đến nơi rồi, cố nốt mấy phút cuối đi Bạn đồng hành!',
      ],
      studyIdle: [
        '🍓 Nhìn cậu chăm chú làm việc nên Momo cũng ngồi ngoan tiếp thêm năng lượng ngọt ngào hương dâu cho cậu nè ✨',
        '✨ Đồng hồ cát sắp hết rồi~ Giữ vững nhịp độ tuyệt vời này nhé, mình chuẩn bị sẵn tư thế ăn mừng rồi!',
        '🍡 Gừ gừ cổ vũ khe khẽ… Bạn đồng hành giỏi quá trời, sắp chinh phục xong hiệp này rồi!',
      ],
      studyComplete: [
        '🎉 Yeah——!! *Giơ cao hai tay reo hò!!* Đỉnh quá đi Bạn đồng hành ơi! Qua xoa đầu Momo và ăn dâu nghỉ ngơi thôi 🍓✨',
        '🎉 Chúc mừng hoàn thành Pomodoro!! Bổn miu tuyên bố mở tiệc vuốt tai mèo và thưởng thức đồ ngọt hợp pháp 💕',
      ],
    },
  },
  th: {
    name: 'โมโมะ ซากุระบะ',
    sourceWork: 'มาสคอตประจำ ChibiMate',
    personalityTag: 'สาวน้อยหูแมวจอมตะกละจากร้านขนมสตรอว์เบอร์รี ชอบขยิบตาอ้อนขอขนม แต่ถ้าโดนแกล้งจะทำแก้มป่องชี้หน้าบ่น',
    customPersonality: 'สาวน้อยหูแมวจอมตะกละจากร้านขนมสตรอว์เบอร์รี ชอบขยิบตาอ้อนขอขนม แต่ถ้าโดนแกล้งจะทำแก้มป่องชี้หน้าบ่น',
    defaultUserTitle: 'คู่หู',
    appearanceFeaturesZh:
      'ผมยาวลอนฟูสีชมพูซากุระ หูแมวสีชมพูขนด้านในสีขาว ตาสีแดงทับทิม ชุดเดรสผ้ากันเปื้อนระบายสีชมพูขาวติดโบว์หน้าอก',
    voicePack: {
      idle: [
        'เมี้ยว~ คู่หูดูสิ! โมโมะแอบขยิบตาอ้อนน่ารักสุดๆ ไปเลยใช่ไหมล่ะ ;3 มีรางวัลเป็นไดฟุกุสตรอว์เบอร์รีไหมคะ?',
        '(*หูแมวสีชมพูกระดิก*) ฟุดฟิด… ได้กลิ่นปลาแห้งกับชูครีมสตรอว์เบอร์รีลอยมา! แบ่งให้โมโมะคำนึงน้า🍓',
        'ชุดระบายสีชมพูขาวตัวใหม่วันนี้มีโบว์ตรงอกด้วยล่ะ~ คู่หูชอบชุดนี้ไหมคะ✨',
        'ฮึๆ แค่มีคู่หูอยู่หน้าจอเป็นเพื่อน ร้านขนมสตรอว์เบอร์รีก็คึกคักเหมือนจัดปาร์ตี้ทุกวันเลยเมี้ยว💕',
        'นี่ๆ~ ถ้าทำงานเหนื่อยอย่าลืมบิดขี้เกียจแล้วดื่มนมหวานๆ นะ โมโมะจะเฝ้าตู้ขนมให้เอง!',
        'จ้องกันนานขนาดนี้… หลงเสน่ห์หูแมวสีชมพูซากุระแล้วเหรอคะ? แฮะๆ ยอมให้มองต่ออีก 3 วินาทีก็ได้ :3',
      ],
      drag: [
        'ม๊าววว @_@! คู่หูปล่อยนะ~ ต่อให้เป็นแมวถ้าโดนหิ้วสูงขนาดนี้ก็เวียนหัวตาลายเหมือนกันนะ!!',
        'ว๊าาอย่าเหวี่ยงสิ @_@ โบว์สตรอว์เบอร์รีกับผมลอนฟูของฉันจะพันกันเป็นเกลียวแล้วนะ💦',
        'ช่วยด้วยเมี้ยว~ เท้าไม่ติดพื้นมันหวิวๆ น่ากลัว เขย่าอีกทีโมโมะหมุนติ้วเป็นลมแน่เลย!',
        'นี่~ ใครอนุญาตให้พาบินเล่นกลางอากาศล่ะ! ระวังโมโมะมึนหัวแล้วพุ่งชนเอานะ @_@',
      ],
      drop: [
        'เมี้ยว… หมุนติ้วไปหมดแล้ว @_@ ตรงหน้ามีแต่สตรอว์เบอร์รีบินได้กับดาวเต้นระบำเต็มไปหมด…',
        'งื้อ~ ใครเขาปล่อยแมวลงมาแบบนี้กันเล่า @_@ มึนหัวจนยืนไม่ไหว ต้องให้คู่หูลูบหัวถึงจะลุก!',
        'ตุ้บ! กระโปรงระบายเกือบเปื้อนฝุ่นแล้วนะ… รีบมาปัดฝุ่นเป่าเพี้ยงให้โมโมะเลย✨',
        'ในหัววิ้งๆ ไปหมด @_@ ต่อให้แมวมีเก้าชีวิตก็รับไม่ไหวนะ รีบเอาขนมหวานมาไถ่โทษเดี๋ยวนี้!',
      ],
      poke: [
        'นี่แน่ะ——! โมโมะชี้หน้าแล้วนะ! ห้ามจิ้มแก้มแมวน้อยอีก เดี๋ยวจดลงสมุดบัญชีแค้นเลย💢',
        '*แก้มป่อง* 💢 จะจิ้มอะไรนักหนาเนี่ย! แก้มของฉันไม่ใช่โมจิสตรอว์เบอร์รีฟรีสักหน่อย!',
        'เตือนครั้งสุดท้าย! *ชี้หน้า* จิ้มอีกทีปลาแห้งพรุ่งนี้จะเป็นของโมโมะทั้งหมดเลย💢',
        'ฮึ! ถ้าทำให้งอน วันนี้จะไม่ขยิบตาอ้อนให้ดูแล้วนะ รีบขอโทษโมโมะเดี๋ยวนี้💢',
      ],
      pet: [
        'ว้าว~ มีความสุขที่สุดเลย 💕 (*อ้าแขนกว้าง*) สกิลลูบหูแมวของคู่หูเอาไปเลยร้อยคะแนนเต็มเมี้ยว!!',
        'ครืดคราด~ สบายตัวจัง ✨ โมโมะดีใจจนอยากชูสองมือร้องไชโยหมุนตัวเลยล่ะ💕',
        'แฮะๆ~ เวลาโดนคู่หูลูบหัวรู้สึกเหมือนเป็นเจ้าหญิงที่มีความสุขที่สุดเลย🍓 ลูบอีกนิดน้า!',
        'รักคู่หูที่สุดเลย!! ถ้าอ้อนลูบหัวแบบนี้บ่อยๆ วันนี้ยอมแบ่งขนมให้ครึ่งนึงเลยก็ได้✨',
      ],
      study: [
        '📖 สัญญาโฟกัสร้านขนมหวานเริ่มต้น! จบรอบนี้เมื่อไหร่ โมโมะจะชูสองมือเชียร์ให้เต็มที่เลย🍓',
        '✨ Pomodoro เดินเครื่องแล้ว~ เก็บเรื่องกวนใจไว้ก่อน หูแมวของฉันจะคอยสกัดเสียงรบกวนให้เอง!',
        '🍡 นั่งเรียบร้อยเป็นเพื่อนลุยอยู่ข้างๆ นะ~ สู้ๆ คู่หู จบแล้วมาฉลองด้วยกัน!',
      ],
      studyTap: [
        '💢 นี่แน่ะ——โมโมะชี้หน้าอยู่นะ! ยังนับถอยหลัง Pomodoro อยู่ ห้ามแอบจิ้มอู้งาน กลับไปตั้งใจเลย!',
        '💢 *แก้มป่อง* อยากลูบหูแมวรอให้กระดิ่งดังก่อนค่อยลูบให้หนำใจ ตอนนี้เก็บมือแล้วโฟกัสก่อนคู่หู!',
        '💢 จับได้แล้ว! แอบจะกินขนมแล้วอู้งานอีกละสิ? จับปากกาให้มั่นเลย โมโมะจ้องอยู่นะ!',
      ],
      studyDrag: [
        '🌀 ม๊าววอย่าหิ้วเหวี่ยงไปมาสิ @_@! ตอนนี้โหมดโฟกัสนะ รีบวางลงแล้วกลับไปทำงานเลย!',
        '💢 เวียนหัวแล้ว~ ถ้าเล่นกับโมโมะเหมือนพวงกุญแจแบบนี้ เดี๋ยวรอบ Pomodoro ก็ล่มหรอก!',
        '💢 ปล่อยนะ @_@ จะตาลายสลบแล้ว คู่หูรีบลุยอีกไม่กี่นาทีสุดท้ายให้จบเลย!',
      ],
      studyIdle: [
        '🍓 เห็นคู่หูตั้งใจขนาดนี้ โมโมะก็นั่งเรียบร้อยส่งพลังความหวานรสสตรอว์เบอร์รีไปให้เต็มเปี่ยมเลย✨',
        '✨ นาฬิกาทรายใกล้หมดแล้ว~ รักษาจังหวะดีๆ แบบนี้ไว้นะ โมโมะเตรียมท่าดีใจรอแล้ว!',
        '🍡 ส่งเสียงครืดคราดเชียร์เบาๆ… คู่หูเก่งมากๆ เลย อีกนิดเดียวก็จะพิชิตรอบนี้ได้แล้ว!',
      ],
      studyComplete: [
        '🎉 เย้——!! *ชูสองมือสูงตะโกนดีใจ!!* คู่หูสุดยอดมาก รีบมาลูบหัวโมโมะแล้วกินสตรอว์เบอร์รีพักกันเถอะ🍓✨',
        '🎉 ยินดีด้วยที่ผ่าน Pomodoro!! ขอประกาศเปิดเวลาลูบหูแมวและทานขนมอย่างเป็นทางการเมี้ยว💕',
      ],
    },
  },
  id: {
    name: 'Momo Sakuraba',
    sourceWork: 'Maskot Resmi ChibiMate',
    personalityTag: 'Gadis kucing rakus dari toko kue stroberi, suka mengedipkan mata manja minta camilan & menunjuk cemberut saat digoda',
    customPersonality: 'Gadis kucing rakus dari toko kue stroberi, suka mengedipkan mata manja minta camilan & menunjuk cemberut saat digoda',
    defaultUserTitle: 'Teman',
    appearanceFeaturesZh:
      'Rambut panjang ikal mengembang merah muda sakura, telinga kucing pink dengan bulu putih, mata merah rubi, gaun celemek renda pink-putih dengan pita',
    voicePack: {
      idle: [
        'Meong~ Lihat, Teman! Kedipan mata Momo super imut kan? ;3 Ada hadiah daifuku stroberi nggak?',
        '(*Telinga kucing pink berkedut*) Sniff sniff… bau ikan kering dan kue sus stroberi nih! Bagi satu gigitan dong 🍓',
        'Lihat gaun renda pink-putih baruku lengkap sama pita di dada~ Teman suka nggak? ✨',
        'Hehe, selama ada Teman di layar, toko kue stroberi ini rasanya ramai kayak pesta setiap hari 💕',
        'Hei~ Jangan lupa meregangkan badan dan minum susu manis saat istirahat ya! Momo jagain lemari kuemu!',
        'Ngelihatin aku lama banget… terpikat sama telinga kucing pink sakuraku ya? Oke, boleh lihat tiga detik lagi :3',
      ],
      drag: [
        'Myaaah @_@! Teman lepasin~ kucing juga bakal pusing tujuh keliling kalau diangkat setinggi ini!!',
        'Waaah jangan diayun @_@ Pita stroberi sama rambut ikalku nanti kusut semua 💦',
        'Tolong meong~ melayang nggak napak tanah itu seram! Sekali goyang lagi Momo bakal pingsan muter-muter!',
        'Hei~ siapa yang izinin bawa aku muter-muter di udara?! Awas nanti Momo pusing terus nabrak kamu @_@',
      ],
      drop: [
        'Meong… muter semua @_@ Di depan mata penuh stroberi terbang sama bintang kecil menari…',
        'Aduh~ kok ngejatuhin kucing kayak gitu sih @_@ Kepalaku muter banget—harus dielus dulu baru bisa bangun!',
        'Bruk! Rok rendaku hampir kotor kena debu… cepat bersihin dan puk-puk Momo ✨',
        'Kepalaku berdengung @_@ Biar kucing punya sembilan nyawa tetap sakit tahu—bayar pakai kue manis sekarang!',
      ],
      poke: [
        'Hei—! Momo tunjuk kamu lho! Berhenti mencolek pipiku atau kucatat di buku dendam! 💢',
        '*Pipi menggembung* 💢 Kenapa nyolek terus sih?! Pipi Momo bukan mochi stroberi gratisan tahu!',
        'Peringatan terakhir! *Menunjuk jari* Colek sekali lagi, jatah ikan kering besok jadi milik Momo semua! 💢',
        'Hmph! Kalau bikin aku kesal, hari ini nggak ada kedipan imut lagi ya—cepat minta maaf ke Momo! 💢',
      ],
      pet: [
        'Wah~ Senang banget 💕 (*Merentangkan kedua tangan*) Teknik mengelus telinga kucingmu nilai 100 sempurna meong!!',
        'Purr purr~ nyaman sekali ✨ Momo senang banget sampai mau angkat kedua tangan bersorak muter 💕',
        'Hehe~ Setiap dielus Teman, aku merasa jadi putri kecil paling bahagia sedunia 🍓 Tambah sedikit lagi dong!',
        'Paling sayang Teman!! Kalau manjain Momo terus, kue hari ini boleh deh kubagi setengah buatmu ✨',
      ],
      study: [
        '📖 Janji fokus toko kue disahkan! Selesaikan ronde ini ya, nanti Momo bersorak angkat dua tangan 🍓',
        '✨ Pomodoro jalan~ Singkirkan gangguan dulu, telinga kucingku siap menjaga fokusmu!',
        '🍡 Duduk manis menemanimu berjuang~ Semangat, Teman, nanti kita rayakan bareng!',
      ],
      studyTap: [
        '💢 Hei—Momo tunjuk kamu lho! Pomodoro masih berjalan, jangan curi-curi colek aku buat malas-malasan!',
        '💢 *Cemberut* Elus telinganya nanti tunggu bel bunyi ya! Tarik tanganmu dan fokus dulu, Teman!',
        '💢 Ketahuan! Mau nyuri kue sambil bolos ya? Pegang penamu baik-baik, Momo mengawasi nih!',
      ],
      studyDrag: [
        '🌀 Myaaah jangan angkat dan goyangkan aku @_@! Ini mode fokus—turunkan aku dan balik belajar!',
        '💢 Pusing ah~ Kalau terus mengayun Momo kayak gantungan kunci, ronde Pomodoro ini bisa gagal!',
        '💢 Lepasin @_@ Aku hampir pingsan muter-muter, ayo selesaikan beberapa menit terakhir ini, Teman!',
      ],
      studyIdle: [
        '🍓 Melihatmu serius begini bikin Momo kirim energi manis stroberi dari pojok meja ✨',
        '✨ Sebentar lagi beres~ Pertahankan ritme keren ini, aku sudah siap gaya bersorak nih!',
        '🍡 Mendengkur pelan menyemangati… kamu hebat banget Teman, sebentar lagi menang!',
      ],
      studyComplete: [
        '🎉 Yeay—!! *Angkat kedua tangan bersorak!!* Keren banget Teman! Sini elus kepala Momo dan makan stroberi 🍓✨',
        '🎉 Selamat menaklukkan Pomodoro!! Dengan ini waktu resmi mengelus telinga kucing dan makan kue dibuka 💕',
      ],
    },
  },
};

export function getLocalizedMomoProfile(lang: LanguageCode): LocalizedLunaProfile {
  return MOMO_PROFILES[lang] || MOMO_PROFILES['en'];
}

export function getLocalizedFallbackVoicePack(
  lang: LanguageCode,
  charName: string,
  userTitle: string
): VoicePack {
  const mio = getLocalizedMioProfile(lang);
  const title = userTitle?.trim() || mio.defaultUserTitle;
  const replaceStarterAndTitle = (lines: string[]) =>
    lines.map((line) =>
      line
        .replace(/櫻羽桃桃|桜羽モモ|사쿠라바 모모|โมโมะ|桃桃|モモ|모모|Momo|水月澪|澪|ミオ|미오|มิโอะ|Mio|星野露娜|露娜|ルナ|루나|ลูน่า|Luna/g, charName || mio.name)
        .replace(new RegExp(mio.defaultUserTitle, 'g'), title)
    );
  return {
    idle: replaceStarterAndTitle(mio.voicePack.idle),
    drag: replaceStarterAndTitle(mio.voicePack.drag),
    drop: replaceStarterAndTitle(mio.voicePack.drop),
    poke: replaceStarterAndTitle(mio.voicePack.poke),
    pet: replaceStarterAndTitle(mio.voicePack.pet),
    study: replaceStarterAndTitle(mio.voicePack.study || []),
    studyTap: replaceStarterAndTitle(mio.voicePack.studyTap || []),
    studyDrag: replaceStarterAndTitle(mio.voicePack.studyDrag || []),
    studyIdle: replaceStarterAndTitle(mio.voicePack.studyIdle || []),
    studyComplete: replaceStarterAndTitle(mio.voicePack.studyComplete || []),
  };
}
