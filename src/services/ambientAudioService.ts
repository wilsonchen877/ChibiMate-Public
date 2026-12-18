import { AmbientSoundMode } from '../types/chibi';
import {
  getCurrentLanguage,
  getLocalizedExperiencePolishCopy,
  isDefaultLunaName,
  isDefaultMomoName,
} from '../i18n';

const SYNTH_SAMPLE_RATE = 44100;
const FADE_DURATION_SEC = 1.2;
const LAYER_DURATIONS_SEC: readonly [number, number, number] = [9.7, 12.3, 16.9];

interface ActiveAudioGraph {
  mode: Exclude<AmbientSoundMode, 'off'>;
  masterGain: GainNode;
  sources: AudioBufferSourceNode[];
  lfos: OscillatorNode[];
  nodesToDisconnect: AudioNode[];
}

let currentMode: AmbientSoundMode = 'off';
let currentCompanionName = 'ChibiMate';
let manuallyPausedByMediaSession = false;
let temporarilyPaused = false;

let audioCtx: AudioContext | null = null;
let activeGraph: ActiveAudioGraph | null = null;
let fadeOutCleanupTimer: number | null = null;
let gestureListenersRegistered = false;
let languageListenerRegistered = false;

const cachedModeLayerBuffers: Partial<
  Record<Exclude<AmbientSoundMode, 'off'>, [AudioBuffer, AudioBuffer, AudioBuffer]>
> = {};
let cachedFallbackChimeWavUrl: string | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxCtor) return null;
    audioCtx = new AudioCtxCtor();
    return audioCtx;
  } catch {
    return null;
  }
}

function getTargetMasterGain(mode: Exclude<AmbientSoundMode, 'off'>): number {
  return mode === 'campfire' ? 0.74 : 0.68;
}

/**
 * 以「尾端延展 + Equal-Power (sin/cos) 重疊修剪」合成首尾 100% 數學無縫且無音量凹陷的立體聲 Buffer：
 * 在 `loopFrames` 之外多合成 `fadeFrames` 作為尾端延續，將 [loopFrames .. loopFrames + fadeFrames)
 * 與開頭 [0 .. fadeFrames) 以 sin/cos 等功率曲線交叉疊加後裁切回 `loopFrames`，
 * 徹底消除雙聲重疊、水滴劈啪聲截斷與 -3dB 循環衰減感。
 */
function createSeamlessStereoBuffer(
  ctx: AudioContext,
  durationSec: number,
  fadeSec: number,
  fillFn: (
    rawL: Float32Array,
    rawR: Float32Array,
    rawFrames: number,
    loopFrames: number,
    fadeFrames: number,
    sampleRate: number
  ) => void
): AudioBuffer {
  const sr = SYNTH_SAMPLE_RATE;
  const loopFrames = Math.floor(sr * durationSec);
  const fadeFrames = Math.min(Math.floor(loopFrames * 0.25), Math.floor(sr * fadeSec));
  const rawFrames = loopFrames + fadeFrames;

  const rawL = new Float32Array(rawFrames);
  const rawR = new Float32Array(rawFrames);
  fillFn(rawL, rawR, rawFrames, loopFrames, fadeFrames, sr);

  const buffer = ctx.createBuffer(2, loopFrames, sr);
  const outL = buffer.getChannelData(0);
  const outR = buffer.getChannelData(1);

  for (let i = 0; i < fadeFrames; i++) {
    const theta = (i / fadeFrames) * (Math.PI * 0.5);
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    outL[i] = Math.tanh(rawL[i] * s + rawL[loopFrames + i] * c);
    outR[i] = Math.tanh(rawR[i] * s + rawR[loopFrames + i] * c);
  }
  for (let i = fadeFrames; i < loopFrames; i++) {
    outL[i] = Math.tanh(rawL[i]);
    outR[i] = Math.tanh(rawR[i]);
  }

  return buffer;
}

/**
 * 預生成 3 層互質循環長度的超寫實立體聲夜雨 AudioBuffer（9.7s / 12.3s / 16.9s -> 超過 56 小時才會同相）
 */
