import React, { useEffect, useState } from 'react';
import { WallpaperConfig } from '../types/chibi';

export const DEFAULT_WALLPAPERS: WallpaperConfig[] = [
  {
    id: 'preset-dreamy-room',
    name: '深紫星空房間',
    type: 'preset',
    sceneKey: 'dreamy_room',
  },
  {
    id: 'preset-sakura-sky',
    name: '粉櫻午後茶屋',
    type: 'preset',
    sceneKey: 'sakura_sky',
  },
  {
    id: 'preset-neon-lofi',
    name: '賽博微醺電競房',
    type: 'preset',
    sceneKey: 'neon_lofi',
  },
];

export type WindowDayPhase = 'day' | 'dusk' | 'night';

/**
 * 根據手機真實本地時間判定窗外光影時段：
 * - 早晨～午後 (06:00 - 16:29): 'day'（晴朗柔和藍天、溫暖陽光微粒與白雲）
 * - 傍晚黃昏 (16:30 - 18:59): 'dusk'（浪漫橘粉夕陽漸層晚霞）
 * - 夜晚星空 (19:00 - 05:59): 'night'（經典深紫夜空、彎月與閃爍星光）
 */
export function getCurrentWindowDayPhase(d: Date = new Date()): WindowDayPhase {
  const totalMinutes = d.getHours() * 60 + d.getMinutes();
  if (totalMinutes >= 360 && totalMinutes <= 989) {
    return 'day';
  }
  if (totalMinutes >= 990 && totalMinutes <= 1139) {
    return 'dusk';
  }
  return 'night';
}

const STARS = [
  { top: '12%', left: '15%', size: 4, cls: 'star-twinkle-1' },
  { top: '16%', left: '78%', size: 5, cls: 'star-twinkle-2' },
  { top: '22%', left: '32%', size: 3, cls: 'star-twinkle-3' },
  { top: '28%', left: '68%', size: 4, cls: 'star-twinkle-1' },
  { top: '35%', left: '18%', size: 5, cls: 'star-twinkle-2' },
  { top: '19%', left: '52%', size: 3, cls: 'star-twinkle-1' },
  { top: '42%', left: '84%', size: 4, cls: 'star-twinkle-3' },
  { top: '48%', left: '12%', size: 3, cls: 'star-twinkle-2' },
  { top: '38%', left: '44%', size: 4, cls: 'star-twinkle-3' },
  { top: '55%', left: '74%', size: 3, cls: 'star-twinkle-1' },
];

const SUN_MOTES = [
  { top: '30%', left: '36%', size: 5, delay: '0s' },
  { top: '38%', left: '54%', size: 4, delay: '0.7s' },
  { top: '46%', left: '42%', size: 6, delay: '1.4s' },
  { top: '54%', left: '58%', size: 4, delay: '2.1s' },
  { top: '62%', left: '46%', size: 5, delay: '0.4s' },
  { top: '68%', left: '62%', size: 3.5, delay: '1.8s' },
];

interface WallpaperBackgroundProps {
  wallpaper: WallpaperConfig;
}

