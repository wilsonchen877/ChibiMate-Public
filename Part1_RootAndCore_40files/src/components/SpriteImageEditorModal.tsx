import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Eraser,
  Paintbrush,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Loader2,
} from 'lucide-react';
import { CharacterSprites } from '../types/chibi';
import {
  CropRectPx,
  exportCanvasToStandardPng,
  loadImageCrossOriginSafe,
  magicWandContiguousFloodFillOnImageData,
  processFourStageAutoBackgroundRemoval,
} from '../utils/backgroundRemoval';

export type SpriteEditorPoseKey = 'idle' | 'happy' | 'angry' | 'panic';
export type SpriteEditorTool =
  | 'magic_wand'
  | 'eraser'
  | 'restore'
  | 'crop'
  | 'auto_bg';

export interface SpriteEditorPoseLabels {
  idle: string;
  happy: string;
  angry: string;
  panic: string;
}

export interface SpriteImageEditorModalProps {
  isOpen: boolean;
  mode: 'admin_cloud_single' | 'client_multi_pose';
  title: string;
  subtitle?: string;
  initialPoseKey?: SpriteEditorPoseKey;
  /** admin_cloud_single 模式使用：單張圖片 URL / DataURL */
  singleImageUrl?: string;
  /** client_multi_pose 模式使用：四動作立繪 */
  initialSprites?: CharacterSprites;
  poseLabels?: Partial<SpriteEditorPoseLabels>;
  isSavingExternal?: boolean;
  onClose: () => void;
  /** admin_cloud_single 模式儲存回呼（輸出標準化 512x512 透明 PNG） */
  onSaveSinglePose?: (result: {
    poseKey: SpriteEditorPoseKey;
    pngBlob: Blob;
    dataUrl: string;
  }) => Promise<void> | void;
  /** client_multi_pose 模式儲存回呼 */
  onSaveAllPoses?: (result: {
    sprites: CharacterSprites;
    editedPoses: SpriteEditorPoseKey[];
  }) => Promise<void> | void;
}

interface CanvasHistorySnapshot {
  width: number;
  height: number;
  working: ImageData;
  original: ImageData;
}

interface PoseEditorSession {
  width: number;
  height: number;
  initialWidth: number;
  initialHeight: number;
  working: ImageData;
  original: ImageData;
  virginOriginal: ImageData;
  undoStack: CanvasHistorySnapshot[];
  dirty: boolean;
}

type CropHandleType =
  | 'nw'
  | 'ne'
  | 'sw'
  | 'se'
  | 'n'
  | 's'
  | 'w'
  | 'e'
  | 'move';

const MAX_UNDO_STEPS = 15;
const MIN_ZOOM_SCALE = 1;
const MAX_ZOOM_SCALE = 6;
const MIN_CROP_SIZE_PX = 32;

const DEFAULT_POSE_LABELS: SpriteEditorPoseLabels = {
  idle: '🪑 坐姿 (待機)',
  happy: '😊 開心 (點擊)',
  angry: '😠 生氣 (警告)',
  panic: '😱 驚慌 (拖曳)',
};

const POSE_KEYS: SpriteEditorPoseKey[] = ['idle', 'happy', 'angry', 'panic'];

function cloneImageData(src: ImageData): ImageData {
  return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
}

function createCanvasFromImageData(imgData: ImageData): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = imgData.width;
  c.height = imgData.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.putImageData(imgData, 0, 0);
  }
  return c;
}

function createCheckerboardPatternCanvas(): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = 16;
  tile.height = 16;
  const ctx = tile.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillRect(8, 8, 8, 8);
  }
  return tile;
}