function buildRainLayerBuffers(
  ctx: AudioContext
): [AudioBuffer, AudioBuffer, AudioBuffer] {
  // Layer 1 (9.7s): 雙聲道獨立去相關溫潤雨幕基底（經 0.5s 濾波器預熱，去除盒音共鳴並保留絲滑中頻）
  const layer1 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[0],
    FADE_DURATION_SEC,
    (rawL, rawR, rawFrames, _loopFrames, _fadeFrames, sr) => {
      const prewarmFrames = Math.floor(sr * 0.5);
      for (let ch = 0; ch < 2; ch++) {
        const out = ch === 0 ? rawL : rawR;
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let lp = 0;
        let dcPrevIn = 0;
        let dcPrevOut = 0;

        for (let i = -prewarmFrames; i < rawFrames; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          const pink = (b0 + b1 + b2 + b3 + b4 + w * 0.12) * 0.078;

          // ~150Hz 高通去濁，避免手機喇叭低頻嗡鳴
          const hp = pink - dcPrevIn + 0.978 * dcPrevOut;
          dcPrevIn = pink;
          dcPrevOut = hp;

          // 溫潤低通塑形，呈現夜間細密雨簾質感
          lp = lp * 0.68 + hp * 0.32;
          if (i >= 0) {
            out[i] = lp * 0.58;
          }
        }
      }
    }
  );

  // Layer 2 (12.3s): 近景屋簷與樹葉雨點密集沙沙聲（每秒 ~900 個隨機頻寬微衝擊 + 18% 立體聲空間串擾）
  const layer2 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[1],
    FADE_DURATION_SEC,
    (rawL, rawR, rawFrames, loopFrames, fadeFrames, sr) => {
      // 超輕微近景細雨空氣感底層
      for (let ch = 0; ch < 2; ch++) {
        const out = ch === 0 ? rawL : rawR;
        let prev = 0;
        let bp = 0;
        for (let i = 0; i < rawFrames; i++) {
          const w = Math.random() * 2 - 1;
          const hp = w - prev * 0.86;
          prev = w;
          bp = bp * 0.72 + hp * 0.28;
          out[i] = bp * 0.036;
        }
      }

      // 在有效循環與重疊帶內分散填入隨機雨點微衝擊，避免過度規則形成機械節拍
      for (let ch = 0; ch < 2; ch++) {
        const mainOut = ch === 0 ? rawL : rawR;
        const crossOut = ch === 0 ? rawR : rawL;
        let idx = 160;
        const limit = rawFrames - 500;
        while (idx < limit) {
          idx += 18 + Math.floor(Math.random() * 76);
          if (idx >= limit) break;
          // 重疊裁切區保留純平滑雨點，避免突發大音量尖峰在接縫處閃爍
          const inSafeBody = idx > fadeFrames * 0.2 && idx < loopFrames - 400;
          const centerFreq = 1800 + Math.random() * 4800;
          const durSamples = Math.floor((0.002 + Math.random() * 0.0034) * sr);
          const amp = (inSafeBody ? 1 : 0.7) * (0.032 + Math.random() * 0.062);
          const w0 = (2 * Math.PI * centerFreq) / sr;
          const decay = 4.2 + Math.random() * 2.5;
          let y1 = 0;
          let y2 = 0;
          const r = Math.exp((-Math.PI * (centerFreq * 0.55)) / sr);
          const a1 = -2 * r * Math.cos(w0);
          const a2 = r * r;
          const gainNorm = 1 - r;

          for (let k = 0; k < durSamples && idx + k < rawFrames; k++) {
            const x =
              (k < 8 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.35) *
              Math.exp((-k / durSamples) * decay);
            const y = gainNorm * x - a1 * y1 - a2 * y2;
            y2 = y1;
            y1 = y;
            const sample = y * amp;
            mainOut[idx + k] += sample;
            crossOut[idx + k] += sample * 0.18;
          }
        }
      }
    }
  );

  // Layer 3 (16.9s): 物理建模窗沿水滴敲擊 + 氣泡共鳴上滑音 ＋ 1 次極柔和遠處悶雷暖滾動
  const layer3 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[2],
    FADE_DURATION_SEC,
    (rawL, rawR, _rawFrames, loopFrames, fadeFrames, sr) => {
      const safeStart = fadeFrames + Math.floor(sr * 0.35);
      const safeEnd = loopFrames - Math.floor(sr * 0.45);
      const span = Math.max(1000, safeEnd - safeStart);

      // 約 26 顆分佈自然的真實水滴（輕柔觸面噪聲 + 高阻尼上滑氣泡音，絕非卡通電子音）
      const dropletCount = 26;
      for (let d = 0; d < dropletCount; d++) {
        const startIdx =
          safeStart +
          Math.floor(((d + 0.15 + Math.random() * 0.7) / dropletCount) * span);
        const baseFreq = 720 + Math.random() * 1180;
        const durFrames = Math.floor((0.015 + Math.random() * 0.013) * sr);
        const amp = 0.022 + Math.random() * 0.024;
        const pan = 0.15 + Math.random() * 0.7;
        const panL = Math.cos(pan * Math.PI * 0.5);
        const panR = Math.sin(pan * Math.PI * 0.5);
        let phase = 0;
        let splashLp = 0;

        for (let k = 0; k < durFrames && startIdx + k < loopFrames - 200; k++) {
          const u = k / durFrames;
          const env = Math.min(1, k / 18) * Math.exp(-u * 6.2);
          // 前 2ms 表面水花微觸感
          const splashEnv = Math.exp(-k / (sr * 0.0012));
          splashLp = splashLp * 0.55 + (Math.random() * 2 - 1) * 0.45;
          const tap = splashLp * splashEnv * 0.55;

          // 氣泡微共鳴隨坍縮略微上滑約 +14%
          const instFreq = baseFreq * (1 + 0.14 * u);
          phase += (2 * Math.PI * instFreq) / sr;
          const bubble = Math.sin(phase) * env;

          const s = (bubble * 0.8 + tap * 0.45) * amp;
          rawL[startIdx + k] += s * panL;
          rawR[startIdx + k] += s * panR;
        }
      }

      // 1 次極遠距離低頻悶雷溫暖滾動（3.8 秒平滑餘弦包絡，只增氛圍、不驚嚇）
      const thunderDur = Math.floor(3.8 * sr);
      const thunderStart = safeStart + Math.floor(span * 0.46);
      if (thunderStart + thunderDur < safeEnd) {
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let hpIn = 0;
        let hpOut = 0;
        for (let k = 0; k < thunderDur; k++) {
          const u = k / thunderDur;
          const swell = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
          const rollTexture = 0.72 + 0.28 * Math.sin(u * Math.PI * 5.2 + 0.4);
          const w = Math.random() * 2 - 1;
          b1 = b1 * 0.992 + w * 0.008;
          b2 = b2 * 0.985 + b1 * 0.015;
          b3 = b3 * 0.96 + b2 * 0.04;
          // 去除 30Hz 以下次聲波，保留 45~105Hz 遠雷沉穩暖意
          const hp = b3 - hpIn + 0.994 * hpOut;
          hpIn = b3;
          hpOut = hp;
          const rumble = hp * swell * rollTexture * 0.85;
          rawL[thunderStart + k] += rumble * 0.94;
          rawR[thunderStart + k] += rumble * 0.88;
        }
      }
    }
  );

  return [layer1, layer2, layer3];
}

