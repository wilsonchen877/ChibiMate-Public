import React from 'react';
import { useI18n } from '../i18n';

export type MascotTheaterStage =
  | 'apology_static' // 彈窗上方：淚汪汪雙手合十鞠躬道歉
  | 'bow_60_40' // 倒數 60s ~ 40s：90度鞠躬流淚道歉
  | 'tea_39_20' // 倒數 39s ~ 20s：端茶遞小魚乾點心陪等
  | 'cheer_19_1' // 倒數 19s ~ 1s：雙手揮舞螢光棒開心跳躍打氣
  | 'complete_0'; // 倒數 0s：冒出大愛心歡呼完成

interface ChibiArtistMascotSvgProps {
  stage: MascotTheaterStage;
  size?: number;
}

/**
 * 🙇‍♀️ 專屬日系二次元 Q 版插畫風格「小繪師看板娘」動態 SVG 組件
 * 特徵：小繪師貝雷帽、軟萌垂耳獸耳、晶瑩閃爍大淚珠、雙手合十鞠躬發抖、頭頂飛走「💸 API 帳單」
 * 並支援 60 秒倒數四階段動作切換（鞠躬流淚 -> 端茶遞小魚乾 -> 揮螢光棒應援 -> 大愛心歡呼）
 */
export const ChibiArtistMascotSvg: React.FC<ChibiArtistMascotSvgProps> = ({
  stage,
  size = 136,
}) => {
  const isCryingBow = stage === 'apology_static' || stage === 'bow_60_40';
  const isDeepBow = stage === 'bow_60_40';
  const isServingTea = stage === 'tea_39_20';
  const isCheering = stage === 'cheer_19_1';
  const isComplete = stage === 'complete_0';

  return (
    <div
      className="relative inline-flex items-center justify-center select-none shrink-0"
      style={{ width: size, height: size }}
    >
      <style>{`
        @keyframes mascotBowLoop {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(5px) rotate(-8deg); }
        }
        @keyframes mascotDeepBowLoop {
          0%, 100% { transform: translateY(0px) rotate(-4deg); }
          50% { transform: translateY(10px) rotate(-22deg); }
        }
        @keyframes mascotTremble {
          0%, 100% { transform: translateX(0px); }
          25% { transform: translateX(-1.4px); }
          75% { transform: translateX(1.4px); }
        }
        @keyframes mascotJumpCheer {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-9px) scale(1.04); }
        }
        @keyframes tearShimmer {
          0%, 100% { opacity: 0.85; transform: scale(0.95) translateY(0px); }
          50% { opacity: 1; transform: scale(1.12) translateY(2px); }
        }
        @keyframes billFlyAway {
          0% { transform: translate(0px, 4px) rotate(-6deg) scale(0.92); opacity: 0.25; }
          30% { opacity: 1; }
          100% { transform: translate(16px, -18px) rotate(14deg) scale(1.05); opacity: 0; }
        }
        @keyframes glowstickWaveLeft {
          0%, 100% { transform: rotate(-28deg); }
          50% { transform: rotate(22deg); }
        }
        @keyframes glowstickWaveRight {
          0%, 100% { transform: rotate(28deg); }
          50% { transform: rotate(-22deg); }
        }
        @keyframes heartFloatPop {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-6px) scale(1.16); }
        }
      `}</style>

      {/* 頭頂飛走的「💸 API 帳單」小標籤（道歉與鞠躬階段顯示） */}
      {isCryingBow && (
        <div
          className="absolute -top-2 right-0 z-20 px-2 py-0.5 rounded-full bg-rose-950/90 border border-rose-300/60 text-[10px] font-black text-rose-200 shadow-md pointer-events-none whitespace-nowrap"
          style={{ animation: 'billFlyAway 2.4s ease-in-out infinite' }}
        >
          💸 API 帳單
        </div>
      )}

      {/* 端茶階段的浮動調色盤裝飾 */}
      {isServingTea && (
        <div
          className="absolute -top-1 right-1 z-20 px-2 py-0.5 rounded-full bg-amber-950/90 border border-amber-300/60 text-[10px] font-black text-amber-200 shadow-md pointer-events-none"
          style={{ animation: 'heartFloatPop 2s ease-in-out infinite' }}
        >
          🎨 努力去背中✨
        </div>
      )}

      {/* 應援階段與完成階段的愛心特效 */}
      {(isCheering || isComplete) && (
        <div
          className="absolute -top-2 right-1 z-20 text-base pointer-events-none"
          style={{ animation: 'heartFloatPop 1.2s ease-in-out infinite' }}
        >
          {isComplete ? '💖🎉' : '荧光應援✨'}
        </div>
      )}

      <svg
        viewBox="0 0 220 220"
        className="w-full h-full overflow-visible drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
      >
        {/* 地面柔和陰影 */}
        <ellipse
          cx="110"
          cy="202"
          rx="52"
          ry="10"
          fill="rgba(15, 23, 42, 0.45)"
        />

        {/* 角色整體動畫群組 */}
        <g
          style={{
            transformOrigin: '110px 185px',
            animation: isDeepBow
              ? 'mascotDeepBowLoop 1.5s ease-in-out infinite'
              : isCryingBow
              ? 'mascotBowLoop 1.8s ease-in-out infinite'
              : isCheering || isComplete
              ? 'mascotJumpCheer 0.75s ease-in-out infinite'
              : 'mascotBowLoop 2.8s ease-in-out infinite',
          }}
        >
          <g
            style={{
              animation: isCryingBow
                ? 'mascotTremble 0.28s ease-in-out infinite'
                : 'none',
            }}
          >
            {/* 後髮（櫻花粉漸層雙馬尾/短捲髮） */}
            <ellipse cx="110" cy="112" rx="54" ry="52" fill="#FDA4AF" />
            <circle cx="62" cy="128" r="18" fill="#FB7185" />
            <circle cx="158" cy="128" r="18" fill="#FB7185" />

            {/* 繪師小斗篷與連身裙 */}
            <path
              d="M74 142 L146 142 L160 196 L60 196 Z"
              fill="#FFF1F2"
              stroke="#FECDD3"
              strokeWidth="2.5"
            />
            <path d="M78 142 L142 142 L148 168 L72 168 Z" fill="#FB7185" />
            {/* 胸前蝴蝶結 */}
            <polygon points="110,152 96,144 96,160" fill="#F43F5E" />
            <polygon points="110,152 124,144 124,160" fill="#F43F5E" />
            <circle cx="110" cy="152" r="5" fill="#FBBF24" />

            {/* 獸耳：道歉時無力垂下，開心時豎起 */}
            {isCryingBow ? (
              <>
                {/* 左垂耳 */}
                <path
                  d="M68 78 Q34 86 28 114 Q48 118 72 96 Z"
                  fill="#FFE4E6"
                  stroke="#FB7185"
                  strokeWidth="3"
                />
                <path
                  d="M64 84 Q42 90 36 108 Q50 110 66 94 Z"
                  fill="#FDA4AF"
                />
                {/* 右垂耳 */}
                <path
                  d="M152 78 Q186 86 192 114 Q172 118 148 96 Z"
                  fill="#FFE4E6"
                  stroke="#FB7185"
                  strokeWidth="3"
                />
                <path
                  d="M156 84 Q178 90 184 108 Q170 110 154 94 Z"
                  fill="#FDA4AF"
                />
              </>
            ) : (
              <>
                {/* 精神豎起的獸耳 */}
                <path
                  d="M66 78 L46 38 L88 64 Z"
                  fill="#FFE4E6"
                  stroke="#FB7185"
                  strokeWidth="3"
                />
                <path d="M66 74 L52 46 L82 64 Z" fill="#FDA4AF" />
                <path
                  d="M154 78 L174 38 L132 64 Z"
                  fill="#FFE4E6"
                  stroke="#FB7185"
                  strokeWidth="3"
                />
                <path d="M154 74 L168 46 L138 64 Z" fill="#FDA4AF" />
              </>
            )}

            {/* Q 版大頭臉龐 */}
            <ellipse
              cx="110"
              cy="108"
              rx="48"
              ry="43"
              fill="#FFF5EE"
              stroke="#FDBA74"
              strokeWidth="2"
            />

            {/* 前額劉海 */}
            <path
              d="M62 102 Q66 64 110 64 Q154 64 158 102 Q144 82 132 98 Q118 76 110 96 Q100 76 88 98 Q74 82 62 102 Z"
              fill="#FDA4AF"
            />

            {/* 小繪師貝雷帽 (Artist Beret) */}
            <g transform="translate(0, -3)">
              <ellipse
                cx="112"
                cy="58"
                rx="48"
                ry="20"
                transform="rotate(-8 112 58)"
                fill="#E11D48"
                stroke="#9F1239"
                strokeWidth="2.5"
              />
              {/* 貝雷帽頂部小啾啾 */}
              <path
                d="M106 38 Q112 28 118 39"
                stroke="#9F1239"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              {/* 貝雷帽上的金色星星畫家徽章 */}
              <circle cx="84" cy="58" r="6.5" fill="#FBBF24" />
              <circle cx="84" cy="58" r="3" fill="#FEF08A" />
            </g>

            {/* 臉頰紅暈 */}
            <ellipse
              cx="79"
              cy="121"
              rx="10"
              ry="5.5"
              fill="rgba(244, 63, 94, 0.42)"
            />
            <ellipse
              cx="141"
              cy="121"
              rx="10"
              ry="5.5"
              fill="rgba(244, 63, 94, 0.42)"
            />

            {/* 表情分流：淚汪汪道歉 vs 溫柔端茶 vs 活力應援/大愛心 */}
            {isCryingBow ? (
              <>
                {/* 委屈八字眉 */}
                <path
                  d="M74 96 Q84 91 92 86"
                  stroke="#881337"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M146 96 Q136 91 128 86"
                  stroke="#881337"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* 緊閉/淚汪汪 > < 水汪汪大眼 */}
                <ellipse cx="86" cy="109" rx="10" ry="11" fill="#4C1D95" />
                <ellipse cx="134" cy="109" rx="10" ry="11" fill="#4C1D95" />
                <circle cx="83" cy="105" r="4" fill="#FFFFFF" />
                <circle cx="131" cy="105" r="4" fill="#FFFFFF" />
                <circle cx="89" cy="112" r="2.2" fill="#FFFFFF" />
                <circle cx="137" cy="112" r="2.2" fill="#FFFFFF" />

                {/* 眼角兩顆晶瑩閃爍大淚珠 */}
                <g style={{ animation: 'tearShimmer 1.1s ease-in-out infinite' }}>
                  <path
                    d="M73 113 Q65 123 71 130 Q77 134 80 124 Z"
                    fill="#38BDF8"
                    stroke="#E0F2FE"
                    strokeWidth="1.5"
                  />
                  <circle cx="72" cy="124" r="2" fill="#FFFFFF" />

                  <path
                    d="M147 113 Q155 123 149 130 Q143 134 140 124 Z"
                    fill="#38BDF8"
                    stroke="#E0F2FE"
                    strokeWidth="1.5"
                  />
                  <circle cx="148" cy="124" r="2" fill="#FFFFFF" />
                </g>

                {/* 委屈波浪小嘴 ( >﹏<。) */}
                <path
                  d="M99 128 Q104 123 110 128 Q116 133 121 128"
                  stroke="#881337"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* 汗珠飛濺 💦 */}
                <path
                  d="M168 86 Q176 92 171 98 Q166 96 168 86 Z"
                  fill="#7DD3FC"
                />
                <path
                  d="M48 92 Q40 98 45 104 Q50 102 48 92 Z"
                  fill="#7DD3FC"
                />

                {/* 雙手合十 (🙏) 在胸前不停道歉 */}
                <g transform="translate(0, 2)">
                  <path
                    d="M95 166 Q102 140 109 136 L109 168 Z"
                    fill="#FFF5EE"
                    stroke="#FDBA74"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M125 166 Q118 140 111 136 L111 168 Z"
                    fill="#FFF5EE"
                    stroke="#FDBA74"
                    strokeWidth="2.2"
                  />
                  {/* 合十祈禱發光線 */}
                  <line
                    x1="110"
                    y1="126"
                    x2="110"
                    y2="132"
                    stroke="#FBBF24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="98"
                    y1="131"
                    x2="103"
                    y2="135"
                    stroke="#FBBF24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="122"
                    y1="131"
                    x2="117"
                    y2="135"
                    stroke="#FBBF24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </g>
              </>
            ) : isServingTea ? (
              <>
                {/* 溫柔彎彎笑眼 */}
                <path
                  d="M76 108 Q86 98 96 108"
                  stroke="#4C1D95"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M124 108 Q134 98 144 108"
                  stroke="#4C1D95"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* 溫柔微笑 */}
                <path
                  d="M101 124 Q110 133 119 124"
                  stroke="#9F1239"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* 雙手端著木製茶盤（熱茶 🍵 ＋ 小魚乾 🐟） */}
                <g transform="translate(0, 6)">
                  <rect
                    x="68"
                    y="162"
                    width="84"
                    height="10"
                    rx="5"
                    fill="#92400E"
                    stroke="#FEF3C7"
                    strokeWidth="1.5"
                  />
                  {/* 熱茶杯 */}
                  <path
                    d="M82 144 L102 144 L99 162 L85 162 Z"
                    fill="#34D399"
                    stroke="#065F46"
                    strokeWidth="1.8"
                  />
                  {/* 熱茶煙霧 */}
                  <path
                    d="M89 140 Q86 134 91 129"
                    stroke="#E2E8F0"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M96 141 Q99 135 95 130"
                    stroke="#E2E8F0"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* 小魚乾盤 */}
                  <ellipse cx="126" cy="154" rx="16" ry="7" fill="#38BDF8" />
                  <polygon points="138,154 146,149 146,159" fill="#38BDF8" />
                  <circle cx="120" cy="153" r="2" fill="#0F172A" />
                </g>
              </>
            ) : (
              <>
                {/* 閃亮元氣笑眼與開心張嘴 */}
                <path
                  d="M76 108 Q86 96 96 108"
                  stroke="#4C1D95"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M124 108 Q134 96 144 108"
                  stroke="#4C1D95"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M100 122 Q110 138 120 122 Z"
                  fill="#FB7185"
                  stroke="#881337"
                  strokeWidth="2.2"
                />

                {/* 雙手高舉揮舞發光應援螢光棒 */}
                <g
                  style={{
                    transformOrigin: '64px 156px',
                    animation: 'glowstickWaveLeft 0.55s ease-in-out infinite',
                  }}
                >
                  <rect
                    x="44"
                    y="112"
                    width="10"
                    height="38"
                    rx="5"
                    fill="#F472B6"
                    stroke="#FDF2F8"
                    strokeWidth="2"
                  />
                  <rect
                    x="46"
                    y="146"
                    width="6"
                    height="12"
                    rx="2"
                    fill="#334155"
                  />
                </g>
                <g
                  style={{
                    transformOrigin: '156px 156px',
                    animation: 'glowstickWaveRight 0.55s ease-in-out infinite',
                  }}
                >
                  <rect
                    x="166"
                    y="112"
                    width="10"
                    height="38"
                    rx="5"
                    fill="#38BDF8"
                    stroke="#F0F9FF"
                    strokeWidth="2"
                  />
                  <rect
                    x="168"
                    y="146"
                    width="6"
                    height="12"
                    rx="2"
                    fill="#334155"
                  />
                </g>

                {/* 完成瞬間的大愛心徽章 */}
                {isComplete && (
                  <path
                    d="M110 176 C110 176 90 162 90 150 C90 142 98 138 105 144 C108 146 110 149 110 149 C110 149 112 146 115 144 C122 138 130 142 130 150 C130 162 110 176 110 176 Z"
                    fill="#F43F5E"
                    stroke="#FFE4E6"
                    strokeWidth="2"
                  />
                )}
              </>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};