export const SpriteImageEditorModal: React.FC<SpriteImageEditorModalProps> = ({
  isOpen,
  mode,
  title,
  subtitle,
  initialPoseKey = 'idle',
  singleImageUrl,
  initialSprites,
  poseLabels,
  isSavingExternal = false,
  onClose,
  onSaveSinglePose,
  onSaveAllPoses,
}) => {
  const resolvedPoseLabels: SpriteEditorPoseLabels = {
    ...DEFAULT_POSE_LABELS,
    ...poseLabels,
  };

  const [activePose, setActivePose] =
    useState<SpriteEditorPoseKey>(initialPoseKey);
  const [activeTool, setActiveTool] =
    useState<SpriteEditorTool>('magic_wand');
  const [wandTolerance, setWandTolerance] = useState<number>(36);
  const [autoBgTolerance, setAutoBgTolerance] = useState<number>(38);
  const [brushSize, setBrushSize] = useState<number>(20);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [undoCount, setUndoCount] = useState<number>(0);
  const [editedPosesMap, setEditedPosesMap] = useState<
    Partial<Record<SpriteEditorPoseKey, boolean>>
  >({});
  const [isLoadingImage, setIsLoadingImage] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingLocal, setIsSavingLocal] = useState<boolean>(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [cropRectState, setCropRectState] = useState<CropRectPx | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({
    w: 512,
    h: 512,
  });

  // Canvas & Gesture Refs (零延遲即時渲染，避免拖曳時頻繁觸發 React Rerender)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const virginOriginalDataRef = useRef<ImageData | null>(null);
  const checkerboardPatternCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const undoStackRef = useRef<CanvasHistorySnapshot[]>([]);
  const sessionsRef = useRef<Partial<Record<SpriteEditorPoseKey, PoseEditorSession>>>(
    {}
  );

  // Viewport Transform Refs
  const zoomScaleRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewportCssRef = useRef<{ w: number; h: number }>({ w: 320, h: 320 });
  const cropRectRef = useRef<CropRectPx | null>(null);
  const activeCursorImgPtRef = useRef<{ x: number; y: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);

  // Latest Settings Refs (for native DOM event handlers)
  const activeToolRef = useRef<SpriteEditorTool>(activeTool);
  const wandToleranceRef = useRef<number>(wandTolerance);
  const brushSizeRef = useRef<number>(brushSize);
  const activePoseRef = useRef<SpriteEditorPoseKey>(activePose);
  activeToolRef.current = activeTool;
  wandToleranceRef.current = wandTolerance;
  brushSizeRef.current = brushSize;
  activePoseRef.current = activePose;

  // Gesture State Machine
  const gestureRef = useRef<{
    mode:
      | 'idle'
      | 'drawing'
      | 'wand_pending'
      | 'crop_drag'
      | 'pinch_pan'
      | 'desktop_pan'
      | 'await_all_lift';
    preStrokeWorking: ImageData | null;
    preDragCrop: CropRectPx | null;
    startClientX: number;
    startClientY: number;
    lastImgPt: { x: number; y: number } | null;
    lastPanClient: { x: number; y: number } | null;
    strokeDirty: boolean;
    pinchPrevDist: number;
    pinchPrevMidX: number;
    pinchPrevMidY: number;
    cropHandle: CropHandleType | null;
  }>({
    mode: 'idle',
    preStrokeWorking: null,
    preDragCrop: null,
    startClientX: 0,
    startClientY: 0,
    lastImgPt: null,
    lastPanClient: null,
    strokeDirty: false,
    pinchPrevDist: 0,
    pinchPrevMidX: 0,
    pinchPrevMidY: 0,
    cropHandle: null,
  });

  const showEditorToast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const getBaseFitMetrics = useCallback(() => {
    const vw = Math.max(100, viewportCssRef.current.w);
    const vh = Math.max(100, viewportCssRef.current.h);
    const working = workingCanvasRef.current;
    const iw = Math.max(1, working?.width || 512);
    const ih = Math.max(1, working?.height || 512);
    const pad = 16;
    const baseFitScale = Math.min((vw - pad * 2) / iw, (vh - pad * 2) / ih);
    const baseOffsetX = (vw - iw * baseFitScale) / 2;
    const baseOffsetY = (vh - ih * baseFitScale) / 2;
    return { vw, vh, iw, ih, baseFitScale, baseOffsetX, baseOffsetY };
  }, []);

  const clampPan = useCallback(
    (px: number, py: number, scale: number) => {
      const { vw, vh, iw, ih, baseFitScale, baseOffsetX, baseOffsetY } =
        getBaseFitMetrics();
      const effScale = baseFitScale * scale;
      const drawW = iw * effScale;
      const drawH = ih * effScale;
      const minVisible = Math.min(48, Math.min(drawW, drawH) * 0.35);
      const minDrawX = minVisible - drawW;
      const maxDrawX = vw - minVisible;
      const minDrawY = minVisible - drawH;
      const maxDrawY = vh - minVisible;
      const clampedDrawX = Math.max(minDrawX, Math.min(maxDrawX, baseOffsetX + px));
      const clampedDrawY = Math.max(minDrawY, Math.min(maxDrawY, baseOffsetY + py));
      return {
        x: clampedDrawX - baseOffsetX,
        y: clampedDrawY - baseOffsetY,
      };
    },
    [getBaseFitMetrics]
  );

  const clientToViewportCss = useCallback((clientX: number, clientY: number) => {
    const stageEl = stageRef.current;
    if (!stageEl) return { x: 0, y: 0 };
    const rect = stageEl.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const clientToImageCoords = useCallback(
    (clientX: number, clientY: number) => {
      const { x: cssX, y: cssY } = clientToViewportCss(clientX, clientY);
      const { baseFitScale, baseOffsetX, baseOffsetY } = getBaseFitMetrics();
      const effScale = baseFitScale * zoomScaleRef.current;
      return {
        cssX,
        cssY,
        imgX: (cssX - (baseOffsetX + panRef.current.x)) / effScale,
        imgY: (cssY - (baseOffsetY + panRef.current.y)) / effScale,
        effScale,
      };
    },
    [clientToViewportCss, getBaseFitMetrics]
  );

  const redrawViewportNow = useCallback(() => {
    const displayCanvas = displayCanvasRef.current;
    const workingCanvas = workingCanvasRef.current;
    if (!displayCanvas) return;
    const ctx = displayCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { vw, vh, iw, ih, baseFitScale, baseOffsetX, baseOffsetY } =
      getBaseFitMetrics();
    const targetW = Math.max(1, Math.round(vw * dpr));
    const targetH = Math.max(1, Math.round(vh * dpr));
    if (displayCanvas.width !== targetW || displayCanvas.height !== targetH) {
      displayCanvas.width = targetW;
      displayCanvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    if (!workingCanvas) {
      ctx.restore();
      return;
    }

    const effScale = baseFitScale * zoomScaleRef.current;
    const drawX = baseOffsetX + panRef.current.x;
    const drawY = baseOffsetY + panRef.current.y;
    const drawW = iw * effScale;
    const drawH = ih * effScale;

    // 1. 棋盤格透明背景（僅填滿畫布區域，高倍率縮放也保持清晰銳利）
    if (!checkerboardPatternCanvasRef.current) {
      checkerboardPatternCanvasRef.current = createCheckerboardPatternCanvas();
    }
    const pattern = ctx.createPattern(
      checkerboardPatternCanvasRef.current,
      'repeat'
    );
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(drawX, drawY, drawW, drawH);
    }

    // 2. 繪製當前編輯畫布
    ctx.imageSmoothingEnabled = zoomScaleRef.current < 2.2;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(workingCanvas, drawX, drawY, drawW, drawH);

    // 畫布外框邊線
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(drawX, drawY, drawW, drawH);

    // 3. 自由矩形裁切遮罩與拖曳控制點
    if (activeToolRef.current === 'crop' && cropRectRef.current) {
      const cr = cropRectRef.current;
      const rx = drawX + cr.x * effScale;
      const ry = drawY + cr.y * effScale;
      const rw = cr.w * effScale;
      const rh = cr.h * effScale;

      ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
      // Top
      ctx.fillRect(drawX, drawY, drawW, Math.max(0, ry - drawY));
      // Bottom
      ctx.fillRect(
        drawX,
        ry + rh,
        drawW,
        Math.max(0, drawY + drawH - (ry + rh))
      );
      // Left
      ctx.fillRect(drawX, ry, Math.max(0, rx - drawX), rh);
      // Right
      ctx.fillRect(
        rx + rw,
        ry,
        Math.max(0, drawX + drawW - (rx + rw)),
        rh
      );

      // 裁切框邊線與九宮格輔助線
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx + rw / 3, ry);
      ctx.lineTo(rx + rw / 3, ry + rh);
      ctx.moveTo(rx + (rw * 2) / 3, ry);
      ctx.lineTo(rx + (rw * 2) / 3, ry + rh);
      ctx.moveTo(rx, ry + rh / 3);
      ctx.lineTo(rx + rw, ry + rh / 3);
      ctx.moveTo(rx, ry + (rh * 2) / 3);
      ctx.lineTo(rx + rw, ry + (rh * 2) / 3);
      ctx.stroke();

      // 四角 & 四邊中點控點
      const handlePts: Array<[number, number, boolean]> = [
        [rx, ry, true],
        [rx + rw, ry, true],
        [rx, ry + rh, true],
        [rx + rw, ry + rh, true],
        [rx + rw / 2, ry, false],
        [rx + rw / 2, ry + rh, false],
        [rx, ry + rh / 2, false],
        [rx + rw, ry + rh / 2, false],
      ];
      for (const [hx, hy, isCorner] of handlePts) {
        ctx.beginPath();
        ctx.arc(hx, hy, isCorner ? 7 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isCorner ? '#fbbf24' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
      }
    }

    // 4. 筆刷游標圓圈預覽（橡皮擦 / 還原筆刷 — P1-18 FIX: 與實際筆刷半徑 (iw / 512) 1:1 完全對齊！）
    if (
      (activeToolRef.current === 'eraser' ||
        activeToolRef.current === 'restore') &&
      activeCursorImgPtRef.current
    ) {
      const cx = drawX + activeCursorImgPtRef.current.x * effScale;
      const cy = drawY + activeCursorImgPtRef.current.y * effScale;
      const brushRadiusImg = Math.max(
        1.5,
        (brushSizeRef.current / 2) * (iw / 512)
      );
      const radiusCss = Math.max(2, brushRadiusImg * effScale);
      ctx.beginPath();
      ctx.arc(cx, cy, radiusCss, 0, Math.PI * 2);
      ctx.strokeStyle =
        activeToolRef.current === 'eraser' ? '#f43f5e' : '#10b981';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, radiusCss, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }, [getBaseFitMetrics]);

  const scheduleRedraw = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      redrawViewportNow();
    });
  }, [redrawViewportNow]);

  const resetZoomAndPan = useCallback(() => {
    zoomScaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomScale(1);
    scheduleRedraw();
  }, [scheduleRedraw]);

  const zoomByFactorCentered = useCallback(
    (factor: number) => {
      const oldScale = zoomScaleRef.current;
      const newScale = Math.max(
        MIN_ZOOM_SCALE,
        Math.min(MAX_ZOOM_SCALE, oldScale * factor)
      );
      if (Math.abs(newScale - oldScale) < 0.001) return;
      const { vw, vh, baseOffsetX } = getBaseFitMetrics();
      const { baseOffsetY } = getBaseFitMetrics();
      const midX = vw / 2;
      const midY = vh / 2;
      const ratio = newScale / oldScale;
      const nextPan = clampPan(
        midX - baseOffsetX - (midX - baseOffsetX - panRef.current.x) * ratio,
        midY - baseOffsetY - (midY - baseOffsetY - panRef.current.y) * ratio,
        newScale
      );
      zoomScaleRef.current = newScale;
      panRef.current = newScale <= 1.01 ? { x: 0, y: 0 } : nextPan;
      if (newScale <= 1.01) zoomScaleRef.current = 1;
      setZoomScale(zoomScaleRef.current);
      scheduleRedraw();
    },
    [clampPan, getBaseFitMetrics, scheduleRedraw]
  );

  const pushUndoSnapshot = useCallback(
    (workingData: ImageData, originalData: ImageData) => {
      const nextStack = [
        ...undoStackRef.current.slice(-(MAX_UNDO_STEPS - 1)),
        {
          width: workingData.width,
          height: workingData.height,
          working: cloneImageData(workingData),
          original: cloneImageData(originalData),
        },
      ];
      undoStackRef.current = nextStack;
      setUndoCount(nextStack.length);
      setEditedPosesMap((prev) => ({
        ...prev,
        [activePoseRef.current]: true,
      }));
    },
    []
  );

  const captureCurrentUndoSnapshot = useCallback((): CanvasHistorySnapshot | null => {
    const wc = workingCanvasRef.current;
    const oc = originalCanvasRef.current;
    if (!wc || !oc) return null;
    const wCtx = wc.getContext('2d');
    const oCtx = oc.getContext('2d');
    if (!wCtx || !oCtx) return null;
    return {
      width: wc.width,
      height: wc.height,
      working: wCtx.getImageData(0, 0, wc.width, wc.height),
      original: oCtx.getImageData(0, 0, oc.width, oc.height),
    };
  }, []);

  const persistActiveSessionToCache = useCallback(() => {
    const wc = workingCanvasRef.current;
    const oc = originalCanvasRef.current;
    const virgin = virginOriginalDataRef.current;
    if (!wc || !oc || !virgin) return;
    const wCtx = wc.getContext('2d');
    const oCtx = oc.getContext('2d');
    if (!wCtx || !oCtx) return;
    sessionsRef.current[activePoseRef.current] = {
      width: wc.width,
      height: wc.height,
      initialWidth: virgin.width,
      initialHeight: virgin.height,
      working: wCtx.getImageData(0, 0, wc.width, wc.height),
      original: oCtx.getImageData(0, 0, oc.width, oc.height),
      virginOriginal: cloneImageData(virgin),
      undoStack: undoStackRef.current,
      dirty: Boolean(editedPosesMap[activePoseRef.current]),
    };
  }, [editedPosesMap]);

  const loadSeqRef = useRef<number>(0);

  const loadPoseIntoCanvas = useCallback(
    async (poseKey: SpriteEditorPoseKey) => {
      const myLoadSeq = ++loadSeqRef.current;
      setLoadError(null);
      const cached = sessionsRef.current[poseKey];
      if (cached) {
        workingCanvasRef.current = createCanvasFromImageData(cached.working);
        originalCanvasRef.current = createCanvasFromImageData(cached.original);
        virginOriginalDataRef.current = cloneImageData(cached.virginOriginal);
        undoStackRef.current = cached.undoStack;
        setUndoCount(cached.undoStack.length);
        setImgDims({ w: cached.width, h: cached.height });
        const fullRect: CropRectPx = {
          x: 0,
          y: 0,
          w: cached.width,
          h: cached.height,
        };
        cropRectRef.current = fullRect;
        setCropRectState(fullRect);
        resetZoomAndPan();
        return;
      }

      const targetSrc =
        mode === 'admin_cloud_single'
          ? singleImageUrl || ''
          : initialSprites?.[poseKey] || initialSprites?.idle || '';

      if (!targetSrc) {
        setLoadError('找不到可編輯的動作圖片');
        return;
      }

      setIsLoadingImage(true);
      try {
        // 跨域安全載入（fetch -> Blob / ObjectURL），100% 防止 Tainted Canvas CORS 錯誤
        const img = await loadImageCrossOriginSafe(targetSrc);
        // P1-18 FIX: Abort if user switched to another pose or closed modal while this pose was loading
        if (loadSeqRef.current !== myLoadSeq) return;
        const w = Math.max(64, img.naturalWidth || img.width || 512);
        const h = Math.max(64, img.naturalHeight || img.height || 512);

        const wCanvas = document.createElement('canvas');
        wCanvas.width = w;
        wCanvas.height = h;
        const wCtx = wCanvas.getContext('2d')!;
        wCtx.imageSmoothingEnabled = true;
        wCtx.imageSmoothingQuality = 'high';
        wCtx.drawImage(img, 0, 0, w, h);

        const oCanvas = document.createElement('canvas');
        oCanvas.width = w;
        oCanvas.height = h;
        const oCtx = oCanvas.getContext('2d')!;
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';
        oCtx.drawImage(img, 0, 0, w, h);

        const initWorking = wCtx.getImageData(0, 0, w, h);
        const initOriginal = oCtx.getImageData(0, 0, w, h);

        workingCanvasRef.current = wCanvas;
        originalCanvasRef.current = oCanvas;
        virginOriginalDataRef.current = cloneImageData(initOriginal);
        undoStackRef.current = [];
        setUndoCount(0);
        setImgDims({ w, h });

        const fullRect: CropRectPx = { x: 0, y: 0, w, h };
        cropRectRef.current = fullRect;
        setCropRectState(fullRect);

        sessionsRef.current[poseKey] = {
          width: w,
          height: h,
          initialWidth: w,
          initialHeight: h,
          working: cloneImageData(initWorking),
          original: cloneImageData(initOriginal),
          virginOriginal: cloneImageData(initOriginal),
          undoStack: [],
          dirty: false,
        };

        resetZoomAndPan();
      } catch (err) {
        if (loadSeqRef.current !== myLoadSeq) return;
        const message =
          err instanceof Error ? err.message : '圖片載入失敗，請檢查網路連線';
        setLoadError(message);
      } finally {
        if (loadSeqRef.current === myLoadSeq) {
          setIsLoadingImage(false);
        }
      }
    },
    [initialSprites, mode, resetZoomAndPan, singleImageUrl]
  );

  // 開啟彈窗時初始化工作階段並載入初始動作圖；關閉時立刻釋放所有離屏畫布與 15 步撤銷堆疊防止 ~500MB RAM 洩漏 (P1-18 FIX)
  useEffect(() => {
    if (!isOpen) {
      loadSeqRef.current += 1;
      sessionsRef.current = {};
      undoStackRef.current = [];
      workingCanvasRef.current = null;
      originalCanvasRef.current = null;
      virginOriginalDataRef.current = null;
      gestureRef.current.preStrokeWorking = null;
      return;
    }
    sessionsRef.current = {};
    undoStackRef.current = [];
    setUndoCount(0);
    setEditedPosesMap({});
    setActivePose(initialPoseKey);
    activePoseRef.current = initialPoseKey;
    setActiveTool('magic_wand');
    setStatusToast(null);
    loadPoseIntoCanvas(initialPoseKey);
  }, [isOpen, initialPoseKey, singleImageUrl, loadPoseIntoCanvas]);

  // 切換四個動作分頁（僅用戶端多圖精修模式）
  const handleSwitchPose = useCallback(
    async (nextPose: SpriteEditorPoseKey) => {
      if (nextPose === activePoseRef.current) return;
      persistActiveSessionToCache();
      setActivePose(nextPose);
      activePoseRef.current = nextPose;
      await loadPoseIntoCanvas(nextPose);
    },
    [loadPoseIntoCanvas, persistActiveSessionToCache]
  );

  // 監聽舞台大小變化並重新繪製 Canvas
  useEffect(() => {
    if (!isOpen) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateSize = () => {
      const rect = stageEl.getBoundingClientRect();
      viewportCssRef.current = {
        w: Math.max(120, rect.width),
        h: Math.max(120, rect.height),
      };
      scheduleRedraw();
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(stageEl);
    return () => {
      ro.disconnect();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isOpen, scheduleRedraw]);

  useEffect(() => {
    scheduleRedraw();
  }, [activeTool, brushSize, scheduleRedraw]);

  // =========================================================================
  // 【1. 筆刷塗抹核心（透明橡皮擦 / 還原筆刷）】
  // =========================================================================
  const applyBrushDabAt = useCallback(
    (
      wData: Uint8ClampedArray,
      oData: Uint8ClampedArray,
      w: number,
      h: number,
      cx: number,
      cy: number,
      radiusPx: number,
      toolMode: 'eraser' | 'restore'
    ) => {
      const minX = Math.max(0, Math.floor(cx - radiusPx - 1));
      const maxX = Math.min(w - 1, Math.ceil(cx + radiusPx + 1));
      const minY = Math.max(0, Math.floor(cy - radiusPx - 1));
      const maxY = Math.min(h - 1, Math.ceil(cy + radiusPx + 1));
      const rSq = radiusPx * radiusPx;
      const coreR = radiusPx * 0.78;
      const coreRSq = coreR * coreR;

      for (let y = minY; y <= maxY; y++) {
        const dy = y - cy;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx;
          const distSq = dx * dx + dy * dy;
          if (distSq > rSq) continue;
          const idx = (y * w + x) * 4;
          const dist = Math.sqrt(distSq);
          const falloff =
            distSq <= coreRSq
              ? 1
              : Math.max(0, 1 - (dist - coreR) / Math.max(0.5, radiusPx - coreR));

          if (toolMode === 'eraser') {
            if (falloff >= 0.99) {
              wData[idx + 3] = 0;
            } else {
              const targetAlpha = Math.round(wData[idx + 3] * (1 - falloff * 0.85));
              if (targetAlpha < wData[idx + 3]) {
                wData[idx + 3] = targetAlpha <= 4 ? 0 : targetAlpha;
              }
            }
          } else {
            // 還原筆刷：從未修改之 originalCanvas 精準塗回 RGBA 像素
            if (falloff >= 0.92) {
              wData[idx] = oData[idx];
              wData[idx + 1] = oData[idx + 1];
              wData[idx + 2] = oData[idx + 2];
              wData[idx + 3] = oData[idx + 3];
            } else {
              wData[idx] = Math.round(
                wData[idx] + (oData[idx] - wData[idx]) * falloff
              );
              wData[idx + 1] = Math.round(
                wData[idx + 1] + (oData[idx + 1] - wData[idx + 1]) * falloff
              );
              wData[idx + 2] = Math.round(
                wData[idx + 2] + (oData[idx + 2] - wData[idx + 2]) * falloff
              );
              wData[idx + 3] = Math.round(
                wData[idx + 3] + (oData[idx + 3] - wData[idx + 3]) * falloff
              );
            }
          }
        }
      }
    },
    []
  );

  const paintInterpolatedBrushStroke = useCallback(
    (
      fromPt: { x: number; y: number },
      toPt: { x: number; y: number },
      toolMode: 'eraser' | 'restore'
    ) => {
      const wc = workingCanvasRef.current;
      const oc = originalCanvasRef.current;
      if (!wc || !oc) return;
      const wCtx = wc.getContext('2d');
      const oCtx = oc.getContext('2d');
      if (!wCtx || !oCtx) return;

      const w = wc.width;
      const h = wc.height;
      const brushRadius = Math.max(1.5, (brushSizeRef.current / 2) * (w / 512));
      const step = Math.max(1, brushRadius * 0.32);

      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / step));

      // P3-8 FIX: Only read/write the dirty bounding rect of the brush segment instead of copying the entire 8MB full-canvas ImageData every move!
      const pad = Math.ceil(brushRadius) + 2;
      const bx = Math.max(0, Math.floor(Math.min(fromPt.x, toPt.x) - pad));
      const by = Math.max(0, Math.floor(Math.min(fromPt.y, toPt.y) - pad));
      const maxBx = Math.min(w, Math.ceil(Math.max(fromPt.x, toPt.x) + pad));
      const maxBy = Math.min(h, Math.ceil(Math.max(fromPt.y, toPt.y) + pad));
      const bw = maxBx - bx;
      const bh = maxBy - by;
      if (bw <= 0 || bh <= 0) return;

      const wImg = wCtx.getImageData(bx, by, bw, bh);
      const oImg = oCtx.getImageData(bx, by, bw, bh);

      for (let i = 0; i <= steps; i++) {
        const t = steps === 0 ? 1 : i / steps;
        const px = fromPt.x + dx * t - bx;
        const py = fromPt.y + dy * t - by;
        applyBrushDabAt(
          wImg.data,
          oImg.data,
          bw,
          bh,
          px,
          py,
          brushRadius,
          toolMode
        );
      }

      wCtx.putImageData(wImg, bx, by);
      gestureRef.current.strokeDirty = true;
      scheduleRedraw();
    },
    [applyBrushDabAt, scheduleRedraw]
  );

  // =========================================================================
  // 【2. 🎯 魔術棒連通去背】
  // =========================================================================
  const runMagicWandAtImagePt = useCallback(
    (imgX: number, imgY: number) => {
      const wc = workingCanvasRef.current;
      const oc = originalCanvasRef.current;
      if (!wc || !oc) return;
      if (imgX < -12 || imgY < -12 || imgX > wc.width + 12 || imgY > wc.height + 12) {
        return;
      }
      const wCtx = wc.getContext('2d');
      const oCtx = oc.getContext('2d');
      if (!wCtx || !oCtx) return;

      const preWorking = wCtx.getImageData(0, 0, wc.width, wc.height);
      const preOriginal = oCtx.getImageData(0, 0, oc.width, oc.height);
      const nextWorking = cloneImageData(preWorking);

      const { changed } = magicWandContiguousFloodFillOnImageData(
        nextWorking,
        imgX,
        imgY,
        wandToleranceRef.current
      );

      if (!changed) {
        showEditorToast('此位置已是透明區或與鄰近顏色無差異');
        return;
      }

      pushUndoSnapshot(preWorking, preOriginal);
      wCtx.putImageData(nextWorking, 0, 0);
      scheduleRedraw();
      showEditorToast('✨ 已清除該連通殘留背景色塊');
    },
    [pushUndoSnapshot, scheduleRedraw, showEditorToast]
  );

  // =========================================================================
  // 【3. 🪄 一鍵智慧自動去背（4 階段管線 + 容差滑桿）】
  // =========================================================================
  const handleRunSmartAutoBg = useCallback(() => {
    const wc = workingCanvasRef.current;
    const oc = originalCanvasRef.current;
    if (!wc || !oc) return;
    const wCtx = wc.getContext('2d');
    const oCtx = oc.getContext('2d');
    if (!wCtx || !oCtx) return;

    const preWorking = wCtx.getImageData(0, 0, wc.width, wc.height);
    const preOriginal = oCtx.getImageData(0, 0, oc.width, oc.height);
    const nextWorking = cloneImageData(preWorking);

    processFourStageAutoBackgroundRemoval(nextWorking, {
      tolerance: autoBgTolerance,
      despeckleMinArea: 36,
    });

    pushUndoSnapshot(preWorking, preOriginal);
    wCtx.putImageData(nextWorking, 0, 0);
    scheduleRedraw();
    showEditorToast(
      `🪄 已執行四階段智慧去背（容差 ${autoBgTolerance}，抗白邊＋去雜點）`
    );
  }, [autoBgTolerance, pushUndoSnapshot, scheduleRedraw, showEditorToast]);

  // =========================================================================
  // 【4. ✂️ 自由矩形裁切（Crop）】
  // =========================================================================
  const detectCropHandleHit = useCallback(
    (cssX: number, cssY: number): CropHandleType | null => {
      const cr = cropRectRef.current;
      if (!cr) return null;
      const { baseFitScale, baseOffsetX, baseOffsetY } = getBaseFitMetrics();
      const effScale = baseFitScale * zoomScaleRef.current;
      const drawX = baseOffsetX + panRef.current.x;
      const drawY = baseOffsetY + panRef.current.y;

      const rx = drawX + cr.x * effScale;
      const ry = drawY + cr.y * effScale;
      const rw = cr.w * effScale;
      const rh = cr.h * effScale;
      const hitSlop = 22;

      const nearLeft = Math.abs(cssX - rx) <= hitSlop;
      const nearRight = Math.abs(cssX - (rx + rw)) <= hitSlop;
      const nearTop = Math.abs(cssY - ry) <= hitSlop;
      const nearBottom = Math.abs(cssY - (ry + rh)) <= hitSlop;
      const inH = cssX >= rx - hitSlop && cssX <= rx + rw + hitSlop;
      const inV = cssY >= ry - hitSlop && cssY <= ry + rh + hitSlop;

      if (nearTop && nearLeft) return 'nw';
      if (nearTop && nearRight) return 'ne';
      if (nearBottom && nearLeft) return 'sw';
      if (nearBottom && nearRight) return 'se';
      if (nearTop && inH) return 'n';
      if (nearBottom && inH) return 's';
      if (nearLeft && inV) return 'w';
      if (nearRight && inV) return 'e';
      if (cssX >= rx && cssX <= rx + rw && cssY >= ry && cssY <= ry + rh) {
        return 'move';
      }
      return null;
    },
    [getBaseFitMetrics]
  );

  const updateCropByDragDelta = useCallback(
    (startRect: CropRectPx, deltaImgX: number, deltaImgY: number, handle: CropHandleType) => {
      const wc = workingCanvasRef.current;
      if (!wc) return;
      const maxW = wc.width;
      const maxH = wc.height;
      let { x, y, w, h } = startRect;

      if (handle === 'move') {
        x = Math.max(0, Math.min(maxW - w, x + deltaImgX));
        y = Math.max(0, Math.min(maxH - h, y + deltaImgY));
      } else {
        let left = x;
        let top = y;
        let right = x + w;
        let bottom = y + h;

        if (handle === 'nw' || handle === 'w' || handle === 'sw') {
          left = Math.max(0, Math.min(right - MIN_CROP_SIZE_PX, left + deltaImgX));
        }
        if (handle === 'ne' || handle === 'e' || handle === 'se') {
          right = Math.min(maxW, Math.max(left + MIN_CROP_SIZE_PX, right + deltaImgX));
        }
        if (handle === 'nw' || handle === 'n' || handle === 'ne') {
          top = Math.max(0, Math.min(bottom - MIN_CROP_SIZE_PX, top + deltaImgY));
        }
        if (handle === 'sw' || handle === 's' || handle === 'se') {
          bottom = Math.min(maxH, Math.max(top + MIN_CROP_SIZE_PX, bottom + deltaImgY));
        }

        x = left;
        y = top;
        w = right - left;
        h = bottom - top;
      }

      const nextRect: CropRectPx = {
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(w),
        h: Math.round(h),
      };
      cropRectRef.current = nextRect;
      setCropRectState(nextRect);
      scheduleRedraw();
    },
    [scheduleRedraw]
  );

  const handleApplyCrop = useCallback(() => {
    const wc = workingCanvasRef.current;
    const oc = originalCanvasRef.current;
    const cr = cropRectRef.current;
    if (!wc || !oc || !cr) return;

    const pre = captureCurrentUndoSnapshot();
    if (!pre) return;

    const cx = Math.max(0, Math.min(wc.width - 8, Math.round(cr.x)));
    const cy = Math.max(0, Math.min(wc.height - 8, Math.round(cr.y)));
    const cw = Math.max(MIN_CROP_SIZE_PX, Math.min(wc.width - cx, Math.round(cr.w)));
    const ch = Math.max(MIN_CROP_SIZE_PX, Math.min(wc.height - cy, Math.round(cr.h)));

    if (cx === 0 && cy === 0 && cw === wc.width && ch === wc.height) {
      showEditorToast('裁切範圍與目前畫布相同，請先拖曳框線');
      return;
    }

    pushUndoSnapshot(pre.working, pre.original);

    const cropOne = (src: HTMLCanvasElement): HTMLCanvasElement => {
      const next = document.createElement('canvas');
      next.width = cw;
      next.height = ch;
      const ctx = next.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, cx, cy, cw, ch, 0, 0, cw, ch);
      return next;
    };

    workingCanvasRef.current = cropOne(wc);
    originalCanvasRef.current = cropOne(oc);
    setImgDims({ w: cw, h: ch });

    const resetRect: CropRectPx = { x: 0, y: 0, w: cw, h: ch };
    cropRectRef.current = resetRect;
    setCropRectState(resetRect);
    resetZoomAndPan();
    showEditorToast(`✂️ 已裁切至 ${cw} × ${ch} px（支援上一步復原）`);
  }, [
    captureCurrentUndoSnapshot,
    pushUndoSnapshot,
    resetZoomAndPan,
    showEditorToast,
  ]);

  const handleResetCropBox = useCallback(() => {
    const wc = workingCanvasRef.current;
    if (!wc) return;
    const fullRect: CropRectPx = { x: 0, y: 0, w: wc.width, h: wc.height };
    cropRectRef.current = fullRect;
    setCropRectState(fullRect);
    scheduleRedraw();
  }, [scheduleRedraw]);

  // =========================================================================
  // 【5. Undo 歷史堆疊（最多 15 步） & 🔄 重置原圖】
  // =========================================================================
  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const stack = [...undoStackRef.current];
    const snap = stack.pop()!;
    undoStackRef.current = stack;
    setUndoCount(stack.length);

    workingCanvasRef.current = createCanvasFromImageData(snap.working);
    originalCanvasRef.current = createCanvasFromImageData(snap.original);
    setImgDims({ w: snap.width, h: snap.height });

    const fullRect: CropRectPx = { x: 0, y: 0, w: snap.width, h: snap.height };
    cropRectRef.current = fullRect;
    setCropRectState(fullRect);

    scheduleRedraw();
    showEditorToast(`↩️ 已還原上一步（剩餘 ${stack.length} 步）`);
  }, [scheduleRedraw, showEditorToast]);

  const handleResetToOriginal = useCallback(() => {
    const virgin = virginOriginalDataRef.current;
    const pre = captureCurrentUndoSnapshot();
    if (!virgin || !pre) return;

    pushUndoSnapshot(pre.working, pre.original);
    workingCanvasRef.current = createCanvasFromImageData(cloneImageData(virgin));
    originalCanvasRef.current = createCanvasFromImageData(
      cloneImageData(virgin)
    );
    setImgDims({ w: virgin.width, h: virgin.height });

    const fullRect: CropRectPx = {
      x: 0,
      y: 0,
      w: virgin.width,
      h: virgin.height,
    };
    cropRectRef.current = fullRect;
    setCropRectState(fullRect);
    resetZoomAndPan();
    showEditorToast('🔄 已重置為原始載入圖片（可用上一步恢復）');
  }, [
    captureCurrentUndoSnapshot,
    pushUndoSnapshot,
    resetZoomAndPan,
    showEditorToast,
  ]);

  // =========================================================================
  // 【6. 手機雙指縮放＋平移 vs 單指繪圖／點選嚴格手勢分離 + 桌面滑鼠輔助】
  // =========================================================================
  useEffect(() => {
    if (!isOpen) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const cancelActiveOneFingerAction = () => {
      const g = gestureRef.current;
      if (g.mode === 'drawing' && g.preStrokeWorking && workingCanvasRef.current) {
        const wCtx = workingCanvasRef.current.getContext('2d');
        if (wCtx) {
          wCtx.putImageData(g.preStrokeWorking, 0, 0);
        }
      }
      if (g.mode === 'crop_drag' && g.preDragCrop) {
        cropRectRef.current = g.preDragCrop;
        setCropRectState(g.preDragCrop);
      }
      g.preStrokeWorking = null;
      g.preDragCrop = null;
      g.strokeDirty = false;
      g.lastImgPt = null;
      g.cropHandle = null;
      activeCursorImgPtRef.current = null;
      scheduleRedraw();
    };

    const onTouchStart = (e: TouchEvent) => {
      // P1-18 FIX: Do NOT hijack taps on floating HUD buttons (Zoom/Reset/Retry) inside stageRef!
      if (e.target !== displayCanvasRef.current) return;
      e.preventDefault();
      const g = gestureRef.current;

      if (e.touches.length >= 2) {
        // 偵測到第二根手指落下：立刻取消並復原任何單指未完成的繪圖筆觸！
        cancelActiveOneFingerAction();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const p1 = clientToViewportCss(t1.clientX, t1.clientY);
        const p2 = clientToViewportCss(t2.clientX, t2.clientY);
        g.mode = 'pinch_pan';
        g.pinchPrevMidX = (p1.x + p2.x) / 2;
        g.pinchPrevMidY = (p1.y + p2.y) / 2;
        g.pinchPrevDist = Math.max(8, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        return;
      }

      if (e.touches.length === 1 && g.mode === 'idle') {
        const t = e.touches[0];
        const { cssX, cssY, imgX, imgY } = clientToImageCoords(
          t.clientX,
          t.clientY
        );
        g.startClientX = t.clientX;
        g.startClientY = t.clientY;
        const tool = activeToolRef.current;

        if (tool === 'crop') {
          const handle = detectCropHandleHit(cssX, cssY);
          if (handle && cropRectRef.current) {
            g.mode = 'crop_drag';
            g.cropHandle = handle;
            g.preDragCrop = { ...cropRectRef.current };
          }
          return;
        }

        if (tool === 'magic_wand' || tool === 'auto_bg') {
          g.mode = 'wand_pending';
          g.lastImgPt = { x: imgX, y: imgY };
          return;
        }

        if (tool === 'eraser' || tool === 'restore') {
          const wc = workingCanvasRef.current;
          const wCtx = wc?.getContext('2d');
          if (wc && wCtx) {
            g.preStrokeWorking = wCtx.getImageData(0, 0, wc.width, wc.height);
            g.mode = 'drawing';
            g.strokeDirty = false;
            g.lastImgPt = { x: imgX, y: imgY };
            activeCursorImgPtRef.current = { x: imgX, y: imgY };
            paintInterpolatedBrushStroke(
              { x: imgX, y: imgY },
              { x: imgX, y: imgY },
              tool
            );
          }
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const g = gestureRef.current;

      if (e.touches.length >= 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const p1 = clientToViewportCss(t1.clientX, t1.clientY);
        const p2 = clientToViewportCss(t2.clientX, t2.clientY);
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const dist = Math.max(8, Math.hypot(p2.x - p1.x, p2.y - p1.y));

        if (g.mode !== 'pinch_pan') {
          cancelActiveOneFingerAction();
          g.mode = 'pinch_pan';
          g.pinchPrevMidX = midX;
          g.pinchPrevMidY = midY;
          g.pinchPrevDist = dist;
          return;
        }

        const oldScale = zoomScaleRef.current;
        const rawScale = oldScale * (dist / g.pinchPrevDist);
        const newScale = Math.max(
          MIN_ZOOM_SCALE,
          Math.min(MAX_ZOOM_SCALE, rawScale)
        );
        const ratio = newScale / oldScale;
        const { baseOffsetX, baseOffsetY } = getBaseFitMetrics();

        const rawPanX =
          midX -
          baseOffsetX -
          (g.pinchPrevMidX - baseOffsetX - panRef.current.x) * ratio;
        const rawPanY =
          midY -
          baseOffsetY -
          (g.pinchPrevMidY - baseOffsetY - panRef.current.y) * ratio;

        const nextPan = clampPan(rawPanX, rawPanY, newScale);
        zoomScaleRef.current = newScale;
        panRef.current = nextPan;
        g.pinchPrevMidX = midX;
        g.pinchPrevMidY = midY;
        g.pinchPrevDist = dist;

        setZoomScale(newScale);
        scheduleRedraw();
        return;
      }

      if (e.touches.length === 1) {
        if (g.mode === 'pinch_pan' || g.mode === 'await_all_lift') {
          return;
        }
        const t = e.touches[0];
        const { imgX, imgY, effScale } = clientToImageCoords(
          t.clientX,
          t.clientY
        );

        if (g.mode === 'drawing') {
          const tool = activeToolRef.current;
          if (tool === 'eraser' || tool === 'restore') {
            const fromPt = g.lastImgPt || { x: imgX, y: imgY };
            activeCursorImgPtRef.current = { x: imgX, y: imgY };
            paintInterpolatedBrushStroke(fromPt, { x: imgX, y: imgY }, tool);
            g.lastImgPt = { x: imgX, y: imgY };
          }
          return;
        }

        if (g.mode === 'crop_drag' && g.preDragCrop && g.cropHandle) {
          const deltaImgX = (t.clientX - g.startClientX) / effScale;
          const deltaImgY = (t.clientY - g.startClientY) / effScale;
          updateCropByDragDelta(
            g.preDragCrop,
            deltaImgX,
            deltaImgY,
            g.cropHandle
          );
        }
      }
    };

    const onTouchEndOrCancel = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (e.touches.length > 0) {
        if (g.mode === 'pinch_pan') {
          // 雙指中鬆開其中一指：必須等待雙指完全離開螢幕後，才允許重新開始單指繪圖
          g.mode = 'await_all_lift';
        }
        return;
      }

      // 所有手指已離開螢幕
      if (g.mode === 'drawing' && g.strokeDirty && g.preStrokeWorking) {
        const oc = originalCanvasRef.current;
        const oCtx = oc?.getContext('2d');
        if (oc && oCtx) {
          pushUndoSnapshot(
            g.preStrokeWorking,
            oCtx.getImageData(0, 0, oc.width, oc.height)
          );
        }
      } else if (g.mode === 'wand_pending' && g.lastImgPt) {
        const lastTouch = e.changedTouches[0];
        const movedDist = lastTouch
          ? Math.hypot(
              lastTouch.clientX - g.startClientX,
              lastTouch.clientY - g.startClientY
            )
          : 0;
        if (movedDist <= 14 && activeToolRef.current === 'magic_wand') {
          runMagicWandAtImagePt(g.lastImgPt.x, g.lastImgPt.y);
        }
      }

      g.mode = 'idle';
      g.preStrokeWorking = null;
      g.preDragCrop = null;
      g.strokeDirty = false;
      g.lastImgPt = null;
      g.cropHandle = null;
      activeCursorImgPtRef.current = null;
      scheduleRedraw();
    };

    // 桌面端滑鼠操作（支援左鍵塗抹/點選/裁切、Shift+拖曳平移、滾輪縮放）
    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== displayCanvasRef.current) return;
      if (e.button === 1 || e.button === 2 || e.shiftKey) {
        e.preventDefault();
        gestureRef.current.mode = 'desktop_pan';
        gestureRef.current.lastPanClient = { x: e.clientX, y: e.clientY };
        return;
      }
      if (e.button !== 0) return;

      const g = gestureRef.current;
      const { cssX, cssY, imgX, imgY } = clientToImageCoords(
        e.clientX,
        e.clientY
      );
      g.startClientX = e.clientX;
      g.startClientY = e.clientY;
      const tool = activeToolRef.current;

      if (tool === 'crop') {
        const handle = detectCropHandleHit(cssX, cssY);
        if (handle && cropRectRef.current) {
          g.mode = 'crop_drag';
          g.cropHandle = handle;
          g.preDragCrop = { ...cropRectRef.current };
        }
        return;
      }

      if (tool === 'magic_wand') {
        runMagicWandAtImagePt(imgX, imgY);
        return;
      }

      if (tool === 'eraser' || tool === 'restore') {
        const wc = workingCanvasRef.current;
        const wCtx = wc?.getContext('2d');
        if (wc && wCtx) {
          g.preStrokeWorking = wCtx.getImageData(0, 0, wc.width, wc.height);
          g.mode = 'drawing';
          g.strokeDirty = false;
          g.lastImgPt = { x: imgX, y: imgY };
          activeCursorImgPtRef.current = { x: imgX, y: imgY };
          paintInterpolatedBrushStroke(
            { x: imgX, y: imgY },
            { x: imgX, y: imgY },
            tool
          );
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const g = gestureRef.current;
      const { imgX, imgY, effScale } = clientToImageCoords(
        e.clientX,
        e.clientY
      );

      if (
        (activeToolRef.current === 'eraser' ||
          activeToolRef.current === 'restore') &&
        g.mode !== 'desktop_pan'
      ) {
        activeCursorImgPtRef.current = { x: imgX, y: imgY };
        if (g.mode === 'idle') scheduleRedraw();
      } else if (activeCursorImgPtRef.current) {
        activeCursorImgPtRef.current = null;
        scheduleRedraw();
      }

      if (g.mode === 'desktop_pan' && g.lastPanClient) {
        const dx = e.clientX - g.lastPanClient.x;
        const dy = e.clientY - g.lastPanClient.y;
        panRef.current = clampPan(
          panRef.current.x + dx,
          panRef.current.y + dy,
          zoomScaleRef.current
        );
        g.lastPanClient = { x: e.clientX, y: e.clientY };
        scheduleRedraw();
        return;
      }

      if (g.mode === 'drawing') {
        const tool = activeToolRef.current;
        if (tool === 'eraser' || tool === 'restore') {
          const fromPt = g.lastImgPt || { x: imgX, y: imgY };
          paintInterpolatedBrushStroke(fromPt, { x: imgX, y: imgY }, tool);
          g.lastImgPt = { x: imgX, y: imgY };
        }
        return;
      }

      if (g.mode === 'crop_drag' && g.preDragCrop && g.cropHandle) {
        const deltaImgX = (e.clientX - g.startClientX) / effScale;
        const deltaImgY = (e.clientY - g.startClientY) / effScale;
        updateCropByDragDelta(
          g.preDragCrop,
          deltaImgX,
          deltaImgY,
          g.cropHandle
        );
      }
    };

    const onMouseUp = () => {
      const g = gestureRef.current;
      if (g.mode === 'drawing' && g.strokeDirty && g.preStrokeWorking) {
        const oc = originalCanvasRef.current;
        const oCtx = oc?.getContext('2d');
        if (oc && oCtx) {
          pushUndoSnapshot(
            g.preStrokeWorking,
            oCtx.getImageData(0, 0, oc.width, oc.height)
          );
        }
      }
      g.mode = 'idle';
      g.preStrokeWorking = null;
      g.preDragCrop = null;
      g.lastPanClient = null;
      g.strokeDirty = false;
      g.lastImgPt = null;
      g.cropHandle = null;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      const oldScale = zoomScaleRef.current;
      const newScale = Math.max(
        MIN_ZOOM_SCALE,
        Math.min(MAX_ZOOM_SCALE, oldScale * factor)
      );
      if (Math.abs(newScale - oldScale) < 0.001) return;
      const ptr = clientToViewportCss(e.clientX, e.clientY);
      const { baseOffsetX, baseOffsetY } = getBaseFitMetrics();
      const ratio = newScale / oldScale;
      const nextPan = clampPan(
        ptr.x - baseOffsetX - (ptr.x - baseOffsetX - panRef.current.x) * ratio,
        ptr.y - baseOffsetY - (ptr.y - baseOffsetY - panRef.current.y) * ratio,
        newScale
      );
      zoomScaleRef.current = newScale <= 1.01 ? 1 : newScale;
      panRef.current = zoomScaleRef.current <= 1.01 ? { x: 0, y: 0 } : nextPan;
      setZoomScale(zoomScaleRef.current);
      scheduleRedraw();
    };

    const onMouseLeave = () => {
      activeCursorImgPtRef.current = null;
      scheduleRedraw();
    };

    stageEl.addEventListener('touchstart', onTouchStart, { passive: false });
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false });
    stageEl.addEventListener('touchend', onTouchEndOrCancel, {
      passive: false,
    });
    stageEl.addEventListener('touchcancel', onTouchEndOrCancel, {
      passive: false,
    });
    stageEl.addEventListener('mousedown', onMouseDown);
    stageEl.addEventListener('wheel', onWheel, { passive: false });
    stageEl.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      stageEl.removeEventListener('touchstart', onTouchStart);
      stageEl.removeEventListener('touchmove', onTouchMove);
      stageEl.removeEventListener('touchend', onTouchEndOrCancel);
      stageEl.removeEventListener('touchcancel', onTouchEndOrCancel);
      stageEl.removeEventListener('mousedown', onMouseDown);
      stageEl.removeEventListener('wheel', onWheel);
      stageEl.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [
    clampPan,
    clientToImageCoords,
    clientToViewportCss,
    detectCropHandleHit,
    getBaseFitMetrics,
    isOpen,
    paintInterpolatedBrushStroke,
    pushUndoSnapshot,
    runMagicWandAtImagePt,
    scheduleRedraw,
    updateCropByDragDelta,
  ]);

  // =========================================================================
  // 【7. 輸出 512x512 高畫質透明 PNG 並儲存】
  // =========================================================================
  const handleSaveAndExport = async () => {
    if (isSavingLocal || isSavingExternal) return;
    const wc = workingCanvasRef.current;
    if (!wc) return;

    setIsSavingLocal(true);
    try {
      if (mode === 'admin_cloud_single') {
        const pendingCrop =
          activeTool === 'crop' ? cropRectRef.current : undefined;
        const exported = await exportCanvasToStandardPng(wc, {
          targetSize: 512,
          cropRect: pendingCrop,
          autoTrimEmptyMargin: true,
        });
        if (onSaveSinglePose) {
          await onSaveSinglePose({
            poseKey: activePose,
            pngBlob: exported.blob,
            dataUrl: exported.dataUrl,
          });
        }
      } else if (mode === 'client_multi_pose' && initialSprites) {
        persistActiveSessionToCache();
        const nextSprites: CharacterSprites = { ...initialSprites };
        const modifiedKeys: SpriteEditorPoseKey[] = [];

        for (const pKey of POSE_KEYS) {
          const sess = sessionsRef.current[pKey];
          if (!sess) continue;
          const isModified = Boolean(
            editedPosesMap[pKey] || sess.undoStack.length > 0
          );
          const pendingCrop =
            pKey === activePoseRef.current && activeTool === 'crop'
              ? cropRectRef.current
              : undefined;
          const hasPendingCrop = Boolean(
            pendingCrop &&
              (pendingCrop.x > 0 ||
                pendingCrop.y > 0 ||
                pendingCrop.w < sess.width ||
                pendingCrop.h < sess.height)
          );
          if (!isModified && !hasPendingCrop) continue;

          const pCanvas = createCanvasFromImageData(sess.working);
          const exported = await exportCanvasToStandardPng(pCanvas, {
            targetSize: 512,
            cropRect: pendingCrop,
            autoTrimEmptyMargin: true,
          });
          nextSprites[pKey] = exported.dataUrl;
          modifiedKeys.push(pKey);
        }

        if (onSaveAllPoses) {
          await onSaveAllPoses({
            sprites: nextSprites,
            editedPoses: modifiedKeys,
          });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '匯出失敗，請重試';
      showEditorToast(`⚠️ ${msg}`);
    } finally {
      setIsSavingLocal(false);
    }
  };

  if (!isOpen) return null;
  const isBusy = isSavingLocal || isSavingExternal || isLoadingImage;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (!isSavingLocal && !isSavingExternal) onClose();
      }}
      className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-3 text-white"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-[96dvh] sm:h-[92dvh] bg-slate-900 border-2 border-cyan-400/55 rounded-2xl sm:rounded-3xl flex flex-col overflow-hidden shadow-[0_0_50px_rgba(6,182,212,0.28)]"
      >
        {/* Top Bar */}
        <div className="px-3 py-2.5 bg-gradient-to-r from-cyan-600/25 via-indigo-600/20 to-slate-900 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black text-cyan-200 truncate flex items-center gap-1.5">
              <span>✂️ {title}</span>
            </h3>
            {subtitle && (
              <p className="text-[10px] text-slate-300 truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoCount === 0 || isBusy}
              title="上一步 (Undo)"
              className={`px-2 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 border transition-all ${
                undoCount > 0 && !isBusy
                  ? 'bg-slate-800 hover:bg-slate-700 border-cyan-400/40 text-cyan-100'
                  : 'bg-slate-900/60 border-white/10 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>上一步{undoCount > 0 ? ` (${undoCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={handleResetToOriginal}
              disabled={isBusy || Boolean(loadError)}
              title="重置為原始載入圖片"
              className="px-2 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">重置原圖</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSavingLocal || isSavingExternal}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Multi-pose switcher (Client mode only) */}
        {mode === 'client_multi_pose' && (
          <div className="px-2.5 py-1.5 bg-slate-950/75 border-b border-white/10 grid grid-cols-4 gap-1.5 shrink-0">
            {POSE_KEYS.map((poseKey) => {
              const isSelected = activePose === poseKey;
              const isEdited = Boolean(editedPosesMap[poseKey]);
              return (
                <button
                  key={poseKey}
                  type="button"
                  onClick={() => handleSwitchPose(poseKey)}
                  disabled={isSavingLocal || isSavingExternal}
                  className={`relative py-1.5 px-1 rounded-lg text-[10px] font-black truncate transition-all border ${
                    isSelected
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm'
                      : 'bg-slate-800/80 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {resolvedPoseLabels[poseKey]}
                  {isEdited && (
                    <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Viewport Canvas Stage */}
        <div
          ref={stageRef}
          className="relative flex-1 min-h-0 w-full bg-[#090d16] overflow-hidden select-none"
          style={{ touchAction: 'none' }}
        >
          <canvas
            ref={displayCanvasRef}
            className="w-full h-full block cursor-crosshair"
            style={{ touchAction: 'none' }}
          />

          {/* Top-Left Resolution & Gesture Hint */}
          <div className="pointer-events-none absolute top-2 left-2 flex flex-col gap-1">
            <span className="px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/15 text-[9px] font-bold text-slate-300 backdrop-blur-sm w-fit">
              {imgDims.w} × {imgDims.h} px · 雙指捏合縮放 / 拖曳平移
            </span>
          </div>

          {/* Top-Right Zoom HUD */}
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-slate-950/85 border border-cyan-400/35 rounded-xl px-1.5 py-1 backdrop-blur-sm shadow-lg">
            <button
              type="button"
              onClick={() => zoomByFactorCentered(0.8)}
              className="p-1 rounded-md hover:bg-white/10 text-slate-200"
              title="縮小"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-black text-cyan-200 min-w-[38px] text-center tabular-nums">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomByFactorCentered(1.25)}
              className="p-1 rounded-md hover:bg-white/10 text-slate-200"
              title="放大"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoomScale > 1.02 && (
              <button
                type="button"
                onClick={resetZoomAndPan}
                className="ml-0.5 px-1.5 py-0.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[9px] font-black text-cyan-100 flex items-center gap-0.5"
              >
                <Maximize2 className="w-2.5 h-2.5" />
                <span>重置縮放 (100%)</span>
              </button>
            )}
          </div>

          {/* Status Toast Overlay */}
          {statusToast && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-950/90 border border-cyan-400/50 text-[11px] font-bold text-cyan-100 shadow-lg whitespace-nowrap">
              {statusToast}
            </div>
          )}

          {/* Loading or Error Overlay */}
          {isLoadingImage && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2 z-20">
              <Loader2 className="w-7 h-7 animate-spin text-cyan-300" />
              <p className="text-xs font-bold text-cyan-100">
                正在安全載入高畫質圖檔...
              </p>
            </div>
          )}

          {loadError && !isLoadingImage && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2 p-4 text-center z-20">
              <p className="text-xs font-bold text-rose-300">{loadError}</p>
              <button
                type="button"
                onClick={() => loadPoseIntoCanvas(activePose)}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-black text-white"
              >
                重新載入圖片
              </button>
            </div>
          )}
        </div>

        {/* Contextual Tool Options Strip */}
        <div className="px-3 py-2 bg-slate-950/85 border-t border-white/10 shrink-0">
          {activeTool === 'magic_wand' && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold text-cyan-200">
                  🎯 魔術棒容差：<span className="tabular-nums">{wandTolerance}</span>
                </span>
                <span className="text-slate-400 truncate">
                  輕點頭髮或手腳縫隙色塊，僅清除該連通區域
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={85}
                value={wandTolerance}
                onChange={(e) => setWandTolerance(Number(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 cursor-pointer"
              />
            </div>
          )}

          {(activeTool === 'eraser' || activeTool === 'restore') && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <span>
                    {activeTool === 'eraser'
                      ? '🧽 橡皮擦大小：'
                      : '🖌️ 還原筆刷大小：'}
                  </span>
                  <span className="tabular-nums">{brushSize} px</span>
                </span>
                <span className="text-slate-400 truncate">
                  {activeTool === 'eraser'
                    ? '單指塗抹清除細部殘留瑕疵'
                    : '單指塗抹恢復被誤刪的原圖部位'}
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={56}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full accent-emerald-400 h-1.5 cursor-pointer"
              />
            </div>
          )}

          {activeTool === 'auto_bg' && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-amber-200">
                  🪄 自動去背容差：<span className="tabular-nums">{autoBgTolerance}</span>
                </span>
                <button
                  type="button"
                  onClick={handleRunSmartAutoBg}
                  disabled={isBusy || Boolean(loadError)}
                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-[11px] font-black text-slate-950 flex items-center gap-1 shadow-md disabled:opacity-40"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>一鍵智慧去背 (含消白邊/去雜點)</span>
                </button>
              </div>
              <input
                type="range"
                min={12}
                max={75}
                value={autoBgTolerance}
                onChange={(e) => setAutoBgTolerance(Number(e.target.value))}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>
          )}

          {activeTool === 'crop' && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-amber-200 truncate">
                ✂️ 裁切框：
                {cropRectState
                  ? `${cropRectState.w} × ${cropRectState.h} px`
                  : `${imgDims.w} × ${imgDims.h} px`}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetCropBox}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-[10px] font-bold text-slate-200"
                >
                  ↺ 重設範圍
                </button>
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[10px] font-black text-slate-950 flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>套用裁切</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tool Picker Bar */}
        <div className="px-2 py-2 bg-slate-900 border-t border-white/10 grid grid-cols-5 gap-1.5 shrink-0">
          {(
            [
              {
                key: 'auto_bg',
                label: '智慧去背',
                icon: <Sparkles className="w-3.5 h-3.5" />,
              },
              {
                key: 'magic_wand',
                label: '魔術棒',
                icon: <Wand2 className="w-3.5 h-3.5" />,
              },
              {
                key: 'eraser',
                label: '橡皮擦',
                icon: <Eraser className="w-3.5 h-3.5" />,
              },
              {
                key: 'restore',
                label: '還原筆刷',
                icon: <Paintbrush className="w-3.5 h-3.5" />,
              },
              {
                key: 'crop',
                label: '自由裁切',
                icon: <Crop className="w-3.5 h-3.5" />,
              },
            ] as Array<{
              key: SpriteEditorTool;
              label: string;
              icon: React.ReactNode;
            }>
          ).map((item) => {
            const isSelected = activeTool === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTool(item.key)}
                className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-black transition-all ${
                  isSelected
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm'
                    : 'bg-slate-800/80 border-white/10 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Footer Save & Cancel Actions */}
        <div className="px-3 py-2.5 bg-slate-950 border-t border-white/15 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSavingLocal || isSavingExternal}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-200 shrink-0 disabled:opacity-40"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSaveAndExport}
            disabled={isBusy || Boolean(loadError)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-xs sm:text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-45"
          >
            {isSavingLocal || isSavingExternal ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {mode === 'admin_cloud_single'
                ? isSavingLocal || isSavingExternal
                  ? '正在上傳覆蓋雲端...'
                  : '💾 儲存並上傳雲端 (512×512 PNG)'
                : isSavingLocal || isSavingExternal
                ? '正在套用儲存...'
                : '💾 儲存並套用所有修改'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