/**
 * 預生成 3 層互質循環長度的超寫實立體聲營火 AudioBuffer（9.7s / 12.3s / 16.9s）
 */
function buildCampfireLayerBuffers(
  ctx: AudioContext
): [AudioBuffer, AudioBuffer, AudioBuffer] {
  // Layer 1 (9.7s): 壁爐深層熱氣流低頻轟鳴 + 火焰上昇柔和空氣擾動（經 0.5s 預熱）
  const layer1 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[0],
    FADE_DURATION_SEC,
    (rawL, rawR, rawFrames, _loopFrames, _fadeFrames, sr) => {
      const prewarmFrames = Math.floor(sr * 0.5);
      for (let ch = 0; ch < 2; ch++) {
        const out = ch === 0 ? rawL : rawR;
        let brown = 0;
        let lpWarm = 0;
        let hpIn = 0;
        let hpOut = 0;
        let airLp = 0;
        let airHpIn = 0;
        let airHpOut = 0;
        let lfoPhase = ch * 1.4;

        for (let i = -prewarmFrames; i < rawFrames; i++) {
          const w1 = Math.random() * 2 - 1;
          const w2 = Math.random() * 2 - 1;

          // 深層爐火暖鳴 (55 ~ 260 Hz)
          brown = (brown + 0.018 * w1) / 1.018;
          const hp = brown - hpIn + 0.993 * hpOut;
          hpIn = brown;
          hpOut = hp;
          lpWarm = lpWarm * 0.91 + hp * 0.09;

          // 火焰上升空氣氣流 (240 ~ 920 Hz)，隨火焰搖曳輕柔呼吸
          const airHp = w2 - airHpIn + 0.955 * airHpOut;
          airHpIn = w2;
          airHpOut = airHp;
          airLp = airLp * 0.86 + airHp * 0.14;
          lfoPhase += (2 * Math.PI * (0.85 + 0.35 * ch)) / sr;
          const airMod = 0.75 + 0.25 * Math.sin(lfoPhase);

          if (i >= 0) {
            out[i] = lpWarm * 0.95 + airLp * 0.055 * airMod;
          }
        }
      }
    }
  );

  // Layer 2 (12.3s): 熾熱炭火 ＋ 木材樹脂滋滋蒸發聲（34 段平滑包絡的頻帶細響 + 餘燼微嘶）
  const layer2 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[1],
    FADE_DURATION_SEC,
    (rawL, rawR, rawFrames, loopFrames, fadeFrames, sr) => {
      // 超輕柔炭火燃燒底噪
      for (let ch = 0; ch < 2; ch++) {
        const out = ch === 0 ? rawL : rawR;
        let prev = 0;
        let lp = 0;
        for (let i = 0; i < rawFrames; i++) {
          const w = Math.random() * 2 - 1;
          const hp = w - prev * 0.88;
          prev = w;
          lp = lp * 0.78 + hp * 0.22;
          out[i] = lp * 0.026;
        }
      }

      const safeStart = fadeFrames + Math.floor(sr * 0.15);
      const safeEnd = loopFrames - Math.floor(sr * 0.35);
      const span = Math.max(1000, safeEnd - safeStart);
      const sizzleCount = 34;

      for (let s = 0; s < sizzleCount; s++) {
        const startIdx =
          safeStart +
          Math.floor(((s + Math.random() * 0.85) / sizzleCount) * span);
        const durFrames = Math.floor((0.06 + Math.random() * 0.16) * sr);
        const amp = 0.018 + Math.random() * 0.022;
        const centerFreq = 1800 + Math.random() * 3400;
        const pan = 0.2 + Math.random() * 0.6;
        const panL = Math.cos(pan * Math.PI * 0.5);
        const panR = Math.sin(pan * Math.PI * 0.5);
        const w0 = (2 * Math.PI * centerFreq) / sr;
        const r = Math.exp((-Math.PI * (centerFreq * 0.65)) / sr);
        const a1 = -2 * r * Math.cos(w0);
        const a2 = r * r;
        const gainNorm = 1 - r;
        let y1 = 0;
        let y2 = 0;

        for (let k = 0; k < durFrames && startIdx + k < loopFrames - 120; k++) {
          const u = k / durFrames;
          const env = Math.pow(Math.sin(Math.PI * u), 1.4);
          const exc = (Math.random() * 2 - 1) * env;
          const y = gainNorm * exc - a1 * y1 - a2 * y2;
          y2 = y1;
          y1 = y;
          const sample = y * amp;
          rawL[startIdx + k] += sample * panL;
          rawR[startIdx + k] += sample * panR;
        }
      }
    }
  );

  // Layer 3 (16.9s): 多尺度冪律分佈木柴劈啪聲（56 個微火星細響 + 16 聲乾枝清脆爆裂 + 5 聲實木空腔暖悶響）
  const layer3 = createSeamlessStereoBuffer(
    ctx,
    LAYER_DURATIONS_SEC[2],
    FADE_DURATION_SEC,
    (rawL, rawR, _rawFrames, loopFrames, fadeFrames, sr) => {
      const safeStart = fadeFrames + Math.floor(sr * 0.25);
      const safeEnd = loopFrames - Math.floor(sr * 0.35);
      const span = Math.max(1000, safeEnd - safeStart);

      // 1) 約 56 個細膩餘燼微劈響（1 ~ 2.5ms 高頻纖維爆點）
      const microCount = 56;
      for (let m = 0; m < microCount; m++) {
        const startIdx =
          safeStart + Math.floor(Math.random() * (span - 300));
        const durFrames = Math.floor((0.001 + Math.random() * 0.0016) * sr);
        const freq = 2600 + Math.random() * 4400;
        const amp = 0.025 + Math.random() * 0.035;
        const pan = 0.1 + Math.random() * 0.8;
        const panL = Math.cos(pan * Math.PI * 0.5);
        const panR = Math.sin(pan * Math.PI * 0.5);

        for (let k = 0; k < durFrames && startIdx + k < loopFrames - 100; k++) {
          const env = Math.exp((-k / durFrames) * 5.0);
          const ping =
            Math.sin((2 * Math.PI * freq * k) / sr) * 0.45 +
            (Math.random() * 2 - 1) * 0.55;
          const s = ping * env * amp;
          rawL[startIdx + k] += s * panL;
          rawR[startIdx + k] += s * panR;
        }
      }

      // 2) 約 16 聲中型乾樹枝裂響（950~1750Hz 木質主體 + 脆斷瞬態 + 14ms 對側壁爐反射）
      const twigCount = 16;
      const reflectionDelay = Math.floor(0.014 * sr);
      for (let c = 0; c < twigCount; c++) {
        const startIdx =
          safeStart +
          Math.floor(((c + 0.1 + Math.random() * 0.8) / twigCount) * (span - 1500));
        const durFrames = Math.floor((0.0045 + Math.random() * 0.0055) * sr);
        const woodFreq = 950 + Math.random() * 780;
        const amp = 0.065 + Math.random() * 0.05;
        const pan = 0.15 + Math.random() * 0.7;
        const panL = Math.cos(pan * Math.PI * 0.5);
        const panR = Math.sin(pan * Math.PI * 0.5);
        let lpSnap = 0;

        for (let k = 0; k < durFrames && startIdx + k < loopFrames - 1000; k++) {
          const envBody = Math.exp((-k / durFrames) * 4.5);
          const envSnap = Math.exp(-k / (sr * 0.0015));
          lpSnap = lpSnap * 0.42 + (Math.random() * 2 - 1) * 0.58;
          const body = Math.sin((2 * Math.PI * woodFreq * k) / sr) * envBody * 0.55;
          const snap = lpSnap * envSnap * 0.9;
          const sample = (body + snap) * amp;

          rawL[startIdx + k] += sample * panL;
          rawR[startIdx + k] += sample * panR;
          // 14ms 早期空間反射提升立體臨場感
          rawL[startIdx + k + reflectionDelay] += sample * panR * 0.22;
          rawR[startIdx + k + reflectionDelay] += sample * panL * 0.22;
        }
      }

      // 3) 約 5 聲實木內部微爆暖悶響（180~360Hz 溫暖木腔共鳴 + 24ms 消散）
      const popCount = 5;
      for (let p = 0; p < popCount; p++) {
        const startIdx =
          safeStart +
          Math.floor(((p + 0.2 + Math.random() * 0.6) / popCount) * (span - 1800));
        const durFrames = Math.floor(0.024 * sr);
        const thumpFreq = 180 + Math.random() * 175;
        const amp = 0.095 + Math.random() * 0.045;
        const pan = 0.25 + Math.random() * 0.5;
        const panL = Math.cos(pan * Math.PI * 0.5);
        const panR = Math.sin(pan * Math.PI * 0.5);

        for (let k = 0; k < durFrames && startIdx + k < loopFrames - 100; k++) {
          const t = k / sr;
          const thumpEnv = Math.min(1, k / 20) * Math.exp(-t * 140);
          const crackEnv = Math.exp(-t * 750);
          const s =
            (Math.sin(2 * Math.PI * thumpFreq * (1 - 0.15 * (k / durFrames)) * t) *
              thumpEnv *
              0.78 +
              (Math.random() * 2 - 1) * crackEnv * 0.45) *
            amp;
          rawL[startIdx + k] += s * panL;
          rawR[startIdx + k] += s * panR;
        }
      }
    }
  );

  return [layer1, layer2, layer3];
}