export const WallpaperBackground: React.FC<WallpaperBackgroundProps> = ({
  wallpaper,
}) => {
  const [dayPhase, setDayPhase] = useState<WindowDayPhase>(() =>
    getCurrentWindowDayPhase()
  );

  useEffect(() => {
    const syncPhase = () => {
      setDayPhase(getCurrentWindowDayPhase());
    };
    syncPhase();
    const timer = window.setInterval(syncPhase, 30000);
    document.addEventListener('visibilitychange', syncPhase);
    window.addEventListener('chibimate-native-resume', syncPhase);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', syncPhase);
      window.removeEventListener('chibimate-native-resume', syncPhase);
    };
  }, []);

  // Custom uploaded wallpaper image
  if (wallpaper.type === 'custom' && wallpaper.dataUrl) {
    return (
      <div className="absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none">
        <img
          src={wallpaper.dataUrl}
          alt={wallpaper.name}
          className="w-full h-full object-cover"
          draggable={false}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-32"
          style={{
            background:
              'linear-gradient(to top, rgba(9, 13, 22, 0.72), transparent)',
          }}
        />
      </div>
    );
  }

  // Preset 2: Sakura Afternoon
  if (wallpaper.sceneKey === 'sakura_sky') {
    return (
      <div
        className="absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #fbcfe8 0%, #ffe4e6 58%, #fef3c7 100%)',
        }}
      >
        <div
          className="absolute top-20 right-10 w-28 h-28 rounded-full"
          style={{
            background:
              'radial-gradient(circle, #fffbeb 0%, rgba(253,230,138,0) 70%)',
          }}
        />
        {STARS.map((s, idx) => (
          <div
            key={idx}
            className={`absolute rounded-full bg-pink-400/70 ${s.cls}`}
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size + 3}px`,
              height: `${s.size}px`,
              transform: 'rotate(35deg)',
            }}
          />
        ))}
        {/* Cozy Wooden Terrace Floor */}
        <div
          className="absolute inset-x-0 bottom-0 h-28 border-t-4 border-amber-300/70"
          style={{
            background: 'linear-gradient(180deg, #fde68a 0%, #f59e0b 100%)',
            opacity: 0.85,
          }}
        />
      </div>
    );
  }

  // Preset 3: Cyber Neon Lofi Room
  if (wallpaper.sceneKey === 'neon_lofi') {
    return (
      <div
        className="absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, #090d16 0%, #2e1065 55%, #4c1d95 100%)',
        }}
      >
        {STARS.map((s, idx) => (
          <div
            key={idx}
            className={`absolute rounded-full bg-cyan-300 ${s.cls}`}
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              boxShadow: '0 0 8px #22d3ee',
            }}
          />
        ))}
        {/* Synthwave Sunset Moon */}
        <div
          className="absolute top-32 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full opacity-85"
          style={{
            background: 'linear-gradient(180deg, #ec4899 0%, #f59e0b 100%)',
            boxShadow: '0 0 50px rgba(236, 72, 153, 0.5)',
          }}
        />
        {/* Neon Floor */}
        <div
          className="absolute inset-x-0 bottom-0 h-28 border-t-2 border-cyan-400/70"
          style={{
            background:
              'linear-gradient(180deg, rgba(30, 27, 75, 0.9) 0%, #090d16 100%)',
            boxShadow: '0 -6px 25px rgba(34, 211, 238, 0.3)',
          }}
        />
      </div>
    );
  }

  // Preset 1 (Default): 真實日夜光影變化窗景房間（早晨～午後藍天暖陽 / 傍晚橘粉晚霞 / 夜晚深紫星月）
  const roomWallBg =
    dayPhase === 'day'
      ? 'linear-gradient(180deg, #1d2b45 0%, #2b3f63 48%, #36496e 82%, #202a42 100%)'
      : dayPhase === 'dusk'
      ? 'linear-gradient(180deg, #27163b 0%, #4b1f44 48%, #632c48 82%, #291830 100%)'
      : 'linear-gradient(180deg, #0f0c29 0%, #241744 48%, #302b63 82%, #1f1a3a 100%)';

  const windowSkyBg =
    dayPhase === 'day'
      ? 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 56%, #e0f2fe 100%)'
      : dayPhase === 'dusk'
      ? 'linear-gradient(180deg, #4c1d95 0%, #be185d 40%, #f97316 78%, #fde047 100%)'
      : 'radial-gradient(circle at 50% 30%, rgba(99, 102, 241, 0.28), rgba(15, 23, 42, 0.78))';

  const windowGlowShadow =
    dayPhase === 'day'
      ? '0 0 55px rgba(125, 211, 252, 0.38), inset 0 0 24px rgba(254, 243, 199, 0.35)'
      : dayPhase === 'dusk'
      ? '0 0 55px rgba(251, 146, 60, 0.42), inset 0 0 22px rgba(253, 164, 175, 0.32)'
      : '0 0 45px rgba(129, 140, 248, 0.25)';

  return (
    <div
      className="absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none transition-colors duration-1000"
      style={{
        background: roomWallBg,
      }}
    >
      {/* 夜晚（或黃昏微光）室內外星點 */}
      {dayPhase !== 'day' &&
        STARS.map((s, idx) => (
          <div
            key={idx}
            className={`absolute rounded-full bg-amber-100 ${s.cls}`}
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              opacity: dayPhase === 'dusk' ? 0.38 : 1,
              boxShadow: '0 0 8px #fde68a',
            }}
          />
        ))}

      {/* 白天／黃昏從窗戶灑落房間的柔和光束與溫暖陽光微粒 */}
      {dayPhase !== 'night' && (
        <>
          <div
            className="absolute top-28 left-1/2 -translate-x-1/2 w-80 h-[430px] pointer-events-none"
            style={{
              background:
                dayPhase === 'day'
                  ? 'linear-gradient(180deg, rgba(254, 249, 195, 0.20) 0%, rgba(186, 230, 253, 0.10) 55%, transparent 100%)'
                  : 'linear-gradient(180deg, rgba(251, 146, 60, 0.24) 0%, rgba(244, 114, 182, 0.12) 55%, transparent 100%)',
              clipPath: 'polygon(18% 0%, 82% 0%, 100% 100%, 0% 100%)',
              filter: 'blur(8px)',
            }}
          />
          {SUN_MOTES.map((m, idx) => (
            <div
              key={`mote-${idx}`}
              className="absolute rounded-full animate-sun-mote"
              style={{
                top: m.top,
                left: m.left,
                width: `${m.size}px`,
                height: `${m.size}px`,
                animationDelay: m.delay,
                backgroundColor: dayPhase === 'day' ? '#fef08a' : '#fdba74',
                boxShadow:
                  dayPhase === 'day'
                    ? '0 0 10px rgba(254, 240, 138, 0.85)'
                    : '0 0 10px rgba(251, 146, 60, 0.85)',
              }}
            />
          ))}
        </>
      )}

      {/* 主畫面拱形窗戶：真實日夜光影變化 */}
      <div
        className="absolute top-28 left-1/2 -translate-x-1/2 w-52 h-60 rounded-t-full border-4 border-indigo-100/30 overflow-hidden transition-all duration-1000"
        style={{
          background: windowSkyBg,
          boxShadow: windowGlowShadow,
        }}
      >
        {dayPhase === 'day' && (
          <>
            {/* 早晨～午後溫暖太陽與光暈 */}
            <div
              className="absolute top-6 right-7 w-12 h-12 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, #fffbeb 0%, #fde047 55%, rgba(253, 224, 71, 0) 100%)',
                boxShadow: '0 0 28px rgba(254, 240, 138, 0.95)',
              }}
            />
            {/* 柔和飄動白雲 1 */}
            <div className="absolute top-16 left-5 flex items-end opacity-90 animate-cloud-slow">
              <div className="w-7 h-5 rounded-full bg-white/90" />
              <div className="w-10 h-7 rounded-full bg-white -ml-3" />
              <div className="w-7 h-4 rounded-full bg-white/90 -ml-2.5" />
            </div>
            {/* 柔和飄動白雲 2 */}
            <div className="absolute bottom-12 right-4 flex items-end opacity-85 animate-cloud-slower">
              <div className="w-6 h-4 rounded-full bg-white/85" />
              <div className="w-9 h-6 rounded-full bg-white/95 -ml-2.5" />
              <div className="w-6 h-4 rounded-full bg-white/85 -ml-2" />
            </div>
          </>
        )}

        {dayPhase === 'dusk' && (
          <>
            {/* 傍晚浪漫夕陽 */}
            <div
              className="absolute bottom-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full"
              style={{
                background:
                  'linear-gradient(180deg, #fef08a 0%, #fb923c 65%, #f43f5e 100%)',
                boxShadow: '0 0 32px rgba(251, 146, 60, 0.9)',
              }}
            />
            {/* 橘粉晚霞雲朵 */}
            <div className="absolute top-14 left-4 flex items-end opacity-85 animate-cloud-slow">
              <div className="w-8 h-4 rounded-full bg-pink-200/75" />
              <div className="w-11 h-6 rounded-full bg-amber-200/80 -ml-3" />
              <div className="w-7 h-4 rounded-full bg-rose-300/75 -ml-2.5" />
            </div>
            <div className="absolute bottom-16 right-4 flex items-end opacity-80 animate-cloud-slower">
              <div className="w-7 h-3.5 rounded-full bg-orange-200/75" />
              <div className="w-9 h-5 rounded-full bg-pink-200/80 -ml-2.5" />
            </div>
          </>
        )}

        {dayPhase === 'night' && (
          <>
            {/* 經典彎月 */}
            <div
              className="absolute top-8 right-9 w-11 h-11 rounded-full bg-amber-200"
              style={{ boxShadow: '0 0 20px #fde68a' }}
            />
            <div
              className="absolute top-6 right-6 w-9 h-9 rounded-full"
              style={{ background: '#1c1d4b' }}
            />
          </>
        )}

        {/* Window Cross Bars */}
        <div className="absolute inset-y-0 left-1/2 w-1 bg-white/25 -translate-x-1/2" />
        <div className="absolute inset-x-0 top-1/2 h-1 bg-white/25 -translate-y-1/2" />
      </div>

      {/* Cozy Room Floor & Pastel Rug */}
      <div
        className="absolute inset-x-0 bottom-0 h-28 border-t-2 border-indigo-200/20 transition-colors duration-1000"
        style={{
          background:
            dayPhase === 'day'
              ? 'linear-gradient(180deg, rgba(43, 55, 84, 0.92) 0%, rgba(23, 31, 52, 0.98) 100%)'
              : dayPhase === 'dusk'
              ? 'linear-gradient(180deg, rgba(58, 28, 56, 0.92) 0%, rgba(28, 15, 34, 0.98) 100%)'
              : 'linear-gradient(180deg, rgba(30, 22, 54, 0.92) 0%, rgba(14, 11, 28, 0.98) 100%)',
        }}
      >
        <div
          className="absolute top-5 left-1/2 -translate-x-1/2 w-64 h-9 rounded-full border border-white/10"
          style={{
            background:
              dayPhase === 'day'
                ? 'radial-gradient(ellipse at center, rgba(254, 240, 138, 0.30) 0%, rgba(125, 211, 252, 0.16) 70%, transparent 100%)'
                : dayPhase === 'dusk'
                ? 'radial-gradient(ellipse at center, rgba(251, 146, 60, 0.32) 0%, rgba(244, 114, 182, 0.18) 70%, transparent 100%)'
                : 'radial-gradient(ellipse at center, rgba(167, 139, 250, 0.28) 0%, rgba(244, 114, 182, 0.12) 70%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
};
