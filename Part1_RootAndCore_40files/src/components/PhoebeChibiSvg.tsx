import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CharacterProfile,
  ChibiBehaviorState,
  ChibiExpression,
} from '../types/chibi';
import { MIO_DEFAULT_SPRITES } from '../services/characterCachePoolService';
import {
  createOboLive2DState,
  OboLive2DRuntimeState,
  renderOboOwlLive2DFrame,
} from './OboOwlLive2DRig';

function isValidLoadedImage(
  img: HTMLImageElement | null | undefined
): img is HTMLImageElement {
  return Boolean(
    img &&
      img.complete &&
      img.naturalWidth > 0 &&
      img.naturalHeight > 0
  );
}

function pickValidSprite(
  ...candidates: Array<HTMLImageElement | null | undefined>
): HTMLImageElement | null {
  for (const img of candidates) {
    if (isValidLoadedImage(img)) return img;
  }
  return null;
}

export interface PhysicsTransformState {
  jellyScaleX: number;
  jellyScaleY: number;
  pendulumRad: number;
  pointerNormX?: number;
  pointerNormY?: number;
  teleportProgress?: number;
}

interface PhoebeChibiSvgProps {
  character: CharacterProfile;
  expression: ChibiExpression;
  behaviorState: ChibiBehaviorState;
  facing: 1 | -1;
  jellyScaleX?: number;
  jellyScaleY?: number;
  pendulumRad?: number;
  physicsTransformRef?: React.MutableRefObject<PhysicsTransformState>;
  isTalking: boolean;
  isStudying?: boolean;
}

