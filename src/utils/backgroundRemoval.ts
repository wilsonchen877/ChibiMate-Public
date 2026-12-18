import { ChibiFaceGeometry } from '../types/chibi';

/**
 * ChibiMate Image Processing, 4-Stage Auto Background Removal,
 * 8-Connected Magic Wand, Halo Decontamination, Despeckle & Face Geometry Analyzer
 */

export interface BgRemovalOptions {
  tolerance?: number; // 5 - 85, default 38
  mode?: 'flood_edges' | 'global_color';
  autoTrimPadding?: boolean;
}

export interface AutoBgRemovalStageOptions {
  tolerance?: number; // 5 - 85, default 38
  mode?: 'flood_edges' | 'global_color';
  despeckleMinArea?: number; // default scaled to ~25-40px at 512x512
}

export interface CropRectPx {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DEFAULT_FACE_GEOMETRY: ChibiFaceGeometry = {
  skinColor: '#fff3ee',
  faceCenterX: 50,
  eyeLineY: 42,
  eyeSpacing: 21,
  eyeSize: 12,
};

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

function isDarkOutlineRgb(r: number, g: number, b: number): boolean {
  return r < 86 && g < 78 && b < 78 && Math.max(r, g, b) < 92;
}

function rgbToHsvSimple(
  r: number,
  g: number,
  b: number
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  let h = 0;
  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, v };
}

/**
 * 跨域安全載入圖片（Anti-Tainted Canvas）：
 * 優先將遠端 HTTPS 圖片透過 `fetch(url)` 轉為同源 `Blob / ObjectURL` 載入，
 * 100% 確保 `getImageData()` 與 `canvas.toBlob()` 絕對不會因 CORS Tainted Canvas 報錯。
 */
export async function loadImageCrossOriginSafe(
  src: string
): Promise<HTMLImageElement> {
  const cleanSrc = String(src || '').trim();
  if (!cleanSrc) {
    throw new Error('Image source is empty');
  }

  const loadFromDomSrc = (domSrc: string, useAnonymous: boolean) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (useAnonymous) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = domSrc;
    });

  if (cleanSrc.startsWith('data:') || cleanSrc.startsWith('blob:')) {
    return loadFromDomSrc(cleanSrc, false);
  }

  if (/^https?:\/\//i.test(cleanSrc)) {
    try {
      const res = await fetch(cleanSrc, {
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
      });
      if (res.ok) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        try {
          const img = await loadFromDomSrc(objectUrl, false);
          URL.revokeObjectURL(objectUrl);
          return img;
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          throw err;
        }
      }
    } catch {
      // Fallback to Image(crossOrigin='anonymous') with cache buster below
    }
    const sep = cleanSrc.includes('?') ? '&' : '?';
    return loadFromDomSrc(`${cleanSrc}${sep}_cors=${Date.now()}`, true);
  }

  return loadFromDomSrc(cleanSrc, true);
}

/**
 * 檢查多組外部與內部採樣像素，偵測主要背景色彩簇與是否為綠幕/洋紅幕/藍幕
 */
interface SmartBackgroundProfile {
  isMostlyTransparent: boolean;
  palette: Array<[number, number, number]>;
  medianRgb: [number, number, number];
  isChromaGreen: boolean;
  isChromaMagenta: boolean;
  isChromaBlue: boolean;
}

function isChromaGreenPixel(r: number, g: number, b: number): boolean {
  if (g > 110 && g - r > 28 && g - b > 26) return true;
  return false;
}

function isChromaMagentaPixel(r: number, g: number, b: number): boolean {
  if (r > 140 && b > 125 && Math.min(r, b) - g > 48 && Math.abs(r - b) <= 68) {
    return true;
  }
  return false;
}

function isChromaBluePixel(r: number, g: number, b: number): boolean {
  if (b > 115 && b - r > 32 && b - g > 28) return true;
  return false;
}

