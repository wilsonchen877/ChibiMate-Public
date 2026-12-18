import React, { useEffect, useState } from 'react';
import { AmbientSoundMode } from '../types/chibi';
import { useI18n } from '../i18n';

export type PomodoroPresetType = '25m' | '50m' | '5m_break' | 'custom';

interface PomodoroStudyOverlayProps {
  fishCount: number;
  characterName: string;
  preset: PomodoroPresetType;
  customMinutes: number;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  isPaused: boolean;
  taskName: string;
  ambientMode: AmbientSoundMode;
  completedReward: number | null;
  showConfetti: boolean;
  onSelectPreset: (preset: PomodoroPresetType, customMin?: number) => void;
  onChangeTaskName: (val: string) => void;
  onStart: () => void;
  onTogglePause: () => void;
  onAbandon: () => void;
  onStartBreak: () => void;
  onChangeAmbient: (mode: AmbientSoundMode) => void;
  onExitStudyMode: () => void;
}

export const PomodoroStudyOverlay: React.FC<PomodoroStudyOverlayProps> = ({
  fishCount,
  characterName,
  preset,
  customMinutes,
  remainingSeconds,
  totalSeconds,
  isRunning,
  isPaused,
  taskName,
  ambientMode,
  completedReward,
  showConfetti,
  onSelectPreset,
  onChangeTaskName,
  onStart,
  onTogglePause,
  onAbandon,
  onStartBreak,
  onChangeAmbient,
  onExitStudyMode,
}) => {
  const { t, tr } = useI18n();
  const [customInput, setCustomInput] = useState<string>(String(customMinutes));

  useEffect(() => {
    setCustomInput(String(customMinutes));
  }, [customMinutes]);

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}`;

  const progressPct =
    totalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((totalSeconds - remainingSeconds) / totalSeconds) * 100)
          )
        )
      : 0;

  return (
    <>
      {/* 1. 環境氛圍視覺特效層（🌧️ 視覺雨景 + 地面水滴漣漪 + 藍紫窗光 / 🔥 溫暖營火光影 / 🎉 完成慶祝彩帶） */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {ambientMode === 'rain' && (
          <>
            {/* 清冷的藍紫色窗邊光影 */}
            <div
              className="absolute inset-0 transition-opacity duration-700"
              style={{
                background:
                  'radial-gradient(circle at 22% 18%, rgba(56, 189, 248, 0.18) 0%, rgba(99, 102, 241, 0.14) 42%, rgba(15, 23, 42, 0.35) 100%)',
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-40"
              style={{
                background:
                  'linear-gradient(to top, rgba(30, 58, 138, 0.32) 0%, rgba(56, 189, 248, 0.08) 55%, transparent 100%)',
              }}
            />

            {/* 輕量化斜落微光雨絲（移除高耗能陰影與過度密集 DOM，保持絲滑不卡頓） */}
            {Array.from({ length: 10 }).map((_, i) => {
              const left = (i * 11 + 4) % 96;
              const delay = (i * 0.19) % 1.4;
              const duration = 0.72 + (i % 3) * 0.14;
              const heightPx = 36 + (i % 3) * 14;
              return (
                <div
                  key={`rain-${i}`}
                  style={{
                    left: `${left}%`,
                    top: '-12%',
                    height: `${heightPx}px`,
                    willChange: 'transform',
                    animation: `pomodoroRain ${duration}s linear ${delay}s infinite`,
                  }}
                  className="absolute w-[1.5px] bg-gradient-to-b from-transparent via-sky-200/55 to-indigo-100/80 rounded-full"
                />
              );
            })}

            {/* 輕量化地面水滴漣漪 */}
            {Array.from({ length: 4 }).map((_, i) => {
              const left = 16 + ((i * 22) % 72);
              const bottom = 32 + (i % 2) * 18;
              const delay = (i * 0.45) % 1.8;
              const duration = 1.5 + (i % 2) * 0.4;
              const widthPx = 24 + (i % 2) * 10;
              return (
                <div
                  key={`ripple-${i}`}
                  style={{
                    left: `${left}%`,
                    bottom: `${bottom}px`,
                    width: `${widthPx}px`,
                    height: `${Math.round(widthPx * 0.36)}px`,
                    willChange: 'transform, opacity',
                    animation: `rainRippleExpand ${duration}s ease-out ${delay}s infinite`,
                  }}
                  className="absolute rounded-full border border-sky-200/60 bg-sky-300/10"
                />
              );
            })}
          </>
        )}

        {ambientMode === 'campfire' && (
          <>
            {/* 全場溫暖橘黃色火光環境照明 (Warm Firelight Ambient Glow) */}
            <div
              className="absolute inset-x-0 bottom-0 h-[62%] campfire-glow-pulse"
              style={{
                background:
                  'radial-gradient(ellipse 72% 52% at 62% 88%, rgba(255, 152, 0, 0.34) 0%, rgba(255, 87, 34, 0.18) 45%, transparent 80%)',
              }}
            />
          </>
        )}

        {showConfetti &&
          Array.from({ length: 34 }).map((_, i) => {
            const left = (i * 11) % 98;
            const delay = (i % 7) * 0.12;
            const duration = 2.0 + (i % 5) * 0.3;
            const colors = [
              '#fb7185',
              '#fbbf24',
              '#34d399',
              '#60a5fa',
              '#c084fc',
              '#f472b6',
            ];
            const color = colors[i % colors.length];
            return (
              <div
                key={`confetti-${i}`}
                style={{
                  left: `${left}%`,
                  top: '-6%',
                  backgroundColor: color,
                  animation: `pomodoroConfetti ${duration}s ease-in-out ${delay}s infinite`,
                }}
                className="absolute w-2.5 h-4 rounded-xs shadow-sm"
              />
            );
          })}
      </div>

      {/* 2. 沉浸式全螢幕頂部極簡列 + 懸浮毛玻璃計時面板 (z-25) */}
      <div
        className="relative z-20 px-4 flex flex-col gap-3 pointer-events-auto"
        style={{
          width: '100%',
          boxSizing: 'border-box',
          paddingTop: 'max(40px, calc(env(safe-area-inset-top, 28px) + 16px))',
        }}
      >
        {/* Top Row: Low-profile Status & Exit Fullscreen Button */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="ui-glass-pill px-3 py-1 rounded-full text-[11px] font-semibold text-white/90 flex items-center gap-1.5 truncate"
              data-no-i18n="true"
              translate="no"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
              <span className="truncate">
                {t('pomodoro.companionBadge', { name: characterName })}
              </span>
            </span>
            <span className="ui-glass-pill px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-200 flex items-center gap-1 shrink-0 tabular-nums">
              <span>🐟</span>
              <span>{fishCount}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onExitStudyMode}
            className="ui-glass-pill px-3 py-1 rounded-full hover:bg-white/15 active:scale-95 text-[11px] font-semibold text-slate-200 transition shrink-0"
          >
            {isRunning ? tr('↙ 回主畫面') : tr('✕ 結束')}
          </button>
        </div>

        {/* Floating Glassmorphism Timer Panel */}
        <div className="w-full rounded-[28px] bg-[#0c101d]/75 backdrop-blur-2xl border border-white/[0.12] p-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] space-y-3.5">
          {/* Duration Mode Selector Pills (開始前可快速切換時長) */}
          {!isRunning && (
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectPreset('25m')}
                className={`py-2 px-1 rounded-xl border text-[10px] font-bold transition flex flex-col items-center gap-0.5 ${
                  preset === '25m'
                    ? 'bg-rose-500/20 border-rose-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.07] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <span>25{t('pomodoro.minSuffix')}</span>
                <span className="text-[9px] text-amber-300/90 font-semibold">+5🐟</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectPreset('50m')}
                className={`py-2 px-1 rounded-xl border text-[10px] font-bold transition flex flex-col items-center gap-0.5 ${
                  preset === '50m'
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.07] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <span>50{t('pomodoro.minSuffix')}</span>
                <span className="text-[9px] text-amber-300/90 font-semibold">+10🐟</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectPreset('5m_break')}
                className={`py-2 px-1 rounded-xl border text-[10px] font-bold transition flex flex-col items-center gap-0.5 ${
                  preset === '5m_break'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.07] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <span>5{t('pomodoro.minSuffix')}</span>
                <span className="text-[9px] text-emerald-300/90 font-semibold">
                  {tr('休息')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const parsed = Math.max(
                    1,
                    Math.min(180, parseInt(customInput, 10) || 15)
                  );
                  onSelectPreset('custom', parsed);
                }}
                className={`py-2 px-1 rounded-xl border text-[10px] font-bold transition flex flex-col items-center gap-0.5 ${
                  preset === 'custom'
                    ? 'bg-amber-500/20 border-amber-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.07] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <span>{tr('自訂')}</span>
                <span className="text-[9px] text-slate-300 font-semibold">
                  {customMinutes}{t('pomodoro.minSuffix')}
                </span>
              </button>
            </div>
          )}

          {/* Custom Minutes Input Row when 'custom' is active and not running */}
          {!isRunning && preset === 'custom' && (
            <div className="flex items-center justify-center gap-2 bg-white/[0.04] rounded-xl px-3 py-1.5 border border-white/[0.08]">
              <span className="text-[11px] text-slate-300 font-medium">
                {tr('時長 (1~180)')}
              </span>
              <input
                type="number"
                min={1}
                max={180}
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  const val = Math.max(
                    1,
                    Math.min(180, parseInt(e.target.value, 10) || 1)
                  );
                  onSelectPreset('custom', val);
                }}
                className="w-16 px-2 py-0.5 rounded-lg bg-black/40 border border-white/15 text-center text-xs font-bold text-amber-200 focus:outline-none select-text"
              />
              <span className="text-[11px] text-slate-300 font-medium">{t('pomodoro.minSuffix')}</span>
            </div>
          )}

          {/* Task Name Input / Display */}
          <div className="relative">
            {isRunning ? (
              <div className="w-full py-2 px-3 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-between text-xs">
                <span
                  className="font-semibold text-white/90 truncate"
                  data-no-i18n={taskName.trim() ? 'true' : undefined}
                  translate={taskName.trim() ? 'no' : undefined}
                >
                  {taskName.trim() || t('pomodoro.focusing')}
                </span>
                <span
                  className={`text-[10px] font-semibold shrink-0 ml-2 ${
                    isPaused ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {isPaused ? tr('⏸ 已暫停') : t('pomodoro.focusing')}
                </span>
              </div>
            ) : (
              <input
                type="text"
                value={taskName}
                onChange={(e) => onChangeTaskName(e.target.value)}
                placeholder={t('pomodoro.taskPlaceholder')}
                className="ui-input w-full py-2 px-3 text-xs select-text"
              />
            )}
          </div>

          {/* Giant Countdown Display + Ambient Sound Switches */}
          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <div className="text-[46px] leading-none font-bold font-mono tracking-tight text-white tabular-nums shrink-0">
              {formattedTime}
            </div>

            {/* 3 Immersive Ambient Soundscape Buttons */}
            <div className="flex flex-col gap-1 items-end">
              <span className="text-[10px] text-slate-400 font-medium">
                {t('pomodoro.ambientLabel')}
              </span>
              <div className="flex items-center gap-1 bg-black/30 p-1 rounded-xl border border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => onChangeAmbient('rain')}
                  title={t('pomodoro.rain')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition flex items-center gap-1 ${
                    ambientMode === 'rain'
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <span>{t('pomodoro.rain')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAmbient('campfire')}
                  title={t('pomodoro.campfire')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition flex items-center gap-1 ${
                    ambientMode === 'campfire'
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/35'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <span>{t('pomodoro.campfire')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAmbient('off')}
                  title={t('pomodoro.mute')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                    ambientMode === 'off'
                      ? 'bg-white/15 text-white border border-white/15'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  🔇
                </button>
              </div>
            </div>
          </div>

          {/* Compact Reward Hint (only before starting) */}
          {!isRunning && (
            <div className="text-[10px] font-medium text-slate-400 text-center truncate">
              {t('pomodoro.footerHint')}
            </div>
          )}

          {/* Progress Bar when running */}
          {isRunning && (
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-400 via-rose-400 to-amber-300 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}

          {/* Completion Reward Card when Pomodoro finishes */}
          {completedReward !== null && !isRunning && (
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-between gap-2 animate-slide-up">
              <div className="text-xs font-bold text-emerald-200 leading-snug">
                {t('pomodoro.completeBanner', {
                  fish: completedReward,
                  exp:
                    totalSeconds >= 2700
                      ? 35
                      : totalSeconds >= 1500
                      ? 15
                      : Math.max(5, Math.round((totalSeconds / 60) * 0.6)),
                })}
              </div>
              <button
                type="button"
                onClick={onStartBreak}
                className="px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold shrink-0 transition"
              >
                ☕ 5{t('pomodoro.minSuffix')}
              </button>
            </div>
          )}

          {/* Control Buttons */}
          <div className="flex items-center gap-2 pt-0.5">
            {!isRunning ? (
              <button
                type="button"
                onClick={onStart}
                className="ui-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
              >
                <span>{t('pomodoro.start')}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="ui-btn-ghost flex-1 py-2.5 rounded-2xl text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5"
                >
                  <span>{isPaused ? tr('▶ 繼續') : t('pomodoro.pause')}</span>
                </button>
                <button
                  type="button"
                  onClick={onAbandon}
                  className="px-4 py-2.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-bold text-rose-200 transition flex items-center justify-center gap-1"
                >
                  <span>{t('pomodoro.reset')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