const PhoebeChibiSvgInner: React.FC<PhoebeChibiSvgProps> = ({
  character,
  expression,
  behaviorState,
  facing,
  jellyScaleX = 1,
  jellyScaleY = 1,
  pendulumRad = 0,
  physicsTransformRef,
  isTalking,
  isStudying = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const live2dStateRef = useRef<OboLive2DRuntimeState>(createOboLive2DState());

  // Store loaded HTMLImageElements for 4/5-pose or 17-pose Live2D Sprite Sheets
  const spriteImagesRef = useRef<{
    normal: HTMLImageElement | null;
    happy: HTMLImageElement | null;
    panic: HTMLImageElement | null;
    angry: HTMLImageElement | null;
    dizzy: HTMLImageElement | null;
    smug: HTMLImageElement | null;
    confused: HTMLImageElement | null;
    sad: HTMLImageElement | null;
    shy: HTMLImageElement | null;
    sleepy: HTMLImageElement | null;
    peace: HTMLImageElement | null;
    music: HTMLImageElement | null;
    speechless: HTMLImageElement | null;
    dismissive: HTMLImageElement | null;
    grumpy: HTMLImageElement | null;
    sigh: HTMLImageElement | null;
    sweat: HTMLImageElement | null;
  }>({
    normal: null,
    happy: null,
    panic: null,
    angry: null,
    dizzy: null,
    smug: null,
    confused: null,
    sad: null,
    shy: null,
    sleepy: null,
    peace: null,
    music: null,
    speechless: null,
    dismissive: null,
    grumpy: null,
    sigh: null,
    sweat: null,
  });

  const loadedCharacterIdRef = useRef<string>('');
  const [spriteLoadFailed, setSpriteLoadFailed] = useState<boolean>(false);
  const [manualRetrySeq, setManualRetrySeq] = useState<number>(0);

  const spriteUrlSignature = useMemo(() => {
    const s = character.spriteSheet;
    return JSON.stringify([
      character.id,
      character.avatarDataUrl || '',
      s?.idle || '',
      s?.normal || '',
      s?.happy || '',
      s?.panic || '',
      s?.angry || '',
      s?.dizzy || '',
      s?.smug || '',
      s?.confused || '',
      s?.sad || '',
      s?.shy || '',
      s?.sleepy || '',
      s?.peace || '',
      s?.music || '',
      s?.speechless || '',
      s?.dismissive || '',
      s?.grumpy || '',
      s?.sigh || '',
      s?.sweat || '',
    ]);
  }, [
    character.id,
    character.avatarDataUrl,
    character.spriteSheet?.idle,
    character.spriteSheet?.normal,
    character.spriteSheet?.happy,
    character.spriteSheet?.panic,
    character.spriteSheet?.angry,
    character.spriteSheet?.dizzy,
    character.spriteSheet?.smug,
    character.spriteSheet?.confused,
    character.spriteSheet?.sad,
    character.spriteSheet?.shy,
    character.spriteSheet?.sleepy,
    character.spriteSheet?.peace,
    character.spriteSheet?.music,
    character.spriteSheet?.speechless,
    character.spriteSheet?.dismissive,
    character.spriteSheet?.grumpy,
    character.spriteSheet?.sigh,
    character.spriteSheet?.sweat,
  ]);

  // Load images ONLY when character ID or actual sprite URLs change (never reload on affection/metadata object clones!)
  useEffect(() => {
    // 重要：此 <canvas> 僅繪製角色立繪、絕不讀取像素 (getImageData/toDataURL)，
    // 嚴禁設定 img.crossOrigin = 'anonymous'，避免與頂部欄/收藏櫃一般 <img> 撞上 Chromium 非 CORS HTTP 快取毒化導致偶發 onerror 角色變透明！
    const loadImg = (
      src: string | null | undefined,
      bustCache = false
    ): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const cleanSrc = typeof src === 'string' ? src.trim() : '';
        if (!cleanSrc) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          resolve(isValidLoadedImage(img) ? img : null);
        };
        img.onerror = () => resolve(null);
        if (bustCache && /^https?:\/\//i.test(cleanSrc)) {
          const sep = cleanSrc.includes('?') ? '&' : '?';
          img.src = `${cleanSrc}${sep}_retry=${Date.now()}`;
        } else {
          img.src = cleanSrc;
        }
      });

    let cancelled = false;
    let retryTimer: number | null = null;
    let retryAttempt = 0;
    const isSameCharacter = loadedCharacterIdRef.current === character.id;
    if (!isSameCharacter) {
      live2dStateRef.current = createOboLive2DState();
    }

    const keepIfSame = (
      nextImg: HTMLImageElement | null,
      prevImg: HTMLImageElement | null
    ): HTMLImageElement | null => {
      if (isValidLoadedImage(nextImg)) return nextImg;
      if (isSameCharacter && isValidLoadedImage(prevImg)) return prevImg;
      return null;
    };

    async function prepareSprites(bustCache = false): Promise<boolean> {
      const prev = spriteImagesRef.current;

      // Case 1: Character has a multi-pose Sprite Sheet (4, 5, or 17 poses)
      if (character.spriteSheet) {
        const s = character.spriteSheet;
        const idleSrc =
          s.idle ||
          s.normal ||
          character.avatarDataUrl ||
          MIO_DEFAULT_SPRITES.idle;
        const happySrc = s.happy || idleSrc;
        const panicSrc = s.panic || idleSrc;
        const angrySrc = s.angry || idleSrc;
        const dizzySrc = s.dizzy || panicSrc;
        const [
          rawNormal,
          rawHappy,
          rawPanic,
          rawAngry,
          rawDizzy,
          rawSmug,
          rawConfused,
          rawSad,
          rawShy,
          rawSleepy,
          rawPeace,
          rawMusic,
          rawSpeechless,
          rawDismissive,
          rawGrumpy,
          rawSigh,
          rawSweat,
        ] = await Promise.all([
          loadImg(idleSrc, bustCache),
          loadImg(happySrc, bustCache),
          loadImg(panicSrc, bustCache),
          loadImg(angrySrc, bustCache),
          loadImg(dizzySrc, bustCache),
          s.smug ? loadImg(s.smug, bustCache) : Promise.resolve(null),
          s.confused ? loadImg(s.confused, bustCache) : Promise.resolve(null),
          s.sad ? loadImg(s.sad, bustCache) : Promise.resolve(null),
          s.shy ? loadImg(s.shy, bustCache) : Promise.resolve(null),
          s.sleepy ? loadImg(s.sleepy, bustCache) : Promise.resolve(null),
          s.peace ? loadImg(s.peace, bustCache) : Promise.resolve(null),
          s.music ? loadImg(s.music, bustCache) : Promise.resolve(null),
          s.speechless ? loadImg(s.speechless, bustCache) : Promise.resolve(null),
          s.dismissive ? loadImg(s.dismissive, bustCache) : Promise.resolve(null),
          s.grumpy ? loadImg(s.grumpy, bustCache) : Promise.resolve(null),
          s.sigh ? loadImg(s.sigh, bustCache) : Promise.resolve(null),
          s.sweat ? loadImg(s.sweat, bustCache) : Promise.resolve(null),
        ]);
        if (cancelled) return true;

        const normal = pickValidSprite(
          keepIfSame(rawNormal, prev.normal),
          rawHappy,
          rawPanic,
          rawAngry,
          rawDizzy
        );
        const happy = pickValidSprite(keepIfSame(rawHappy, prev.happy), normal);
        const panic = pickValidSprite(keepIfSame(rawPanic, prev.panic), normal);
        const angry = pickValidSprite(keepIfSame(rawAngry, prev.angry), normal);
        const dizzy = pickValidSprite(keepIfSame(rawDizzy, prev.dizzy), panic, normal);

        // 僅在取得至少一張有效圖片或已切換為新角色時更新，避免暫時離線把原本好好的立繪覆寫為空！
        if (normal || !isSameCharacter) {
          spriteImagesRef.current = {
            normal,
            happy,
            panic,
            angry,
            dizzy,
            smug: pickValidSprite(keepIfSame(rawSmug, prev.smug), normal),
            confused: pickValidSprite(keepIfSame(rawConfused, prev.confused), normal),
            sad: pickValidSprite(keepIfSame(rawSad, prev.sad), dizzy, panic, normal),
            shy: pickValidSprite(keepIfSame(rawShy, prev.shy), happy, normal),
            sleepy: pickValidSprite(keepIfSame(rawSleepy, prev.sleepy), normal),
            peace: pickValidSprite(keepIfSame(rawPeace, prev.peace), happy, normal),
            music: pickValidSprite(keepIfSame(rawMusic, prev.music), happy, normal),
            speechless: pickValidSprite(
              keepIfSame(rawSpeechless, prev.speechless),
              rawSmug,
              normal
            ),
            dismissive: pickValidSprite(
              keepIfSame(rawDismissive, prev.dismissive),
              normal
            ),
            grumpy: pickValidSprite(keepIfSame(rawGrumpy, prev.grumpy), angry, normal),
            sigh: pickValidSprite(keepIfSame(rawSigh, prev.sigh), rawSleepy, normal),
            sweat: pickValidSprite(keepIfSame(rawSweat, prev.sweat), panic, normal),
          };
          if (normal) {
            loadedCharacterIdRef.current = character.id;
          }
        }

        const missingCore =
          !isValidLoadedImage(rawNormal) ||
          (Boolean(s.happy) && !isValidLoadedImage(rawHappy)) ||
          (Boolean(s.angry) && !isValidLoadedImage(rawAngry)) ||
          (Boolean(s.panic) && !isValidLoadedImage(rawPanic));
        return !missingCore;
      }

      // Case 2: Character has a single intact transparent PNG (Default AI mode)
      if (character.avatarDataUrl) {
        const rawSingle = await loadImg(character.avatarDataUrl, bustCache);
        if (cancelled) return true;
        const single = keepIfSame(rawSingle, prev.normal);
        if (single || !isSameCharacter) {
          spriteImagesRef.current = {
            normal: single,
            happy: single,
            panic: single,
            angry: single,
            dizzy: single,
            smug: single,
            confused: single,
            sad: single,
            shy: single,
            sleepy: single,
            peace: single,
            music: single,
            speechless: single,
            dismissive: single,
            grumpy: single,
            sigh: single,
            sweat: single,
          };
          if (single) {
            loadedCharacterIdRef.current = character.id;
          }
        }
        return isValidLoadedImage(rawSingle);
      }

      // Case 3: Built-in Default Initial Character「水月澪 (Mio)」(Q-version pose PNGs)
      const [rawNormal, rawHappy, rawPanic, rawAngry, rawDizzy] =
        await Promise.all([
          loadImg(MIO_DEFAULT_SPRITES.idle, bustCache),
          loadImg(MIO_DEFAULT_SPRITES.happy, bustCache),
          loadImg(MIO_DEFAULT_SPRITES.panic, bustCache),
          loadImg(MIO_DEFAULT_SPRITES.angry, bustCache),
          loadImg(MIO_DEFAULT_SPRITES.dizzy || MIO_DEFAULT_SPRITES.panic, bustCache),
        ]);
      if (cancelled) return true;
      const normal = pickValidSprite(
        keepIfSame(rawNormal, prev.normal),
        rawHappy,
        rawPanic,
        rawAngry,
        rawDizzy
      );
      const happy = pickValidSprite(keepIfSame(rawHappy, prev.happy), normal);
      const panic = pickValidSprite(keepIfSame(rawPanic, prev.panic), normal);
      const angry = pickValidSprite(keepIfSame(rawAngry, prev.angry), normal);
      const dizzy = pickValidSprite(keepIfSame(rawDizzy, prev.dizzy), panic, normal);
      if (normal || !isSameCharacter) {
        spriteImagesRef.current = {
          normal,
          happy,
          panic,
          angry,
          dizzy,
          smug: normal,
          confused: normal,
          sad: dizzy,
          shy: happy,
          sleepy: normal,
          peace: happy,
          music: happy,
          speechless: normal,
          dismissive: normal,
          grumpy: angry,
          sigh: normal,
          sweat: panic,
        };
        if (normal) {
          loadedCharacterIdRef.current = character.id;
        }
      }
      return isValidLoadedImage(rawNormal);
    }

    const runLoadWithRetry = async (bustCache = false) => {
      const allLoaded = await prepareSprites(bustCache);
      if (cancelled) return;
      if (isValidLoadedImage(spriteImagesRef.current.normal)) {
        setSpriteLoadFailed(false);
      }
      if (allLoaded) return;
      if (retryAttempt < 3) {
        const delayMs = [1500, 4000, 9000][retryAttempt] ?? 9000;
        retryAttempt += 1;
        retryTimer = window.setTimeout(() => {
          if (!cancelled) {
            void runLoadWithRetry(true);
          }
        }, delayMs);
      } else if (!isValidLoadedImage(spriteImagesRef.current.normal)) {
        // P1-19 FIX: Never leave canvas permanently invisible if all retries fail — show visible tap-to-retry fallback!
        setSpriteLoadFailed(true);
      }
    };

    const handleNetworkOrResumeRetry = () => {
      if (cancelled) return;
      const currentSprites = spriteImagesRef.current;
      if (
        !isValidLoadedImage(currentSprites.normal) ||
        loadedCharacterIdRef.current !== character.id
      ) {
        retryAttempt = 0;
        setSpriteLoadFailed(false);
        void runLoadWithRetry(true);
      }
    };

    setSpriteLoadFailed(false);
    void runLoadWithRetry(manualRetrySeq > 0);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleNetworkOrResumeRetry);
      window.addEventListener('chibimate-native-resume', handleNetworkOrResumeRetry);
    }

    return () => {
      cancelled = true;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleNetworkOrResumeRetry);
        window.removeEventListener('chibimate-native-resume', handleNetworkOrResumeRetry);
      }
    };
  }, [spriteUrlSignature, manualRetrySeq]);

  const useLive2DRig = Boolean(
    character.hasLive2DRig || character.id === 'paid-obo-owl'
  );

  // Keep latest props in a ref so the 60fps requestAnimationFrame loop never stutters or restarts
  const propsRef = useRef({
    expression,
    behaviorState,
    facing,
    jellyScaleX,
    jellyScaleY,
    pendulumRad,
    physicsTransformRef,
    isTalking,
    isStudying,
    useLive2DRig,
  });
  propsRef.current = {
    expression,
    behaviorState,
    facing,
    jellyScaleX,
    jellyScaleY,
    pendulumRad,
    physicsTransformRef,
    isTalking,
    isStudying,
    useLive2DRig,
  };

  // === 60FPS WHOLE-IMAGE JELLY MATRIX TRANSFORMATION & OUTER EMOTION PARTICLE ENGINE ===
  useEffect(() => {
    let rafId: number;
    let isRunning = true;
    let cachedCanvas: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;

    const renderFrame = (t: number) => {
      if (!isRunning) return;
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas !== cachedCanvas || !cachedCtx) {
          cachedCanvas = canvas;
          cachedCtx = canvas.getContext('2d');
        }
        const ctx = cachedCtx;
        if (ctx) {
          const cw = 260;
          const ch = 260;
          // 啟用 2x HiDPI 超採樣與最高品質雙三次平滑插值，並每幀強制重置透明度/陰影/合成模式，杜絕異常殘留造成角色透明消失
          ctx.setTransform(2, 0, 0, 2, 0, 0);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          ctx.shadowBlur = 0;
          ctx.shadowColor = 'transparent';
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';
          ctx.clearRect(0, 0, cw, ch);

          const {
            expression: expr,
            behaviorState: state,
            facing: dir,
            jellyScaleX: propScaleX,
            jellyScaleY: propScaleY,
            pendulumRad: propPendulumRad,
            physicsTransformRef: activePhysRef,
            isTalking: talking,
            isStudying: studying,
            useLive2DRig: isLive2D,
          } = propsRef.current;
          const physSnapshot = activePhysRef?.current;
          const rawImpScaleX = physSnapshot ? physSnapshot.jellyScaleX : propScaleX;
          const rawImpScaleY = physSnapshot ? physSnapshot.jellyScaleY : propScaleY;
          const rawDragSwingRad = physSnapshot ? physSnapshot.pendulumRad : propPendulumRad;
          const impScaleX =
            Number.isFinite(rawImpScaleX) && rawImpScaleX > 0.2 && rawImpScaleX < 3
              ? rawImpScaleX
              : 1;
          const impScaleY =
            Number.isFinite(rawImpScaleY) && rawImpScaleY > 0.2 && rawImpScaleY < 3
              ? rawImpScaleY
              : 1;
          const dragSwingRad =
            Number.isFinite(rawDragSwingRad) && Math.abs(rawDragSwingRad) < 3
              ? rawDragSwingRad
              : 0;

          const sprites = spriteImagesRef.current;
          let activeImg: HTMLImageElement | null = pickValidSprite(sprites.normal);
          let activeSpriteKey = 'normal';

          if (state === 'DRAGGING' || expr === 'PANIC') {
            activeImg = pickValidSprite(sprites.panic, sprites.normal);
            activeSpriteKey = 'panic';
          } else if (expr === 'DIZZY') {
            activeImg = pickValidSprite(sprites.dizzy, sprites.panic, sprites.normal);
            activeSpriteKey = 'dizzy';
          } else if (expr === 'ANGRY' || state === 'ANGRY_PROTEST') {
            activeImg = pickValidSprite(sprites.angry, sprites.normal);
            activeSpriteKey = 'angry';
          } else if (expr === 'SMUG') {
            activeImg = pickValidSprite(sprites.smug, sprites.normal);
            activeSpriteKey = 'smug';
          } else if (expr === 'CONFUSED') {
            activeImg = pickValidSprite(sprites.confused, sprites.normal);
            activeSpriteKey = 'confused';
          } else if (expr === 'SAD') {
            activeImg = pickValidSprite(sprites.sad, sprites.dizzy, sprites.normal);
            activeSpriteKey = 'sad';
          } else if (expr === 'SHY') {
            activeImg = pickValidSprite(sprites.shy, sprites.happy, sprites.normal);
            activeSpriteKey = 'shy';
          } else if (expr === 'SLEEPY') {
            activeImg = pickValidSprite(sprites.sleepy, sprites.normal);
            activeSpriteKey = 'sleepy';
          } else if (expr === 'PEACE') {
            activeImg = pickValidSprite(sprites.peace, sprites.happy, sprites.normal);
            activeSpriteKey = 'peace';
          } else if (expr === 'MUSIC') {
            activeImg = pickValidSprite(sprites.music, sprites.happy, sprites.normal);
            activeSpriteKey = 'music';
          } else if (expr === 'SPEECHLESS') {
            activeImg = pickValidSprite(sprites.speechless, sprites.smug, sprites.normal);
            activeSpriteKey = 'speechless';
          } else if (expr === 'DISMISSIVE') {
            activeImg = pickValidSprite(sprites.dismissive, sprites.normal);
            activeSpriteKey = 'dismissive';
          } else if (expr === 'GRUMPY') {
            activeImg = pickValidSprite(sprites.grumpy, sprites.angry, sprites.normal);
            activeSpriteKey = 'grumpy';
          } else if (expr === 'SIGH') {
            activeImg = pickValidSprite(sprites.sigh, sprites.sleepy, sprites.normal);
            activeSpriteKey = 'sigh';
          } else if (expr === 'SWEAT') {
            activeImg = pickValidSprite(sprites.sweat, sprites.panic, sprites.normal);
            activeSpriteKey = 'sweat';
          } else if (
            expr === 'HAPPY' ||
            (!isLive2D && (state === 'WALK_LEFT' || state === 'WALK_RIGHT'))
          ) {
            activeImg = pickValidSprite(sprites.happy, sprites.normal);
            activeSpriteKey = 'happy';
          } else if (isLive2D && (state === 'WALK_LEFT' || state === 'WALK_RIGHT')) {
            activeImg = pickValidSprite(sprites.peace, sprites.normal);
            activeSpriteKey = 'peace';
          }

          // 最終兜底：若目標表情圖與 normal 皆失效，掃描任何已載入成功的姿勢圖，避免整張畫布被清空成透明！
          if (!isValidLoadedImage(activeImg)) {
            activeImg = pickValidSprite(...Object.values(sprites));
          }

          try {
          if (isLive2D && isValidLoadedImage(activeImg)) {
            const l2dState = live2dStateRef.current;
            const dtSec =
              l2dState.lastTimestamp > 0
                ? Math.min(0.05, Math.max(0.001, (t - l2dState.lastTimestamp) / 1000))
                : 1 / 60;
            l2dState.lastTimestamp = t;
            const rawTeleport = physSnapshot?.teleportProgress ?? 0;
            const safeTeleportProgress =
              Number.isFinite(rawTeleport) && rawTeleport >= 0 && rawTeleport <= 1
                ? rawTeleport
                : 0;
            renderOboOwlLive2DFrame(l2dState, {
              ctx,
              cw,
              ch,
              now: t,
              dtSec,
              expression: expr,
              behaviorState: state,
              facing: dir,
              impScaleX,
              impScaleY,
              dragSwingRad,
              isTalking: talking,
              isStudying: studying,
              pointerNormX: physSnapshot?.pointerNormX ?? 0,
              pointerNormY: physSnapshot?.pointerNormY ?? 0,
              teleportProgress: safeTeleportProgress,
              activeImg,
              spriteKey: activeSpriteKey,
            });
          } else {
          const imgW = activeImg ? activeImg.naturalWidth || activeImg.width : 0;
          const imgH = activeImg ? activeImg.naturalHeight || activeImg.height : 0;
          if (isValidLoadedImage(activeImg) && imgW > 0 && imgH > 0) {
            const isWalking =
              state === 'WALK_LEFT' || state === 'WALK_RIGHT';
            const isDragging = state === 'DRAGGING';
            const isAngry =
              state === 'ANGRY_PROTEST' || expr === 'ANGRY';
            const isHappy = expr === 'HAPPY';
            const isDizzy = expr === 'DIZZY';
            const isPanic = expr === 'PANIC' || isDragging;

            // 放大角色在畫布中的佔比（配合 Auto-Trim 緊密裁切後的角色本體，填滿約 88%~90% 空間）
            const targetH = 228;
            const maxW = 232;
            const imgAspect = imgW / imgH;
            let drawH = targetH;
            let drawW = drawH * imgAspect;
            if (drawW > maxW) {
              drawW = maxW;
              drawH = maxW / imgAspect;
            }

            const groundY = ch - 12;

            // === 1. COMPUTE WHOLE-IMAGE JELLY MATRIX PARAMETERS ===
            let scaleX = 1;
            let scaleY = 1;
            let rotation = 0;
            let jumpY = 0;
            let shakeX = 0;

            if (isDragging) {
              // DRAG（被抓起懸空）：以頭頂為軸心，鐘擺晃動 + 微幅拉長 (scaleX: 0.9, scaleY: 1.12) + 驚慌微幅發抖
              scaleX = 0.9;
              scaleY = 1.12;
              rotation = dragSwingRad;
              shakeX = Math.sin(t * 0.085) * 2.2;
            } else if (isWalking) {
              // WALK（溫和軟萌散步步態）：輕盈慢速散步，不躁動！
              const hopPhase = Math.abs(Math.sin(t * 0.009));
              jumpY = -hopPhase * 5.5;
              rotation = Math.sin(t * 0.009) * 0.06;
              const walkScaleX = 1.04 + (0.96 - 1.04) * hopPhase;
              const walkScaleY = 0.96 + (1.04 - 0.96) * hopPhase;
              scaleX = walkScaleX * impScaleX;
              scaleY = walkScaleY * impScaleY;
            } else {
              // IDLE / DROP / POKE / HAPPY / ANGRY：安靜坐好，輕微柔和呼吸
              const breathScaleX = 1 - Math.sin(t * 0.003) * 0.02;
              const breathScaleY = 1 + Math.sin(t * 0.003) * 0.02;
              scaleX = breathScaleX * impScaleX;
              scaleY = breathScaleY * impScaleY;

              if (isHappy) {
                // 摸頭開心：身體像果凍一樣左右開心地搖晃
                rotation = Math.sin(t * 0.01) * 0.095;
                scaleX *= 1 + Math.sin(t * 0.016) * 0.04;
                scaleY *= 1 - Math.sin(t * 0.016) * 0.04;
              } else if (talking) {
                // 說話時輕快Q彈點頭律動
                const talkBounce = Math.abs(Math.sin(t * 0.016));
                jumpY = -talkBounce * 5;
                scaleX *= 1 + (0.5 - talkBounce) * 0.04;
                scaleY *= 1 - (0.5 - talkBounce) * 0.04;
              }

              if (isAngry) {
                // 連戳生氣：快速左右震動
                shakeX = Math.sin(t * 0.075) * 4.5;
                rotation = Math.sin(t * 0.035) * 0.06;
              } else if (isPanic) {
                shakeX = Math.sin(t * 0.08) * 2.0;
              }
            }

            // === 2. GROUND SHADOW (scales dynamically with jump height & squash width) ===
            if (!isDragging) {
              const shadowScale = Math.max(0.55, 1 + jumpY / 42) * scaleX;
              ctx.save();
              ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
              ctx.beginPath();
              ctx.ellipse(
                cw / 2 + shakeX * 0.3,
                groundY + 2,
                42 * shadowScale,
                7.5 * Math.max(0.6, 1 + jumpY / 50),
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();
              ctx.restore();
            }

            // === 3. DRAW 100% INTACT WHOLE CHARACTER IMAGE (ZERO SLICING, ZERO FACE OVERLAYS, ZERO COLOR SHIFT) ===
            ctx.save();
            if (isAngry) {
              // 連戳生氣：外圍散發淡淡生氣紅光陰影（使用硬體加速陰影取代昂貴 ctx.filter）
              ctx.shadowColor = 'rgba(239, 68, 68, 0.75)';
              ctx.shadowBlur = 12;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 0;
            } else {
              ctx.shadowColor = 'rgba(15, 23, 42, 0.42)';
              ctx.shadowBlur = 14;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 8;
            }

            if (isDragging) {
              // Anchor: top-center (finger grab point at top of head)
              const topAnchorX = cw / 2 + shakeX;
              const topAnchorY = groundY - drawH + 14;
              ctx.translate(topAnchorX, topAnchorY);
              ctx.rotate(rotation);
              ctx.scale(scaleX * dir, scaleY);
              ctx.drawImage(
                activeImg,
                0,
                0,
                activeImg.width,
                activeImg.height,
                -drawW / 2,
                0,
                drawW,
                drawH
              );
            } else {
              // Anchor: bottom-center (feet on ground + jumpY)
              const bottomAnchorX = cw / 2 + shakeX;
              const bottomAnchorY = groundY + jumpY;
              ctx.translate(bottomAnchorX, bottomAnchorY);
              ctx.rotate(rotation);
              ctx.scale(scaleX * dir, scaleY);
              ctx.drawImage(
                activeImg,
                0,
                0,
                activeImg.width,
                activeImg.height,
                -drawW / 2,
                -drawH,
                drawW,
                drawH
              );
            }
            ctx.restore();

            // === 4. OUTER EMOTION EFFECTS (DRAWN STRICTLY OUTSIDE THE BODY, NEVER COVERING THE FACE!) ===
            const currentHeight = drawH * scaleY;
            const headTopY = groundY + jumpY - currentHeight;
            const outerLeftX = cw / 2 - (drawW * scaleX) / 2 - 14;
            const outerRightX = cw / 2 + (drawW * scaleX) / 2 + 14;

            // (A) 被抓起/驚慌：頭頂左右兩側外側噴出藍色汗珠 💦
            if (isPanic) {
              ctx.save();
              const dropPhase1 = ((t * 0.0032) % 1);
              const dropPhase2 = (((t * 0.0032) + 0.5) % 1);

              const drawOuterSweatDrop = (
                startX: number,
                startY: number,
                dirX: number,
                phase: number
              ) => {
                const px = startX + dirX * (phase * 18);
                const py = startY - Math.sin(phase * Math.PI) * 8 + phase * 20;
                const alpha = 1 - phase * 0.85;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(px, py);
                ctx.rotate(dirX * 0.45);
                ctx.fillStyle = '#38bdf8';
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(0, -7);
                ctx.quadraticCurveTo(6, 3, 0, 7);
                ctx.quadraticCurveTo(-6, 3, 0, -7);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              };

              drawOuterSweatDrop(
                outerLeftX + 6,
                headTopY + 26,
                -1,
                dropPhase1
              );
              drawOuterSweatDrop(
                outerRightX - 6,
                headTopY + 22,
                1,
                dropPhase2
              );
              drawOuterSweatDrop(
                outerLeftX + 2,
                headTopY + 42,
                -1,
                dropPhase2
              );
              drawOuterSweatDrop(
                outerRightX - 2,
                headTopY + 38,
                1,
                dropPhase1
              );
              ctx.restore();
            }

            // (B) 被重摔暈眩：頭頂帽子上方有小黃星 ⭐ 繞圈
            if (isDizzy) {
              ctx.save();
              const orbitCenterX = cw / 2;
              const orbitCenterY = Math.max(22, headTopY - 6);
              const rx = 38;
              const ry = 10;

              // 虛線暈眩軌道
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
              ctx.lineWidth = 1.6;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.ellipse(orbitCenterX, orbitCenterY, rx, ry, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              // 3 顆立體小黃星繞圈
              for (let i = 0; i < 3; i++) {
                const angle = t * 0.0055 + (i * Math.PI * 2) / 3;
                const sx = orbitCenterX + Math.cos(angle) * rx;
                const sy = orbitCenterY + Math.sin(angle) * ry;
                const scale = 0.82 + (Math.sin(angle) + 1) * 0.22;

                ctx.save();
                ctx.translate(sx, sy);
                ctx.scale(scale, scale);
                ctx.font = '16px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('⭐', 0, 0);
                ctx.restore();
              }
              ctx.restore();
            }

            // (C) 連戳生氣：頭頂外側跳出立體青筋 💢 與生氣蒸氣
            if (isAngry) {
              ctx.save();
              const pulse = 1 + Math.sin(t * 0.02) * 0.18;
              const veinX = outerRightX - 8;
              const veinY = Math.max(26, headTopY + 18);
              ctx.translate(veinX, veinY);
              ctx.scale(pulse, pulse);
              ctx.font = '22px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('💢', 0, 0);
              ctx.restore();
            }

            // (D) 摸頭開心：周圍外側飄出粉紅愛心 💕 與音符 🎵
            if (isHappy) {
              ctx.save();
              const float1 = ((t * 0.0012) % 1);
              const float2 = (((t * 0.0012) + 0.5) % 1);

              ctx.font = '17px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';

              ctx.globalAlpha = 1 - float1 * 0.85;
              ctx.fillText(
                '💕',
                outerLeftX + 4 - Math.sin(float1 * 6) * 5,
                headTopY + 40 - float1 * 36
              );

              ctx.globalAlpha = 1 - float2 * 0.85;
              ctx.fillText(
                '🎵',
                outerRightX - 4 + Math.cos(float2 * 6) * 5,
                headTopY + 36 - float2 * 36
              );
              ctx.restore();
            }

            // (E) 🍅 番茄鐘伴讀狀態：身旁與頭頂外側浮現可愛的小書本 📖 與鉛筆 ✏️ 陪伴特效
            if (studying && !isDragging && !isAngry && !isPanic) {
              ctx.save();
              const bob1 = Math.sin(t * 0.0035) * 4.5;
              const bob2 = Math.cos(t * 0.0042) * 4.5;
              ctx.font = '24px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
              ctx.shadowBlur = 8;
              ctx.fillText(
                '📖',
                Math.max(20, outerLeftX + 10),
                groundY - 26 + bob1
              );
              ctx.font = '20px sans-serif';
              ctx.fillText(
                '✏️',
                Math.min(cw - 20, outerRightX - 8),
                headTopY + 34 + bob2
              );
              ctx.restore();
            }
          }
          }
          } catch {
            // 避免單幀繪圖例外破壞下幀 canvas 狀態或終止 rAF 迴圈
          } finally {
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';
            ctx.globalCompositeOperation = 'source-over';
          }
        }
      }

      if (isRunning) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const resumeRenderLoop = () => {
      if (!isRunning) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', resumeRenderLoop);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', resumeRenderLoop);
      window.addEventListener('pageshow', resumeRenderLoop);
      window.addEventListener('chibimate-native-resume', resumeRenderLoop);
    }

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', resumeRenderLoop);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', resumeRenderLoop);
        window.removeEventListener('pageshow', resumeRenderLoop);
        window.removeEventListener('chibimate-native-resume', resumeRenderLoop);
      }
    };
  }, []);

  return (
    <div
      className="relative w-full h-full flex items-center justify-center select-none pointer-events-none"
      style={{ width: '100%', height: '100%' }}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={520}
        className="w-full h-full object-contain pointer-events-none"
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
      {spriteLoadFailed && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setSpriteLoadFailed(false);
            setManualRetrySeq((n: number) => n + 1);
          }}
          className="pointer-events-auto absolute inset-0 m-auto w-28 h-28 rounded-3xl bg-slate-900/80 border border-white/25 backdrop-blur-md flex flex-col items-center justify-center gap-1.5 text-white shadow-xl active:scale-95 transition"
        >
          <span className="text-2xl">✨</span>
          <span className="text-[10px] font-bold text-amber-200 px-2 text-center leading-tight">
            🔄 點擊重新載入
          </span>
        </button>
      )}
    </div>
  );
};

export const PhoebeChibiSvg = React.memo(PhoebeChibiSvgInner);