function getOrCreateLayerBuffers(
  ctx: AudioContext,
  mode: Exclude<AmbientSoundMode, 'off'>
): [AudioBuffer, AudioBuffer, AudioBuffer] {
  const existing = cachedModeLayerBuffers[mode];
  if (existing) return existing;
  const built =
    mode === 'rain' ? buildRainLayerBuffers(ctx) : buildCampfireLayerBuffers(ctx);
  cachedModeLayerBuffers[mode] = built;
  return built;
}

function cancelPendingFadeOutCleanup(): void {
  if (fadeOutCleanupTimer !== null) {
    window.clearTimeout(fadeOutCleanupTimer);
    fadeOutCleanupTimer = null;
  }
}

function destroyActiveGraphImmediately(): void {
  cancelPendingFadeOutCleanup();
  const g = activeGraph;
  if (!g) return;
  activeGraph = null;
  g.sources.forEach((src) => {
    try {
      src.stop();
    } catch {
      // ignore
    }
    try {
      src.disconnect();
    } catch {
      // ignore
    }
  });
  g.lfos.forEach((osc) => {
    try {
      osc.stop();
    } catch {
      // ignore
    }
    try {
      osc.disconnect();
    } catch {
      // ignore
    }
  });
  g.nodesToDisconnect.forEach((node) => {
    try {
      node.disconnect();
    } catch {
      // ignore
    }
  });
  try {
    g.masterGain.disconnect();
  } catch {
    // ignore
  }
}