export function sampleSmartBackgroundPalette(
  data: Uint8ClampedArray,
  w: number,
  h: number
): SmartBackgroundProfile {
  const opaqueSamples: Array<[number, number, number]> = [];
  let totalEdgeProbes = 0;

  const pushSample = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    totalEdgeProbes++;
    const idx = (y * w + x) * 4;
    const a = data[idx + 3];
    if (a < 32) return;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    opaqueSamples.push([r, g, b]);
  };

  // 1. 四個角落 3x3 區域採樣
  const cornerBases: Array<[number, number]> = [
    [0, 0],
    [Math.max(0, w - 3), 0],
    [0, Math.max(0, h - 3)],
    [Math.max(0, w - 3), Math.max(0, h - 3)],
  ];
  for (const [bx, by] of cornerBases) {
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        pushSample(bx + dx, by + dy);
      }
    }
  }

  // 2. 四條外圍邊緣均勻採樣（每邊約 24 點，共 ~96 點）
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));
  for (let x = 0; x < w; x += stepX) {
    pushSample(x, 0);
    pushSample(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushSample(0, y);
    pushSample(w - 1, y);
  }

  // 若最外緣 3.5% 因剝離格線邊框而已被設為透明，改向內縮 4% 再採樣確認是否仍有實體底色
  const insetX = Math.min(18, Math.max(4, Math.floor(w * 0.04)));
  const insetY = Math.min(18, Math.max(4, Math.floor(h * 0.04)));
  if (opaqueSamples.length < Math.max(8, totalEdgeProbes * 0.14) && w > 48 && h > 48) {
    for (let x = insetX; x < w - insetX; x += stepX) {
      pushSample(x, insetY);
      pushSample(x, h - 1 - insetY);
    }
    for (let y = insetY; y < h - insetY; y += stepY) {
      pushSample(insetX, y);
      pushSample(w - 1 - insetX, y);
    }
  }

  const cornerOpaqueCount =
    (data[3] >= 25 ? 1 : 0) +
    (data[(w - 1) * 4 + 3] >= 25 ? 1 : 0) +
    (data[(h - 1) * w * 4 + 3] >= 25 ? 1 : 0) +
    (data[((h - 1) * w + (w - 1)) * 4 + 3] >= 25 ? 1 : 0);

  const isMostlyTransparent =
    cornerOpaqueCount === 0 &&
    opaqueSamples.length < Math.max(8, totalEdgeProbes * 0.14);

  // 檢查邊緣與內部高飽和綠/洋紅/藍幕比例
  let greenCnt = 0;
  let magentaCnt = 0;
  let blueCnt = 0;
  for (const [r, g, b] of opaqueSamples) {
    if (isChromaMagentaPixel(r, g, b)) magentaCnt++;
    else if (isChromaGreenPixel(r, g, b)) greenCnt++;
    else if (isChromaBluePixel(r, g, b)) blueCnt++;
  }

  // 掃描全圖內部是否有殘留高飽和螢光色塊（對已去背圖同樣有效）
  let intGreen = 0;
  let intMagenta = 0;
  let intBlue = 0;
  const stride = Math.max(2, Math.floor(Math.min(w, h) / 128));
  for (let y = 0; y < h; y += stride) {
    for (let x = 0; x < w; x += stride) {
      const idx = (y * w + x) * 4;
      if (data[idx + 3] < 60) continue;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (
        r >= 190 &&
        b >= 175 &&
        g <= 78 &&
        r - g >= 115 &&
        b - g >= 105 &&
        Math.abs(r - b) <= 46
      ) {
        intMagenta++;
      } else if (g >= 190 && r <= 78 && b <= 78 && g - r >= 115 && g - b >= 115) {
        intGreen++;
      } else if (b >= 195 && r <= 75 && g <= 85 && b - r >= 120 && b - g >= 110) {
        intBlue++;
      }
    }
  }

  const nObs = Math.max(1, opaqueSamples.length);
  const isChromaMagenta =
    (!isMostlyTransparent && magentaCnt >= Math.max(4, nObs * 0.18)) ||
    intMagenta >= 5;
  const isChromaGreen =
    !isChromaMagenta &&
    ((!isMostlyTransparent && greenCnt >= Math.max(4, nObs * 0.18)) ||
      intGreen >= 6);
  const isChromaBlue =
    !isChromaMagenta &&
    !isChromaGreen &&
    ((!isMostlyTransparent && blueCnt >= Math.max(4, nObs * 0.22)) ||
      intBlue >= 8);

  if (isMostlyTransparent) {
    // 已透明圖再次清理：採樣貼近透明邊界的亮白/淺灰邊緣顏色 + 標準白色/淺灰參考色
    const edgeHaloSamples: Array<[number, number, number]> = [];
    for (let y = 1; y < h - 1; y += 2) {
      for (let x = 1; x < w - 1; x += 2) {
        const p = y * w + x;
        const idx = p * 4;
        if (data[idx + 3] < 32) continue;
        const touchesTrans =
          data[(p - 1) * 4 + 3] < 24 ||
          data[(p + 1) * 4 + 3] < 24 ||
          data[(p - w) * 4 + 3] < 24 ||
          data[(p + w) * 4 + 3] < 24;
        if (!touchesTrans) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (lum >= 200 && sat <= 0.16) {
          edgeHaloSamples.push([r, g, b]);
        }
      }
    }

    const palette: Array<[number, number, number]> = [
      [255, 255, 255],
      [242, 243, 245],
      [230, 232, 236],
    ];
    if (isChromaMagenta) palette.unshift([255, 0, 255]);
    if (isChromaGreen) palette.unshift([0, 255, 0]);
    if (isChromaBlue) palette.unshift([0, 0, 255]);

    if (edgeHaloSamples.length >= 3) {
      const rs = edgeHaloSamples.map((c) => c[0]).sort((a, b) => a - b);
      const gs = edgeHaloSamples.map((c) => c[1]).sort((a, b) => a - b);
      const bs = edgeHaloSamples.map((c) => c[2]).sort((a, b) => a - b);
      const mid = Math.floor(edgeHaloSamples.length / 2);
      const med: [number, number, number] = [rs[mid], gs[mid], bs[mid]];
      palette.unshift(med);
      return {
        isMostlyTransparent: true,
        palette,
        medianRgb: med,
        isChromaGreen,
        isChromaMagenta,
        isChromaBlue,
      };
    }

    return {
      isMostlyTransparent: true,
      palette,
      medianRgb: palette[0],
      isChromaGreen,
      isChromaMagenta,
      isChromaBlue,
    };
  }

  // Filter out accidental dark border lines on tight crops
  const nonOutline = opaqueSamples.filter(
    ([r, g, b]) => !isDarkOutlineRgb(r, g, b)
  );
  const cleanSamples = nonOutline.length >= 4 ? nonOutline : opaqueSamples;

  const rs = cleanSamples.map((c) => c[0]).sort((a, b) => a - b);
  const gs = cleanSamples.map((c) => c[1]).sort((a, b) => a - b);
  const bs = cleanSamples.map((c) => c[2]).sort((a, b) => a - b);
  const mid = Math.floor(cleanSamples.length / 2);
  const medianRgb: [number, number, number] = [
    rs[mid] ?? 255,
    gs[mid] ?? 255,
    bs[mid] ?? 255,
  ];

  // 量化聚類找出邊緣前 3 大主色（相容漸層/陰影底色）
  const clusters = new Map<
    string,
    { count: number; sumR: number; sumG: number; sumB: number }
  >();
  for (const [r, g, b] of cleanSamples) {
    const kr = Math.round(r / 16) * 16;
    const kg = Math.round(g / 16) * 16;
    const kb = Math.round(b / 16) * 16;
    const key = `${kr},${kg},${kb}`;
    const prev = clusters.get(key);
    if (prev) {
      prev.count++;
      prev.sumR += r;
      prev.sumG += g;
      prev.sumB += b;
    } else {
      clusters.set(key, { count: 1, sumR: r, sumG: g, sumB: b });
    }
  }

  const topClusters = Array.from(clusters.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(
      (c) =>
        [
          Math.round(c.sumR / c.count),
          Math.round(c.sumG / c.count),
          Math.round(c.sumB / c.count),
        ] as [number, number, number]
    );

  const palette: Array<[number, number, number]> = [medianRgb];
  for (const c of topClusters) {
    const isDup = palette.some(
      ([pr, pg, pb]) =>
        Math.abs(pr - c[0]) + Math.abs(pg - c[1]) + Math.abs(pb - c[2]) < 14
    );
    if (!isDup) palette.push(c);
  }
  // If edges are light neutral near white, also include pure white as secondary seed
  const medLum =
    0.299 * medianRgb[0] + 0.587 * medianRgb[1] + 0.114 * medianRgb[2];
  if (!isChromaGreen && !isChromaMagenta && !isChromaBlue && medLum > 225) {
    const hasPureWhite = palette.some(
      ([r, g, b]) => r > 250 && g > 250 && b > 250
    );
    if (!hasPureWhite) palette.push([255, 255, 255]);
  }

  return {
    isMostlyTransparent: false,
    palette,
    medianRgb,
    isChromaGreen,
    isChromaMagenta,
    isChromaBlue,
  };
}

/**
 * 階段 3：【1~2px 抗鋸齒白邊／溢色消除（Edge Feathering / Halo Removal + Color Decontamination）】
 * 掃描所有緊鄰透明像素（距離 1~2px 邊界層）的非透明像素：
 * - 計算與背景色組的相似度及暗線輪廓外圍白/灰光暈比例
 * - 對最外層純背景毛邊平滑衰減 Alpha（軟邊羽化／微向內侵蝕 1px）
 * - 進行前景色去污染淨化（Color Decontamination），消除白邊/灰邊與綠幕/洋紅溢色！
 */
export function applyHaloRemovalAndColorDecontamination(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  options: {
    bgPalette: Array<[number, number, number]>;
    tolerance?: number;
    isChromaGreen?: boolean;
    isChromaMagenta?: boolean;
    isChromaBlue?: boolean;
    activeClearedMask?: Uint8Array;
  }
): void {
  const {
    bgPalette,
    tolerance = 38,
    isChromaGreen = false,
    isChromaMagenta = false,
    isChromaBlue = false,
    activeClearedMask,
  } = options;
  const totalPixels = w * h;
  if (totalPixels === 0 || bgPalette.length === 0) return;

  const ringDist = new Uint8Array(totalPixels);
  const ring1List: number[] = [];
  const ring2List: number[] = [];

  // Ring 1：緊鄰透明像素（或緊鄰本次魔術棒清除區域）的 1px 邊界層
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = data[p * 4 + 3];
      if (a <= 14) continue;

      let touchesEmpty = false;
      for (let dy = -1; dy <= 1 && !touchesEmpty; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) {
          if (!activeClearedMask) touchesEmpty = true;
          continue;
        }
        const rowOffset = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) {
            if (!activeClearedMask) touchesEmpty = true;
            continue;
          }
          const np = rowOffset + nx;
          if (activeClearedMask) {
            if (activeClearedMask[np]) {
              touchesEmpty = true;
              break;
            }
          } else if (data[np * 4 + 3] <= 14) {
            touchesEmpty = true;
            break;
          }
        }
      }

      if (touchesEmpty) {
        ringDist[p] = 1;
        ring1List.push(p);
      }
    }
  }

  // Ring 2：距離邊界第 2px 的像素層
  for (const p of ring1List) {
    const x = p % w;
    const y = (p - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= h) continue;
      const rowOffset = ny * w;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const np = rowOffset + nx;
        if (ringDist[np] === 0 && data[np * 4 + 3] > 14) {
          ringDist[np] = 2;
          ring2List.push(np);
        }
      }
    }
  }

  if (ring1List.length === 0) return;

  const src = new Uint8ClampedArray(data);
  const clampedTol = Math.max(5, Math.min(85, tolerance));
  const simRampMaxDist = Math.max(36, 26 + clampedTol * 1.65);

  const findCleanInteriorRgb = (
    cx: number,
    cy: number
  ): [number, number, number] | null => {
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let cnt = 0;
    let darkSumR = 0;
    let darkSumG = 0;
    let darkSumB = 0;
    let darkCnt = 0;

    for (let dy = -2; dy <= 2; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= h) continue;
      const rowOffset = ny * w;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= w) continue;
        const np = rowOffset + nx;
        if (ringDist[np] !== 0) continue;
        const nIdx = np * 4;
        if (src[nIdx + 3] < 215) continue;
        const nr = src[nIdx];
        const ng = src[nIdx + 1];
        const nb = src[nIdx + 2];

        // 排除本身帶高飽和螢光背景溢色的點作為乾淨參考
        if (isChromaMagenta && nr > 150 && nb > 140 && Math.min(nr, nb) - ng > 45)
          continue;
        if (isChromaGreen && ng > 150 && ng - nr > 45 && ng - nb > 45)
          continue;
        if (isChromaBlue && nb > 150 && nb - nr > 45 && nb - ng > 45)
          continue;

        sumR += nr;
        sumG += ng;
        sumB += nb;
        cnt++;
        if (isDarkOutlineRgb(nr, ng, nb)) {
          darkSumR += nr;
          darkSumG += ng;
          darkSumB += nb;
          darkCnt++;
        }
      }
    }

    if (darkCnt > 0) {
      return [
        Math.round(darkSumR / darkCnt),
        Math.round(darkSumG / darkCnt),
        Math.round(darkSumB / darkCnt),
      ];
    }
    if (cnt > 0) {
      return [
        Math.round(sumR / cnt),
        Math.round(sumG / cnt),
        Math.round(sumB / cnt),
      ];
    }
    return null;
  };

  const processPixel = (p: number, ring: 1 | 2) => {
    const idx = p * 4;
    const origA = src[idx + 3];
    if (origA <= 14) return;
    const r = src[idx];
    const g = src[idx + 1];
    const b = src[idx + 2];

    const x = p % w;
    const y = (p - x) / w;

    let transNeighbors = 0;
    if (ring === 1) {
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) {
          transNeighbors++;
          continue;
        }
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w || src[(ny * w + nx) * 4 + 3] <= 14) {
            transNeighbors++;
          }
        }
      }
    }

    // 1. 計算與背景色調盤的最小歐氏距離
    let minBgDist = Infinity;
    let nearestBg: [number, number, number] = bgPalette[0];
    for (const bg of bgPalette) {
      const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
      if (dist < minBgDist) {
        minBgDist = dist;
        nearestBg = bg;
      }
    }
    const paletteSim = clamp01(1 - Math.max(0, minBgDist - 8) / simRampMaxDist);

    // 2. 偵測綠幕 / 洋紅幕 / 藍幕色溢強度
    let chromaSpill = 0;
    if (isChromaMagenta) {
      const magentaBias = Math.min(r, b) - g;
      if (magentaBias > 12) {
        chromaSpill = clamp01((magentaBias - 10) / 110);
      }
    } else if (isChromaGreen) {
      const greenBias = g - Math.max(r, b);
      if (greenBias > 12) {
        chromaSpill = clamp01((greenBias - 10) / 110);
      }
    } else if (isChromaBlue) {
      const blueBias = b - Math.max(r, g);
      if (blueBias > 14) {
        chromaSpill = clamp01((blueBias - 12) / 110);
      }
    }

    // 3. 偵測暗色角色線條外圈的「半透明混白/混灰鋸齒邊緣」
    const cleanInterior = findCleanInteriorRgb(x, y);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    let whiteHaloSim = 0;
    if (cleanInterior && lum > 135 && sat < 0.24) {
      const intLum =
        0.299 * cleanInterior[0] +
        0.587 * cleanInterior[1] +
        0.114 * cleanInterior[2];
      if (intLum < lum - 28) {
        whiteHaloSim = clamp01((lum - intLum - 22) / Math.max(40, 255 - intLum));
      }
    }

    const haloStrength =
      ring === 1
        ? Math.max(paletteSim, chromaSpill, whiteHaloSim * 0.96)
        : Math.max(paletteSim * 0.6, chromaSpill * 0.6, whiteHaloSim * 0.45);

    const isDarkOutline = isDarkOutlineRgb(r, g, b);

    // 4A. Alpha 柔化衰減 / 1px 白邊向內侵蝕
    if (ring === 1) {
      if (
        !isDarkOutline &&
        (haloStrength >= 0.78 || (paletteSim >= 0.56 && transNeighbors >= 4))
      ) {
        data[idx + 3] = 0;
        return;
      }

      if (haloStrength > 0.1 || transNeighbors >= 4) {
        let ramp = 1 - haloStrength * 0.76;
        if (isDarkOutline) {
          ramp = Math.max(ramp, transNeighbors >= 6 ? 0.76 : 0.94);
        } else if (transNeighbors >= 5) {
          ramp *= 0.85;
        }
        const nextA = Math.round(origA * clamp01(ramp));
        if (nextA < 16) {
          data[idx + 3] = 0;
          return;
        }
        data[idx + 3] = nextA;
      }
    } else if (!isDarkOutline && haloStrength >= 0.42) {
      const nextA = Math.round(origA * clamp01(1 - (haloStrength - 0.25) * 0.58));
      if (nextA < 16) {
        data[idx + 3] = 0;
        return;
      }
      data[idx + 3] = nextA;
    }

    // 4B. 顏色去污染淨化（Color Decontamination）：消滅白/灰/螢光溢色
    if (chromaSpill > 0.08) {
      if (isChromaMagenta) {
        const neutralG = cleanInterior ? cleanInterior[1] : g;
        const limit = Math.round(Math.min(r, b, neutralG + 18));
        data[idx] = clampByte(r * (1 - chromaSpill * 0.75) + limit * chromaSpill * 0.75);
        data[idx + 2] = clampByte(b * (1 - chromaSpill * 0.75) + limit * chromaSpill * 0.75);
      } else if (isChromaGreen) {
        const rbAvg = Math.round((r + b) * 0.5);
        data[idx + 1] = clampByte(
          g * (1 - chromaSpill * 0.8) + rbAvg * chromaSpill * 0.8
        );
      } else if (isChromaBlue) {
        const rgAvg = Math.round((r + g) * 0.5);
        data[idx + 2] = clampByte(
          b * (1 - chromaSpill * 0.8) + rgAvg * chromaSpill * 0.8
        );
      }
    } else if (haloStrength > 0.14) {
      const bgContam = Math.min(0.82, haloStrength * 0.78);
      const fgWeight = Math.max(0.2, 1 - bgContam);
      let nextR = clampByte((r - bgContam * nearestBg[0]) / fgWeight);
      let nextG = clampByte((g - bgContam * nearestBg[1]) / fgWeight);
      let nextB = clampByte((b - bgContam * nearestBg[2]) / fgWeight);

      if (cleanInterior) {
        const blendClean = ring === 1 ? Math.min(0.68, haloStrength * 0.72) : 0.35;
        nextR = clampByte(nextR * (1 - blendClean) + cleanInterior[0] * blendClean);
        nextG = clampByte(nextG * (1 - blendClean) + cleanInterior[1] * blendClean);
        nextB = clampByte(nextB * (1 - blendClean) + cleanInterior[2] * blendClean);
      }

      data[idx] = nextR;
      data[idx + 1] = nextG;
      data[idx + 2] = nextB;
    }
  };

  for (const p of ring1List) processPixel(p, 1);
  for (const p of ring2List) processPixel(p, 2);
}

