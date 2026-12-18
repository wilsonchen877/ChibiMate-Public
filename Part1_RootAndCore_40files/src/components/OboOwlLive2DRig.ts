import { ChibiBehaviorState, ChibiExpression } from '../types/chibi';

export interface OboLive2DFrameInput {
  ctx: CanvasRenderingContext2D;
  cw: number;
  ch: number;
  now: number;
  dtSec: number;
  expression: ChibiExpression;
  behaviorState: ChibiBehaviorState;
  facing: 1 | -1;
  impScaleX: number;
  impScaleY: number;
  dragSwingRad: number;
  isTalking: boolean;
  isStudying: boolean;
  pointerNormX: number; // -1..1 relative to character center
  pointerNormY: number; // -1..1 relative to character center
  teleportProgress: number; // 0 = idle, 0.001..0.999 = active teleport animation
  activeImg: HTMLImageElement;
  spriteKey: string;
}

interface SpringScalar {
  value: number;
  velocity: number;
}

export interface OboLive2DRuntimeState {
  // Smooth gaze / 2.5D head-turn tracking
  gazeX: SpringScalar;
  gazeY: SpringScalar;
  // Expression morph cross-fade
  currentKey: string;
  currentImg: HTMLImageElement | null;
  prevImg: HTMLImageElement | null;
  morphProgress: number; // 0..1
  morphPop: SpringScalar; // elastic pop on pose switch
  // Secondary head follow-through
  headSway: SpringScalar;
  headTilt: SpringScalar;
  // Autonomous gaze wander
  nextLookChangeAt: number;
  autoGazeX: number;
  autoGazeY: number;
  // Smooth expression intensity blending
  musicBlend: number;
  angryBlend: number;
  shyBlend: number;
  sadBlend: number;
  sleepyBlend: number;
  smugBlend: number;
  confusedBlend: number;
  peaceBlend: number;
  happyBlend: number;
  panicBlend: number;
  dizzyBlend: number;
  speechlessBlend: number;
  dismissiveBlend: number;
  grumpyBlend: number;
  sighBlend: number;
  sweatBlend: number;
  talkEnergy: number;
  lastTimestamp: number;
}

export function createOboLive2DState(): OboLive2DRuntimeState {
  return {
    gazeX: { value: 0, velocity: 0 },
    gazeY: { value: 0, velocity: 0 },
    currentKey: '',
    currentImg: null,
    prevImg: null,
    morphProgress: 1,
    morphPop: { value: 0, velocity: 0 },
    headSway: { value: 0, velocity: 0 },
    headTilt: { value: 0, velocity: 0 },
    nextLookChangeAt: 0,
    autoGazeX: 0,
    autoGazeY: 0,
    musicBlend: 0,
    angryBlend: 0,
    shyBlend: 0,
    sadBlend: 0,
    sleepyBlend: 0,
    smugBlend: 0,
    confusedBlend: 0,
    peaceBlend: 0,
    happyBlend: 0,
    panicBlend: 0,
    dizzyBlend: 0,
    speechlessBlend: 0,
    dismissiveBlend: 0,
    grumpyBlend: 0,
    sighBlend: 0,
    sweatBlend: 0,
    talkEnergy: 0,
    lastTimestamp: 0,
  };
}

function stepSpring(
  s: SpringScalar,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const clampedDt = Math.min(dt, 0.05);
  const force = (target - s.value) * stiffness;
  s.velocity = (s.velocity + force * clampedDt) * Math.exp(-damping * clampedDt);
  s.value += s.velocity * clampedDt;
  return s.value;
}

function smoothTowards(current: number, target: number, speed: number, dt: number): number {
  const alpha = 1 - Math.exp(-speed * Math.min(dt, 0.05));
  return current + (target - current) * alpha;
}

function easeOutCubic(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - clamped, 3);
}

interface MeshDeformParams {
  now: number;
  gazeX: number;
  gazeY: number;
  headSway: number;
  headTilt: number;
  breathPhase: number;
  breathAmp: number;
  giggleAmp: number;
  musicGroove: number;
  angryJitter: number;
  talkEnergy: number;
  teleportScatter: number; // 0..1 glitch strip offset
  isDragging: boolean;
}

// Module-level reusable offscreen scratch canvases so the 32-slice mesh is rendered
// with shadowBlur = 0 and globalAlpha = 1 (eliminating 32 overlapping internal drop-shadow
// horizontal stripes, alpha-overlap seams, and cutting per-frame GPU blur cost by 32x).
let meshScratchCanvasA: HTMLCanvasElement | null = null;
let meshScratchCtxA: CanvasRenderingContext2D | null = null;
let meshScratchCanvasB: HTMLCanvasElement | null = null;
let meshScratchCtxB: CanvasRenderingContext2D | null = null;

function getMeshScratchBuffer(
  slot: 'A' | 'B',
  pixelW: number,
  pixelH: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  let canvas = slot === 'A' ? meshScratchCanvasA : meshScratchCanvasB;
  let sCtx = slot === 'A' ? meshScratchCtxA : meshScratchCtxB;
  if (!canvas) {
    canvas = document.createElement('canvas');
    sCtx = canvas.getContext('2d');
    if (!sCtx) return null;
    if (slot === 'A') {
      meshScratchCanvasA = canvas;
      meshScratchCtxA = sCtx;
    } else {
      meshScratchCanvasB = canvas;
      meshScratchCtxB = sCtx;
    }
  }
  if (!sCtx) return null;
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  return { canvas, ctx: sCtx };
}

/**
 * 32-Slice Live2D / Spine Soft-Body Mesh Deformation Renderer.
 * Anchors the feet to the ground (u = 1) while applying continuous cubic/sinusoidal
 * secondary motion, 2.5D head parallax turning, organic belly breathing waves,
 * musical groove bobbing, and quantum teleport scanline warping.
 */
