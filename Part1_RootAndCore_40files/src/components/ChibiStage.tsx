import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AmbientSoundMode,
  CharacterProfile,
  ChibiActivityMode,
  ChibiBehaviorState,
  ChibiExpression,
  DustParticle,
  HeartParticle,
  PhysicsEventType,
  SpeechBubbleData,
} from '../types/chibi';
import { PhoebeChibiSvg } from './PhoebeChibiSvg';
import { useI18n } from '../i18n';

interface ChibiStageProps {
  character: CharacterProfile;
  activityMode: ChibiActivityMode;
  speechBubble: SpeechBubbleData | null;
  forcedExpression: ChibiExpression | null;
  forcedExpressionSeq?: number;
  teleportTrigger?: number;
  onPhysicsEvent: (event: PhysicsEventType) => void;
  chibiScale?: number;
  onChangeChibiScale?: (nextScale: number) => void;
  isStudying?: boolean;
  ambientMode?: AmbientSoundMode;
  hasWalkingGiftBox?: boolean;
  onClaimWalkingGiftBox?: () => void;
  floatingRewardToast?: {
    id: number;
    text: string;
    subtext?: string;
    isLevelUp?: boolean;
  } | null;
  isShakeDizzy?: boolean;
  celebrationTrigger?: number;
  isOboIntruding?: boolean;
}

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

const BASE_CHIBI_WIDTH = 170;
const BASE_CHIBI_HEIGHT = 170;
const BASE_CHAR_VISUAL_HEIGHT = 152;
const FLOOR_OFFSET = 76;
const GRAVITY = 0.68;
const RESTITUTION = 0.58;
const AIR_FRICTION = 0.992;
const GROUND_FRICTION = 0.82;