function startGraphForMode(mode: Exclude<AmbientSoundMode, 'off'>): void {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  destroyActiveGraphImmediately();

  const [buf1, buf2, buf3] = getOrCreateLayerBuffers(ctx, mode);
  const now = ctx.currentTime;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(getTargetMasterGain(mode), now + 0.22);
  masterGain.connect(ctx.destination);

  const src1 = ctx.createBufferSource();
  src1.buffer = buf1;
  src1.loop = true;

  const src2 = ctx.createBufferSource();
  src2.buffer = buf2;
  src2.loop = true;

  const src3 = ctx.createBufferSource();
  src3.buffer = buf3;
  src3.loop = true;

  // Layer 1 經由低通濾波器 + LFO 緩慢微幅擺動（模擬夜雨風勢或火勢呼吸起伏）
  const filter1 = ctx.createBiquadFilter();
  filter1.type = 'lowpass';
  filter1.frequency.setValueAtTime(mode === 'rain' ? 2800 : 440, now);
  filter1.Q.setValueAtTime(0.7, now);

  const lfo1 = ctx.createOscillator();
  lfo1.type = 'sine';
  lfo1.frequency.setValueAtTime(mode === 'rain' ? 0.083 : 0.14, now);

  const lfoGain1 = ctx.createGain();
  lfoGain1.gain.setValueAtTime(mode === 'rain' ? 450 : 110, now);

  lfo1.connect(lfoGain1);
  lfoGain1.connect(filter1.frequency);

  src1.connect(filter1);
  filter1.connect(masterGain);

  src2.connect(masterGain);

  // Layer 3 經由溫暖低通，防止任何刺耳數位高頻穿出
  const filter3 = ctx.createBiquadFilter();
  filter3.type = 'lowpass';
  filter3.frequency.setValueAtTime(mode === 'rain' ? 11000 : 9200, now);
  filter3.Q.setValueAtTime(0.65, now);

  src3.connect(filter3);
  filter3.connect(masterGain);

  src1.start(now);
  src2.start(now);
  src3.start(now);
  lfo1.start(now);

  activeGraph = {
    mode,
    masterGain,
    sources: [src1, src2, src3],
    lfos: [lfo1],
    nodesToDisconnect: [filter1, lfoGain1, filter3],
  };

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function fadeOutAndStopGraph(suspendCtxAfterStop: boolean): void {
  cancelPendingFadeOutCleanup();
  const g = activeGraph;
  const ctx = audioCtx;
  if (!g || !ctx) {
    if (suspendCtxAfterStop && ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
    return;
  }

  try {
    const now = ctx.currentTime;
    const currentGain = Math.max(0.0001, g.masterGain.gain.value);
    g.masterGain.gain.cancelScheduledValues(now);
    g.masterGain.gain.setValueAtTime(currentGain, now);
    g.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.14);
  } catch {
    // ignore
  }

  fadeOutCleanupTimer = window.setTimeout(() => {
    fadeOutCleanupTimer = null;
    // 若在此 150ms 內已恢復播放同模式，則不破壞現有 Graph
    if (
      activeGraph === g &&
      (currentMode === 'off' || temporarilyPaused || manuallyPausedByMediaSession)
    ) {
      destroyActiveGraphImmediately();
      if (suspendCtxAfterStop && audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
    }
  }, 150);
}

function ensureGestureUnlockAndLanguageListeners(): void {
  if (typeof window === 'undefined') return;

  if (!gestureListenersRegistered) {
    gestureListenersRegistered = true;
    const unlockOnGesture = () => {
      if (
        currentMode !== 'off' &&
        !temporarilyPaused &&
        !manuallyPausedByMediaSession &&
        audioCtx &&
        audioCtx.state === 'suspended'
      ) {
        audioCtx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchend', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
  }

  if (!languageListenerRegistered) {
    languageListenerRegistered = true;
    window.addEventListener('chibimate-language-change', () => {
      if (currentMode !== 'off') {
        syncAmbientMediaSessionMetadata(currentMode, currentCompanionName);
      }
    });
  }
}

/**
 * 設定系統 `navigator.mediaSession` 元資料與背景媒體控制
 */
export function syncAmbientMediaSessionMetadata(
  mode: AmbientSoundMode,
  companionName?: string
): void {
  if (companionName && companionName.trim()) {
    currentCompanionName = companionName.trim();
  }
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return;
  }
  try {
    if (mode === 'off') {
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.metadata = null;
      return;
    }

    const polishCopy = getLocalizedExperiencePolishCopy(
      getCurrentLanguage(),
      undefined,
      currentCompanionName
    );
    const title =
      mode === 'rain'
        ? polishCopy.mediaTitleRain
        : polishCopy.mediaTitleCampfire;

    if (typeof MediaMetadata !== 'undefined') {
      const lowerCompanion = (currentCompanionName || '').toLowerCase();
      const isOboCompanion =
        currentCompanionName.includes('歐波鷹') ||
        currentCompanionName.includes('欧波鹰') ||
        currentCompanionName.includes('オボフクロウ') ||
        currentCompanionName.includes('오보 부엉이') ||
        /\bobo\b/i.test(lowerCompanion);
      const isMomoCompanion =
        !isOboCompanion &&
        (isDefaultMomoName(currentCompanionName) ||
          currentCompanionName.includes('桃桃') ||
          /\bmomo\b/i.test(lowerCompanion));
      const isLunaCompanion =
        !isOboCompanion &&
        !isMomoCompanion &&
        (isDefaultLunaName(currentCompanionName) ||
          currentCompanionName.includes('露娜') ||
          /\bluna\b/i.test(lowerCompanion));
      const artworkEntry = isOboCompanion
        ? {
            src: '/assets/obo/avatar.jpg',
            sizes: '512x512',
            type: 'image/jpeg',
          }
        : isMomoCompanion
        ? {
            src: '/assets/momo/avatar.jpg',
            sizes: '512x512',
            type: 'image/jpeg',
          }
        : isLunaCompanion
        ? {
            src: '/assets/luna/idle.png',
            sizes: '512x512',
            type: 'image/png',
          }
        : {
            src: '/assets/mio/avatar.jpg',
            sizes: '512x512',
            type: 'image/jpeg',
          };

      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: currentCompanionName || 'ChibiMate',
        album: polishCopy.mediaAlbum,
        artwork: [artworkEntry],
      });
    }
    navigator.mediaSession.playbackState =
      manuallyPausedByMediaSession || temporarilyPaused ? 'paused' : 'playing';

    navigator.mediaSession.setActionHandler('play', () => {
      manuallyPausedByMediaSession = false;
      resumeAmbientAudioIfActive();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      manuallyPausedByMediaSession = true;
      fadeOutAndStopGraph(true);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      setAmbientSound('off');
    });
  } catch {
    // ignore
  }
}

/**
 * 暫時靜音並淡出白噪音，但完整保留使用者選擇的 `currentMode`（供防分心自動暫停或手動暫停使用）
 */
export function pauseAmbientAudioTemporarily(): void {
  temporarilyPaused = true;
  if (currentMode === 'off') return;
  fadeOutAndStopGraph(true);
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = 'paused';
    } catch {
      // ignore
    }
  }
}