/**
 * 階段 4：【自動清除懸浮碎屑雜點（Despeckle 8-連通小區塊過濾）】
 * 掃描所有非透明像素的 8-連通島嶼；與主體斷開且像素面積 < minArea（預設約 25~40 px）的孤立小雜點一律清除為全透明。
 */
export function despeckleIsolatedIslands(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  minArea?: number,
  alphaThreshold = 14
): number {
  const totalPixels = w * h;
  if (totalPixels === 0) return 0;

  const autoThreshold = Math.round(
    Math.max(25, Math.min(40, ((w * h) / (512 * 512)) * 34))
  );
  const effectiveMinArea = minArea ?? autoThreshold;

  const labels = new Int32Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  const componentPixels: number[][] = [];
  let maxArea = 0;

  for (let p = 0; p < totalPixels; p++) {
    if (labels[p] !== 0 || data[p * 4 + 3] <= alphaThreshold) continue;

    const compId = componentPixels.length + 1;
    const pixels: number[] = [];
    let head = 0;
    let tail = 0;
    labels[p] = compId;
    queue[tail++] = p;

    while (head < tail) {
      const curr = queue[head++];
      pixels.push(curr);
      const x = curr % w;
      const y = (curr - x) / w;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const rowOffset = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const np = rowOffset + nx;
          if (labels[np] === 0 && data[np * 4 + 3] > alphaThreshold) {
            labels[np] = compId;
            queue[tail++] = np;
          }
        }
      }
    }

    if (pixels.length > maxArea) maxArea = pixels.length;
    componentPixels.push(pixels);
  }

  let removedCount = 0;
  for (const pixels of componentPixels) {
    if (pixels.length < effectiveMinArea && pixels.length < maxArea * 0.2) {
      for (const p of pixels) {
        data[p * 4 + 3] = 0;
      }
      removedCount++;
    }
  }
  return removedCount;
}