export const ChibiStage: React.FC<ChibiStageProps> = ({
  character,
  activityMode,
  speechBubble,
  forcedExpression,
  forcedExpressionSeq = 0,
  teleportTrigger = 0,
  onPhysicsEvent,
  chibiScale = 1.0,
  onChangeChibiScale,
  isStudying = false,
  ambientMode = 'off',
  hasWalkingGiftBox = false,
  onClaimWalkingGiftBox,
  floatingRewardToast = null,
  isShakeDizzy = false,
  celebrationTrigger = 0,
  isOboIntruding = false,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chibiDomRef = useRef<HTMLDivElement | null>(null);
  const bubbleDomRef = useRef<HTMLDivElement | null>(null);
  const bubbleArrowRef = useRef<HTMLDivElement | null>(null);
  const activityModeRef = useRef<ChibiActivityMode>(activityMode);
  activityModeRef.current = activityMode;
  const isStudyingRef = useRef<boolean>(isStudying);
  isStudyingRef.current = isStudying;
  const isOboIntrudingRef = useRef<boolean>(isOboIntruding);
  isOboIntrudingRef.current = isOboIntruding;
  const scaleRef = useRef<number>(chibiScale);
  scaleRef.current = chibiScale;
  const hasDedicatedDizzyRef = useRef<boolean>(
    Boolean(character.spriteSheet?.dizzy)
  );
  hasDedicatedDizzyRef.current = Boolean(character.spriteSheet?.dizzy);
  const isOboLive2DRef = useRef<boolean>(
    Boolean(character.hasLive2DRig || character.id === 'paid-obo-owl')
  );
  isOboLive2DRef.current = Boolean(
    character.hasLive2DRig || character.id === 'paid-obo-owl'
  );
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1.0);

  const currentChibiWidth = Math.round(BASE_CHIBI_WIDTH * chibiScale);
  const currentChibiHeight = Math.round(BASE_CHIBI_HEIGHT * chibiScale);

  const [behaviorState, setBehaviorState] = useState<ChibiBehaviorState>('IDLE');
  const [expression, setExpression] = useState<ChibiExpression>('NORMAL');
  const [facing, setFacing] = useState<1 | -1>(1);
  const physicsTransformRef = useRef({
    jellyScaleX: 1,
    jellyScaleY: 1,
    pendulumRad: 0,
    pointerNormX: 0,
    pointerNormY: 0,
    teleportProgress: 0,
  });

  const [hearts, setHearts] = useState<HeartParticle[]>([]);
  const [dustPuffs, setDustPuffs] = useState<DustParticle[]>([]);
  const [pettingProgress, setPettingProgress] = useState<number>(0);
  const [comboPokes, setComboPokes] = useState<number>(0);
  const [isTypingBubble, setIsTypingBubble] = useState<boolean>(false);

  const isBubbleThinking = Boolean(
    speechBubble &&
      (speechBubble.isThinking || speechBubble.text === '💭 ...')
  );

  // Trigger talking bounce rhythm whenever a new speech bubble appears
  useEffect(() => {
    if (!speechBubble || isBubbleThinking) {
      setIsTypingBubble(false);
      return;
    }
    setIsTypingBubble(true);
    const timer = window.setTimeout(() => setIsTypingBubble(false), 1600);
    return () => window.clearTimeout(timer);
  }, [speechBubble, isBubbleThinking]);

  const physRef = useRef({
    x: 195,
    y: 580,
    vx: 0,
    vy: 0,
    scaleX: 1,
    scaleY: 1,
    scaleVx: 0,
    scaleVy: 0,
    pendulumRad: 0,
    pendulumVel: 0,
    facing: 1 as 1 | -1,
    state: 'IDLE' as ChibiBehaviorState,
    expr: 'NORMAL' as ChibiExpression,
    exprResetTime: 0,
    dizzyUntil: 0,
    nextAiDecisionTime: performance.now() + 18000,
    nextOboMoodTime: performance.now() + 16000,
    lastDustSpawnTime: 0,
    isPointerDown: false,
    interactionMode: 'NONE' as 'NONE' | 'UNDETERMINED' | 'DRAG' | 'PETTING',
    pointerStartX: 0,
    pointerStartY: 0,
    pointerDownTime: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    pointerHistory: [] as PointerSample[],
    lastPetMoveX: 0,
    lastPetMoveY: 0,
    petAccumulatedMs: 0,
    lastPetFrameTime: 0,
    lastHeartSpawnTime: 0,
    pokeCount: 0,
    lastPokeTime: 0,
    highestDragY: 9999,
    pointerNormX: 0,
    pointerNormY: 0,
    lastStagePointerTime: 0,
    teleportStartTime: 0,
    teleportTargetX: 195,
    teleportDidJump: false,
  });

  // When a newly summoned character is selected, drop her from the sky onto the desktop!
  const prevCharIdRef = useRef<string>(character.id);
  const onPhysicsEventRef = useRef(onPhysicsEvent);
  onPhysicsEventRef.current = onPhysicsEvent;

  useEffect(() => {
    if (prevCharIdRef.current !== character.id) {
      prevCharIdRef.current = character.id;
      const container = containerRef.current;
      const width = container?.clientWidth || 370;
      const p = physRef.current;
      p.x = width / 2;
      p.y = 220;
      p.vx = (Math.random() - 0.5) * 4;
      p.vy = 2;
      p.scaleX = 1;
      p.scaleY = 1;
      p.scaleVx = 0;
      p.scaleVy = 0;
      p.pendulumRad = 0;
      p.pendulumVel = 0;
      p.teleportStartTime = 0;
      p.teleportDidJump = false;
      p.highestDragY = 9999;
      p.state = 'AIRBORNE';
      p.expr = 'HAPPY';
      p.exprResetTime = performance.now() + 3800;
      physicsTransformRef.current.jellyScaleX = 1;
      physicsTransformRef.current.jellyScaleY = 1;
      physicsTransformRef.current.pendulumRad = 0;
      physicsTransformRef.current.teleportProgress = 0;
      setBehaviorState('AIRBORNE');
      setExpression('HAPPY');
    }
  }, [character.id]);

  useEffect(() => {
    if (forcedExpression) {
      const now = performance.now();
      physRef.current.expr = forcedExpression;
      const holdMs =
        forcedExpression === 'DIZZY'
          ? 2800
          : forcedExpression === 'SLEEPY' ||
            forcedExpression === 'MUSIC' ||
            forcedExpression === 'SAD' ||
            forcedExpression === 'SIGH'
          ? 6800
          : 4600;
      physRef.current.exprResetTime = now + holdMs;
      if (forcedExpression === 'DIZZY') {
        physRef.current.dizzyUntil = now + 2800;
      }
      setExpression(forcedExpression);
    }
  }, [forcedExpression, forcedExpressionSeq]);

  // ⚡ 神出鬼沒瞬移觸發器（歐波鷹專屬：由外部小劇場按鈕或情境觸發立即發動瞬移）
  useEffect(() => {
    if (!teleportTrigger || !isOboLive2DRef.current) return;
    const container = containerRef.current;
    const width = container?.clientWidth || 370;
    const curW = BASE_CHIBI_WIDTH * scaleRef.current;
    const minX = Math.min(width * 0.42, curW * 0.28);
    const maxX = Math.max(minX, width - minX);
    const p = physRef.current;
    if (p.isPointerDown || p.state === 'DRAGGING') return;
    const span = Math.max(40, maxX - minX);
    const goRight = p.x < width * 0.5;
    const targetX = goRight
      ? minX + span * (0.62 + Math.random() * 0.3)
      : minX + span * (0.08 + Math.random() * 0.3);
    p.teleportStartTime = performance.now();
    p.teleportTargetX = Math.max(minX, Math.min(maxX, targetX));
    p.teleportDidJump = false;
  }, [teleportTrigger]);

  const spawnHeart = useCallback((x: number, y: number, count = 1) => {
    const colors = ['#fb7185', '#f43f5e', '#f472b6', '#fda4af', '#e879f9'];
    const symbols = ['💕', '❤️', '🎵', '💖'];
    const curH = BASE_CHIBI_HEIGHT * scaleRef.current;
    const newHearts: HeartParticle[] = Array.from({ length: count }).map(
      (_, i) => ({
        id: Date.now() + Math.random() + i,
        x: x + (Math.random() - 0.5) * 80,
        y: y - curH * 0.72 + (Math.random() - 0.5) * 24,
        size: 16 + Math.random() * 10,
        color: colors[Math.floor(Math.random() * colors.length)],
        symbol: symbols[Math.floor(Math.random() * symbols.length)],
      })
    );

    setHearts((prev) => [...prev.slice(-14), ...newHearts]);
  }, []);

  const spawnDustPuff = useCallback((x: number, y: number, dir: number) => {
    const newDust: DustParticle = {
      id: Date.now() + Math.random(),
      x: x - dir * 14 + (Math.random() - 0.5) * 10,
      y: y - 4,
      size: 10 + Math.random() * 6,
      vx: -dir * (0.8 + Math.random() * 0.6),
    };
    setDustPuffs((prev) => [...prev.slice(-8), newDust]);
  }, []);

  const triggerJellyImpulse = useCallback(
    (targetScaleX: number, targetScaleY: number) => {
      const p = physRef.current;
      p.scaleX = targetScaleX;
      p.scaleY = targetScaleY;
      p.scaleVx = 0;
      p.scaleVy = 0;
    },
    []
  );

  useEffect(() => {
    if (!isShakeDizzy) return;
    const now = performance.now();
    const p = physRef.current;
    p.expr = 'DIZZY';
    p.dizzyUntil = now + 3000;
    p.exprResetTime = now + 3000;
    setExpression('DIZZY');
    triggerJellyImpulse(1.26, 0.78);
  }, [isShakeDizzy, triggerJellyImpulse]);

  useEffect(() => {
    if (!floatingRewardToast) return;
    const p = physRef.current;
    const now = performance.now();
    spawnHeart(p.x, p.y, floatingRewardToast.isLevelUp ? 10 : 5);
    triggerJellyImpulse(1.32, 0.72);
    if (now >= p.dizzyUntil) {
      p.expr = 'HAPPY';
      p.exprResetTime = now + 3600;
      setExpression('HAPPY');
    }
  }, [floatingRewardToast, spawnHeart, triggerJellyImpulse]);

  // 🎉 番茄鐘專注完成時的開心跳躍慶祝動畫（HAPPY 表情 + 連續兩次輕快彈跳 + 滿天愛心音符）
  useEffect(() => {
    if (!celebrationTrigger) return;
    const p = physRef.current;
    const now = performance.now();
    p.dizzyUntil = 0;
    p.expr = 'HAPPY';
    p.exprResetTime = now + 8000;
    setExpression('HAPPY');
    if (!p.isPointerDown) {
      p.vy = -10.2;
      p.state = 'AIRBORNE';
      setBehaviorState('AIRBORNE');
      triggerJellyImpulse(0.84, 1.24);
    }
    spawnHeart(p.x, p.y, 10);

    const secondHopTimer = window.setTimeout(() => {
      const p2 = physRef.current;
      if (!p2.isPointerDown) {
        p2.expr = 'HAPPY';
        p2.exprResetTime = performance.now() + 6500;
        setExpression('HAPPY');
        p2.vy = -8.6;
        p2.state = 'AIRBORNE';
        setBehaviorState('AIRBORNE');
        triggerJellyImpulse(0.86, 1.2);
        spawnHeart(p2.x, p2.y, 6);
      }
    }, 640);

    return () => window.clearTimeout(secondHopTimer);
  }, [celebrationTrigger, spawnHeart, triggerJellyImpulse]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || 370;
    const height = container.clientHeight || 800;
    physRef.current.x = width / 2;
    physRef.current.y = height - FLOOR_OFFSET;
  }, []);

  // 🦉 當歐波鷹突然闖入桌面強行推銷禮包時：把原本角色擠到最左邊角落委屈抗議；趕走歐波鷹後再跳回正中央！
  const prevIntrudingRef = useRef<boolean>(false);
  useEffect(() => {
    const p = physRef.current;
    const container = containerRef.current;
    const width = container?.clientWidth || 370;
    const now = performance.now();

    if (isOboIntruding && !prevIntrudingRef.current) {
      prevIntrudingRef.current = true;
      p.interactionMode = 'NONE';
      p.isPointerDown = false;
      p.vx = -6.5;
      p.vy = -5.2;
      p.facing = 1;
      setFacing(1);
      p.state = 'AIRBORNE';
      setBehaviorState('AIRBORNE');
      p.expr = 'PANIC';
      p.exprResetTime = now + 9000;
      setExpression('PANIC');
      triggerJellyImpulse(0.82, 1.2);
    } else if (!isOboIntruding && prevIntrudingRef.current) {
      prevIntrudingRef.current = false;
      p.vx = Math.max(2.5, (width / 2 - p.x) * 0.045);
      p.vy = -7.5;
      p.facing = 1;
      setFacing(1);
      p.state = 'AIRBORNE';
      setBehaviorState('AIRBORNE');
      p.expr = 'HAPPY';
      p.exprResetTime = now + 4800;
      setExpression('HAPPY');
      triggerJellyImpulse(0.86, 1.18);
    }
  }, [isOboIntruding, triggerJellyImpulse]);

  // High-frame-rate 2D Jelly Physics & Mochi Hopping State Machine
  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();
    let isRunning = true;

    const step = (rafNow: number) => {
      if (!isRunning) return;
      // 當 App 退到背景時完全停止繪圖與物理運算，保護系統資源
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      // 統一使用 performance.now() 單調時鐘，並嚴格夾緊 dt >= 0，避免 Android WebView rAF VSync 時間戳倒退造成負 dt 讓彈簧發散或角色座標 NaN 消失
      const now = Math.max(rafNow, performance.now());
      const rawDeltaMs = now - lastTime;
      const dt =
        Number.isFinite(rawDeltaMs) && rawDeltaMs > 0
          ? Math.min(rawDeltaMs / 16.667, 2.5)
          : 0;
      lastTime = now;

      const container = containerRef.current;
      if (container) {
        const s = scaleRef.current;
        const curW = BASE_CHIBI_WIDTH * s;
        const curH = BASE_CHIBI_HEIGHT * s;
        const curVisualH = BASE_CHAR_VISUAL_HEIGHT * s;
        const width = container.clientWidth || 370;
        const height = container.clientHeight || 800;
        const minX = Math.min(width * 0.42, curW * 0.28);
        const maxX = Math.max(minX, width - minX);
        const floorY = Math.max(96, height - FLOOR_OFFSET);
        const minY = Math.min(Math.max(48, floorY - 24), curH * 0.82);

        const p = physRef.current;

        // 1. Check expression timeout reset
        if (
          p.expr !== 'NORMAL' &&
          p.state !== 'DRAGGING' &&
          p.state !== 'ANGRY_PROTEST' &&
          now > p.exprResetTime &&
          now > p.dizzyUntil
        ) {
          p.expr = 'NORMAL';
          setExpression('NORMAL');
        }

        // 2. Decay poke combo after 2.4s
        if (p.pokeCount > 0 && now - p.lastPokeTime > 2400) {
          p.pokeCount = 0;
          setComboPokes(0);
          if (p.state === 'ANGRY_PROTEST') {
            p.state = 'IDLE';
            setBehaviorState('IDLE');
          }
        }

        const isDizzyLocked = now < p.dizzyUntil;

        // 3. State & Movement Physics
        if (p.state === 'DRAGGING') {
          // Pendulum Swing (鐘擺晃動) anchored at top of head based on horizontal pointer velocity
          const targetPendulum = Math.max(
            -0.52,
            Math.min(0.52, -p.vx * 0.032)
          );
          const springForce = (targetPendulum - p.pendulumRad) * 0.24;
          p.pendulumVel = (p.pendulumVel + springForce * dt) * 0.78;
          p.pendulumRad += p.pendulumVel * dt;

          p.vx *= 0.82;
          p.vy *= 0.82;
        } else if (p.state === 'AIRBORNE' || p.y < floorY - 1) {
          p.vy += GRAVITY * dt;
          p.vx *= Math.pow(AIR_FRICTION, dt);
          p.vy *= Math.pow(AIR_FRICTION, dt);

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.pendulumRad *= 0.85;

          if (p.vy > 6.5 && p.highestDragY < 9000 && p.expr !== 'PANIC') {
            p.expr = 'PANIC';
            setExpression('PANIC');
          }

          if (p.x < minX) {
            p.x = minX;
            const impactVx = Math.abs(p.vx);
            p.vx = impactVx * RESTITUTION;
            p.facing = 1;
            setFacing(1);
            if (impactVx > 3.2) {
              triggerJellyImpulse(0.75, 1.25);
            }
          } else if (p.x > maxX) {
            p.x = maxX;
            const impactVx = Math.abs(p.vx);
            p.vx = -impactVx * RESTITUTION;
            p.facing = -1;
            setFacing(-1);
            if (impactVx > 3.2) {
              triggerJellyImpulse(0.75, 1.25);
            }
          }

          if (p.y < minY) {
            p.y = minY;
            const impactVy = Math.abs(p.vy);
            p.vy = impactVy * RESTITUTION;
            if (impactVy > 3.2) {
              triggerJellyImpulse(1.32, 0.68);
            }
          }

          // Floor Impact (DROP: 落地瞬間 scaleX: 1.45, scaleY: 0.58，再用彈簧公式 Q 彈震盪回 1.0)
          if (p.y >= floorY) {
            p.y = floorY;
            const impactVy = Math.abs(p.vy);
            const dropHeight = floorY - p.highestDragY;

            if (impactVy > 2.2) {
              triggerJellyImpulse(1.45, 0.58);
              spawnDustPuff(p.x - 18, floorY, -1);
              spawnDustPuff(p.x + 18, floorY, 1);
            }

            // Heavy Drop -> DIZZY for 1.5 seconds (維持壓扁狀態 1.5 秒 + 頭頂帽子上方小黃星⭐繞圈)
            if (isStudyingRef.current && p.highestDragY < 9000) {
              p.highestDragY = 9999;
              p.dizzyUntil = 0;
              p.state = 'ANGRY_PROTEST';
              p.expr = 'ANGRY';
              p.exprResetTime = now + 4800;
              setBehaviorState('ANGRY_PROTEST');
              setExpression('ANGRY');
            } else if (
              p.highestDragY < 9000 &&
              (impactVy > 9.5 || (dropHeight > height * 0.2 && impactVy > 6.0))
            ) {
              p.highestDragY = 9999;
              p.expr = 'DIZZY';
              p.dizzyUntil = now + 2800;
              p.exprResetTime = now + 2800;
              p.state = 'SIT';
              setBehaviorState('SIT');
              setExpression('DIZZY');
              onPhysicsEventRef.current('HEAVY_DROP');
            }

            if (impactVy > 4.2 && !(p.dizzyUntil > now)) {
              p.vy = -impactVy * RESTITUTION;
              p.vx *= GROUND_FRICTION;
            } else {
              p.vy = 0;
              p.vx = 0;
              p.highestDragY = 9999;
              if (now >= p.dizzyUntil && p.state !== 'ANGRY_PROTEST') {
                p.state = 'IDLE';
                setBehaviorState('IDLE');
              }
              const mode = activityModeRef.current;
              p.nextAiDecisionTime =
                mode === 'lively'
                  ? now + 2200 + Math.random() * 1800
                  : now + 15000 + Math.random() * 10000;
            }
          }
        } else {
          // Grounded Autonomous State Machine
          p.y = floorY;
          p.vy = 0;
          p.vx *= Math.pow(GROUND_FRICTION, dt);
          p.x += p.vx * dt;
          p.pendulumRad *= 0.85;

          const currentMode =
            isStudyingRef.current || isOboIntrudingRef.current
              ? 'locked'
              : activityModeRef.current;

          // 🦉 歐波鷹闖入桌面推銷期間：把原本角色擠在最左側角落探頭抗議！
          if (isOboIntrudingRef.current) {
            const squeezedX = Math.max(38, Math.min(minX + 10, width * 0.16));
            const diffX = squeezedX - p.x;
            if (Math.abs(diffX) > 2.5) {
              p.x += Math.sign(diffX) * Math.min(Math.abs(diffX), 4.2 * dt);
            } else {
              p.x = squeezedX;
            }
            p.facing = 1;
            if (p.state !== 'IDLE') {
              p.state = 'IDLE';
              setBehaviorState('IDLE');
            }
          }

          // 🍅 伴讀模式啟動時：自動平滑走到畫面底部正中央乖乖坐好（強制鎖定不亂跑）
          if (isStudyingRef.current) {
            const centerX = width / 2;
            const diffX = centerX - p.x;
            if (Math.abs(diffX) > 3) {
              const dir = diffX > 0 ? 1 : -1;
              p.facing = dir;
              setFacing(dir);
              p.x += Math.sign(diffX) * Math.min(Math.abs(diffX), 1.8 * dt);
              if (p.state !== 'ANGRY_PROTEST') {
                const walkState = diffX > 0 ? 'WALK_RIGHT' : 'WALK_LEFT';
                if (p.state !== walkState) {
                  p.state = walkState;
                  setBehaviorState(walkState);
                }
              }
            } else if (
              p.state === 'WALK_LEFT' ||
              p.state === 'WALK_RIGHT'
            ) {
              p.x = centerX;
              p.state = 'IDLE';
              setBehaviorState('IDLE');
            }
          }

          // If user switched to "🔒 乖乖坐好（完全不走路）", immediately stop any walking!
          if (
            !isStudyingRef.current &&
            currentMode === 'locked' &&
            (p.state === 'WALK_LEFT' || p.state === 'WALK_RIGHT')
          ) {
            p.state = 'IDLE';
            setBehaviorState('IDLE');
          }

          // Keep within horizontal walls
          if (p.x < minX) {
            p.x = minX;
            if (p.state === 'WALK_LEFT') {
              p.state = 'WALK_RIGHT';
              p.facing = 1;
              setFacing(1);
              setBehaviorState('WALK_RIGHT');
            }
          } else if (p.x > maxX) {
            p.x = maxX;
            if (p.state === 'WALK_RIGHT') {
              p.state = 'WALK_LEFT';
              p.facing = -1;
              setFacing(-1);
              setBehaviorState('WALK_LEFT');
            }
          }

          // 🦉 歐波鷹自主生活生態循環（即使選擇「乖乖坐好不走路」，平常也會自己換表情、聽歌、嘆氣、打盹或吐槽彩蛋！）
          if (
            isOboLive2DRef.current &&
            !isStudyingRef.current &&
            p.interactionMode === 'NONE' &&
            p.state !== 'ANGRY_PROTEST' &&
            !isDizzyLocked &&
            p.teleportStartTime === 0 &&
            now >= p.nextOboMoodTime
          ) {
            p.nextOboMoodTime = now + 18000 + Math.random() * 15000;
            // 僅在玩家近 9 秒沒剛戳過牠時才自然換狀態，絕不打斷剛觸發的互動表情
            if (now > p.exprResetTime - 400) {
              onPhysicsEventRef.current('OBO_AUTONOMOUS_MOOD');
            }
          }

          // Autonomous AI State Switch (when not dizzy, not angry, and not locked)
          if (
            currentMode !== 'locked' &&
            p.interactionMode === 'NONE' &&
            p.state !== 'ANGRY_PROTEST' &&
            !isDizzyLocked &&
            p.teleportStartTime === 0 &&
            now >= p.nextAiDecisionTime
          ) {
            // ⚡ 歐波鷹神出鬼沒「瞬移」彩蛋（從不認真飛，常直接瞬移到畫面另一端！）
            if (isOboLive2DRef.current && Math.random() < 0.45) {
              const span = Math.max(40, maxX - minX);
              const goRight = p.x < width * 0.5;
              const targetX = goRight
                ? minX + span * (0.62 + Math.random() * 0.3)
                : minX + span * (0.08 + Math.random() * 0.3);
              p.state = 'IDLE';
              setBehaviorState('IDLE');
              p.teleportStartTime = now;
              p.teleportTargetX = Math.max(minX, Math.min(maxX, targetX));
              p.teleportDidJump = false;
              p.nextAiDecisionTime =
                currentMode === 'lively'
                  ? now + 4500 + Math.random() * 2500
                  : now + 18000 + Math.random() * 12000;
            } else if (currentMode === 'calm') {
              // 🐢 偶爾散步（預設低頻率）：90% 時間安靜坐好呼吸，每隔 15~25 秒才慢速散步 1.5 秒就停下來！
              const isCurrentlyWalking =
                p.state === 'WALK_LEFT' || p.state === 'WALK_RIGHT';

              if (isCurrentlyWalking) {
                p.state = 'IDLE';
                p.nextAiDecisionTime = now + 15000 + Math.random() * 10000;
                setBehaviorState('IDLE');
              } else {
                let nextState: ChibiBehaviorState =
                  Math.random() < 0.5 ? 'WALK_LEFT' : 'WALK_RIGHT';
                if (nextState === 'WALK_LEFT' && p.x < minX + 50) {
                  nextState = 'WALK_RIGHT';
                } else if (nextState === 'WALK_RIGHT' && p.x > maxX - 50) {
                  nextState = 'WALK_LEFT';
                }
                const dir = nextState === 'WALK_LEFT' ? -1 : 1;
                p.facing = dir;
                setFacing(dir);
                p.state = nextState;
                p.nextAiDecisionTime = now + 1500; // 只走 1.5 秒就停下來！
                setBehaviorState(nextState);
              }
            } else {
              // 🐇 活潑亂跳模式
              const rand = Math.random();
              let nextState: ChibiBehaviorState = 'IDLE';
              if (rand < 0.25) {
                nextState = 'IDLE';
              } else if (rand < 0.62) {
                nextState = 'WALK_LEFT';
                p.facing = -1;
                setFacing(-1);
              } else {
                nextState = 'WALK_RIGHT';
                p.facing = 1;
                setFacing(1);
              }

              if (nextState === 'WALK_LEFT' && p.x < minX + 50) {
                nextState = 'WALK_RIGHT';
                p.facing = 1;
                setFacing(1);
              } else if (nextState === 'WALK_RIGHT' && p.x > maxX - 50) {
                nextState = 'WALK_LEFT';
                p.facing = -1;
                setFacing(-1);
              }

              p.state = nextState;
              p.nextAiDecisionTime = now + 2500 + Math.random() * 2400;
              setBehaviorState(nextState);
            }
          }

          // Execute Grounded State Horizontal Motion & Dust Puffs (移動速度放慢一半！)
          if (!isDizzyLocked) {
            const walkSpeed = currentMode === 'lively' ? 1.25 : 0.62;
            const dustInterval = currentMode === 'lively' ? 260 : 480;

            if (p.state === 'WALK_LEFT') {
              p.x -= walkSpeed * dt;
              p.facing = -1;
              if (now - p.lastDustSpawnTime > dustInterval) {
                p.lastDustSpawnTime = now;
                spawnDustPuff(p.x, floorY, p.facing);
              }
            } else if (p.state === 'WALK_RIGHT') {
              p.x += walkSpeed * dt;
              p.facing = 1;
              if (now - p.lastDustSpawnTime > dustInterval) {
                p.lastDustSpawnTime = now;
                spawnDustPuff(p.x, floorY, p.facing);
              }
            }
          }
        }

        // 3.5 Quantum-Owl Teleport Timeline (540ms total: 0..0.45 dissolve -> 0.5 jump -> 0.55..1.0 materialize)
        let activeTeleportProgress = 0;
        if (p.teleportStartTime > 0) {
          const elapsed = Math.max(0, now - p.teleportStartTime);
          const duration = 540;
          activeTeleportProgress = Math.max(0, Math.min(1, elapsed / duration));
          if (activeTeleportProgress >= 0.5 && !p.teleportDidJump) {
            p.teleportDidJump = true;
            const prevX = p.x;
            p.x = Math.max(minX, Math.min(maxX, p.teleportTargetX));
            const newDir: 1 | -1 = p.x >= prevX ? 1 : -1;
            p.facing = newDir;
            setFacing(newDir);
            p.expr = Math.random() < 0.55 ? 'PEACE' : 'SMUG';
            p.exprResetTime = now + 4600;
            setExpression(p.expr);
            onPhysicsEventRef.current('TELEPORT_MOVE');
          }
          if (activeTeleportProgress >= 1) {
            p.teleportStartTime = 0;
            p.teleportDidJump = false;
            activeTeleportProgress = 0;
            triggerJellyImpulse(1.22, 0.8);
          }
        }

        // Decay 2.5D pointer gaze gracefully back to center when cursor rests > 3.5s
        if (now - p.lastStagePointerTime > 3500) {
          p.pointerNormX *= 0.94;
          p.pointerNormY *= 0.94;
        }

        // 4. Spring Damping Formula for DROP / POKE / DIZZY Jelly Squash & Stretch
        if (p.state !== 'DRAGGING') {
          const springStiffness = 0.26;
          const springDamping = 0.72;

          // If DIZZY after heavy drop, maintain squashed state only when lacking a dedicated dizzy sprite
          const hasDedicatedDizzy = hasDedicatedDizzyRef.current;
          const targetX = isDizzyLocked && !hasDedicatedDizzy ? 1.35 : 1.0;
          const targetY = isDizzyLocked && !hasDedicatedDizzy ? 0.65 : 1.0;

          const forceX = (targetX - p.scaleX) * springStiffness;
          const forceY = (targetY - p.scaleY) * springStiffness;

          p.scaleVx = (p.scaleVx + forceX * dt) * Math.pow(springDamping, dt);
          p.scaleVy = (p.scaleVy + forceY * dt) * Math.pow(springDamping, dt);

          p.scaleX += p.scaleVx * dt;
          p.scaleY += p.scaleVy * dt;
        } else {
          p.scaleX = 1;
          p.scaleY = 1;
        }

        // 安全防護：任何異常數值 (NaN / Infinity / 飛出視窗外 / 縮放歸零) 立刻自癒重置，確保角色永遠不會隱形或飛離畫面
        if (!Number.isFinite(p.x)) p.x = width / 2;
        if (!Number.isFinite(p.y)) p.y = floorY;
        if (!Number.isFinite(p.vx)) p.vx = 0;
        if (!Number.isFinite(p.vy)) p.vy = 0;
        if (!Number.isFinite(p.scaleX) || !Number.isFinite(p.scaleVx)) {
          p.scaleX = 1;
          p.scaleVx = 0;
        }
        if (!Number.isFinite(p.scaleY) || !Number.isFinite(p.scaleVy)) {
          p.scaleY = 1;
          p.scaleVy = 0;
        }
        if (!Number.isFinite(p.pendulumRad) || !Number.isFinite(p.pendulumVel)) {
          p.pendulumRad = 0;
          p.pendulumVel = 0;
        }
        p.scaleX = Math.max(0.4, Math.min(2.2, p.scaleX));
        p.scaleY = Math.max(0.4, Math.min(2.2, p.scaleY));
        p.pendulumRad = Math.max(-1.2, Math.min(1.2, p.pendulumRad));
        if (p.state !== 'DRAGGING') {
          p.x = Math.max(minX, Math.min(maxX, p.x));
          p.y = Math.max(minY, Math.min(floorY, p.y));
        }

        // Position outer container strictly via translate3d (all jelly scale/rotate happens inside PhoebeChibiSvg's <canvas>!)
        if (chibiDomRef.current) {
          const renderX = p.x - curW / 2;
          const renderY = p.y - curH;
          chibiDomRef.current.style.transform = `translate3d(${renderX.toFixed(
            1
          )}px, ${renderY.toFixed(1)}px, 0)`;
        }

        // 5. Viewport Boundary Clamping for Speech Bubble + Independent Tail Arrow Offset
        if (bubbleDomRef.current) {
          const clampedBubbleX = Math.max(
            110,
            Math.min(width - 110, p.x)
          );
          const clampedBubbleY = Math.max(
            115,
            p.y - curVisualH - 12
          );

          bubbleDomRef.current.style.left = `${clampedBubbleX.toFixed(1)}px`;
          bubbleDomRef.current.style.top = `${clampedBubbleY.toFixed(1)}px`;

          if (bubbleArrowRef.current) {
            const arrowOffset = Math.max(
              -68,
              Math.min(68, p.x - clampedBubbleX)
            );
            bubbleArrowRef.current.style.transform = `translateX(calc(-50% + ${arrowOffset.toFixed(
              1
            )}px)) rotate(45deg)`;
          }
        }

        physicsTransformRef.current.jellyScaleX = p.scaleX;
        physicsTransformRef.current.jellyScaleY = p.scaleY;
        physicsTransformRef.current.pendulumRad = p.pendulumRad;
        physicsTransformRef.current.pointerNormX = Number.isFinite(p.pointerNormX) ? p.pointerNormX : 0;
        physicsTransformRef.current.pointerNormY = Number.isFinite(p.pointerNormY) ? p.pointerNormY : 0;
        physicsTransformRef.current.teleportProgress = activeTeleportProgress;
      }

      if (isRunning) {
        rafId = requestAnimationFrame(step);
      }
    };

    const resumePhysicsLoop = () => {
      if (!isRunning) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      lastTime = performance.now();
      // 若 App 從廣告或背景恢復時剛好卡在瞬移一半，強制復原顯示，避免角色停留在透明幀
      const p = physRef.current;
      if (p.teleportStartTime > 0 && performance.now() - p.teleportStartTime > 650) {
        p.teleportStartTime = 0;
        p.teleportDidJump = false;
        physicsTransformRef.current.teleportProgress = 0;
      }
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(step);
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', resumePhysicsLoop);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', resumePhysicsLoop);
      window.addEventListener('pageshow', resumePhysicsLoop);
      window.addEventListener('chibimate-native-resume', resumePhysicsLoop);
    }

    rafId = requestAnimationFrame(step);
    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', resumePhysicsLoop);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', resumePhysicsLoop);
        window.removeEventListener('pageshow', resumePhysicsLoop);
        window.removeEventListener('chibimate-native-resume', resumePhysicsLoop);
      }
    };
  }, [spawnDustPuff, triggerJellyImpulse]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const now = performance.now();

    const p = physRef.current;
    p.isPointerDown = true;
    p.pointerStartX = px;
    p.pointerStartY = py;
    p.pointerDownTime = now;
    p.grabOffsetX = px - p.x;
    p.grabOffsetY = py - p.y;
    p.pointerHistory = [{ x: px, y: py, t: now }];
    p.lastPetMoveX = px;
    p.lastPetMoveY = py;
    p.lastPetFrameTime = now;
    p.interactionMode = 'UNDETERMINED';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (!p.isPointerDown) return;

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const now = performance.now();

    const totalDx = px - p.pointerStartX;
    const totalDy = py - p.pointerStartY;
    const dist = Math.hypot(totalDx, totalDy);

    if (p.interactionMode === 'UNDETERMINED' && dist > 8) {
      const curH = BASE_CHIBI_HEIGHT * scaleRef.current;
      const relativeStartYFromBottom = p.y - p.pointerStartY;
      const startedOnUpperBodyOrHead = relativeStartYFromBottom > curH * 0.28;
      const isMostlyHorizontal = Math.abs(totalDx) >= Math.abs(totalDy) * 0.9;

      if (startedOnUpperBodyOrHead && isMostlyHorizontal && Math.abs(totalDy) < 42) {
        p.interactionMode = 'PETTING';
        p.dizzyUntil = 0;
        if (isStudyingRef.current) {
          // 🍅 情境 A：番茄鐘期間玩家伸手摸頭，切換為 angry（生氣叉腰督促）並觸發 STUDY_TAP_PET
          p.state = 'ANGRY_PROTEST';
          p.expr = 'ANGRY';
          p.exprResetTime = now + 4500;
          setBehaviorState('ANGRY_PROTEST');
          setExpression('ANGRY');
          triggerJellyImpulse(1.22, 0.8);
          onPhysicsEvent('STUDY_TAP_PET');
        } else {
          // ❤️ 手指滑過撫摸桌寵時：身邊立即飄出愛心粒子、切換為 HAPPY 開心表情並觸發撒嬌台詞與好感度增加！
          p.expr = 'HAPPY';
          p.exprResetTime = now + 3500;
          setExpression('HAPPY');
          spawnHeart(p.x, p.y, 4);
          triggerJellyImpulse(1.18, 0.85);
          onPhysicsEvent('PETTING_LOVE');
        }
      } else {
        p.interactionMode = 'DRAG';
        p.dizzyUntil = 0;
        p.state = 'DRAGGING';
        p.highestDragY = p.y;
        setBehaviorState('DRAGGING');
        if (isStudyingRef.current) {
          // 🍅 情境 B-1：番茄鐘期間玩家抓起她搖晃/拖曳，切換為 panic（驚慌蚊香眼）並觸發 STUDY_DRAG_START
          p.expr = 'PANIC';
          setExpression('PANIC');
          onPhysicsEvent('STUDY_DRAG_START');
        } else {
          p.expr = 'PANIC';
          setExpression('PANIC');
          onPhysicsEvent('GRABBED');
        }
      }
    }

    if (p.interactionMode === 'PETTING') {
      if (Math.abs(totalDy) > 70) {
        p.interactionMode = 'DRAG';
        p.state = 'DRAGGING';
        p.expr = 'PANIC';
        p.highestDragY = p.y;
        setPettingProgress(0);
        setBehaviorState('DRAGGING');
        setExpression('PANIC');
        if (isStudyingRef.current) {
          onPhysicsEvent('STUDY_DRAG_START');
        }
        return;
      }

      if (isStudyingRef.current) {
        p.state = 'ANGRY_PROTEST';
        p.expr = 'ANGRY';
        p.exprResetTime = now + 4500;
        setBehaviorState('ANGRY_PROTEST');
        setExpression('ANGRY');
        return;
      }

      const stepDist = Math.hypot(px - p.lastPetMoveX, py - p.lastPetMoveY);
      const dtMs = Math.min(100, now - p.lastPetFrameTime);
      p.lastPetFrameTime = now;
      p.lastPetMoveX = px;
      p.lastPetMoveY = py;

      if (stepDist > 1.2) {
        p.petAccumulatedMs += dtMs * 1.5;
        const pct = Math.min(
          100,
          Math.round((p.petAccumulatedMs / 1200) * 100)
        );
        setPettingProgress(pct);

        if (now - p.lastHeartSpawnTime > 170) {
          p.lastHeartSpawnTime = now;
          spawnHeart(p.x, p.y, 1);
        }

        if (p.petAccumulatedMs >= 1200) {
          p.petAccumulatedMs = 0;
          setPettingProgress(100);
          spawnHeart(p.x, p.y, 5);
          triggerJellyImpulse(1.28, 0.74);
          onPhysicsEvent('PETTING_LOVE');
          window.setTimeout(() => setPettingProgress(0), 600);
        }
      }
      return;
    }

    if (p.interactionMode === 'DRAG') {
      const curW = BASE_CHIBI_WIDTH * scaleRef.current;
      const curH = BASE_CHIBI_HEIGHT * scaleRef.current;
      const width = container.clientWidth || 370;
      const height = container.clientHeight || 800;
      const minDragX = Math.min(width * 0.45, curW * 0.34);
      const maxDragX = Math.max(minDragX, width - minDragX);
      const floorY = Math.max(96, height - FLOOR_OFFSET);
      // P1-19 FIX: Guarantee minDragY <= floorY so huge chibiScale + soft keyboard/landscape NEVER inverts clamp and pushes character off-screen!
      const minDragY = Math.min(Math.max(48, floorY - 24), curH * 0.72);
      const nextX = Math.max(minDragX, Math.min(maxDragX, px - p.grabOffsetX));
      const nextY = Math.max(minDragY, Math.min(floorY, py - p.grabOffsetY));

      p.vx = nextX - p.x;
      p.vy = nextY - p.y;
      p.x = nextX;
      p.y = nextY;

      if (nextY < p.highestDragY) {
        p.highestDragY = nextY;
      }

      if (Math.abs(p.vx) > 1.5) {
        const dir = p.vx > 0 ? 1 : -1;
        p.facing = dir;
        setFacing(dir);
      }

      p.pointerHistory.push({ x: px, y: py, t: now });
      p.pointerHistory = p.pointerHistory.filter((s) => now - s.t <= 85);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (!p.isPointerDown) return;
    p.isPointerDown = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const now = performance.now();
    const holdDuration = now - p.pointerDownTime;

    if (p.interactionMode === 'PETTING') {
      p.interactionMode = 'NONE';
      p.petAccumulatedMs = 0;
      setPettingProgress(0);
      return;
    }

    if (p.interactionMode === 'DRAG') {
      p.interactionMode = 'NONE';
      const history = p.pointerHistory;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const dtMs = Math.max(12, last.t - first.t);
        const throwVx = ((last.x - first.x) / dtMs) * 15.5;
        const throwVy = ((last.y - first.y) / dtMs) * 15.5;

        p.vx = Math.max(-26, Math.min(26, throwVx));
        p.vy = Math.max(-26, Math.min(26, throwVy));
      }

      p.state = 'AIRBORNE';
      setBehaviorState('AIRBORNE');
      if (isStudyingRef.current) {
        // 🍅 情境 B-2：番茄鐘期間被放下或丟下時，立刻切換為 angry（生氣叉腰訓話）並觸發 STUDY_DRAG_DROP
        p.expr = 'ANGRY';
        p.exprResetTime = now + 4800;
        setExpression('ANGRY');
        onPhysicsEvent('STUDY_DRAG_DROP');
      }
      return;
    }

    p.interactionMode = 'NONE';
    if (holdDuration < 350) {
      handlePoke(now);
    }
  };

  // POKE（戳擊）：整張圖觸發強烈的果凍擠壓回彈 (scaleX: 1.45, scaleY: 0.58，再用彈簧公式 Q 彈震盪回 1.0)
  const handlePoke = (now: number) => {
    const p = physRef.current;
    p.pokeCount = now - p.lastPokeTime < 2200 ? p.pokeCount + 1 : 1;
    p.lastPokeTime = now;
    p.dizzyUntil = 0;
    setComboPokes(p.pokeCount);

    triggerJellyImpulse(1.45, 0.58);
    p.vy = -3.8;

    // 🍅 情境 A：番茄鐘專注期間若玩家伸手戳她/摸她，立刻切換為 angry（生氣叉腰督促）並觸發 STUDY_TAP_PET！
    if (isStudyingRef.current) {
      p.state = 'ANGRY_PROTEST';
      p.expr = 'ANGRY';
      p.exprResetTime = now + 4500;
      setBehaviorState('ANGRY_PROTEST');
      setExpression('ANGRY');
      onPhysicsEvent('STUDY_TAP_PET');
      return;
    }

    if (p.pokeCount >= 5) {
      p.state = 'ANGRY_PROTEST';
      p.expr = 'ANGRY';
      p.exprResetTime = now + 3800;
      setBehaviorState('ANGRY_PROTEST');
      setExpression('ANGRY');
      onPhysicsEvent('POKE_SPAM');
    } else if (p.pokeCount === 4 && isOboLive2DRef.current) {
      p.expr = 'SPEECHLESS';
      p.exprResetTime = now + 3400;
      setExpression('SPEECHLESS');
      onPhysicsEvent('POKE_SPEECHLESS');
    } else if (p.pokeCount === 3 && isOboLive2DRef.current) {
      p.expr = 'GRUMPY';
      p.exprResetTime = now + 3200;
      setExpression('GRUMPY');
      onPhysicsEvent('POKE_WARN');
    } else {
      // ❤️ 點擊桌寵（非連戳騷擾時）：身邊立即飄出愛心粒子上浮動畫，切換為 HAPPY 開心表情並顯示撒嬌互動台詞
      if (p.pokeCount < 3 && !isOboLive2DRef.current) {
        spawnHeart(p.x, p.y, 4);
      }
      p.expr = p.pokeCount >= 3 ? 'PANIC' : 'HAPPY';
      p.exprResetTime = now + 2600;
      setExpression(p.expr);
      onPhysicsEvent('IDLE_CHAT');
    }
  };

  // 滑鼠滾輪 (Wheel) 縮放角色大小 (50% ~ 350%)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!onChangeChibiScale) return;
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const next = Math.max(0.5, Math.min(3.5, Number((scaleRef.current + delta).toFixed(2))));
    onChangeChibiScale(next);
  };

  // 雙指觸控縮放 (Pinch-to-Zoom, 50% ~ 350%) — P2-8 FIX: 立刻取消單指拖曳/撫摸/戳擊避免雙指縮放同時甩飛角色
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length >= 2) {
      const p = physRef.current;
      if (p.isPointerDown || p.interactionMode !== 'NONE') {
        p.isPointerDown = false;
        p.interactionMode = 'NONE';
        p.petAccumulatedMs = 0;
        setPettingProgress(0);
        if (p.state === 'DRAGGING') {
          p.vx = 0;
          p.vy = 0;
          p.state = 'AIRBORNE';
          setBehaviorState('AIRBORNE');
        }
      }
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = scaleRef.current;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      e.touches.length === 2 &&
      pinchStartDistRef.current !== null &&
      pinchStartDistRef.current > 10 &&
      onChangeChibiScale
    ) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartDistRef.current;
      const next = Math.max(
        0.5,
        Math.min(3.5, Number((pinchStartScaleRef.current * ratio).toFixed(2)))
      );
      onChangeChibiScale(next);
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isOboLive2DRef.current) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const p = physRef.current;
    const curH = BASE_CHIBI_HEIGHT * scaleRef.current;
    const headCenterY = p.y - curH * 0.55;
    p.pointerNormX = Math.max(-1, Math.min(1, (px - p.x) / 140));
    p.pointerNormY = Math.max(-1, Math.min(1, (py - headCenterY) / 140));
    p.lastStagePointerTime = performance.now();
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handleStagePointerMove}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="absolute inset-0 z-10 w-full h-full overflow-hidden select-none"
    >
      {/* Footstep White Dust Puffs (走路腳底灰塵煙霧粒子) */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        {dustPuffs.map((d) => (
          <div
            key={d.id}
            style={{
              left: `${d.x}px`,
              top: `${d.y}px`,
              width: `${d.size}px`,
              height: `${d.size}px`,
            }}
            className="absolute rounded-full bg-white/65 blur-[1px] animate-dust-puff"
          />
        ))}
      </div>

      {/* Floating Heart & Note Particles */}
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
        {hearts.map((h) => (
          <div
            key={h.id}
            style={{
              left: `${h.x}px`,
              top: `${h.y}px`,
              fontSize: `${h.size}px`,
              color: h.color,
            }}
            className="absolute animate-float-heart"
          >
            {h.symbol || '❤️'}
          </div>
        ))}
      </div>

      {/* Overhead Manga Speech Bubble with Viewport Clamping & Independent Tail */}
      <div
        ref={bubbleDomRef}
        className="absolute z-30 pointer-events-none flex flex-col items-center"
        style={{
          left: '195px',
          top: '560px',
          width: 'max-content',
          maxWidth: '216px',
          transform: 'translate(-50%, -100%)',
        }}
      >
        {/* 🎁 定時散步撿寶：跳動發光的「驚喜禮物盒」按鈕（每隔 3～5 分鐘在頭頂冒出，點擊立即領取 1～3 個小魚乾） */}
        {hasWalkingGiftBox && !isStudying && !isOboIntruding && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              const p = physRef.current;
              spawnHeart(p.x, p.y, 6);
              triggerJellyImpulse(1.38, 0.65);
              p.vy = -4.2;
              p.expr = 'HAPPY';
              p.exprResetTime = performance.now() + 3600;
              setExpression('HAPPY');
              onClaimWalkingGiftBox?.();
            }}
            className="pointer-events-auto mb-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 text-white text-[11px] font-bold border border-white/60 shadow-[0_6px_20px_rgba(244,63,94,0.45)] flex items-center gap-1.5 animate-bounce active:scale-95 transition cursor-pointer"
            title={t('stage.giftBoxBtn')}
          >
            <span className="whitespace-nowrap">
              {t('stage.giftBoxBtn')}
            </span>
          </button>
        )}

        {/* 好感度升級里程碑 & 驚喜送禮 輕量獲得提示 */}
        {floatingRewardToast && (
          <div
            key={floatingRewardToast.id}
            className={`mb-2 px-3.5 py-1.5 rounded-2xl border shadow-xl animate-bubble-pop flex flex-col items-center text-center backdrop-blur-xl ${
              floatingRewardToast.isLevelUp
                ? 'bg-gradient-to-r from-rose-500/95 via-pink-500/95 to-amber-400/95 text-white border-white/50 shadow-[0_8px_24px_rgba(244,63,94,0.45)]'
                : 'bg-[#0e1322]/90 text-amber-200 border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
            }`}
          >
            <div className="text-[11px] font-bold whitespace-nowrap flex items-center gap-1">
              <span>{floatingRewardToast.text}</span>
            </div>
            {floatingRewardToast.subtext && (
              <div className="text-[9px] font-medium opacity-90 whitespace-nowrap mt-0.5">
                {floatingRewardToast.subtext}
              </div>
            )}
          </div>
        )}

        {speechBubble && speechBubble.text.trim() && (
          <div
            key={speechBubble.id}
            data-no-i18n="true"
            translate="no"
            className="animate-bubble-pop relative px-4 py-2.5 rounded-[20px] bg-white/92 backdrop-blur-xl text-slate-800 border border-white/80 shadow-[0_10px_28px_rgba(15,23,42,0.18)]"
            style={{
              width: 'max-content',
              maxWidth: '220px',
              minWidth: isBubbleThinking ? '72px' : '116px',
            }}
          >
            <p
              data-no-i18n="true"
              translate="no"
              className={`text-[12px] font-semibold leading-relaxed text-slate-800 m-0 break-words whitespace-normal text-center ${
                isBubbleThinking ? 'animate-pulse text-sm' : ''
              }`}
            >
              {speechBubble.text}
            </p>
            <div
              ref={bubbleArrowRef}
              className="absolute left-1/2 -bottom-1.5 w-3 h-3 bg-white/92 rounded-[2px]"
              style={{ transform: 'translateX(-50%) rotate(45deg)' }}
            />
          </div>
        )}

        {pettingProgress > 0 && (
          <div className="mt-2 mx-auto w-28 bg-[#0d1220]/80 backdrop-blur-xl px-2.5 py-1 rounded-full border border-white/15 flex items-center gap-1.5 shadow-lg">
            <span className="text-[10px]">🥰</span>
            <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-75"
                style={{ width: `${pettingProgress}%` }}
              />
            </div>
          </div>
        )}

        {comboPokes >= 2 && pettingProgress === 0 && (
          <div className="mt-1.5 mx-auto w-fit px-2.5 py-0.5 rounded-full bg-rose-500/90 backdrop-blur-md text-white text-[10px] font-bold shadow-md">
            {comboPokes >= 5
              ? t('stage.angryBadge', { count: comboPokes })
              : t('stage.pokeBadge', { count: comboPokes })}
          </div>
        )}
      </div>

      {/* 🔥 實體動態柴火營火 (Animated Cozy Campfire) ＆ 溫暖橘黃色火光照明 (Warm Firelight Glow) */}
      {ambientMode === 'campfire' && (
        <div
          className="absolute inset-0 pointer-events-none z-15 overflow-hidden"
          aria-hidden="true"
        >
          {/* 1. 投射在角色與地面上的大範圍溫暖橘黃色呼吸火光暈 (radial-gradient) */}
          <div
            className="absolute campfire-glow-pulse"
            style={{
              left: '50%',
              bottom: '12px',
              width: '380px',
              height: '210px',
              transform: 'translateX(-38%)',
              background:
                'radial-gradient(ellipse at 58% 72%, rgba(255, 152, 0, 0.55) 0%, rgba(255, 87, 34, 0.32) 42%, rgba(255, 238, 88, 0.12) 68%, transparent 85%)',
            }}
          />

          {/* 2. 放在角色右下側/身旁地板上的 Q 版立體柴火營火實體物件 */}
          <div
            className="absolute flex flex-col items-center"
            style={{
              left: 'min(calc(50% + 54px), calc(100% - 142px))',
              bottom: '44px',
              width: '132px',
              height: '148px',
            }}
          >
            {/* 不斷從火堆中往上飄散並漸漸消失的溫暖火星粒子 (Sparks) */}
            {Array.from({ length: 14 }).map((_, i) => {
              const offsetX = 28 + ((i * 11) % 76);
              const size = 3.5 + (i % 3) * 2;
              const delay = (i * 0.21) % 2.4;
              const duration = 1.45 + (i % 4) * 0.35;
              const sparkColors = ['#FFEE58', '#FF9800', '#FF5722', '#FFD54F'];
              const color = sparkColors[i % sparkColors.length];
              return (
                <span
                  key={`campfire-spark-${i}`}
                  style={{
                    left: `${offsetX}px`,
                    bottom: '48px',
                    width: `${size}px`,
                    height: `${size}px`,
                    backgroundColor: color,
                    boxShadow: `0 0 8px ${color}, 0 0 14px #FF5722`,
                    animation: `campfireSparkRise ${duration}s ease-out ${delay}s infinite`,
                  }}
                  className="absolute rounded-full"
                />
              );
            })}

            {/* 營火底座強光暈 */}
            <div
              className="absolute bottom-1 w-32 h-11 rounded-full campfire-glow-pulse"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255, 238, 88, 0.72) 0%, rgba(255, 152, 0, 0.48) 50%, rgba(255, 87, 34, 0) 80%)',
              }}
            />

            {/* 精緻 SVG 立體營火：石頭圍圈 + 交叉深棕色木柴 + 三層搖曳跳動動態火焰 */}
            <svg
              viewBox="0 0 140 150"
              className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(255,152,0,0.65)]"
            >
              <defs>
                <radialGradient id="firePitGlow" cx="50%" cy="75%" r="55%">
                  <stop offset="0%" stopColor="#FFEE58" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#FF9800" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FF5722" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* 地面火坑暖光 */}
              <ellipse cx="70" cy="126" rx="58" ry="18" fill="url(#firePitGlow)" />

              {/* 後排石頭圍圈 */}
              <ellipse
                cx="34"
                cy="118"
                rx="13"
                ry="8.5"
                fill="#546E7A"
                stroke="#2B1B17"
                strokeWidth="3"
              />
              <ellipse
                cx="106"
                cy="118"
                rx="13"
                ry="8.5"
                fill="#546E7A"
                stroke="#2B1B17"
                strokeWidth="3"
              />

              {/* 交叉堆疊的深棕色木柴 (Logs) */}
              <g>
                {/* 左下斜向右上深棕木柴 */}
                <g transform="rotate(-22 70 116)">
                  <rect
                    x="22"
                    y="107"
                    width="96"
                    height="17"
                    rx="8"
                    fill="#4E342E"
                    stroke="#2B1B17"
                    strokeWidth="3.2"
                  />
                  <path
                    d="M34 112 H96 M44 118 H86"
                    stroke="#3E2723"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="26"
                    cy="115.5"
                    rx="4.5"
                    ry="7.5"
                    fill="#8D6E63"
                    stroke="#2B1B17"
                    strokeWidth="2.4"
                  />
                </g>

                {/* 右下斜向左上深棕木柴 */}
                <g transform="rotate(22 70 116)">
                  <rect
                    x="22"
                    y="107"
                    width="96"
                    height="17"
                    rx="8"
                    fill="#5D4037"
                    stroke="#2B1B17"
                    strokeWidth="3.2"
                  />
                  <path
                    d="M36 112 H98 M48 118 H88"
                    stroke="#3E2723"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="114"
                    cy="115.5"
                    rx="4.5"
                    ry="7.5"
                    fill="#A1887F"
                    stroke="#2B1B17"
                    strokeWidth="2.4"
                  />
                </g>

                {/* 中央橫向木炭與通紅火種 (Glowing Embers) */}
                <rect
                  x="36"
                  y="111"
                  width="68"
                  height="15"
                  rx="7.5"
                  fill="#3E2723"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <ellipse
                  cx="70"
                  cy="116"
                  rx="24"
                  ry="6.5"
                  fill="#FF3D00"
                  opacity="0.92"
                />
                <ellipse
                  cx="70"
                  cy="116"
                  rx="14"
                  ry="4"
                  fill="#FFEE58"
                  opacity="0.95"
                />
              </g>

              {/* 三層搖曳跳動的動態火焰 */}
              {/* 第 1 層：外層紅橘色火焰 (#FF5722) */}
              <g className="campfire-flame-outer">
                <path
                  d="M70 20 C88 42, 108 64, 102 92 C99 107, 86 118, 70 118 C54 118, 41 107, 38 92 C32 64, 52 42, 70 20 Z"
                  fill="#FF5722"
                  stroke="#2B1B17"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                {/* 左右躍動側火舌 */}
                <path
                  d="M42 98 C28 84, 30 62, 45 50 C42 68, 48 82, 54 96 Z"
                  fill="#FF5722"
                  stroke="#2B1B17"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M98 98 C112 84, 110 60, 94 48 C97 66, 91 82, 85 96 Z"
                  fill="#FF5722"
                  stroke="#2B1B17"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
              </g>

              {/* 第 2 層：中層亮橘色火焰 (#FF9800) */}
              <g className="campfire-flame-mid">
                <path
                  d="M70 36 C84 54, 96 72, 91 95 C88 107, 79 115, 70 115 C61 115, 52 107, 49 95 C44 72, 56 54, 70 36 Z"
                  fill="#FF9800"
                />
                <path
                  d="M52 96 C43 84, 45 68, 55 58 C53 72, 57 84, 62 94 Z"
                  fill="#FF9800"
                />
                <path
                  d="M88 96 C97 84, 95 66, 84 56 C86 70, 82 84, 78 94 Z"
                  fill="#FF9800"
                />
              </g>

              {/* 第 3 層：內芯暖黃色火焰 (#FFEE58) */}
              <g className="campfire-flame-core">
                <path
                  d="M70 56 C79 69, 85 82, 82 98 C80 107, 75 113, 70 113 C65 113, 60 107, 58 98 C55 82, 61 69, 70 56 Z"
                  fill="#FFEE58"
                />
                <ellipse cx="70" cy="98" rx="7" ry="10" fill="#FFFDE7" />
                <circle cx="58" cy="44" r="3.5" fill="#FFEE58" />
                <circle cx="83" cy="39" r="3" fill="#FF9800" />
              </g>

              {/* 前排立體石頭圍圈（帶暖橘色火光反光） */}
              <g>
                <ellipse
                  cx="26"
                  cy="127"
                  rx="14"
                  ry="9.5"
                  fill="#607D8B"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <path
                  d="M20 123 Q26 120 33 123"
                  stroke="#FFAB40"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />

                <ellipse
                  cx="48"
                  cy="133"
                  rx="15"
                  ry="10"
                  fill="#78909C"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <path
                  d="M41 128 Q48 125 56 128"
                  stroke="#FFAB40"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />

                <ellipse
                  cx="70"
                  cy="135"
                  rx="16"
                  ry="10.5"
                  fill="#607D8B"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <path
                  d="M62 129 Q70 126 78 129"
                  stroke="#FFD54F"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />

                <ellipse
                  cx="92"
                  cy="133"
                  rx="15"
                  ry="10"
                  fill="#78909C"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <path
                  d="M85 128 Q92 125 99 128"
                  stroke="#FFAB40"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />

                <ellipse
                  cx="114"
                  cy="127"
                  rx="14"
                  ry="9.5"
                  fill="#607D8B"
                  stroke="#2B1B17"
                  strokeWidth="3"
                />
                <path
                  d="M107 123 Q114 120 120 123"
                  stroke="#FFAB40"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* Q-Version Chibi Physics Entity */}
      <div
        ref={chibiDomRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        style={{
          width: `${currentChibiWidth}px`,
          height: `${currentChibiHeight}px`,
          willChange: 'transform',
        }}
        className="absolute top-0 left-0 z-20 cursor-grab active:cursor-grabbing flex items-end justify-center touch-none select-none"
      >
        {isShakeDizzy && (
          <div
            className="pointer-events-none absolute -top-5 left-1/2 z-30 flex items-center gap-1.5 select-none animate-dizzy-halo"
            style={{ filter: 'drop-shadow(0 2px 8px rgba(251,191,36,0.75))' }}
          >
            <span className="text-lg animate-orbit-star-1">💫</span>
            <span className="text-2xl animate-dizzy-spin">💫</span>
            <span className="text-base animate-orbit-star-2">✨</span>
          </div>
        )}
        <div
          className={`w-full h-full flex items-end justify-center ${
            isShakeDizzy ? 'animate-shake-dizzy-sway' : ''
          }`}
        >
          <PhoebeChibiSvg
            character={character}
            expression={expression}
            behaviorState={behaviorState}
            facing={facing}
            physicsTransformRef={physicsTransformRef}
            isTalking={Boolean(speechBubble) && isTypingBubble}
            isStudying={isStudying}
          />
        </div>
      </div>
    </div>
  );
};
