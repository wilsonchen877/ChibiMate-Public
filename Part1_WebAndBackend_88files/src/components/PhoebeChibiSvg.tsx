import React, { useEffect, useRef } from 'react';
import {
  CharacterProfile,
  ChibiBehaviorState,
  ChibiExpression,
} from '../types/chibi';
import { MIO_DEFAULT_SPRITES } from '../services/characterCachePoolService';

export interface PhysicsTransformState {
  jellyScaleX: number;
  jellyScaleY: number;
  pendulumRad: number;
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

  // Store loaded HTMLImageElements for the 4-pose Sprite Sheet or single intact PNG
  const spriteImagesRef = useRef<{
    normal: HTMLImageElement | null;
    happy: HTMLImageElement | null;
    panic: HTMLImageElement | null;
    angry: HTMLImageElement | null;
    dizzy: HTMLImageElement | null;
  }>({
    normal: null,
    happy: null,
    panic: null,
    angry: null,
    dizzy: null,
  });

  // Load images whenever character changes
  useEffect(() => {
    const loadImg = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img);
        img.src = src;
      });

    let cancelled = false;

    async function prepareSprites() {
      // Case 1: Character has a 4-state or 5-state Sprite Sheet (idle, happy, angry, panic, optional dizzy)
      if (character.spriteSheet) {
        const idleSrc =
          character.spriteSheet.idle ||
          character.spriteSheet.normal ||
          character.avatarDataUrl ||
          MIO_DEFAULT_SPRITES.idle;
        const panicSrc = character.spriteSheet.panic || idleSrc;
        const dizzySrc = character.spriteSheet.dizzy || panicSrc;
        const [normal, happy, panic, angry, dizzy] = await Promise.all([
          loadImg(idleSrc),
          loadImg(character.spriteSheet.happy || idleSrc),
          loadImg(panicSrc),
          loadImg(character.spriteSheet.angry || idleSrc),
          loadImg(dizzySrc),
        ]);
        if (!cancelled) {
          spriteImagesRef.current = {
            normal,
            happy,
            panic,
            angry,
            dizzy,
          };
        }
        return;
      }

      // Case 2: Character has a single intact transparent PNG (Default AI mode)
      if (character.avatarDataUrl) {
        const single = await loadImg(character.avatarDataUrl);
        if (!cancelled) {
          spriteImagesRef.current = {
            normal: single,
            happy: single,
            panic: single,
            angry: single,
            dizzy: single,
          };
        }
        return;
      }

      // Case 3: Built-in Default Initial Character「水月澪 (Mio)」(Q-version pose PNGs)
      const [normal, happy, panic, angry, dizzy] = await Promise.all([
        loadImg(MIO_DEFAULT_SPRITES.idle),
        loadImg(MIO_DEFAULT_SPRITES.happy),
        loadImg(MIO_DEFAULT_SPRITES.panic),
        loadImg(MIO_DEFAULT_SPRITES.angry),
        loadImg(MIO_DEFAULT_SPRITES.dizzy || MIO_DEFAULT_SPRITES.panic),
      ]);
      if (!cancelled) {
        spriteImagesRef.current = {
          normal,
          happy,
          panic,
          angry,
          dizzy,
        };
      }
    }

    prepareSprites();
    return () => {
      cancelled = true;
    };
  }, [
    character.id,
    character.avatarDataUrl,
    character.spriteSheet,
  ]);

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
          // 啟用 2x HiDPI 超採樣與最高品質雙三次平滑插值，確保高解析度立繪在手機螢幕上線條極致銳利
          ctx.setTransform(2, 0, 0, 2, 0, 0);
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
          } = propsRef.current;
          const physSnapshot = activePhysRef?.current;
          const impScaleX = physSnapshot ? physSnapshot.jellyScaleX : propScaleX;
          const impScaleY = physSnapshot ? physSnapshot.jellyScaleY : propScaleY;
          const dragSwingRad = physSnapshot ? physSnapshot.pendulumRad : propPendulumRad;

          const sprites = spriteImagesRef.current;
          const activeImg =
            state === 'DRAGGING' || expr === 'PANIC'
              ? sprites.panic || sprites.normal
              : expr === 'DIZZY'
              ? sprites.dizzy || sprites.panic || sprites.normal
              : expr === 'ANGRY' || state === 'ANGRY_PROTEST'
              ? sprites.angry || sprites.normal
              : expr === 'HAPPY' ||
                state === 'WALK_LEFT' ||
                state === 'WALK_RIGHT'
              ? sprites.happy || sprites.normal
              : sprites.normal;

          const imgW = activeImg ? activeImg.naturalWidth || activeImg.width : 0;
          const imgH = activeImg ? activeImg.naturalHeight || activeImg.height : 0;
          if (activeImg && activeImg.complete && imgW > 0 && imgH > 0) {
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
      }

      if (isRunning) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden && isRunning) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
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
    </div>
  );
};

export const PhoebeChibiSvg = React.memo(PhoebeChibiSvgInner);