/**
 * 完整 4 階段智慧自動去背流水線（原生 Canvas 像素運算、0 API 成本）：
 * 1. 多點四角與四邊中位數＋聚類背景色採樣
 * 2. 8 方向（含對角線夾縫）BFS Flood-Fill + 高飽和內洞穿透（防深色輪廓穿透）
 * 3. 1~2px 抗鋸齒白邊／溢色消除（Soft Alpha Ramp + Color Decontamination）
 * 4. Despeckle 自動清除小於 25~40px 的孤立懸浮碎屑雜點
 */
export function processFourStageAutoBackgroundRemoval(
  imageData: ImageData,
  options: AutoBgRemovalStageOptions = {}
): ImageData {
  const { width: w, height: h, data } = imageData;
  if (w <= 0 || h <= 0) return imageData;

  const tolerance = Math.max(5, Math.min(85, options.tolerance ?? 38));
  const mode = options.mode ?? 'flood_edges';
  const profile = sampleSmartBackgroundPalette(data, w, h);

  const medLum =
    0.299 * profile.medianRgb[0] +
    0.587 * profile.medianRgb[1] +
    0.114 * profile.medianRgb[2];
  const protectDarkOutline =
    medLum > 110 ||
    profile.isChromaGreen ||
    profile.isChromaMagenta ||
    profile.isChromaBlue;

  const baseDist = 14 + tolerance * 1.62;
  const baseDistSq = baseDist * baseDist;
  const localStepDistSq = Math.max(20, tolerance * 0.82) ** 2;

  const isGlobalChromaSeed = (r: number, g: number, b: number): boolean => {
    if (
      r >= 190 &&
      b >= 175 &&
      g <= 78 &&
      r - g >= 115 &&
      b - g >= 105 &&
      Math.abs(r - b) <= 48
    ) {
      const hsv = rgbToHsvSimple(r, g, b);
      if (hsv.h >= 285 && hsv.h <= 325 && hsv.s >= 0.56 && hsv.v >= 0.6) {
        return true;
      }
    }
    if (
      profile.isChromaGreen &&
      g >= 175 &&
      r <= 105 &&
      b <= 105 &&
      g - r >= 95 &&
      g - b >= 88
    ) {
      const hsv = rgbToHsvSimple(r, g, b);
      if (hsv.h >= 94 && hsv.h <= 150 && hsv.s >= 0.54 && hsv.v >= 0.54) {
        return true;
      }
    }
    if (
      profile.isChromaBlue &&
      b >= 180 &&
      r <= 95 &&
      g <= 95 &&
      b - r >= 105 &&
      b - g >= 95
    ) {
      return true;
    }
    return false;
  };

  const matchesBgPixel = (idx: number, parentIdx: number): boolean => {
    const a = data[idx + 3];
    if (a <= 20) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    if (protectDarkOutline && isDarkOutlineRgb(r, g, b)) {
      return false;
    }

    if (isGlobalChromaSeed(r, g, b)) return true;

    if (profile.isChromaMagenta && g > 140) return false;
    if (profile.isChromaGreen && (r > 185 || b > 185)) return false;
    if (profile.isChromaBlue && (r > 180 || g > 185)) return false;

    for (const [br, bg, bb] of profile.palette) {
      const dr = r - br;
      const dg = g - bg;
      const db = b - bb;
      if (dr * dr + dg * dg + db * db <= baseDistSq) {
        return true;
      }
    }

    if (parentIdx >= 0 && data[parentIdx + 3] >= 25) {
      const pr = data[parentIdx];
      const pg = data[parentIdx + 1];
      const pb = data[parentIdx + 2];
      const sdr = r - pr;
      const sdg = g - pg;
      const sdb = b - pb;
      if (sdr * sdr + sdg * sdg + sdb * sdb <= localStepDistSq) {
        const widerDistSq = baseDistSq * 1.45;
        for (const [br, bg, bb] of profile.palette) {
          const dr = r - br;
          const dg = g - bg;
          const db = b - bb;
          if (dr * dr + dg * dg + db * db <= widerDistSq) {
            return true;
          }
        }
      }
    }

    return false;
  };

  if (mode === 'global_color' && !profile.isMostlyTransparent) {
    for (let p = 0; p < w * h; p++) {
      const idx = p * 4;
      if (data[idx + 3] > 20 && matchesBgPixel(idx, -1)) {
        data[idx + 3] = 0;
      }
    }
  } else {
    // 階段 2：8-連通（含對角線）BFS Flood-Fill + 高飽和內洞穿透
    const totalPixels = w * h;
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const enqueueIfMatch = (np: number, parentIdx: number) => {
      if (visited[np]) return;
      const idx = np * 4;
      if (matchesBgPixel(idx, parentIdx)) {
        visited[np] = 1;
        queue[tail++] = np;
      }
    };

    if (profile.isMostlyTransparent) {
      // 對已去背圖：只對高飽和螢光色塊封閉內洞進行 8-連通穿透，避免掏空白髮/白衣
      for (let p = 0; p < totalPixels; p++) {
        const idx = p * 4;
        if (data[idx + 3] >= 24 && isGlobalChromaSeed(data[idx], data[idx + 1], data[idx + 2])) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      }
      while (head < tail) {
        const p = queue[head++];
        const idx = p * 4;
        data[idx + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (visited[np]) continue;
            if (dx !== 0 && dy !== 0 && protectDarkOutline) {
              const o1 = (y * w + (x + dx)) * 4;
              const o2 = ((y + dy) * w + x) * 4;
              if (
                isDarkOutlineRgb(data[o1], data[o1 + 1], data[o1 + 2]) &&
                isDarkOutlineRgb(data[o2], data[o2 + 1], data[o2 + 2])
              ) {
                continue;
              }
            }
            const nIdx = np * 4;
            const nr = data[nIdx];
            const ng = data[nIdx + 1];
            const nb = data[nIdx + 2];
            if (
              data[nIdx + 3] > 18 &&
              !(protectDarkOutline && isDarkOutlineRgb(nr, ng, nb)) &&
              (isGlobalChromaSeed(nr, ng, nb) || matchesBgPixel(nIdx, idx))
            ) {
              visited[np] = 1;
              queue[tail++] = np;
            }
          }
        }
      }
    } else {
      // 四條外邊緣起點
      for (let x = 0; x < w; x++) {
        enqueueIfMatch(x, -1);
        enqueueIfMatch((h - 1) * w + x, -1);
      }
      for (let y = 0; y < h; y++) {
        enqueueIfMatch(y * w, -1);
        enqueueIfMatch(y * w + (w - 1), -1);
      }

      // 高飽和螢光色塊內洞種子（手臂/髮絲/雙腿間的封閉色塊）
      for (let p = 0; p < totalPixels; p++) {
        const idx = p * 4;
        if (
          data[idx + 3] <= 20 ||
          isGlobalChromaSeed(data[idx], data[idx + 1], data[idx + 2])
        ) {
          enqueueIfMatch(p, -1);
        }
      }

      while (head < tail) {
        const p = queue[head++];
        const idx = p * 4;
        data[idx + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (visited[np]) continue;
            // 對角線穿越時防止跳過 1px 深色線稿
            if (dx !== 0 && dy !== 0 && protectDarkOutline) {
              const o1 = (y * w + (x + dx)) * 4;
              const o2 = ((y + dy) * w + x) * 4;
              if (
                isDarkOutlineRgb(data[o1], data[o1 + 1], data[o1 + 2]) &&
                isDarkOutlineRgb(data[o2], data[o2 + 1], data[o2 + 2])
              ) {
                continue;
              }
            }
            enqueueIfMatch(np, idx);
          }
        }
      }
    }
  }

  // 階段 3：1~2px 抗鋸齒白邊／溢色消除與前景色淨化
  applyHaloRemovalAndColorDecontamination(data, w, h, {
    bgPalette: profile.palette,
    tolerance,
    isChromaGreen: profile.isChromaGreen,
    isChromaMagenta: profile.isChromaMagenta,
    isChromaBlue: profile.isChromaBlue,
  });

  // 階段 4：Despeckle 清除與主體斷開的 < 25~40px 孤立懸浮碎屑雜點
  despeckleIsolatedIslands(data, w, h, options.despeckleMinArea);

  return imageData;
}

