import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ChibiExpression } from '../types/chibi';
import {
  OBO_INTRUDER_HITS_TO_BLAST,
  OBO_OWL_PRICE_USD,
  buildLocalizedOboOwlCharacter,
  getLocalizedOboIntruderScripts,
} from '../services/oboOwlContent';
import { PhoebeChibiSvg } from './PhoebeChibiSvg';
import { useI18n } from '../i18n';

interface OboIntruderEventOverlayProps {
  isOpen: boolean;
  topOffsetPx?: number;
  onBuyOboPack: () => void;
  onBlastedAway: () => void;
}

interface ImpactBurst {
  id: number;
  label: string;
  xOffset: number;
  yOffset: number;
}

export const OboIntruderEventOverlay: React.FC<OboIntruderEventOverlayProps> = ({
  isOpen,
  topOffsetPx = 102,
  onBuyOboPack,
  onBlastedAway,
}) => {
  const { lang, tr } = useI18n();
  const oboChar = useMemo(() => buildLocalizedOboOwlCharacter(lang), [lang]);
  const scripts = useMemo(() => getLocalizedOboIntruderScripts(lang), [lang]);
  const scriptsRef = useRef(scripts);
  scriptsRef.current = scripts;

  const [hits, setHits] = useState<number>(0);
  const [isBlastingOff, setIsBlastingOff] = useState<boolean>(false);
  const [showSkyPing, setShowSkyPing] = useState<boolean>(false);
  const [isSmacking, setIsSmacking] = useState<boolean>(false);
  const [impactBursts, setImpactBursts] = useState<ImpactBurst[]>([]);
  const [currentExpression, setCurrentExpression] =
    useState<ChibiExpression>('SMUG');
  const [currentLine, setCurrentLine] = useState<string>('');

  const blastTimersRef = useRef<number[]>([]);

  // P3-7 FIX: Only reset hits/stage when isOpen transitions, NOT when language switches mid-event
  useEffect(() => {
    if (!isOpen) {
      blastTimersRef.current.forEach((id) => window.clearTimeout(id));
      blastTimersRef.current = [];
      return;
    }

    const pitches = scriptsRef.current.initialPitches;
    const picked = pitches[Math.floor(Math.random() * pitches.length)];
    setHits(0);
    setIsBlastingOff(false);
    setShowSkyPing(false);
    setIsSmacking(false);
    setImpactBursts([]);
    setCurrentExpression(picked.expression);
    setCurrentLine(picked.text);

    return () => {
      blastTimersRef.current.forEach((id) => window.clearTimeout(id));
      blastTimersRef.current = [];
    };
  }, [isOpen]);

  // Refresh localized speech line smoothly on language change without resetting progress
  useEffect(() => {
    if (!isOpen) return;
    const pool =
      isBlastingOff
        ? scripts.blastOffLines
        : hits >= 2
        ? scripts.hit2Lines
        : hits === 1
        ? scripts.hit1Lines
        : scripts.initialPitches;
    if (pool.length > 0) {
      setCurrentLine(pool[0].text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scripts]);

  if (!isOpen) return null;

  const spawnBurst = (label: string) => {
    const id = Date.now() + Math.random();
    const xOffset = (Math.random() - 0.5) * 60;
    const yOffset = -18 + (Math.random() - 0.5) * 32;
    setImpactBursts((prev) => [...prev.slice(-3), { id, label, xOffset, yOffset }]);
    const t = window.setTimeout(() => {
      setImpactBursts((prev) => prev.filter((b) => b.id !== id));
    }, 700);
    blastTimersRef.current.push(t);
  };

  const handleCatCafeSmack = () => {
    if (isBlastingOff) return;

    const nextHits = hits + 1;
    setHits(nextHits);
    setIsSmacking(false);
    window.requestAnimationFrame(() => setIsSmacking(true));
    const smackOff = window.setTimeout(() => setIsSmacking(false), 430);
    blastTimersRef.current.push(smackOff);

    if (nextHits === 1) {
      const pool = scripts.hit1Lines;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setCurrentExpression(picked.expression);
      setCurrentLine(picked.text);
      spawnBurst(picked.impactLabel || tr('🧹 啪！'));
      return;
    }

    if (nextHits === 2) {
      const pool = scripts.hit2Lines;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setCurrentExpression(picked.expression);
      setCurrentLine(picked.text);
      spawnBurst(picked.impactLabel || tr('🧹 奧客退散!!'));
      return;
    }

    // 第 3 擊：貓咪咖啡廳式終極奧客防衛全壘打 — 旋轉打飛上天變星星！
    const blastPool = scripts.blastOffLines;
    const picked = blastPool[Math.floor(Math.random() * blastPool.length)];
    setCurrentExpression(picked.expression);
    setCurrentLine(picked.text);
    setIsBlastingOff(true);
    spawnBurst(picked.impactLabel || tr('⚡ 奧客防衛全壘打!!'));

    const pingTimer = window.setTimeout(() => {
      setShowSkyPing(true);
    }, 960);
    const doneTimer = window.setTimeout(() => {
      onBlastedAway();
    }, 1580);
    blastTimersRef.current.push(pingTimer, doneTimer);
  };

  const hitsLeft = Math.max(0, OBO_INTRUDER_HITS_TO_BLAST - hits);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden select-none">
      {/* 1. 上半部精巧「歐波鷹買斷禮包 × 貓咪咖啡廳奧客防衛」浮動卡片（絕不遮擋頂部橫幅或底部角色！） */}
      <div
        style={{ top: `calc(${Math.max(102, Math.round(topOffsetPx))}px + env(safe-area-inset-top, 0px))` }}
        className="pointer-events-auto absolute left-1/2 -translate-x-1/2 w-[348px] max-w-[calc(100%-24px)] rounded-2xl bg-[#0b1124]/90 backdrop-blur-2xl border border-cyan-400/45 shadow-[0_14px_38px_rgba(8,15,38,0.72)] p-3 text-white animate-bubble-pop space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-[9px] font-black text-amber-200 flex items-center gap-1">
            <span>⚡</span>
            <span>{tr('突發事件 · 奧客推銷禮包')}</span>
          </span>
          <span className="text-[10px] font-bold text-cyan-200">
            {tr('60fps Live2D · 17 表情')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black text-white truncate">
              🦉 {tr('歐波鷹買斷禮包')} ·{' '}
              <span className="text-amber-300">{OBO_OWL_PRICE_USD}</span>
            </div>
            <div className="text-[10px] text-slate-300 leading-snug">
              {isBlastingOff
                ? tr('💫 奧客已成功打飛上天！')
                : tr('直接買斷收編，或像《貓咪咖啡廳》一樣狂點把奧客轟飛！')}
            </div>
          </div>
        </div>

        {/* 貓咪咖啡廳奧客防衛計量條 (0/3 -> 3/3) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[9px] font-bold">
            <span className="text-rose-200">{tr('🧹 貓咪咖啡廳奧客趕走進度')}</span>
            <span className="text-amber-200 tabular-nums">
              {Math.min(hits, OBO_INTRUDER_HITS_TO_BLAST)} / {OBO_INTRUDER_HITS_TO_BLAST}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[0, 1, 2].map((seg) => (
              <div
                key={seg}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  hits > seg
                    ? 'bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 shadow-[0_0_8px_rgba(251,146,60,0.65)]'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 雙按鈕：💎 跳去課金買斷 vs 🧹 把奧客轟走 */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            disabled={isBlastingOff}
            onClick={onBuyOboPack}
            className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 hover:brightness-110 disabled:opacity-45 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 shadow-[0_4px_16px_rgba(34,211,238,0.35)] transition active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{OBO_OWL_PRICE_USD} {tr('買斷大叔')}</span>
          </button>

          <button
            type="button"
            disabled={isBlastingOff}
            onClick={handleCatCafeSmack}
            className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-rose-500/85 to-amber-500/85 hover:brightness-110 disabled:opacity-45 border border-rose-300/45 text-white text-[11px] font-black flex items-center justify-center gap-1 shadow-lg transition active:scale-95"
          >
            <span>🧹</span>
            <span>
              {isBlastingOff
                ? tr('打飛啦!!')
                : hitsLeft === 1
                ? tr('最後一擊轟飛！')
                : tr(`轟走奧客 (${hitsLeft})`)}
            </span>
          </button>
        </div>
      </div>

      {/* 2. 天空右上角「✦ 叮！(PING!)」打飛上天變星星特效 */}
      {showSkyPing && (
        <div className="pointer-events-none absolute top-[15%] right-[12%] flex flex-col items-center animate-obo-sky-ping">
          <div className="text-4xl drop-shadow-[0_0_16px_rgba(253,224,71,0.95)]">
            ✦
          </div>
          <span className="text-[11px] font-black text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {tr('叮✨')}
          </span>
        </div>
      )}

      {/* 3. 歐波鷹本體（把原本角色擠到左邊，自己霸佔桌面正中央～偏右，直接點牠就能打飛！） */}
      <div
        className="pointer-events-none absolute left-[58%] bottom-[82px] -translate-x-1/2 flex flex-col items-center"
        style={{ width: '210px' }}
      >
        {/* 歐波鷹頭頂吐槽推銷氣泡 */}
        {currentLine && (
          <div
            key={currentLine}
            className={`animate-bubble-pop relative mb-1.5 px-3.5 py-2 rounded-[18px] bg-white/95 backdrop-blur-xl text-slate-900 border-2 ${
              isBlastingOff
                ? 'border-rose-400 shadow-[0_8px_24px_rgba(244,63,94,0.35)]'
                : 'border-cyan-300/90 shadow-[0_10px_28px_rgba(14,165,233,0.28)]'
            }`}
            style={{ maxWidth: '238px' }}
          >
            <p
              data-no-i18n="true"
              translate="no"
              className="text-[11px] font-bold leading-snug text-center m-0 break-words"
            >
              {currentLine}
            </p>
            <div
              className="absolute left-1/2 -bottom-1.5 w-3 h-3 bg-white/95 border-r-2 border-b-2 border-cyan-300/90"
              style={{ transform: 'translateX(-50%) rotate(45deg)' }}
            />
          </div>
        )}

        {/* 漫畫感「🧹 啪！／💥 奧客防衛全壘打!!」擊飛浮字 */}
        {impactBursts.map((b) => (
          <div
            key={b.id}
            style={{
              left: `calc(50% + ${b.xOffset}px)`,
              top: `calc(48% + ${b.yOffset}px)`,
            }}
            className="pointer-events-none absolute z-40 whitespace-nowrap px-2.5 py-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 text-white text-xs font-black border-2 border-white shadow-[0_6px_18px_rgba(244,63,94,0.55)] animate-obo-comic-pop"
          >
            {b.label}
          </div>
        ))}

        {/* 可點擊擊退的 60fps Live2D 歐波鷹（支援瞬移進場 + 掃把擊退震動 + 旋轉打飛上天動畫） */}
        <div
          className={
            isBlastingOff
              ? 'animate-obo-blast-off pointer-events-none'
              : 'animate-obo-intruder-in'
          }
        >
          <button
            type="button"
            onClick={handleCatCafeSmack}
            aria-label={tr('點擊把歐波鷹奧客趕走')}
            className={`pointer-events-auto relative w-[186px] h-[186px] bg-transparent border-0 p-0 cursor-pointer focus:outline-none ${
              isSmacking && !isBlastingOff ? 'animate-obo-smack' : ''
            }`}
          >
            <PhoebeChibiSvg
              character={oboChar}
              expression={currentExpression}
              behaviorState={isBlastingOff ? 'AIRBORNE' : 'IDLE'}
              facing={-1}
              jellyScaleX={1}
              jellyScaleY={1}
              pendulumRad={0}
              isTalking={true}
            />
            {!isBlastingOff && (
              <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-black/70 border border-amber-300/45 text-[9px] font-bold text-amber-200 animate-pulse">
                {tr('👆 狂點牠把奧客轟飛！')}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