function drawDeformedSpriteMesh(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  drawW: number,
  drawH: number,
  anchorTop: boolean,
  params: MeshDeformParams
): void {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW <= 0 || srcH <= 0) return;

  const SLICES = 32;
  const srcStep = srcH / SLICES;
  const {
    now,
    gazeX,
    gazeY,
    headSway,
    headTilt,
    breathPhase,
    breathAmp,
    giggleAmp,
    musicGroove,
    angryJitter,
    talkEnergy,
    teleportScatter,
    isDragging,
  } = params;

  const topOffsetY = anchorTop ? 0 : -drawH;

  const getVertOffset = (uPos: number): number => {
    const inv = 1 - uPos;
    const curve = isDragging ? Math.pow(uPos, 1.45) : Math.pow(inv, 1.5);
    const wave = Math.sin(breathPhase - uPos * 1.15);
    const verticalBreathLift = -inv * wave * breathAmp * 16.0;
    const verticalGazePitch = gazeY * Math.pow(inv, 1.25) * 4.2;
    const verticalTalkNod =
      talkEnergy * Math.abs(Math.sin(now * 0.019)) * -3.4 * inv;
    const verticalMusicBob =
      musicGroove > 0.01
        ? -Math.abs(Math.sin(now * 0.01235)) * 5.0 * curve * musicGroove
        : 0;
    return verticalBreathLift + verticalGazePitch + verticalTalkNod + verticalMusicBob;
  };

  for (let i = 0; i < SLICES; i++) {
    const u0 = i / SLICES;
    const u1 = (i + 1) / SLICES;
    const u = (i + 0.5) / SLICES; // 0 = top of ears/headphones, 1 = feet
    const invU = 1 - u; // 1 = top, 0 = feet anchored to floor

    // 1. Live2D secondary head-sway & curved spinal bend (feet stay planted!)
    const spineCurve = isDragging
      ? Math.pow(u, 1.45) // when grabbed by head, feet swing most!
      : Math.pow(invU, 1.5); // when grounded, head & ears sway most!

    // 2. Smooth belly breathing wave (propagates bottom-to-top with gentle phase lag)
    const bellyProfile = Math.sin(u * Math.PI) * Math.pow(u, 0.32);
    const waveBreath = Math.sin(breathPhase - u * 1.15);
    const sliceScaleX =
      1 +
      bellyProfile * waveBreath * breathAmp -
      Math.abs(gazeX) * 0.028 * invU +
      talkEnergy * Math.sin(now * 0.026 - u * 2.2) * 0.022 * bellyProfile;

    // 3. 2.5D head parallax shift + head sway + musical groove + giggle ripple
    let sliceShiftX =
      headSway * spineCurve * 10.5 +
      gazeX * Math.pow(invU, 1.28) * 8.2 +
      Math.sin(headTilt) * spineCurve * 14.0;

    if (giggleAmp > 0.01) {
      // Mid-upper body mischievous snickering shoulder tremble ("呵呵呵")
      const shoulderProfile = Math.sin(Math.min(1, u * 1.35) * Math.PI);
      sliceShiftX += Math.sin(now * 0.036 + i * 0.35) * 2.1 * giggleAmp * shoulderProfile;
    }

    if (musicGroove > 0.01) {
      // 118 BPM headphone listening smooth head groove
      const beat = now * 0.01235;
      sliceShiftX += Math.sin(beat) * 5.2 * spineCurve * musicGroove;
    }

    if (angryJitter > 0.01) {
      sliceShiftX += Math.sin(now * 0.095 + i * 0.9) * 2.6 * angryJitter;
    }

    if (teleportScatter > 0.01) {
      // Quantum-owl horizontal scanline glitch split!
      const glitchHash = Math.sin(i * 12.9898 + Math.floor(now / 28) * 78.233) * 43758.5453;
      const frac = glitchHash - Math.floor(glitchHash);
      const glitchDir = frac > 0.5 ? 1 : -1;
      const glitchMag = (0.35 + (frac * 1.7) % 1) * 46 * teleportScatter * teleportScatter;
      sliceShiftX += glitchDir * glitchMag;
    }

    // 4. Continuous slice boundaries (y0 -> y1) with matched src/dst subpixel overlap
    //    so overlapping 0.6px edges sample the exact same pixels with zero stretch ripples or gaps.
    const y0 = topOffsetY + u0 * drawH + getVertOffset(u0);
    const y1 = topOffsetY + u1 * drawH + getVertOffset(u1);
    const sliceDstH = Math.max(0.5, y1 - y0);
    const dstOverlap = i === SLICES - 1 ? 0 : 0.6;
    const srcOverlap = i === SLICES - 1 ? 0 : (dstOverlap / sliceDstH) * srcStep;

    const sy = i * srcStep;
    const sh = Math.max(0.5, Math.min(srcH - sy, srcStep + srcOverlap));
    const dh = sliceDstH + dstOverlap;
    const dw = drawW * sliceScaleX;
    const dx = -dw / 2 + sliceShiftX;

    ctx.drawImage(img, 0, sy, srcW, sh, dx, y0, dw, dh);
  }
}

/**
 * Renders 歐波鷹 (Obo Owl) with 60fps Live2D / Spine-grade mesh animation,
 * smooth pose cross-fade morphing, 2.5D pointer head-tracking, headphone equalizer
 * pulses, teleportation quantum glitch VFX, and 12 tailored expression effects.
 */