/**
 * 升級版 8-連通魔術棒（Contiguous Flood-Fill + 柔化去白邊／去污染 + 微碎屑清除）：
 * 點擊頭髮／手腳縫隙內的封閉殘留背景色塊時，僅挖空該連通區域並柔化消白邊。
 */
export function magicWandContiguousFloodFillOnImageData(
  imageData: ImageData,
  clickX: number,
  clickY: number,
  tolerance = 36,
  explicitTargetRgb?: [number, number, number] | null
): { changed: boolean; sampledRgb: [number, number, number] | null } {
  const { width: w, height: h, data } = imageData;
  if (w <= 0 || h <= 0) return { changed: false, sampledRgb: null };

  const cx = Math.max(0, Math.min(w - 1, Math.round(clickX)));
  const cy = Math.max(0, Math.min(h - 1, Math.round(clickY)));

  let seedX = cx;
  let seedY = cy;
  let targetRgb: [number, number, number] | null = explicitTargetRgb || null;

  if (!targetRgb) {
    for (let radius = 0; radius <= 4 && !targetRgb; radius++) {
      for (let dy = -radius; dy <= radius && !targetRgb; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const sx = cx + dx;
          const sy = cy + dy;
          if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
          const idx = (sy * w + sx) * 4;
          if (data[idx + 3] > 20) {
            targetRgb = [data[idx], data[idx + 1], data[idx + 2]];
            seedX = sx;
            seedY = sy;
            break;
          }
        }
      }
    }
  } else {
    const directIdx = (cy * w + cx) * 4;
    if (data[directIdx + 3] <= 20) {
      return { changed: false, sampledRgb: null };
    }
  }

  if (!targetRgb) {
    return { changed: false, sampledRgb: null };
  }

  const [tr, tg, tb] = targetRgb;
  const clampedTol = Math.max(5, Math.min(85, tolerance));
  const tolSq = (10 + clampedTol * 1.5) ** 2;
  const targetLum = 0.299 * tr + 0.587 * tg + 0.114 * tb;
  const protectDarkOutline = targetLum > 92;

  const isChromaMagenta = isChromaMagentaPixel(tr, tg, tb);
  const isChromaGreen = !isChromaMagenta && isChromaGreenPixel(tr, tg, tb);
  const isChromaBlue =
    !isChromaMagenta && !isChromaGreen && isChromaBluePixel(tr, tg, tb);

  const matchesColor = (idx: number): boolean => {
    if (data[idx + 3] <= 15) return false;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    if (protectDarkOutline && isDarkOutlineRgb(r, g, b)) {
      return false;
    }
    const distSq = (r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2;
    return distSq <= tolSq;
  };

  const totalPixels = w * h;
  const visited = new Uint8Array(totalPixels);
  const clearedMask = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const seedP = seedY * w + seedX;
  visited[seedP] = 1;
  queue[tail++] = seedP;

  let clearedAny = false;

  while (head < tail) {
    const p = queue[head++];
    const idx = p * 4;
    if (!matchesColor(idx)) continue;
    data[idx + 3] = 0;
    clearedMask[p] = 1;
    clearedAny = true;

    const x = p % w;
    const y = (p - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const np = ny * w + nx;
        if (visited[np]) continue;
        if (dx !== 0 && dy !== 0 && protectDarkOutline) {
          const o1 = (y * w + (x + dx)) * 4;
          const o2 = ((y + dy) * w + x) * 4;
          if (
            isDarkOutlineRgb(data[o1], data[o1 + 1], data[o1 + 2]) &&
            isDarkOutlineRgb(data[o2], data[o2 + 1], data[o2 + 2])
          ) {
            continue;
          }
        }
        visited[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  if (!clearedAny) {
    return { changed: false, sampledRgb: targetRgb };
  }

  // 對本次魔術棒挖空區域的 1~2px 外圍邊界執行相同之抗鋸齒羽化與色溢淨化
  applyHaloRemovalAndColorDecontamination(data, w, h, {
    bgPalette: [targetRgb],
    tolerance: clampedTol,
    isChromaGreen,
    isChromaMagenta,
    isChromaBlue,
    activeClearedMask: clearedMask,
  });

  // 清除魔術棒殘留的微小孤立斑點
  despeckleIsolatedIslands(data, w, h, 26);

  return { changed: true, sampledRgb: targetRgb };
}

/**
 * 將編輯後畫布輸出為標準置中透明 `image/png`（預設 512x512，開啟 `imageSmoothingQuality = 'high'`）
 */
export async function exportCanvasToStandardPng(
  sourceCanvas: HTMLCanvasElement,
  options: {
    targetSize?: number;
    cropRect?: CropRectPx | null;
    autoTrimEmptyMargin?: boolean;
  } = {}
): Promise<{ blob: Blob; dataUrl: string; canvas: HTMLCanvasElement }> {
  const targetSize = options.targetSize ?? 512;
  const sw = Math.max(1, sourceCanvas.width);
  const sh = Math.max(1, sourceCanvas.height);

  // 1. 先擷取（選填）裁切框範圍
  let regionCanvas = sourceCanvas;
  if (options.cropRect) {
    const cx = Math.max(0, Math.min(sw - 1, Math.round(options.cropRect.x)));
    const cy = Math.max(0, Math.min(sh - 1, Math.round(options.cropRect.y)));
    const cw = Math.max(8, Math.min(sw - cx, Math.round(options.cropRect.w)));
    const ch = Math.max(8, Math.min(sh - cy, Math.round(options.cropRect.h)));
    const cropped = document.createElement('canvas');
    cropped.width = cw;
    cropped.height = ch;
    const cCtx = cropped.getContext('2d')!;
    cCtx.imageSmoothingEnabled = true;
    cCtx.imageSmoothingQuality = 'high';
    cCtx.clearRect(0, 0, cw, ch);
    cCtx.drawImage(sourceCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
    regionCanvas = cropped;
  }

  // 2. 若開啟 autoTrimEmptyMargin 或全圖外圍有過大空白，先緊湊裁切包圍盒並保留適度邊距
  let trimmedSource = regionCanvas;
  if (options.autoTrimEmptyMargin !== false) {
    const rw = regionCanvas.width;
    const rh = regionCanvas.height;
    const rCtx = regionCanvas.getContext('2d');
    if (rCtx && rw > 0 && rh > 0) {
      const rData = rCtx.getImageData(0, 0, rw, rh).data;
      let minX = rw;
      let minY = rh;
      let maxX = 0;
      let maxY = 0;
      let found = false;
      for (let y = 0; y < rh; y++) {
        for (let x = 0; x < rw; x++) {
          if (rData[(y * rw + x) * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            found = true;
          }
        }
      }
      if (found && maxX > minX + 12 && maxY > minY + 12) {
        const pad = 8;
        const tx = Math.max(0, minX - pad);
        const ty = Math.max(0, minY - pad);
        const tw = Math.min(rw - tx, maxX - minX + 1 + pad * 2);
        const th = Math.min(rh - ty, maxY - minY + 1 + pad * 2);
        const trimCanvas = document.createElement('canvas');
        trimCanvas.width = tw;
        trimCanvas.height = th;
        const tCtx = trimCanvas.getContext('2d')!;
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = 'high';
        tCtx.drawImage(regionCanvas, tx, ty, tw, th, 0, 0, tw, th);
        trimmedSource = trimCanvas;
      }
    }
  }

  // 3. 等比例置中對齊標準畫布 targetSize x targetSize (512x512)
  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetSize;
  outCanvas.height = targetSize;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.clearRect(0, 0, targetSize, targetSize);

  const paddingMargin = Math.round(targetSize * 0.03);
  const usable = Math.max(32, targetSize - paddingMargin * 2);
  const scale = Math.min(
    usable / Math.max(1, trimmedSource.width),
    usable / Math.max(1, trimmedSource.height)
  );
  const drawW = Math.max(1, Math.round(trimmedSource.width * scale));
  const drawH = Math.max(1, Math.round(trimmedSource.height * scale));
  const dx = Math.round((targetSize - drawW) / 2);
  const dy = Math.round((targetSize - drawH) / 2);

  outCtx.drawImage(
    trimmedSource,
    0,
    0,
    trimmedSource.width,
    trimmedSource.height,
    dx,
    dy,
    drawW,
    drawH
  );

  const dataUrl = outCanvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode PNG blob'));
      },
      'image/png'
    );
  });

  return { blob, dataUrl, canvas: outCanvas };
}

/**
 * Automatically analyzes a transparent Chibi PNG on Canvas to detect:
 * - Face skin tone HEX (`skinColor`) for seamless eye-lid blink & expression masking
 * - Head horizontal center (`faceCenterX`), eye vertical line (`eyeLineY`), and eye spacing (`eyeSpacing`)
 */
export async function analyzeChibiFaceGeometry(
  transparentPngDataUrl: string
): Promise<ChibiFaceGeometry> {
  try {
    const img = await loadImageCrossOriginSafe(transparentPngDataUrl);
    const size = 100;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return DEFAULT_FACE_GEOMETRY;

    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    // 1. Measure head horizontal bounds across y = 32..54
    let sumCenterX = 0;
    let sumWidth = 0;
    let validRows = 0;

    for (let y = 32; y <= 54; y++) {
      let rowMinX = size;
      let rowMaxX = 0;
      for (let x = 0; x < size; x++) {
        const a = data[(y * size + x) * 4 + 3];
        if (a > 80) {
          if (x < rowMinX) rowMinX = x;
          if (x > rowMaxX) rowMaxX = x;
        }
      }
      if (rowMaxX > rowMinX + 18) {
        sumCenterX += (rowMinX + rowMaxX) / 2;
        sumWidth += rowMaxX - rowMinX;
        validRows++;
      }
    }

    const faceCenterX =
      validRows > 0
        ? Math.max(42, Math.min(58, Math.round(sumCenterX / validRows)))
        : 50;
    const avgHeadWidth = validRows > 0 ? sumWidth / validRows : 68;
    const eyeSpacing = Math.max(
      17,
      Math.min(25, Math.round(avgHeadWidth * 0.3))
    );

    // 2. Sample warm/bright skin tone pixels inside the mid-lower face (center cheek/nose bridge area)
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let skinCount = 0;

    for (let y = 38; y <= 54; y++) {
      for (
        let x = Math.max(20, faceCenterX - 14);
        x <= Math.min(80, faceCenterX + 14);
        x++
      ) {
        const idx = (y * size + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        if (a > 200 && r > 205 && g > 175 && b > 155 && r >= g && g >= b - 15) {
          rSum += r;
          gSum += g;
          bSum += b;
          skinCount++;
        }
      }
    }

    let skinColor = '#fff3ee';
    if (skinCount >= 5) {
      const sr = Math.round(rSum / skinCount);
      const sg = Math.round(gSum / skinCount);
      const sb = Math.round(bSum / skinCount);
      skinColor =
        '#' +
        [sr, sg, sb]
          .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
          .join('');
    }

    return {
      skinColor,
      faceCenterX,
      eyeLineY: 43,
      eyeSpacing,
      eyeSize: 12,
    };
  } catch {
    return DEFAULT_FACE_GEOMETRY;
  }
}

/**
 * Compresses an uploaded image to a compact JPEG DataURL (max 480px)
 */
export function compressImageForVision(
  sourceDataUrl: string,
  maxDim = 480
): Promise<string> {
  return new Promise((resolve) => {
    loadImageCrossOriginSafe(sourceDataUrl)
      .then((img) => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          const r = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * r));
          h = Math.max(1, Math.round(h * r));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      })
      .catch(() => resolve(sourceDataUrl));
  });
}