/**
 * 若使用者仍在 `rain` / `campfire` 模式且未手動靜音，平順恢復白噪音播放
 */
export function resumeAmbientAudioIfActive(): void {
  temporarilyPaused = false;
  if (currentMode === 'off' || manuallyPausedByMediaSession) return;
  ensureGestureUnlockAndLanguageListeners();
  cancelPendingFadeOutCleanup();

  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  if (activeGraph && activeGraph.mode === currentMode) {
    try {
      const now = ctx.currentTime;
      const currentGain = Math.max(0.0001, activeGraph.masterGain.gain.value);
      activeGraph.masterGain.gain.cancelScheduledValues(now);
      activeGraph.masterGain.gain.setValueAtTime(currentGain, now);
      activeGraph.masterGain.gain.linearRampToValueAtTime(
        getTargetMasterGain(currentMode),
        now + 0.2
      );
    } catch {
      startGraphForMode(currentMode);
    }
  } else {
    startGraphForMode(currentMode);
  }

  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = 'playing';
    } catch {
      // ignore
    }
  }
}

/**
 * 沉浸式環境白噪音引擎（🔥 營火 / 🌧️ 雨聲 / 🔇 靜音）
 * 採用 Web Audio API 原生 C++ 執行緒 3 層互質立體聲 AudioBufferSourceNode 樣本級精準無縫循環：
 * 0% JS 主執行緒佔用、0ms 接縫停頓、0% 破音，同時保留使用者無感的多小時連續自然聽感！
 */