export function renderOboOwlLive2DFrame(
  state: OboLive2DRuntimeState,
  input: OboLive2DFrameInput
): void {
  const {
    ctx,
    cw,
    ch,
    now,
    dtSec,
    expression,
    behaviorState,
    facing,
    impScaleX,
    impScaleY,
    dragSwingRad,
    isTalking,
    isStudying,
    pointerNormX,
    pointerNormY,
    teleportProgress,
    activeImg,
    spriteKey,
  } = input;

  const imgW = activeImg.naturalWidth || activeImg.width;
  const imgH = activeImg.naturalHeight || activeImg.height;
  if (!activeImg.complete || imgW <= 0 || imgH <= 0) return;

  // 1. Pose transition detection -> smooth 220ms Live2D cross-fade + elastic pop
  if (state.currentKey !== spriteKey) {
    if (state.currentImg && state.currentImg !== activeImg) {
      state.prevImg = state.currentImg;
      state.morphProgress = 0;
      // Trigger subtle elastic anticipation/pop when switching expressions
      state.morphPop.value = 1;
      state.morphPop.velocity = 1.8;
    }
    state.currentKey = spriteKey;
    state.currentImg = activeImg;
  }

  if (state.morphProgress < 1) {
    state.morphProgress = Math.min(1, state.morphProgress + dtSec / 0.22);
    if (state.morphProgress >= 1) {
      state.prevImg = null;
    }
  }

  const morphPopVal = stepSpring(state.morphPop, 0, 220, 14, dtSec);

  // 2. Smooth expression intensity blends (eliminates harsh snap starts/stops!)
  const isWalking = behaviorState === 'WALK_LEFT' || behaviorState === 'WALK_RIGHT';
  const isDragging = behaviorState === 'DRAGGING';
  const isAngry = behaviorState === 'ANGRY_PROTEST' || expression === 'ANGRY';
  const isPanic = expression === 'PANIC' || isDragging;
  const isDizzy = expression === 'DIZZY';
  const isHappy = expression === 'HAPPY';
  const isSmug = expression === 'SMUG';
  const isConfused = expression === 'CONFUSED';
  const isSad = expression === 'SAD';
  const isShy = expression === 'SHY';
  const isSleepy = expression === 'SLEEPY';
  const isPeace = expression === 'PEACE';
  const isMusic = expression === 'MUSIC';
  const isSpeechless = expression === 'SPEECHLESS';
  const isDismissive = expression === 'DISMISSIVE';
  const isGrumpy = expression === 'GRUMPY';
  const isSigh = expression === 'SIGH';
  const isSweat = expression === 'SWEAT';

  const blendSpeed = 8.5;
  state.angryBlend = smoothTowards(state.angryBlend, isAngry ? 1 : 0, blendSpeed, dtSec);
  state.panicBlend = smoothTowards(state.panicBlend, isPanic ? 1 : 0, blendSpeed, dtSec);
  state.dizzyBlend = smoothTowards(state.dizzyBlend, isDizzy ? 1 : 0, blendSpeed, dtSec);
  state.happyBlend = smoothTowards(state.happyBlend, isHappy ? 1 : 0, blendSpeed, dtSec);
  state.smugBlend = smoothTowards(state.smugBlend, isSmug ? 1 : 0, blendSpeed, dtSec);
  state.confusedBlend = smoothTowards(state.confusedBlend, isConfused ? 1 : 0, blendSpeed, dtSec);
  state.sadBlend = smoothTowards(state.sadBlend, isSad ? 1 : 0, blendSpeed, dtSec);
  state.shyBlend = smoothTowards(state.shyBlend, isShy ? 1 : 0, blendSpeed, dtSec);
  state.sleepyBlend = smoothTowards(state.sleepyBlend, isSleepy ? 1 : 0, blendSpeed, dtSec);
  state.peaceBlend = smoothTowards(state.peaceBlend, isPeace ? 1 : 0, blendSpeed, dtSec);
  state.musicBlend = smoothTowards(state.musicBlend, isMusic ? 1 : 0, blendSpeed, dtSec);
  state.speechlessBlend = smoothTowards(state.speechlessBlend, isSpeechless ? 1 : 0, blendSpeed, dtSec);
  state.dismissiveBlend = smoothTowards(state.dismissiveBlend, isDismissive ? 1 : 0, blendSpeed, dtSec);
  state.grumpyBlend = smoothTowards(state.grumpyBlend, isGrumpy ? 1 : 0, blendSpeed, dtSec);
  state.sighBlend = smoothTowards(state.sighBlend, isSigh ? 1 : 0, blendSpeed, dtSec);
  state.sweatBlend = smoothTowards(state.sweatBlend, isSweat ? 1 : 0, blendSpeed, dtSec);
  state.talkEnergy = smoothTowards(state.talkEnergy, isTalking ? 1 : 0, 12, dtSec);

  // 3. Autonomous uncle micro-glances blended with live pointer/touch 2.5D head tracking
  if (now >= state.nextLookChangeAt) {
    state.nextLookChangeAt = now + 2200 + Math.random() * 2800;
    const roll = Math.random();
    if (roll < 0.35) {
      state.autoGazeX = 0;
      state.autoGazeY = 0;
    } else {
      state.autoGazeX = (Math.random() - 0.5) * 1.1;
      state.autoGazeY = (Math.random() - 0.45) * 0.7;
    }
  }

  const hasPointer = Math.abs(pointerNormX) > 0.02 || Math.abs(pointerNormY) > 0.02;
  const targetGazeX =
    isSleepy || isSad
      ? 0
      : hasPointer
      ? Math.max(-1, Math.min(1, pointerNormX * facing))
      : state.autoGazeX;
  const targetGazeY =
    isSleepy || isSad
      ? 0.2
      : hasPointer
      ? Math.max(-1, Math.min(1, pointerNormY))
      : state.autoGazeY;

  const gazeX = stepSpring(state.gazeX, targetGazeX, 42, 9.5, dtSec);
  const gazeY = stepSpring(state.gazeY, targetGazeY, 42, 9.5, dtSec);

  // 4. Compute secondary head sway & tilt choreography per expression
  let targetSway = Math.sin(now * 0.0022) * 0.24;
  let targetTilt = Math.sin(now * 0.0018) * 0.032;

  if (isSmug) {
    // Slow condescending head-shake ("北七逆！")
    targetSway = Math.sin(now * 0.0046) * 0.52;
    targetTilt = Math.sin(now * 0.0046) * 0.055;
  } else if (isConfused) {
    // Elastic curious tilt ("有事嘛？")
    targetSway = Math.sin(now * 0.0038) * 0.35;
    targetTilt = 0.08 + Math.sin(now * 0.0052) * 0.055;
  } else if (isShy) {
    // Cute bashful side-to-side twist ("討厭啦!!")
    targetSway = Math.sin(now * 0.0068) * 0.62;
    targetTilt = Math.sin(now * 0.0068) * 0.075;
  } else if (isHappy) {
    // Mischievous snicker sway ("呵呵呵")
    targetSway = Math.sin(now * 0.009) * 0.44;
    targetTilt = Math.sin(now * 0.009) * 0.055;
  } else if (isSleepy) {
    // Drowsy slow nod-off
    const nod = Math.sin(now * 0.0014);
    targetSway = nod * 0.26;
    targetTilt = nod * 0.05 + (nod > 0.88 ? 0.05 : 0);
  } else if (isSad) {
    targetSway = Math.sin(now * 0.0016) * 0.12;
    targetTilt = 0;
  } else if (isDizzy) {
    targetSway = Math.sin(now * 0.0085) * 0.78;
    targetTilt = Math.cos(now * 0.0085) * 0.11;
  } else if (isPeace) {
    targetSway = Math.sin(now * 0.0028) * 0.28;
    targetTilt = -0.04 + Math.sin(now * 0.0028) * 0.03;
  } else if (isMusic) {
    targetSway = Math.sin(now * 0.01235) * 0.42;
    targetTilt = Math.sin(now * 0.01235) * 0.075;
  } else if (isSpeechless) {
    // Frozen unimpressed deadpan with subtle slow disbelief shake
    targetSway = Math.sin(now * 0.0024) * 0.16;
    targetTilt = -0.02 + Math.sin(now * 0.0019) * 0.018;
  } else if (isDismissive) {
    // Casual lean-back waving-off sway ("隨便啦／懶得理你")
    targetSway = -0.25 + Math.sin(now * 0.0052) * 0.42;
    targetTilt = -0.045 + Math.sin(now * 0.0052) * 0.04;
  } else if (isGrumpy) {
    // Tight sulky scowl sway
    targetSway = Math.sin(now * 0.012) * 0.28;
    targetTilt = Math.sin(now * 0.009) * 0.035;
  } else if (isSigh) {
    // Slow weary head droop on exhale
    const exhale = Math.sin(now * 0.0022);
    targetSway = exhale * 0.22;
    targetTilt = 0.055 + exhale * 0.035;
  } else if (isSweat) {
    // Awkward nervous twitch glancing aside
    targetSway = 0.22 + Math.sin(now * 0.014) * 0.22;
    targetTilt = Math.sin(now * 0.01) * 0.032;
  }

  const headSway = stepSpring(state.headSway, targetSway, 55, 8.5, dtSec);
  const headTilt = stepSpring(state.headTilt, targetTilt, 55, 8.5, dtSec);

  // 5. Compute Teleportation Quantum-Owl Shader curves (0 = normal)
  let teleportAlpha = 1;
  let teleportScaleX = 1;
  let teleportScaleY = 1;
  let teleportScatter = 0;
  let teleportFlashAlpha = 0;

  if (teleportProgress > 0.001 && teleportProgress < 0.999) {
    if (teleportProgress < 0.45) {
      // Phase 1: Dissolve upward in cyan scanlines
      const p = teleportProgress / 0.45;
      const e = p * p;
      teleportAlpha = Math.max(0, 1 - e * 1.15);
      teleportScaleX = 1 - e * 0.38;
      teleportScaleY = 1 + e * 0.42;
      teleportScatter = e;
      teleportFlashAlpha = Math.sin(p * Math.PI) * 0.85;
    } else if (teleportProgress < 0.55) {
      // Phase 2: Mid-jump invisibility window
      teleportAlpha = 0;
      teleportScatter = 1;
      teleportFlashAlpha = 0.25;
    } else {
      // Phase 3: Rematerialize with elastic spring bounce
      const p = (teleportProgress - 0.55) / 0.45;
      const e = easeOutCubic(p);
      teleportAlpha = Math.min(1, e * 1.15);
      const bounce = Math.sin(p * Math.PI) * (1 - p) * 0.26;
      teleportScaleX = 0.72 + e * 0.28 + bounce;
      teleportScaleY = 1.28 - e * 0.28 - bounce * 0.85;
      teleportScatter = Math.max(0, 1 - e * 1.25);
      teleportFlashAlpha = (1 - e) * 0.9;
    }
  }

  // 6. Fit sprite dimensions neatly inside 260x260 logical canvas
  const targetH = isSad ? 174 : 216;
  const maxW = 228;
  const imgAspect = imgW / imgH;
  let drawH = targetH;
  let drawW = drawH * imgAspect;
  if (drawW > maxW) {
    drawW = maxW;
    drawH = maxW / imgAspect;
  }

  const groundY = ch - 12;

  // 7. Compute whole-body Live2D rig matrix (layered on top of 32-slice mesh warp)
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let jumpY = 0;
  let shakeX = 0;

  const popSquashX = 1 + morphPopVal * 0.085;
  const popSquashY = 1 - morphPopVal * 0.07;

  if (isDragging) {
    scaleX = 0.91;
    scaleY = 1.11;
    rotation = dragSwingRad;
    shakeX = Math.sin(now * 0.088) * 2.1;
  } else if (isWalking) {
    const hopPhase = Math.abs(Math.sin(now * 0.01));
    jumpY = -hopPhase * 7.5;
    rotation = Math.sin(now * 0.01) * 0.075;
    scaleX = (1.05 - 0.09 * hopPhase) * impScaleX;
    scaleY = (0.95 + 0.09 * hopPhase) * impScaleY;
  } else {
    const breathSpeed = isSleepy || isSad ? 0.002 : 0.0032;
    const breathDepth = isSad ? 0.032 : isSleepy ? 0.026 : 0.022;
    const breathWave = Math.sin(now * breathSpeed);
    scaleX = (1 - breathWave * breathDepth) * impScaleX * popSquashX;
    scaleY = (1 + breathWave * breathDepth) * impScaleY * popSquashY;

    if (state.happyBlend > 0.05) {
      const giggle = Math.abs(Math.sin(now * 0.024));
      jumpY -= giggle * 3.8 * state.happyBlend;
      rotation += Math.sin(now * 0.011) * 0.055 * state.happyBlend;
    }
    if (state.musicBlend > 0.05) {
      const beatHop = Math.abs(Math.sin(now * 0.01235));
      jumpY -= beatHop * 6.5 * state.musicBlend;
      rotation += Math.sin(now * 0.01235) * 0.065 * state.musicBlend;
    }
    if (state.shyBlend > 0.05) {
      rotation += Math.sin(now * 0.0082) * 0.068 * state.shyBlend;
    }
    if (state.confusedBlend > 0.05) {
      rotation += (0.045 + Math.sin(now * 0.0045) * 0.035) * state.confusedBlend;
    }
    if (state.talkEnergy > 0.05 && !isSad) {
      const talkBounce = Math.abs(Math.sin(now * 0.017));
      jumpY -= talkBounce * 4.5 * state.talkEnergy;
      scaleX *= 1 + (0.5 - talkBounce) * 0.032 * state.talkEnergy;
      scaleY *= 1 - (0.5 - talkBounce) * 0.032 * state.talkEnergy;
    }
    if (state.angryBlend > 0.05) {
      shakeX += Math.sin(now * 0.082) * 4.6 * state.angryBlend;
      rotation += Math.sin(now * 0.038) * 0.055 * state.angryBlend;
    } else if (state.grumpyBlend > 0.05) {
      shakeX += Math.sin(now * 0.068) * 1.65 * state.grumpyBlend;
      scaleX *= 1 + Math.sin(now * 0.008) * 0.022 * state.grumpyBlend;
      scaleY *= 1 - Math.sin(now * 0.008) * 0.018 * state.grumpyBlend;
    } else if (state.panicBlend > 0.05) {
      shakeX += Math.sin(now * 0.085) * 2.5 * state.panicBlend;
      jumpY -= Math.abs(Math.sin(now * 0.028)) * 5.2 * state.panicBlend;
    }
    if (state.sighBlend > 0.05) {
      const droop = (Math.sin(now * 0.0024) + 1) * 0.5;
      scaleX *= 1 + droop * 0.035 * state.sighBlend;
      scaleY *= 1 - droop * 0.042 * state.sighBlend;
    }
    if (state.sweatBlend > 0.05) {
      shakeX += Math.sin(now * 0.054) * 1.15 * state.sweatBlend;
    }
    if (state.dismissiveBlend > 0.05) {
      rotation += (-0.035 + Math.sin(now * 0.0052) * 0.045) * state.dismissiveBlend;
    }
  }

  scaleX *= teleportScaleX;
  scaleY *= teleportScaleY;

  // 8. Ground Shadow
  if (!isDragging && teleportAlpha > 0.05) {
    const shadowScale = Math.max(0.45, 1 + jumpY / 42) * scaleX;
    ctx.save();
    ctx.globalAlpha = teleportAlpha;
    ctx.fillStyle = 'rgba(26, 20, 56, 0.34)';
    ctx.beginPath();
    ctx.ellipse(
      cw / 2 + shakeX * 0.3,
      groundY + 2,
      (isSad ? 54 : 44) * shadowScale,
      7.5 * Math.max(0.55, 1 + jumpY / 50),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // 9. Quantum Teleport Glow Ring & Sparkle Burst (behind owl)
  if (teleportFlashAlpha > 0.02) {
    ctx.save();
    const ringRadius = 38 + (1 - teleportFlashAlpha) * 42;
    const grad = ctx.createRadialGradient(
      cw / 2,
      groundY - drawH * 0.5,
      6,
      cw / 2,
      groundY - drawH * 0.5,
      ringRadius * 1.45
    );
    grad.addColorStop(0, `rgba(34, 227, 255, ${0.55 * teleportFlashAlpha})`);
    grad.addColorStop(0.55, `rgba(129, 140, 248, ${0.32 * teleportFlashAlpha})`);
    grad.addColorStop(1, 'rgba(34, 227, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cw / 2, groundY - drawH * 0.5, ringRadius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Vertical neon teleport beams
    ctx.strokeStyle = `rgba(34, 227, 255, ${0.75 * teleportFlashAlpha})`;
    ctx.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      const bx = cw / 2 + k * 24 + Math.sin(now * 0.04 + k) * 4;
      ctx.beginPath();
      ctx.moveTo(bx, groundY - drawH - 22);
      ctx.lineTo(bx, groundY + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10. Draw Live2D 32-Slice Deformed Character (+ smooth cross-fade from previous pose!)
  if (teleportAlpha > 0.01) {
    const meshParams: MeshDeformParams = {
      now,
      gazeX,
      gazeY,
      headSway,
      headTilt,
      breathPhase: now * (isSleepy || isSad ? 0.0021 : 0.0033),
      breathAmp: isSad ? 0.03 : isSleepy ? 0.026 : 0.02,
      giggleAmp: state.happyBlend,
      musicGroove: state.musicBlend,
      angryJitter: Math.max(state.angryBlend, state.grumpyBlend * 0.42),
      talkEnergy: state.talkEnergy,
      teleportScatter,
      isDragging,
    };

    ctx.save();
    try {
      if (state.angryBlend > 0.25) {
        ctx.shadowColor = `rgba(239, 68, 68, ${0.75 * state.angryBlend})`;
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
      } else if (state.grumpyBlend > 0.25) {
        ctx.shadowColor = `rgba(249, 115, 22, ${0.52 * state.grumpyBlend})`;
        ctx.shadowBlur = 13;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
      } else if (state.musicBlend > 0.25 || teleportFlashAlpha > 0.1) {
        ctx.shadowColor = 'rgba(34, 227, 255, 0.65)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
      } else if (state.shyBlend > 0.25) {
        ctx.shadowColor = `rgba(244, 114, 182, ${0.55 * state.shyBlend})`;
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;
      } else {
        ctx.shadowColor = 'rgba(20, 18, 48, 0.42)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 8;
      }

      const backingW = Math.max(1, ctx.canvas?.width || Math.round(cw * 2));
      const backingH = Math.max(1, ctx.canvas?.height || Math.round(ch * 2));
      const dprX = backingW / cw;
      const dprY = backingH / ch;

      const applyRigTransform = (targetCtx: CanvasRenderingContext2D) => {
        if (isDragging) {
          targetCtx.translate(cw / 2 + shakeX, groundY - drawH + 14);
        } else {
          targetCtx.translate(cw / 2 + shakeX, groundY + jumpY);
        }
        targetCtx.rotate(rotation);
        targetCtx.scale(scaleX * facing, scaleY);
      };

      const renderMeshToOffscreen = (
        slot: 'A' | 'B',
        sprite: HTMLImageElement,
        sDrawW: number,
        sDrawH: number
      ): HTMLCanvasElement | null => {
        const buf = getMeshScratchBuffer(slot, backingW, backingH);
        if (!buf) return null;
        const sCtx = buf.ctx;
        sCtx.save();
        try {
          sCtx.setTransform(1, 0, 0, 1, 0, 0);
          sCtx.clearRect(0, 0, backingW, backingH);
          sCtx.setTransform(dprX, 0, 0, dprY, 0, 0);
          sCtx.globalAlpha = 1;
          sCtx.globalCompositeOperation = 'source-over';
          sCtx.shadowBlur = 0;
          sCtx.shadowColor = 'transparent';
          sCtx.shadowOffsetX = 0;
          sCtx.shadowOffsetY = 0;
          sCtx.imageSmoothingEnabled = true;
          sCtx.imageSmoothingQuality = 'high';
          applyRigTransform(sCtx);
          drawDeformedSpriteMesh(sCtx, sprite, sDrawW, sDrawH, isDragging, meshParams);
        } finally {
          sCtx.restore();
        }
        return buf.canvas;
      };

      const morphEase = easeOutCubic(state.morphProgress);
      const hasValidPrevImg = Boolean(
        state.prevImg &&
          state.prevImg.complete &&
          (state.prevImg.naturalWidth || state.prevImg.width) > 0 &&
          (state.prevImg.naturalHeight || state.prevImg.height) > 0
      );

      // Render 32-slice meshes onto shadowless offscreen buffers first, then composite ONCE
      // onto the main ctx so the drop shadow applies solely to the outer owl silhouette!
      const activeBuffer = renderMeshToOffscreen('B', activeImg, drawW, drawH);
      let prevBuffer: HTMLCanvasElement | null = null;
      if (hasValidPrevImg && state.prevImg && morphEase < 0.99) {
        const prevW = state.prevImg.naturalWidth || state.prevImg.width;
        const prevH = state.prevImg.naturalHeight || state.prevImg.height;
        const prevAspect = prevW / prevH;
        let pDrawH = drawH;
        let pDrawW = pDrawH * prevAspect;
        if (pDrawW > maxW) {
          pDrawW = maxW;
          pDrawH = maxW / prevAspect;
        }
        prevBuffer = renderMeshToOffscreen('A', state.prevImg, pDrawW, pDrawH);
      }

      if (activeBuffer) {
        if (prevBuffer) {
          ctx.globalAlpha = Math.max(0, Math.min(1, teleportAlpha * (1 - morphEase)));
          ctx.drawImage(prevBuffer, 0, 0, cw, ch);
        }
        ctx.globalAlpha = Math.max(
          0,
          Math.min(1, teleportAlpha * (prevBuffer ? morphEase : 1))
        );
        ctx.drawImage(activeBuffer, 0, 0, cw, ch);
      } else {
        // Non-DOM fallback: disable per-slice shadow so slices never stripe each other
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        applyRigTransform(ctx);
        ctx.globalAlpha = Math.max(0, Math.min(1, teleportAlpha));
        drawDeformedSpriteMesh(ctx, activeImg, drawW, drawH, isDragging, meshParams);
      }
    } finally {
      ctx.restore();
    }
  }

  // 11. Outer Tailored Live2D Mood VFX (drawn cleanly outside body, never occluding face!)
  if (teleportAlpha < 0.25) return;

  const currentHeight = drawH * scaleY;
  const headTopY = Math.max(18, groundY + jumpY - currentHeight);
  const outerLeftX = cw / 2 - (drawW * scaleX) / 2 - 12;
  const outerRightX = cw / 2 + (drawW * scaleX) / 2 + 12;

  // (1) MUSIC: Glowing cyan headphone soundwave rings & dancing notes ("從費玉清聊到初音千本櫻")
  if (state.musicBlend > 0.05) {
    ctx.save();
    const beatPulse = (now * 0.0024) % 1;
    const beatPulse2 = ((now * 0.0024) + 0.5) % 1;

    // Cyan radiating soundwave arcs on left & right of headphones
    for (const pulse of [beatPulse, beatPulse2]) {
      ctx.strokeStyle = `rgba(34, 227, 255, ${(1 - pulse) * 0.78 * state.musicBlend})`;
      ctx.lineWidth = 2.2;
      const r = 12 + pulse * 26;
      ctx.beginPath();
      ctx.arc(outerLeftX + 18, headTopY + 52, r, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(outerRightX - 18, headTopY + 52, r, -Math.PI * 0.28, Math.PI * 0.28);
      ctx.stroke();
    }

    // Floating cyan/purple notes
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n1 = (now * 0.0014) % 1;
    const n2 = ((now * 0.0014) + 0.5) % 1;
    ctx.fillStyle = '#22e3ff';
    ctx.shadowColor = 'rgba(34, 227, 255, 0.8)';
    ctx.shadowBlur = 8;
    ctx.globalAlpha = (1 - n1 * 0.85) * state.musicBlend;
    ctx.fillText('♪', outerLeftX + 4 - Math.sin(n1 * 5) * 6, headTopY + 34 - n1 * 34);
    ctx.fillStyle = '#c084fc';
    ctx.globalAlpha = (1 - n2 * 0.85) * state.musicBlend;
    ctx.fillText('♫', outerRightX - 4 + Math.cos(n2 * 5) * 6, headTopY + 28 - n2 * 36);
    ctx.restore();
  }

  // (2) PEACE: Sparkling animated golden 4-point stars ✦
  if (state.peaceBlend > 0.05) {
    ctx.save();
    const s1 = 0.75 + Math.sin(now * 0.008) * 0.35;
    const s2 = 0.65 + Math.cos(now * 0.009) * 0.35;
    const drawFourPointStar = (x: number, y: number, r: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha * state.peaceBlend;
      ctx.translate(x, y);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
      ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
      ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
      ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawFourPointStar(outerLeftX + 12, headTopY + 32, 10 * s1, 0.95);
    drawFourPointStar(outerRightX - 8, headTopY + 18, 7.5 * s2, 0.85);
    ctx.restore();
  }

  // (3) HAPPY (呵呵呵): Floating mischievous "呵" / sparkles
  if (state.happyBlend > 0.05) {
    ctx.save();
    const f1 = (now * 0.0013) % 1;
    const f2 = ((now * 0.0013) + 0.5) % 1;
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#4f46e5';

    ctx.globalAlpha = (1 - f1 * 0.85) * state.happyBlend;
    const lx = outerLeftX + 8 - Math.sin(f1 * 5) * 4;
    const ly = headTopY + 42 - f1 * 36;
    ctx.strokeText('呵', lx, ly);
    ctx.fillText('呵', lx, ly);

    ctx.globalAlpha = (1 - f2 * 0.85) * state.happyBlend;
    const rx = outerRightX - 8 + Math.cos(f2 * 5) * 4;
    const ry = headTopY + 34 - f2 * 36;
    ctx.strokeText('呵', rx, ry);
    ctx.fillText('呵', rx, ry);
    ctx.restore();
  }

  // (4) SMUG (北七逆): Subtle cyan sarcasm glint
  if (state.smugBlend > 0.05) {
    ctx.save();
    const pulse = 0.55 + Math.sin(now * 0.0065) * 0.35;
    ctx.globalAlpha = pulse * state.smugBlend;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('✦', outerRightX - 6, headTopY + 22);
    ctx.restore();
  }

  // (5) CONFUSED (有事嘛？): Floating tilting question marks
  if (state.confusedBlend > 0.05) {
    ctx.save();
    const bob = Math.sin(now * 0.0065) * 5;
    const rot = Math.sin(now * 0.005) * 0.22;
    ctx.globalAlpha = state.confusedBlend;
    ctx.translate(outerRightX - 10, Math.max(24, headTopY + 14 + bob));
    ctx.rotate(rot);
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#352a60';
    ctx.fillStyle = '#38bdf8';
    ctx.strokeText('?', 0, 0);
    ctx.fillText('?', 0, 0);
    ctx.restore();
  }

  // (6) SHY (討厭啦!!): Floating soft pink sparkles & warm blush hearts
  if (state.shyBlend > 0.05) {
    ctx.save();
    const p1 = (now * 0.0013) % 1;
    const p2 = ((now * 0.0013) + 0.5) % 1;
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = (1 - p1 * 0.85) * state.shyBlend;
    ctx.fillText('💗', outerLeftX + 6 - Math.sin(p1 * 6) * 4, headTopY + 38 - p1 * 34);
    ctx.globalAlpha = (1 - p2 * 0.85) * state.shyBlend;
    ctx.fillText('✨', outerRightX - 6 + Math.cos(p2 * 6) * 4, headTopY + 30 - p2 * 34);
    ctx.restore();
  }

  // (7) SAD (我難過): Animated rising dark-purple gloom aura mist
  if (state.sadBlend > 0.05) {
    ctx.save();
    ctx.strokeStyle = `rgba(76, 29, 149, ${0.42 * state.sadBlend})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const phase = ((now * 0.0012 + k * 0.27) % 1);
      const bx = cw / 2 - 42 + k * 28;
      const by = headTopY + 12 - phase * 24;
      ctx.globalAlpha = (1 - phase) * 0.75 * state.sadBlend;
      ctx.beginPath();
      ctx.moveTo(bx, by + 16);
      ctx.quadraticCurveTo(bx - 4, by + 8, bx + 2, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  // (8) SLEEPY (打盹放空): Gently rising translucent Zzz
  if (state.sleepyBlend > 0.05) {
    ctx.save();
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5b4fc';
    ctx.strokeStyle = '#312e81';
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const p = (now * 0.00055 + k * 0.33) % 1;
      const zx = outerRightX - 18 + p * 22 + Math.sin(p * 6) * 4;
      const zy = headTopY + 26 - p * 42;
      const sc = 0.65 + p * 0.55;
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92 * state.sleepyBlend;
      ctx.translate(zx, zy);
      ctx.scale(sc, sc);
      ctx.strokeText('Z', 0, 0);
      ctx.fillText('Z', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // (9) ANGRY (搞屁呀摔耳機): Pulsing red anger vein & electric yellow sparks
  if (state.angryBlend > 0.05) {
    ctx.save();
    const pulse = 1 + Math.sin(now * 0.022) * 0.2;
    ctx.globalAlpha = state.angryBlend;
    ctx.translate(outerRightX - 8, Math.max(26, headTopY + 16));
    ctx.scale(pulse, pulse);
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💢', 0, 0);
    ctx.restore();
  }

  // (10) PANIC (蝦毀！): Spraying blue sweat drops
  if (state.panicBlend > 0.05) {
    ctx.save();
    const p1 = (now * 0.0034) % 1;
    const p2 = ((now * 0.0034) + 0.5) % 1;
    const drawDrop = (sx: number, sy: number, dx: number, ph: number) => {
      ctx.save();
      ctx.globalAlpha = (1 - ph * 0.85) * state.panicBlend;
      ctx.translate(sx + dx * ph * 18, sy - Math.sin(ph * Math.PI) * 9 + ph * 20);
      ctx.rotate(dx * 0.45);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.quadraticCurveTo(5.5, 2.5, 0, 6.5);
      ctx.quadraticCurveTo(-5.5, 2.5, 0, -6.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawDrop(outerLeftX + 6, headTopY + 26, -1, p1);
    drawDrop(outerRightX - 6, headTopY + 22, 1, p2);
    ctx.restore();
  }

  // (11) DIZZY: Orbiting golden stars
  if (state.dizzyBlend > 0.05) {
    ctx.save();
    ctx.globalAlpha = state.dizzyBlend;
    const ocx = cw / 2;
    const ocy = Math.max(22, headTopY - 4);
    const rx = 38;
    const ry = 10;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(ocx, ocy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const ang = now * 0.0058 + (i * Math.PI * 2) / 3;
      const sx = ocx + Math.cos(ang) * rx;
      const sy = ocy + Math.sin(ang) * ry;
      const sc = 0.82 + (Math.sin(ang) + 1) * 0.22;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sc, sc);
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⭐', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // (12) SPEECHLESS (極致無言／翻白眼): Animated sequential "..." comic ellipsis above head
  if (state.speechlessBlend > 0.05) {
    ctx.save();
    const cycle = (now * 0.0018) % 1;
    const baseY = Math.max(24, headTopY + 8);
    const baseX = outerRightX - 18;
    for (let k = 0; k < 3; k++) {
      const show = cycle > k * 0.24 ? 1 : 0.2;
      const bounce = Math.sin(now * 0.006 - k * 0.9) * 1.8;
      ctx.globalAlpha = show * 0.92 * state.speechlessBlend;
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(baseX + k * 9, baseY + bounce, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // (13) GRUMPY (日常生氣叉腰瞪人): Subtle pulsing comic anger mark
  if (state.grumpyBlend > 0.05 && state.angryBlend < 0.2) {
    ctx.save();
    const pulse = 0.88 + Math.sin(now * 0.015) * 0.14;
    ctx.globalAlpha = 0.92 * state.grumpyBlend;
    ctx.translate(outerRightX - 10, Math.max(24, headTopY + 18));
    ctx.scale(pulse, pulse);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💢', 0, 0);
    ctx.restore();
  }

  // (14) SIGH (大叔扶額嘆氣): Slowly drifting pale-white translucent exhale puff
  if (state.sighBlend > 0.05) {
    ctx.save();
    const p = (now * 0.00075) % 1;
    const sx = outerLeftX + 12 - p * 18;
    const sy = headTopY + 72 - p * 22;
    const sc = 0.7 + p * 0.65;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.78 * state.sighBlend;
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.arc(7, -3, 5.5, 0, Math.PI * 2);
    ctx.arc(12, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // (15) SWEAT (冒冷汗心虛): Glossy comic light-blue sweat drop sliding down temple
  if (state.sweatBlend > 0.05) {
    ctx.save();
    const p = (now * 0.0014) % 1;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.95 * state.sweatBlend;
    ctx.translate(outerLeftX + 12, headTopY + 24 + p * 24);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.quadraticCurveTo(6, 2.5, 0, 7);
    ctx.quadraticCurveTo(-6, 2.5, 0, -7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // (16) DISMISSIVE (無奈擺手): Subtle breezy motion lines near waving wing
  if (state.dismissiveBlend > 0.05) {
    ctx.save();
    const wave = Math.sin(now * 0.008) * 3;
    ctx.globalAlpha = 0.68 * state.dismissiveBlend;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(outerLeftX + 10, headTopY + 84 + wave, 12, Math.PI * 0.82, Math.PI * 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(outerLeftX + 4, headTopY + 84 + wave, 16, Math.PI * 0.85, Math.PI * 1.22);
    ctx.stroke();
    ctx.restore();
  }

  // (17) Pomodoro Study Mode companion icons
  if (isStudying && !isDragging && !isAngry && !isPanic) {
    ctx.save();
    const bob1 = Math.sin(now * 0.0035) * 4.5;
    const bob2 = Math.cos(now * 0.0042) * 4.5;
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(34, 227, 255, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fillText('🎧', Math.max(20, outerLeftX + 10), groundY - 26 + bob1);
    ctx.font = '20px sans-serif';
    ctx.fillText('📖', Math.min(cw - 20, outerRightX - 8), headTopY + 34 + bob2);
    ctx.restore();
  }
}