/**
 * Extracts approximate hair and outfit colors from an uploaded image for smart fallback prompts.
 */
export function analyzeImageColorsLocally(sourceDataUrl: string): Promise<{
  hairHex: string;
  outfitHex: string;
  colorDesc: string;
}> {
  return new Promise((resolve) => {
    loadImageCrossOriginSafe(sourceDataUrl)
      .then((img) => {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            hairHex: '#f7d774',
            outfitHex: '#3b82f6',
            colorDesc: 'pastel hair, cute anime outfit',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, 64, 64);
        const d = ctx.getImageData(0, 0, 64, 64).data;
        const toHex = (r: number, g: number, b: number) =>
          '#' +
          [r, g, b]
            .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
            .join('');

        const hIdx = (16 * 64 + 32) * 4;
        const oIdx = (46 * 64 + 32) * 4;
        const hairHex = toHex(d[hIdx], d[hIdx + 1], d[hIdx + 2]);
        const outfitHex = toHex(d[oIdx], d[oIdx + 1], d[oIdx + 2]);
        resolve({
          hairHex,
          outfitHex,
          colorDesc: `distinctive ${hairHex} hair, ${outfitHex} main outfit with cute ribbon details`,
        });
      })
      .catch(() =>
        resolve({
          hairHex: '#f7d774',
          outfitHex: '#3b82f6',
          colorDesc: 'pastel hair, cute anime outfit',
        })
      );
  });
}