export function setAmbientSound(
  mode: AmbientSoundMode,
  companionName?: string,
  options?: { respectMediaSessionPause?: boolean }
): void {
  ensureGestureUnlockAndLanguageListeners();
  if (companionName && companionName.trim()) {
    currentCompanionName = companionName.trim();
  }

  // 若切換回「靜音 off」，平滑淡出並徹底銷毀播放器
  if (mode === 'off') {
    currentMode = 'off';
    manuallyPausedByMediaSession = false;
    temporarilyPaused = false;
    fadeOutAndStopGraph(true);
    syncAmbientMediaSessionMetadata('off', currentCompanionName);
    return;
  }

  // P1-23 FIX: Passive React effect syncs must NOT override an explicit lockscreen MediaSession pause
  if (
    options?.respectMediaSessionPause &&
    mode === currentMode &&
    manuallyPausedByMediaSession
  ) {
    syncAmbientMediaSessionMetadata(mode, currentCompanionName);
    return;
  }

  // 若模式相同且圖表正在運行中，僅確保處於回復且未暫停的播放狀態
  if (mode === currentMode && activeGraph && activeGraph.mode === mode) {
    manuallyPausedByMediaSession = false;
    temporarilyPaused = false;
    resumeAmbientAudioIfActive();
    syncAmbientMediaSessionMetadata(mode, currentCompanionName);
    return;
  }

  currentMode = mode;
  manuallyPausedByMediaSession = false;
  temporarilyPaused = false;
  cancelPendingFadeOutCleanup();
  startGraphForMode(mode);
  syncAmbientMediaSessionMetadata(mode, currentCompanionName);
}