/**
 * 二、在【召喚券不足 / 選擇看 2 部贊助廣告】彈窗中顯示的誠懇道歉對話框
 */
export const MascotApologyDialogBox: React.FC<{
  compact?: boolean;
}> = ({ compact = false }) => {
  const { tr } = useI18n();
  return (
    <div className="relative p-3 rounded-2xl bg-white/[0.045] border border-white/[0.09] text-left overflow-hidden">
      <div className="flex items-center gap-3">
        <ChibiArtistMascotSvg
          stage="apology_static"
          size={compact ? 62 : 70}
        />

        <div className="flex-1 min-w-0 space-y-1">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/25 text-[10px] font-bold text-rose-200">
            <span>{tr('🙇‍♀️ 看板娘小提醒')}</span>
          </div>
          <p className="text-[11px] font-medium text-slate-300 leading-relaxed m-0">
            {tr(
              'AI 生圖成本較高，看 2 部短廣告即可免費召喚，謝謝你的支持 💖'
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * 三、升級【🎬 60 秒贊助廣告倒數畫面】為「看板娘陪看感恩小劇場」
 * 根據剩餘秒數動態切換 4 階段動作與感謝台詞
 */
export const Mascot60sCountdownTheater: React.FC<{
  remainingSeconds: number;
  totalSeconds: number;
}> = ({ remainingSeconds, totalSeconds }) => {
  // 若總秒數為 30s 或 5s，按比例映射或直接依秒數門檻判定，60s 時嚴格對應 60~40 / 39~20 / 19~1 / 0
  const scaledSec =
    totalSeconds === 60
      ? remainingSeconds
      : remainingSeconds <= 0
      ? 0
      : Math.ceil((remainingSeconds / Math.max(1, totalSeconds)) * 60);

  let stage: MascotTheaterStage = 'bow_60_40';
  let stageBadge = '🙇‍♀️ 階段 1/3 · 90度鞠躬流淚致歉中';
  let lineText =
    '「嗚嗚抱歉要佔用你 60 秒時間…每一秒都在幫角色注入靈魂（還有拯救開發者的錢包）😭🙏」';

  if (remainingSeconds <= 0) {
    stage = 'complete_0';
    stageBadge = '🎉 60 秒發電達成！看板娘滿心歡呼';
    lineText =
      '「🎉 60 秒達成！非常感謝你的發電支持，快去召喚你的專屬桌寵吧！！」';
  } else if (scaledSec >= 40) {
    stage = 'bow_60_40';
    stageBadge = '🙇‍♀️ 倒數 60s~40s · 淚眼鞠躬道歉中';
    lineText =
      '「嗚嗚抱歉要佔用你 60 秒時間…每一秒都在幫角色注入靈魂（還有拯救開發者的錢包）😭🙏」';
  } else if (scaledSec >= 20) {
    stage = 'tea_39_20';
    stageBadge = '🍵 倒數 39s~20s · 端茶遞小魚乾陪等中';
    lineText =
      '「已經過一半了！請喝口茶休息一下，畫師正在後台拼命幫你的角色去背畫動作中喔 🎨✨」';
  } else {
    stage = 'cheer_19_1';
    stageBadge = '🎉 倒數 19s~1s · 雙手揮螢光棒賣力打氣';
    lineText =
      '「最後倒數啦！！馬上就要把熱騰騰的本命角色送到你桌上了，太感謝你沒有關掉我！！🎉💖」';
  }

  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ((totalSeconds - remainingSeconds) / Math.max(1, totalSeconds)) * 100
      )
    )
  );

  return (
    <div className="p-3.5 rounded-2xl bg-gradient-to-b from-indigo-950/95 via-purple-950/90 to-slate-950/95 border-2 border-pink-400/50 shadow-[0_0_30px_rgba(236,72,153,0.22)] space-y-2.5 text-center">
      {/* 頂部小劇場標題與倒數計時膠囊 */}
      <div className="flex items-center justify-between gap-2">
        <span className="px-2.5 py-0.5 rounded-full bg-pink-500/25 border border-pink-300/45 text-[10px] font-black text-pink-200 truncate">
          {stageBadge}
        </span>
        <span
          className={`px-3 py-1 rounded-full font-mono text-xs font-black shrink-0 border ${
            remainingSeconds <= 0
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
              : 'bg-black/65 border-amber-400/50 text-amber-300'
          }`}
        >
          {remainingSeconds > 0 ? `⏳ 剩餘 ${remainingSeconds}s` : '✓ 60s 完成！'}
        </span>
      </div>

      {/* 中央 Q 版看板娘動態舞台 */}
      <div className="py-1 flex flex-col items-center justify-center">
        <ChibiArtistMascotSvg stage={stage} size={118} />
      </div>

      {/* 看板娘動態台詞氣泡 */}
      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-amber-300/40 text-xs font-extrabold text-amber-100 leading-relaxed shadow-inner">
        {lineText}
      </div>

      {/* 進度條與三階段節點指示 */}
      <div className="space-y-1">
        <div className="w-full h-2 rounded-full bg-black/60 overflow-hidden p-0.5 border border-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 px-0.5">
          <span className={scaledSec >= 40 && remainingSeconds > 0 ? 'text-pink-300' : ''}>
            60s 🙇‍♀️鞠躬致歉
          </span>
          <span
            className={
              scaledSec < 40 && scaledSec >= 20 && remainingSeconds > 0
                ? 'text-amber-300'
                : ''
            }
          >
            39s 🍵奉茶陪等
          </span>
          <span
            className={
              scaledSec < 20 && remainingSeconds > 0 ? 'text-sky-300' : ''
            }
          >
            19s 🎉揮棒應援
          </span>
          <span className={remainingSeconds <= 0 ? 'text-emerald-300' : ''}>
            0s 💖召喚解鎖
          </span>
        </div>
      </div>
    </div>
  );
};