export async function processCharacterImagePipeline(
  sourceUrlOrDataUrl: string,
  options: BgRemovalOptions = {}
): Promise<string> {
  return removeBackgroundViaCanvas(sourceUrlOrDataUrl, options);
}

export async function removeBackgroundViaCanvas(
  sourceUrlOrDataUrl: string,
  options: BgRemovalOptions = {}
): Promise<string> {
  const {
    tolerance = 38,
    mode = 'flood_edges',
    autoTrimPadding = true,
  } = options;

  const img = await loadImageCrossOriginSafe(sourceUrlOrDataUrl);
  const maxDim = 512;
  let width = img.naturalWidth || img.width || 512;
  let height = img.naturalHeight || img.height || 512;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceUrlOrDataUrl;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  processFourStageAutoBackgroundRemoval(imageData, { tolerance, mode });
  ctx.putImageData(imageData, 0, 0);

  if (autoTrimPadding) {
    const data = imageData.data;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let foundOpaque = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          foundOpaque = true;
        }
      }
    }

    if (foundOpaque && maxX > minX + 20 && maxY > minY + 20) {
      const pad = 6;
      const cropX = Math.max(0, minX - pad);
      const cropY = Math.max(0, minY - pad);
      const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
      const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

      const trimmedCanvas = document.createElement('canvas');
      trimmedCanvas.width = cropW;
      trimmedCanvas.height = cropH;
      const tCtx = trimmedCanvas.getContext('2d');
      if (tCtx) {
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = 'high';
        tCtx.drawImage(
          canvas,
          cropX,
          cropY,
          cropW,
          cropH,
          0,
          0,
          cropW,
          cropH
        );
        return trimmedCanvas.toDataURL('image/png');
      }
    }
  }

  return canvas.toDataURL('image/png');
}