function getOrCreateFallbackChimeWavUrl(): string | null {
  if (cachedFallbackChimeWavUrl) return cachedFallbackChimeWavUrl;
  try {
    const sampleRate = 22050;
    const durationSec = 1.7;
    const totalFrames = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + totalFrames * 4);
    const view = new DataView(buffer);
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + totalFrames * 4, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 2, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, totalFrames * 4, true);

    const left = new Float32Array(totalFrames);
    const right = new Float32Array(totalFrames);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const startFrame = Math.floor(idx * 0.14 * sampleRate);
      const maxLen = totalFrames - startFrame;
      for (let k = 0; k < maxLen; k++) {
        const t = k / sampleRate;
        const env = Math.min(1, t / 0.015) * Math.exp(-t * 4.2) * 0.24;
        const sample =
          (Math.sin(2 * Math.PI * freq * t) * 0.8 +
            Math.sin(4 * Math.PI * freq * t) * 0.2) *
          env;
        left[startFrame + k] += sample;
        right[startFrame + k] += sample;
      }
    });

    let offset = 44;
    for (let i = 0; i < totalFrames; i++) {
      const l = Math.max(-1, Math.min(1, left[i]));
      const r = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 4;
    }
    cachedFallbackChimeWavUrl = URL.createObjectURL(
      new Blob([buffer], { type: 'audio/wav' })
    );
    return cachedFallbackChimeWavUrl;
  } catch {
    return null;
  }
}

/**
 * 播放番茄鐘完成時的清脆溫暖叮咚風鈴音效（優先使用低延遲 Web Audio 泛音合成）
 */
export function playPomodoroCompleteChime(): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const baseTime = ctx.currentTime + 0.02;
      notes.forEach((freq, idx) => {
        const start = baseTime + idx * 0.135;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
        gain.connect(ctx.destination);

        const oscFund = ctx.createOscillator();
        oscFund.type = 'sine';
        oscFund.frequency.setValueAtTime(freq, start);

        const oscOver = ctx.createOscillator();
        oscOver.type = 'sine';
        oscOver.frequency.setValueAtTime(freq * 2, start);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.24, start);

        oscFund.connect(gain);
        oscOver.connect(overGain);
        overGain.connect(gain);

        oscFund.start(start);
        oscOver.start(start);
        oscFund.stop(start + 1.2);
        oscOver.stop(start + 1.2);
      });
      return;
    }

    const url = getOrCreateFallbackChimeWavUrl();
    if (!url) return;
    const chime = new Audio(url);
    chime.volume = 0.72;
    chime.play().catch(() => {});
  } catch {
    // ignore
  }
}
