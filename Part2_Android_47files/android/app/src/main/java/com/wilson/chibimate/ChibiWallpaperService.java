package com.wilson.chibimate;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Random;

/**
 * 免費互動式手機動態桌布服務（ChibiWallpaperService）— 全面升級版
 * 支援：
 * 1. 番茄鐘專注模式 0 延遲廣播同步（暗角專注濾鏡、微雨細絲 / 營火微光粒子、🍅 MM:SS 專注倒數膠囊、專注伴讀圖示、防分心生氣督促反應）
 * 2. 完整 4 張表情動作圖（idle / happy / angry / panic，缺圖安全 fallback 至 idle）
 * 3. AI 自主行為狀態機（WALKING 15%~85% 自由散步翻轉與 Q 版彈跳步態、IDLE 呼吸張望與 💤 瞌睡、HAPPY 雙跳愛心音符小劇場、1.5 秒連戳 3 次 ANGRY/PANIC 彩蛋）
 * 4. 嚴格省電與精準碰撞框觸控（onVisibilityChanged(false) 立即停止 Choreographer / Handler 迴圈，背景待機 0 耗電）
 */
public class ChibiWallpaperService extends WallpaperService {

    @Override
    public Engine onCreateEngine() {
        return new ChibiWallpaperEngine();
    }

    private enum PetState {
        IDLE,
        WALKING,
        HAPPY,
        ANGRY,
        PANIC
    }

    private static class FloatingEmojiParticle {
        String symbol;
        float startX;
        float startY;
        float vx;
        float vy;
        long bornMs;
        long lifeMs;
        float textSizePx;
        boolean orbitSpin;
        float orbitPhase;
    }

    private class ChibiWallpaperEngine extends Engine {
        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Random random = new Random();

        private boolean visible = false;
        private boolean receiverRegistered = false;
        private int surfaceWidth = 1080;
        private int surfaceHeight = 2400;
        private float density = 2.75f;

        private DesktopPetStorage.PetConfig config;
        private DesktopPetStorage.FocusState focusState;
        private long loadedConfigTimestamp = -1L;
        private long loadedFocusTimestamp = -1L;
        private boolean wasFocusCountdownActive = false;

        private Bitmap bmpIdle;
        private Bitmap bmpHappy;
        private Bitmap bmpAngry;
        private Bitmap bmpPanic;

        // 預縮放角色立繪快取（避免 drawFrame 進行即時縮放與矩陣轉換開銷）
        private Bitmap scaledBmpIdle;
        private Bitmap scaledBmpHappy;
        private Bitmap scaledBmpAngry;
        private Bitmap scaledBmpPanic;
        private int lastScaledWidth = 0;
        private int lastScaledHeight = 0;

        // =====================================================================
        // 🐾 AI 自主行為狀態機與物理參數
        // =====================================================================
        private PetState petState = PetState.IDLE;
        private long stateEnteredAtMs = 0L;
        private long stateDurationMs = 4500L;
        private long lastUserInteractionMs = 0L;
        private long nextLookAroundMs = 0L;
        private long nextParticleSpawnMs = 0L;
        private long nextAutonomousHappyCheckMs = 0L;

        private float petXNorm = 0.50f;     // 0.15f ~ 0.85f 水平位置比例
        private float targetXNorm = 0.50f;  // WALKING 目標點比例
        private int facingDir = 1;          // 1 = 朝右, -1 = 朝左
        private float facingScaleX = 1.0f;  // 平滑翻轉插值 (-1.0f ~ +1.0f)
        private float walkPhase = 0f;       // 走路碎步相位
        private long lastUpdateUptimeMs = 0L;

        // 對話氣泡與點擊偵測
        private String currentBubbleText = null;
        private long bubbleExpireAtMs = 0L;
        private final RectF charBounds = new RectF();

        // 快取 StaticLayout，避免每幀重複建立造成 Dalvik/ART GC 卡死
        private String cachedBubbleLayoutText = null;
        private StaticLayout cachedBubbleLayout = null;
        private int cachedBubbleLayoutWidth = 0;

        private boolean touchStartedOnPet = false;
        private float touchDownX = 0f;
        private float touchDownY = 0f;
        private long touchDownTimeMs = 0L;
        private final long[] recentTapTimestamps = new long[5];
        private int recentTapWriteIdx = 0;

        // 背景星空、微雨細絲、營火微光與頭頂表情粒子
        private final float[] starX = new float[36];
        private final float[] starY = new float[36];
        private final float[] starPhase = new float[36];
        private final float[] starSize = new float[36];

        private final float[] rainX = new float[32];
        private final float[] rainY = new float[32];
        private final float[] rainSpeed = new float[32];
        private final float[] rainLen = new float[32];

        private final float[] emberX = new float[18];
        private final float[] emberPhase = new float[18];
        private final float[] emberSpeed = new float[18];

        private final List<FloatingEmojiParticle> emojiParticles = new ArrayList<>();

        // 繪圖畫筆快取（全域重用）
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint decorPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint weatherPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint spritePaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        private final Paint bubblePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint bubbleBorderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint capsuleBgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint capsuleBorderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final TextPaint textPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        private final TextPaint capsuleTextPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        private final TextPaint emojiPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);

        // =====================================================================
        // 🚀 快取 Gradient 與幾何物件（嚴禁在 drawFrame 迴圈內重複分配物件，達成 0 GC 負擔）
        // =====================================================================
        private LinearGradient cachedBgGradRain = null;
        private LinearGradient cachedBgGradCampfire = null;
        private LinearGradient cachedBgGradDefault = null;
        private LinearGradient cachedFloorGradCampfire = null;
        private LinearGradient cachedFloorGradDefault = null;
        private RadialGradient cachedMoonGlow = null;
        private RadialGradient cachedFireGlow = null;
        private RadialGradient cachedVignette = null;
        private int cachedGradientsWidth = -1;
        private int cachedGradientsHeight = -1;

        // 快取幾何實例，使用 .set() 或 .reset() 更新，禁止每幀 new
        private final RectF shadowRect = new RectF();
        private final RectF spriteDstRect = new RectF();
        private final RectF capsulePillRect = new RectF();
        private final RectF bubblePillRect = new RectF();
        private final RectF stoneRect = new RectF();
        private final RectF campfireLogRect = new RectF();
        private final RectF hitBoxRect = new RectF();
        private final Path flamePathOuter = new Path();
        private final Path flamePathMid = new Path();
        private final Path flamePathCore = new Path();

        // 嚴格 FPS Cap 輪詢排程器（15 ~ 22 FPS，待機時進一步降頻，不可見時 0% CPU 完全休眠）
        private final Runnable drawRunnable = new Runnable() {
            @Override
            public void run() {
                if (!visible) return;
                long now = SystemClock.uptimeMillis();
                drawFrame(now);
                if (visible) {
                    long delay = computeFrameDelayMs();
                    handler.postDelayed(this, delay);
                }
            }
        };

        private long computeFrameDelayMs() {
            // 若處於散步、開心跳躍、生氣、驚慌或點擊互動中：以 30 FPS (33ms) 呈現極致絲滑動作（配合 HardwareCanvas 幾乎零 CPU）
            if (petState == PetState.WALKING || petState == PetState.HAPPY ||
                petState == PetState.ANGRY || petState == PetState.PANIC ||
                !emojiParticles.isEmpty() || currentBubbleText != null) {
                return 33L;
            }
            // IDLE 待機狀態：降頻至 ~18 FPS (55ms)，流暢呼吸且極致省電
            return 55L;
        }

        private final BroadcastReceiver stateChangedReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                reloadAssetsAndFocusIfNeeded(true);
                if (visible) {
                    handler.removeCallbacks(drawRunnable);
                    handler.post(drawRunnable);
                }
            }
        };

        @Override
        public void onCreate(SurfaceHolder surfaceHolder) {
            super.onCreate(surfaceHolder);
            setTouchEventsEnabled(true);

            DisplayMetrics dm = getResources().getDisplayMetrics();
            density = dm.density > 0f ? dm.density : 2.75f;
            surfaceWidth = Math.max(1, dm.widthPixels);
            surfaceHeight = Math.max(1, dm.heightPixels);

            for (int i = 0; i < starX.length; i++) {
                starX[i] = random.nextFloat();
                starY[i] = random.nextFloat() * 0.68f;
                starPhase[i] = random.nextFloat() * 6.28f;
                starSize[i] = dp(0.9f) + random.nextFloat() * dp(1.6f);
            }

            for (int i = 0; i < rainX.length; i++) {
                rainX[i] = random.nextFloat();
                rainY[i] = random.nextFloat();
                rainSpeed[i] = 0.42f + random.nextFloat() * 0.36f;
                rainLen[i] = dp(14f) + random.nextFloat() * dp(16f);
            }

            for (int i = 0; i < emberX.length; i++) {
                emberX[i] = 0.08f + random.nextFloat() * 0.84f;
                emberPhase[i] = random.nextFloat();
                emberSpeed[i] = 0.08f + random.nextFloat() * 0.09f;
            }

            textPaint.setColor(Color.parseColor("#FFFBEB"));
            textPaint.setTextSize(sp(13.5f));
            textPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));

            capsuleTextPaint.setColor(Color.parseColor("#FEF3C7"));
            capsuleTextPaint.setTextSize(sp(13f));
            capsuleTextPaint.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));

            emojiPaint.setTextAlign(Paint.Align.CENTER);

            bubbleBorderPaint.setStyle(Paint.Style.STROKE);
            bubbleBorderPaint.setStrokeWidth(dp(1.4f));
            bubbleBorderPaint.setColor(Color.argb(195, 251, 191, 36));

            capsuleBgPaint.setStyle(Paint.Style.FILL);
            capsuleBgPaint.setColor(Color.argb(212, 15, 23, 42));

            capsuleBorderPaint.setStyle(Paint.Style.STROKE);
            capsuleBorderPaint.setStrokeWidth(dp(1.3f));
            capsuleBorderPaint.setColor(Color.argb(205, 251, 146, 60));

            long now = SystemClock.uptimeMillis();
            stateEnteredAtMs = now;
            stateDurationMs = 3500L + random.nextInt(3000);
            lastUserInteractionMs = now;
            nextLookAroundMs = now + 4000L;
            nextAutonomousHappyCheckMs = now + 18000L + random.nextInt(10000);

            registerStateBroadcastReceiver();
            reloadAssetsAndFocusIfNeeded(true);
        }

        private void registerStateBroadcastReceiver() {
            if (receiverRegistered) return;
            try {
                IntentFilter filter = new IntentFilter(DesktopPetStorage.ACTION_CHIBI_STATE_CHANGED);
                Context appCtx = getApplicationContext();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    appCtx.registerReceiver(stateChangedReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
                } else {
                    appCtx.registerReceiver(stateChangedReceiver, filter);
                }
                receiverRegistered = true;
            } catch (Throwable ignored) {
            }
        }

        private void unregisterStateBroadcastReceiver() {
            if (!receiverRegistered) return;
            try {
                getApplicationContext().unregisterReceiver(stateChangedReceiver);
            } catch (Throwable ignored) {
            }
            receiverRegistered = false;
        }

        private boolean isValidBitmap(Bitmap b) {
            return b != null && !b.isRecycled() && b.getWidth() > 0 && b.getHeight() > 0;
        }

        private void reloadAssetsAndFocusIfNeeded(boolean force) {
            Context ctx = getApplicationContext();
            long latestCfgTs = DesktopPetStorage.getLastUpdatedTimestamp(ctx);
            if (force || latestCfgTs != loadedConfigTimestamp || config == null || !isValidBitmap(bmpIdle)) {
                loadedConfigTimestamp = latestCfgTs;
                config = DesktopPetStorage.loadConfig(ctx);
                try {
                    bmpIdle = DesktopPetStorage.loadPoseBitmap(ctx, "idle");
                    bmpHappy = DesktopPetStorage.loadPoseBitmap(ctx, "happy");
                    bmpAngry = DesktopPetStorage.loadPoseBitmap(ctx, "angry");
                    bmpPanic = DesktopPetStorage.loadPoseBitmap(ctx, "panic");
                } catch (OutOfMemoryError oom) {
                    System.gc();
                    if (!isValidBitmap(bmpIdle)) {
                        bmpIdle = DesktopPetStorage.loadPoseBitmap(ctx, "idle");
                    }
                }
                if (!isValidBitmap(bmpHappy)) bmpHappy = bmpIdle;
                if (!isValidBitmap(bmpAngry)) bmpAngry = bmpIdle;
                if (!isValidBitmap(bmpPanic)) bmpPanic = bmpIdle;
                lastScaledWidth = 0;
                lastScaledHeight = 0;
                scaledBmpIdle = null;
                scaledBmpHappy = null;
                scaledBmpAngry = null;
                scaledBmpPanic = null;
                updateScaledBitmaps(surfaceWidth, surfaceHeight);
            }

            long latestFocusTs = DesktopPetStorage.getFocusUpdatedTimestamp(ctx);
            if (force || latestFocusTs != loadedFocusTimestamp || focusState == null) {
                loadedFocusTimestamp = latestFocusTs;
                focusState = DesktopPetStorage.loadFocusState(ctx);
                boolean nowFocusing = isFocusModeCurrentlyActive();
                if (nowFocusing && !wasFocusCountdownActive) {
                    // 剛進入番茄鐘專注模式：平緩收斂至畫面中央區域安靜陪伴
                    if (petXNorm < 0.34f || petXNorm > 0.66f) {
                        targetXNorm = 0.50f;
                        facingDir = (targetXNorm >= petXNorm) ? 1 : -1;
                        enterState(PetState.WALKING, 3500L, SystemClock.uptimeMillis());
                    } else {
                        enterState(PetState.IDLE, 6500L, SystemClock.uptimeMillis());
                    }
                }
                wasFocusCountdownActive = nowFocusing;
            }
        }

        private void ensureGradientsAndScaledBitmaps(int width, int height) {
            if (width <= 0 || height <= 0) return;
            if (width == cachedGradientsWidth && height == cachedGradientsHeight && cachedBgGradRain != null) {
                return;
            }
            cachedGradientsWidth = width;
            cachedGradientsHeight = height;

            cachedBgGradRain = new LinearGradient(
                0, 0, 0, height,
                new int[]{
                    Color.parseColor("#060B16"),
                    Color.parseColor("#0F1C2E"),
                    Color.parseColor("#162032")
                },
                new float[]{0f, 0.64f, 1f},
                Shader.TileMode.CLAMP
            );

            cachedBgGradCampfire = new LinearGradient(
                0, 0, 0, height,
                new int[]{
                    Color.parseColor("#0D0A18"),
                    Color.parseColor("#1D1124"),
                    Color.parseColor("#2A1517")
                },
                new float[]{0f, 0.62f, 1f},
                Shader.TileMode.CLAMP
            );

            cachedBgGradDefault = new LinearGradient(
                0, 0, 0, height,
                new int[]{
                    Color.parseColor("#070B19"),
                    Color.parseColor("#131B3A"),
                    Color.parseColor("#1E1B38")
                },
                new float[]{0f, 0.65f, 1f},
                Shader.TileMode.CLAMP
            );

            float floorTop = height * 0.72f;
            cachedFloorGradCampfire = new LinearGradient(
                0, floorTop, 0, height,
                Color.parseColor("#2A1812"),
                Color.parseColor("#140B08"),
                Shader.TileMode.CLAMP
            );

            cachedFloorGradDefault = new LinearGradient(
                0, floorTop, 0, height,
                Color.parseColor("#17192E"),
                Color.parseColor("#0B0D1A"),
                Shader.TileMode.CLAMP
            );

            float fireCx = width * 0.80f;
            float fireCy = height * 0.725f;
            float fireRadius = width * 0.52f;
            cachedFireGlow = new RadialGradient(
                fireCx, fireCy, fireRadius,
                new int[]{
                    Color.argb(110, 255, 138, 50),
                    Color.argb(42, 251, 146, 60),
                    Color.argb(0, 251, 146, 60)
                },
                new float[]{0f, 0.55f, 1f},
                Shader.TileMode.CLAMP
            );

            float moonCx = width * 0.5f;
            float moonCy = height * 0.58f;
            float moonR = width * 0.48f;
            cachedMoonGlow = new RadialGradient(
                moonCx, moonCy, moonR,
                new int[]{
                    Color.argb(68, 99, 102, 241),
                    Color.argb(24, 168, 85, 247),
                    Color.argb(0, 99, 102, 241)
                },
                new float[]{0f, 0.6f, 1f},
                Shader.TileMode.CLAMP
            );

            float vRadius = Math.max(width, height) * 0.72f;
            cachedVignette = new RadialGradient(
                width * 0.5f,
                height * 0.56f,
                vRadius,
                new int[]{
                    Color.argb(0, 4, 8, 20),
                    Color.argb(58, 4, 8, 20),
                    Color.argb(138, 2, 5, 15)
                },
                new float[]{0.32f, 0.72f, 1.0f},
                Shader.TileMode.CLAMP
            );

            updateScaledBitmaps(width, height);
        }

        private void updateScaledBitmaps(int width, int height) {
            if (width <= 0 || height <= 0) return;
            float userScale = (config != null && config.wallpaperScale > 0.4f)
                ? Math.min(2.2f, config.wallpaperScale)
                : 1.0f;
            float baseSize = Math.min(width * 0.62f, height * 0.36f) * userScale;
            if (bmpIdle == null || bmpIdle.isRecycled()) return;

            float aspect = (float) bmpIdle.getWidth() / Math.max(1f, (float) bmpIdle.getHeight());
            int targetW = Math.max(1, Math.round(baseSize * aspect));
            int targetH = Math.max(1, Math.round(baseSize));
            int maxAllowedW = Math.max(1, Math.min(Math.round(width * 0.92f), Math.round(width * 0.78f * userScale)));

            if (targetW == lastScaledWidth && targetH == lastScaledHeight && isValidBitmap(scaledBmpIdle)) {
                return;
            }

            try {
                scaledBmpIdle = scalePosePreservingAspect(bmpIdle, baseSize, maxAllowedW);
                scaledBmpHappy = (bmpHappy != null && bmpHappy != bmpIdle)
                    ? scalePosePreservingAspect(bmpHappy, baseSize, maxAllowedW)
                    : scaledBmpIdle;
                scaledBmpAngry = (bmpAngry != null && bmpAngry != bmpIdle)
                    ? scalePosePreservingAspect(bmpAngry, baseSize, maxAllowedW)
                    : scaledBmpIdle;
                scaledBmpPanic = (bmpPanic != null && bmpPanic != bmpIdle)
                    ? scalePosePreservingAspect(bmpPanic, baseSize, maxAllowedW)
                    : scaledBmpIdle;
                lastScaledWidth = targetW;
                lastScaledHeight = targetH;
            } catch (Throwable t) {
                scaledBmpIdle = bmpIdle;
                scaledBmpHappy = bmpHappy;
                scaledBmpAngry = bmpAngry;
                scaledBmpPanic = bmpPanic;
            }
        }

        private Bitmap scalePosePreservingAspect(Bitmap src, float baseSize, int maxAllowedW) {
            if (src == null || src.isRecycled()) return null;
            float aspect = (float) src.getWidth() / Math.max(1f, (float) src.getHeight());
            int targetH = Math.max(1, Math.round(baseSize));
            int targetW = Math.max(1, Math.round(targetH * aspect));
            if (targetW > maxAllowedW && maxAllowedW > 0) {
                targetW = maxAllowedW;
                targetH = Math.max(1, Math.round(targetW / Math.max(0.01f, aspect)));
            }
            return scaleBitmapSafe(src, targetW, targetH);
        }

        private Bitmap scaleBitmapSafe(Bitmap src, int dstW, int dstH) {
            if (src == null || src.isRecycled()) return null;
            if (src.getWidth() == dstW && src.getHeight() == dstH) return src;
            return Bitmap.createScaledBitmap(src, dstW, dstH, true);
        }

        private boolean isFocusModeCurrentlyActive() {
            if (focusState == null || !focusState.isFocusModeActive) {
                return false;
            }
            if (focusState.isFocusPaused) {
                return focusState.focusPausedRemainingSec > 0;
            }
            return focusState.focusEndTimeMillis > System.currentTimeMillis();
        }

        private int getFocusRemainingSecondsNow() {
            if (focusState == null || !focusState.isFocusModeActive) {
                return 0;
            }
            if (focusState.isFocusPaused) {
                return Math.max(0, focusState.focusPausedRemainingSec);
            }
            long remMs = focusState.focusEndTimeMillis - System.currentTimeMillis();
            if (remMs <= 0L) {
                return 0;
            }
            return (int) Math.ceil(remMs / 1000.0);
        }

        private void startRenderLoop() {
            if (!visible) return;
            handler.removeCallbacks(drawRunnable);
            lastUpdateUptimeMs = SystemClock.uptimeMillis();
            handler.post(drawRunnable);
        }

        private void stopRenderLoopImmediately() {
            handler.removeCallbacks(drawRunnable);
            handler.removeCallbacksAndMessages(null);
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            this.visible = visible;
            if (visible) {
                reloadAssetsAndFocusIfNeeded(false);
                lastUpdateUptimeMs = SystemClock.uptimeMillis();
                startRenderLoop();
            } else {
                // 嚴格省電：螢幕關閉或進入其他 App 時立即停止所有繪圖迴圈，達成 0% CPU 完全休眠！
                stopRenderLoopImmediately();
            }
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            this.surfaceWidth = Math.max(1, width);
            this.surfaceHeight = Math.max(1, height);
            ensureGradientsAndScaledBitmaps(this.surfaceWidth, this.surfaceHeight);
            if (visible) {
                drawFrame(SystemClock.uptimeMillis());
            }
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            super.onSurfaceDestroyed(holder);
            this.visible = false;
            stopRenderLoopImmediately();
        }

        @Override
        public void onDestroy() {
            this.visible = false;
            stopRenderLoopImmediately();
            unregisterStateBroadcastReceiver();
            super.onDestroy();
        }

        @Override
        public void onTouchEvent(MotionEvent event) {
            if (event == null) {
                super.onTouchEvent(event);
                return;
            }

            int action = event.getActionMasked();
            if (action == MotionEvent.ACTION_DOWN) {
                float tx = event.getX();
                float ty = event.getY();
                float pad = dp(14f);
                hitBoxRect.set(
                    charBounds.left - pad,
                    charBounds.top - pad,
                    charBounds.right + pad,
                    charBounds.bottom + pad
                );
                if (!charBounds.isEmpty() && hitBoxRect.contains(tx, ty)) {
                    touchStartedOnPet = true;
                    touchDownX = tx;
                    touchDownY = ty;
                    touchDownTimeMs = SystemClock.uptimeMillis();
                } else {
                    touchStartedOnPet = false;
                }
            } else if (action == MotionEvent.ACTION_UP && touchStartedOnPet) {
                touchStartedOnPet = false;
                long nowUp = SystemClock.uptimeMillis();
                float dist = (float) Math.hypot(event.getX() - touchDownX, event.getY() - touchDownY);
                // 僅在明確輕點角色碰撞框（未滑動桌面翻頁）時才觸發互動，絕不干擾桌面圖示滑動！
                if (dist <= dp(18f) && (nowUp - touchDownTimeMs) <= 550L) {
                    handleCharacterTapped(nowUp);
                }
            } else if (action == MotionEvent.ACTION_CANCEL) {
                touchStartedOnPet = false;
            }

            super.onTouchEvent(event);
        }

        private void handleCharacterTapped(long nowMs) {
            reloadAssetsAndFocusIfNeeded(false);
            lastUserInteractionMs = nowMs;

            // 1. 若正在番茄鐘專注倒數中：立即切換為 angry 生氣表情 + 💢 抖動 + 彈出當前語系的防分心督促台詞！
            if (isFocusModeCurrentlyActive() && focusState != null && !focusState.isFocusPaused) {
                enterState(PetState.ANGRY, 3000L, nowMs);
                showSpeechBubble(pickRandomLine(focusState.focusScoldLines), 3400L, nowMs);
                spawnBurstParticles(new String[]{"💢", "💢", "📖"}, 3, nowMs, false);
                if (visible) {
                    drawFrame(nowMs);
                }
                return;
            }

            // 2. 記錄 1.5 秒內的點擊次數，檢查是否觸發「連戳 3 次以上」ANGRY / PANIC 彩蛋
            recentTapTimestamps[recentTapWriteIdx % recentTapTimestamps.length] = nowMs;
            recentTapWriteIdx++;
            int tapsInWindow = 0;
            for (long ts : recentTapTimestamps) {
                if (ts > 0L && (nowMs - ts) <= 1500L) {
                    tapsInWindow++;
                }
            }

            if (tapsInWindow >= 3) {
                // 清空計數避免每一下都重設，完整演出 3 秒傲嬌生氣或驚慌頭暈彩蛋
                for (int i = 0; i < recentTapTimestamps.length; i++) {
                    recentTapTimestamps[i] = 0L;
                }
                boolean triggerPanic = random.nextBoolean();
                if (triggerPanic) {
                    enterState(PetState.PANIC, 3000L, nowMs);
                    showSpeechBubble(
                        pickRandomLine(config != null ? config.panicLines : null),
                        3200L,
                        nowMs
                    );
                    spawnOrbitDizzyParticles(nowMs);
                    spawnBurstParticles(new String[]{"💦", "💫", "💦"}, 3, nowMs, false);
                } else {
                    enterState(PetState.ANGRY, 3000L, nowMs);
                    showSpeechBubble(
                        pickRandomLine(config != null ? config.angryLines : null),
                        3200L,
                        nowMs
                    );
                    spawnBurstParticles(new String[]{"💢", "💢"}, 2, nowMs, false);
                }
            } else {
                // 3. 單擊摸頭開心小劇場：切換 happy 表情、原地輕快跳兩下、飄出 💕 / ✨ / 🎵 與問候小氣泡
                enterState(PetState.HAPPY, 2800L, nowMs);
                List<String> pool = (config != null && random.nextFloat() < 0.68f)
                    ? config.happyLines
                    : (config != null ? config.idleLines : null);
                showSpeechBubble(pickRandomLine(pool), 2800L, nowMs);
                spawnBurstParticles(new String[]{"💕", "✨", "🎵"}, 4, nowMs, false);
            }

            if (visible) {
                drawFrame(nowMs);
            }
        }

        private void enterState(PetState nextState, long durationMs, long nowMs) {
            this.petState = nextState;
            this.stateEnteredAtMs = nowMs;
            this.stateDurationMs = durationMs;
            if (nextState == PetState.WALKING) {
                this.walkPhase = 0f;
            }
        }

        private void showSpeechBubble(String text, long durationMs, long nowMs) {
            if (text == null || text.trim().isEmpty()) return;
            this.currentBubbleText = text.trim();
            this.bubbleExpireAtMs = nowMs + durationMs;
        }

        private void spawnBurstParticles(String[] symbols, int count, long nowMs, boolean gentle) {
            if (symbols == null || symbols.length == 0) return;
            float baseX = charBounds.isEmpty() ? surfaceWidth * petXNorm : charBounds.centerX();
            float baseY = charBounds.isEmpty() ? surfaceHeight * 0.54f : charBounds.top + dp(12f);

            for (int i = 0; i < count; i++) {
                if (emojiParticles.size() >= 18) {
                    emojiParticles.remove(0);
                }
                FloatingEmojiParticle p = new FloatingEmojiParticle();
                p.symbol = symbols[random.nextInt(symbols.length)];
                p.startX = baseX + (random.nextFloat() - 0.5f) * dp(gentle ? 44f : 76f);
                p.startY = baseY + (random.nextFloat() - 0.5f) * dp(20f);
                p.vx = (random.nextFloat() - 0.5f) * dp(gentle ? 10f : 22f);
                p.vy = -dp(gentle ? 22f : 38f) - random.nextFloat() * dp(16f);
                p.bornMs = nowMs + i * 75L;
                p.lifeMs = gentle ? 2200L : 1550L;
                p.textSizePx = sp(gentle ? 15f : 17.5f);
                p.orbitSpin = false;
                emojiParticles.add(p);
            }
        }

        private void spawnOrbitDizzyParticles(long nowMs) {
            String[] stars = new String[]{"💫", "💫", "💦"};
            for (int i = 0; i < stars.length; i++) {
                if (emojiParticles.size() >= 18) {
                    emojiParticles.remove(0);
                }
                FloatingEmojiParticle p = new FloatingEmojiParticle();
                p.symbol = stars[i];
                p.bornMs = nowMs;
                p.lifeMs = 2950L;
                p.textSizePx = sp(16.5f);
                p.orbitSpin = true;
                p.orbitPhase = (float) (i * (Math.PI * 2.0 / stars.length));
                emojiParticles.add(p);
            }
        }

        private void updateStateMachineAndPhysics(long nowMs, float dtSec) {
            // 檢查番茄鐘是否在桌布觀看期間剛好倒數結束！
            boolean focusActiveNow = isFocusModeCurrentlyActive();
            if (wasFocusCountdownActive && !focusActiveNow && focusState != null && focusState.isFocusModeActive) {
                wasFocusCountdownActive = false;
                focusState.isFocusModeActive = false;
                enterState(PetState.HAPPY, 3600L, nowMs);
                showSpeechBubble(focusState.focusCompleteLine, 4500L, nowMs);
                spawnBurstParticles(new String[]{"🎉", "✨", "💕"}, 5, nowMs, false);
            } else {
                wasFocusCountdownActive = focusActiveNow;
            }

            if (currentBubbleText != null && nowMs > bubbleExpireAtMs) {
                currentBubbleText = null;
            }

            // 平滑更新角色左右翻轉朝向 (facingScaleX -> +1f or -1f)
            float targetFlip = (facingDir >= 0) ? 1.0f : -1.0f;
            float flipDiff = targetFlip - facingScaleX;
            if (Math.abs(flipDiff) < 0.04f) {
                facingScaleX = targetFlip;
            } else {
                facingScaleX += flipDiff * Math.min(1.0f, dtSec * 13.0f);
            }

            long stateElapsed = nowMs - stateEnteredAtMs;

            switch (petState) {
                case WALKING: {
                    float speedNorm = focusActiveNow ? 0.045f : 0.115f;
                    float diff = targetXNorm - petXNorm;
                    if (Math.abs(diff) <= 0.008f || stateElapsed > 9500L) {
                        petXNorm = targetXNorm;
                        long idleDur = focusActiveNow
                            ? (5500L + random.nextInt(5500))
                            : (3200L + random.nextInt(3800));
                        enterState(PetState.IDLE, idleDur, nowMs);
                    } else {
                        facingDir = (diff >= 0f) ? 1 : -1;
                        float step = Math.signum(diff) * Math.min(Math.abs(diff), speedNorm * dtSec);
                        petXNorm = clamp(petXNorm + step, 0.15f, 0.85f);
                        walkPhase += dtSec * (focusActiveNow ? 6.8f : 10.5f);
                    }
                    break;
                }

                case HAPPY:
                case ANGRY:
                case PANIC: {
                    if (stateElapsed >= stateDurationMs) {
                        enterState(PetState.IDLE, 3600L + random.nextInt(3200), nowMs);
                    }
                    break;
                }

                case IDLE:
                default: {
                    // 偶爾左右張望
                    if (nowMs >= nextLookAroundMs) {
                        nextLookAroundMs = nowMs + 4200L + random.nextInt(4500);
                        if (random.nextFloat() < 0.42f) {
                            facingDir = -facingDir;
                        }
                    }

                    // 專注伴讀期間：頭頂偶爾浮現 📖 / ✏️ / 🔥 伴讀小圖示
                    if (focusActiveNow) {
                        if (nowMs >= nextParticleSpawnMs) {
                            nextParticleSpawnMs = nowMs + 3600L + random.nextInt(2600);
                            spawnBurstParticles(new String[]{"📖", "✏️", "🔥"}, 1, nowMs, true);
                        }
                    } else if ((nowMs - lastUserInteractionMs) > 9500L && nowMs >= nextParticleSpawnMs) {
                        // 平時安靜待機較久時：偶爾打瞌睡冒出 💤 粒子
                        nextParticleSpawnMs = nowMs + 2800L + random.nextInt(1800);
                        spawnBurstParticles(new String[]{"💤"}, 1, nowMs, true);
                    }

                    // 隨機自主觸發 HAPPY 開心小劇場（僅一般模式）
                    if (!focusActiveNow && nowMs >= nextAutonomousHappyCheckMs) {
                        nextAutonomousHappyCheckMs = nowMs + 20000L + random.nextInt(14000);
                        if (random.nextFloat() < 0.55f) {
                            enterState(PetState.HAPPY, 2600L, nowMs);
                            spawnBurstParticles(new String[]{"✨", "🎵", "💕"}, 3, nowMs, true);
                            if (random.nextFloat() < 0.5f && config != null) {
                                showSpeechBubble(pickRandomLine(config.idleLines), 2600L, nowMs);
                            }
                            break;
                        }
                    }

                    // 待機時間結束後：挑選下一個散步目標點（15% ~ 85% 螢幕安全寬度）
                    if (stateElapsed >= stateDurationMs) {
                        if (focusActiveNow && random.nextFloat() < 0.62f) {
                            // 專注模式優先保持安靜陪伴，減少大幅度亂跑
                            enterState(PetState.IDLE, 5500L + random.nextInt(5000), nowMs);
                        } else {
                            float minBound = focusActiveNow ? 0.36f : 0.15f;
                            float maxBound = focusActiveNow ? 0.64f : 0.85f;
                            float candidate = minBound + random.nextFloat() * (maxBound - minBound);
                            if (Math.abs(candidate - petXNorm) < 0.12f) {
                                candidate = (petXNorm < 0.5f)
                                    ? Math.min(maxBound, petXNorm + 0.18f)
                                    : Math.max(minBound, petXNorm - 0.18f);
                            }
                            targetXNorm = clamp(candidate, minBound, maxBound);
                            facingDir = (targetXNorm >= petXNorm) ? 1 : -1;
                            enterState(PetState.WALKING, 8000L, nowMs);
                        }
                    }
                    break;
                }
            }

            // 清理已過期的表情粒子
            Iterator<FloatingEmojiParticle> it = emojiParticles.iterator();
            while (it.hasNext()) {
                FloatingEmojiParticle p = it.next();
                if (nowMs - p.bornMs > p.lifeMs) {
                    it.remove();
                }
            }
        }

        private String pickRandomLine(List<String> lines) {
            if (lines == null || lines.isEmpty()) {
                return "✨";
            }
            return lines.get(random.nextInt(lines.size()));
        }

        private void drawFrame(long nowMs) {
            if (!visible) return;

            reloadAssetsAndFocusIfNeeded(false);

            float dtSec = (lastUpdateUptimeMs > 0L)
                ? Math.min(0.05f, Math.max(0.001f, (nowMs - lastUpdateUptimeMs) / 1000f))
                : 0.033f;
            lastUpdateUptimeMs = nowMs;

            updateStateMachineAndPhysics(nowMs, dtSec);

            SurfaceHolder holder = getSurfaceHolder();
            Canvas canvas = null;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    try {
                        canvas = holder.lockHardwareCanvas();
                    } catch (Throwable ignored) {
                        canvas = holder.lockCanvas();
                    }
                } else {
                    canvas = holder.lockCanvas();
                }
                if (canvas != null) {
                    renderScene(canvas, nowMs);
                }
            } catch (Throwable ignored) {
            } finally {
                if (canvas != null) {
                    try {
                        holder.unlockCanvasAndPost(canvas);
                    } catch (Throwable ignored) {
                    }
                }
            }
        }

        private void renderScene(Canvas canvas, long nowMs) {
            ensureGradientsAndScaledBitmaps(surfaceWidth, surfaceHeight);
            float timeSec = nowMs / 1000f;
            boolean focusActive = isFocusModeCurrentlyActive();
            String focusAmbient = (focusActive && focusState != null && focusState.ambientMode != null)
                ? focusState.ambientMode
                : "none";
            boolean isCampfireTheme = (config != null && "campfire".equalsIgnoreCase(config.wallpaperTheme))
                || "fire".equalsIgnoreCase(focusAmbient);

            // 1. 繪製房間背景漸層（使用快取的 LinearGradient，絕不在每幀 new）
            if ("rain".equalsIgnoreCase(focusAmbient)) {
                bgPaint.setShader(cachedBgGradRain);
            } else if (isCampfireTheme) {
                bgPaint.setShader(cachedBgGradCampfire);
            } else {
                bgPaint.setShader(cachedBgGradDefault);
            }
            canvas.drawRect(0, 0, surfaceWidth, surfaceHeight, bgPaint);
            bgPaint.setShader(null);

            // 2. 繪製閃爍星空粒子
            decorPaint.setStyle(Paint.Style.FILL);
            float starDim = "rain".equalsIgnoreCase(focusAmbient) ? 0.42f : 1.0f;
            for (int i = 0; i < starX.length; i++) {
                float sx = starX[i] * surfaceWidth;
                float sy = starY[i] * surfaceHeight;
                float twinkle = 0.35f + 0.65f * (0.5f + 0.5f * (float) Math.sin(timeSec * 2.2f + starPhase[i]));
                int alpha = Math.min(255, Math.max(18, (int) (twinkle * 210 * starDim)));
                decorPaint.setColor(Color.argb(alpha, 254, 249, 195));
                canvas.drawCircle(sx, sy, starSize[i], decorPaint);
            }

            // 3. 繪製溫暖木質地板舞台（使用快取的 LinearGradient）
            float floorTop = surfaceHeight * 0.72f;
            decorPaint.setShader(isCampfireTheme ? cachedFloorGradCampfire : cachedFloorGradDefault);
            canvas.drawRect(0, floorTop, surfaceWidth, surfaceHeight, decorPaint);
            decorPaint.setShader(null);

            decorPaint.setColor(isCampfireTheme
                ? Color.argb(95, 251, 146, 60)
                : Color.argb(80, 129, 140, 248));
            canvas.drawRect(0, floorTop, surfaceWidth, floorTop + dp(1.5f), decorPaint);

            // 4. 主題環境柔光與營火擺設（使用快取的 RadialGradient）
            if (isCampfireTheme) {
                float fireCx = surfaceWidth * 0.80f;
                float fireCy = surfaceHeight * 0.725f;
                float flickerRadius = surfaceWidth * 0.52f;
                decorPaint.setShader(cachedFireGlow);
                canvas.drawCircle(fireCx, fireCy, flickerRadius, decorPaint);
                decorPaint.setShader(null);
                drawAnimatedCampfire(canvas, fireCx, fireCy, timeSec);
            } else {
                float moonCx = surfaceWidth * 0.5f;
                float moonCy = surfaceHeight * 0.58f;
                float moonR = surfaceWidth * 0.48f;
                decorPaint.setShader(cachedMoonGlow);
                canvas.drawCircle(moonCx, moonCy, moonR, decorPaint);
                decorPaint.setShader(null);
            }

            // 5. 🍅 專注模式氛圍特效（柔和暗角濾鏡 ＋ 微雨細絲 / 溫暖營火微光粒子）
            if (focusActive) {
                drawFocusModeAtmosphere(canvas, focusAmbient, floorTop, timeSec);
            }

            // 6. 繪製角色立繪（自由散步翻轉 + Q 版彈跳步態 + 4 表情動作狀態機）
            drawCharacterWithPhysics(canvas, nowMs, timeSec);

            // 7. 繪製角色頭頂漂浮表情符號粒子（💕 / ✨ / 🎵 / 💤 / 📖 / 💢 / 💫）
            drawFloatingEmojiParticles(canvas, nowMs);

            // 8. 繪製點擊互動圓角對話氣泡（快取 StaticLayout 與 RectF，0 GC 分配）
            float speechTopY = surfaceHeight;
            if (currentBubbleText != null && !currentBubbleText.isEmpty()) {
                speechTopY = drawSpeechBubble(
                    canvas,
                    currentBubbleText,
                    charBounds.centerX(),
                    charBounds.top - dp(12f)
                );
            }

            // 9. 🍅 專注模式半透明倒數計時膠囊（每秒即時更新：🍅 24:48 專注中）
            if (focusActive && focusState != null) {
                drawFocusCountdownCapsule(canvas, speechTopY);
            }
        }

        private void drawFocusModeAtmosphere(
            Canvas canvas,
            String focusAmbient,
            float floorTop,
            float timeSec
        ) {
            // 為確保全機與桌布極致滑順不卡頓：移除全螢幕暗角 Overdraw 與雨滴細絲繪製，
            // 僅保留極輕量營火微光粒子 (fire, 限量 8 顆)
            if ("fire".equalsIgnoreCase(focusAmbient)) {
                weatherPaint.setStyle(Paint.Style.FILL);
                int maxEmbers = Math.min(8, emberX.length);
                for (int i = 0; i < maxEmbers; i++) {
                    float cycle = (emberPhase[i] + timeSec * emberSpeed[i]) % 1.0f;
                    float sway = (float) Math.sin(timeSec * 2.1f + i * 1.3f) * dp(18f);
                    float ex = emberX[i] * surfaceWidth + sway;
                    float ey = (floorTop + dp(10f)) - cycle * (surfaceHeight * 0.56f);
                    float fade = (cycle < 0.2f) ? (cycle / 0.2f) : ((1.0f - cycle) / 0.8f);
                    int alpha = clampInt((int) (fade * 195f), 0, 210);
                    float r = dp(1.8f + (1.0f - cycle) * 2.4f);
                    weatherPaint.setColor(Color.argb(alpha, 253, 186, 116));
                    canvas.drawCircle(ex, ey, r, weatherPaint);
                }
            }
        }

        private void drawCharacterWithPhysics(Canvas canvas, long nowMs, float timeSec) {
            Bitmap activeBmp = getActiveBitmap();
            if (activeBmp == null) return;

            float userScale = (config != null && config.wallpaperScale > 0.4f)
                ? Math.min(2.2f, config.wallpaperScale)
                : 1.0f;
            float baseSize = Math.min(surfaceWidth * 0.62f, surfaceHeight * 0.36f) * userScale;

            float aspect = (float) activeBmp.getWidth() / Math.max(1f, (float) activeBmp.getHeight());
            float maxAllowedW = Math.max(1f, Math.min(surfaceWidth * 0.92f, surfaceWidth * 0.78f * userScale));
            float drawH = baseSize;
            float drawW = drawH * aspect;
            if (drawW > maxAllowedW) {
                drawW = maxAllowedW;
                drawH = Math.max(1f, drawW / Math.max(0.01f, aspect));
            }

            float jumpOffsetY = 0f;
            float tiltDeg = 0f;
            float shakeX = 0f;
            float jellyScaleX = 1.0f;
            float jellyScaleY = 1.0f;

            long stateElapsedMs = Math.max(0L, nowMs - stateEnteredAtMs);
            float stateSec = stateElapsedMs / 1000f;

            switch (petState) {
                case WALKING: {
                    float hopNorm = Math.abs((float) Math.sin(walkPhase));
                    jumpOffsetY = -hopNorm * dp(8.5f);
                    tiltDeg = (float) Math.sin(walkPhase) * 4.0f;
                    jellyScaleX = 1.03f - 0.06f * hopNorm;
                    jellyScaleY = 0.97f + 0.06f * hopNorm;
                    break;
                }

                case HAPPY: {
                    if (stateSec < 0.92f) {
                        float phase = (stateSec / 0.92f) * (float) (Math.PI * 2.0);
                        float hop = Math.abs((float) Math.sin(phase));
                        float damp = 1.0f - (stateSec / 0.92f) * 0.25f;
                        jumpOffsetY = -hop * dp(17f) * damp;
                        jellyScaleX = 1.04f - 0.08f * hop;
                        jellyScaleY = 0.96f + 0.09f * hop;
                    } else {
                        tiltDeg = (float) Math.sin(timeSec * 8.5f) * 3.8f;
                        jellyScaleX = 1.0f + (float) Math.sin(timeSec * 11f) * 0.025f;
                        jellyScaleY = 1.0f - (float) Math.sin(timeSec * 11f) * 0.025f;
                    }
                    break;
                }

                case ANGRY: {
                    shakeX = (float) Math.sin(timeSec * 48f) * dp(3.8f);
                    tiltDeg = (float) Math.sin(timeSec * 24f) * 2.6f;
                    jellyScaleX = 1.03f;
                    jellyScaleY = 0.98f;
                    break;
                }

                case PANIC: {
                    tiltDeg = (float) Math.sin(timeSec * 9.5f) * 8.2f;
                    shakeX = (float) Math.sin(timeSec * 9.5f) * dp(4.5f);
                    jellyScaleX = 0.98f + (float) Math.sin(timeSec * 12f) * 0.02f;
                    jellyScaleY = 1.02f - (float) Math.sin(timeSec * 12f) * 0.02f;
                    break;
                }

                case IDLE:
                default: {
                    float breath = (float) Math.sin(timeSec * 2.4f);
                    jellyScaleY = 1.0f + breath * 0.020f;
                    jellyScaleX = 1.0f - breath * 0.010f;
                    tiltDeg = (float) Math.sin(timeSec * 1.2f) * 1.1f;
                    break;
                }
            }

            float centerX = clamp(petXNorm, 0.15f, 0.85f) * surfaceWidth + shakeX;
            float footGroundY = surfaceHeight * 0.76f;

            // 腳底橢圓陰影（重用 shadowRect，0 GC 分配）
            float heightRatio = clamp(-jumpOffsetY / Math.max(1f, dp(24f)), 0f, 1f);
            float shadowScale = (1.0f - 0.28f * heightRatio) * jellyScaleX;
            int shadowAlpha = clampInt((int) (98f * (1.0f - 0.35f * heightRatio)), 35, 115);
            decorPaint.setStyle(Paint.Style.FILL);
            decorPaint.setColor(Color.argb(shadowAlpha, 6, 8, 18));
            shadowRect.set(
                centerX - drawW * 0.31f * shadowScale,
                footGroundY - dp(10f) * shadowScale,
                centerX + drawW * 0.31f * shadowScale,
                footGroundY + dp(10f) * shadowScale
            );
            canvas.drawOval(shadowRect, decorPaint);

            // 更新點擊碰撞框
            float actualH = drawH * jellyScaleY;
            float actualW = drawW * jellyScaleX;
            charBounds.set(
                centerX - actualW * 0.5f,
                (footGroundY + jumpOffsetY) - actualH,
                centerX + actualW * 0.5f,
                footGroundY + jumpOffsetY
            );

            // 以腳底中央為支點進行水平方向翻轉、步態傾斜與果凍縮放繪製
            float flipX = (Math.abs(facingScaleX) < 0.08f)
                ? (facingDir >= 0 ? 0.08f : -0.08f)
                : facingScaleX;

            canvas.save();
            canvas.translate(centerX, footGroundY + jumpOffsetY);
            canvas.rotate(tiltDeg);
            canvas.scale(jellyScaleX * flipX, jellyScaleY);
            if (activeBmp == scaledBmpIdle || activeBmp == scaledBmpHappy ||
                activeBmp == scaledBmpAngry || activeBmp == scaledBmpPanic) {
                canvas.drawBitmap(activeBmp, -activeBmp.getWidth() * 0.5f, -activeBmp.getHeight(), spritePaint);
            } else {
                spriteDstRect.set(-drawW * 0.5f, -drawH, drawW * 0.5f, 0f);
                canvas.drawBitmap(activeBmp, null, spriteDstRect, spritePaint);
            }
            canvas.restore();
        }

        private void drawFloatingEmojiParticles(Canvas canvas, long nowMs) {
            if (emojiParticles.isEmpty()) return;
            float headCenterX = charBounds.centerX();
            float headTopY = charBounds.top + dp(6f);

            for (int i = 0; i < emojiParticles.size(); i++) {
                FloatingEmojiParticle p = emojiParticles.get(i);
                long ageMs = nowMs - p.bornMs;
                if (ageMs < 0L || ageMs > p.lifeMs) continue;

                float progress = (float) ageMs / (float) Math.max(1L, p.lifeMs);
                int alpha;
                if (progress < 0.15f) {
                    alpha = (int) ((progress / 0.15f) * 255f);
                } else if (progress > 0.72f) {
                    alpha = (int) (((1.0f - progress) / 0.28f) * 255f);
                } else {
                    alpha = 255;
                }
                alpha = clampInt(alpha, 0, 255);

                emojiPaint.setTextSize(p.textSizePx);
                emojiPaint.setAlpha(alpha);

                if (p.orbitSpin) {
                    float angle = p.orbitPhase + (ageMs / 1000f) * 5.2f;
                    float rx = headCenterX + (float) Math.cos(angle) * dp(32f);
                    float ry = headTopY - dp(10f) + (float) Math.sin(angle) * dp(9f);
                    canvas.drawText(p.symbol, rx, ry, emojiPaint);
                } else {
                    float ageSec = ageMs / 1000f;
                    float waveX = (float) Math.sin(ageSec * 4.5f + i) * dp(6f);
                    float px = p.startX + p.vx * ageSec + waveX;
                    float py = p.startY + p.vy * ageSec;
                    canvas.drawText(p.symbol, px, py, emojiPaint);
                }
            }
            emojiPaint.setAlpha(255);
        }

        private void drawFocusCountdownCapsule(Canvas canvas, float speechTopY) {
            int remSec = getFocusRemainingSecondsNow();
            int mins = remSec / 60;
            int secs = remSec % 60;
            String timeFormatted = String.format(Locale.US, "%02d:%02d", mins, secs);
            boolean paused = focusState.isFocusPaused;
            String statusLabel = paused ? focusState.focusPausedLabel : focusState.focusLabel;
            String prefixIcon = paused ? "⏸ " : "🍅 ";
            String capsuleText = prefixIcon + timeFormatted + " " + statusLabel;

            float textW = capsuleTextPaint.measureText(capsuleText);
            float padH = dp(16f);
            float capsuleW = textW + padH * 2f;
            float capsuleH = dp(34f);

            float cx = surfaceWidth * 0.5f;
            float preferredTop = surfaceHeight * 0.155f;
            if (speechTopY < preferredTop + capsuleH + dp(12f)) {
                preferredTop = Math.max(dp(44f), speechTopY - capsuleH - dp(12f));
            }

            capsulePillRect.set(
                cx - capsuleW * 0.5f,
                preferredTop,
                cx + capsuleW * 0.5f,
                preferredTop + capsuleH
            );

            canvas.drawRoundRect(capsulePillRect, capsuleH * 0.5f, capsuleH * 0.5f, capsuleBgPaint);
            canvas.drawRoundRect(capsulePillRect, capsuleH * 0.5f, capsuleH * 0.5f, capsuleBorderPaint);

            Paint.FontMetrics fm = capsuleTextPaint.getFontMetrics();
            float baselineY = capsulePillRect.centerY() - (fm.ascent + fm.descent) * 0.5f;
            canvas.drawText(capsuleText, capsulePillRect.left + padH, baselineY, capsuleTextPaint);
        }

        /**
         * 繪製立體交叉木柴、石頭圍圈、三層搖曳火焰與上升火星（全域重用 RectF 與 Path，0 GC 分配）
         */
        private void drawAnimatedCampfire(Canvas canvas, float cx, float cy, float timeSec) {
            float scale = (Math.min(surfaceWidth, surfaceHeight) / 1080f) * 0.85f;

            decorPaint.setStyle(Paint.Style.FILL);
            decorPaint.setColor(Color.parseColor("#475569"));
            float[] stoneOffsetsX = new float[]{-88f, -52f, -15f, 24f, 60f, 92f};
            float[] stoneOffsetsY = new float[]{16f, 26f, 30f, 29f, 24f, 14f};
            for (int i = 0; i < stoneOffsetsX.length; i++) {
                stoneRect.set(
                    cx + (stoneOffsetsX[i] - 24f) * scale,
                    cy + (stoneOffsetsY[i] - 14f) * scale,
                    cx + (stoneOffsetsX[i] + 24f) * scale,
                    cy + (stoneOffsetsY[i] + 14f) * scale
                );
                canvas.drawOval(stoneRect, decorPaint);
            }

            decorPaint.setColor(Color.parseColor("#5D4037"));
            canvas.save();
            canvas.rotate(-22f, cx, cy);
            campfireLogRect.set(cx - 85f * scale, cy - 14f * scale, cx + 85f * scale, cy + 14f * scale);
            canvas.drawRoundRect(campfireLogRect, 12f * scale, 12f * scale, decorPaint);
            canvas.restore();

            decorPaint.setColor(Color.parseColor("#4E342E"));
            canvas.save();
            canvas.rotate(22f, cx, cy);
            campfireLogRect.set(cx - 85f * scale, cy - 14f * scale, cx + 85f * scale, cy + 14f * scale);
            canvas.drawRoundRect(campfireLogRect, 12f * scale, 12f * scale, decorPaint);
            canvas.restore();

            float sway1 = (float) Math.sin(timeSec * 6.5f) * 14f * scale;
            float sway2 = (float) Math.cos(timeSec * 8.2f) * 10f * scale;
            float heightPulse = 1.0f + 0.08f * (float) Math.sin(timeSec * 9.0f);

            flamePathOuter.reset();
            flamePathOuter.moveTo(cx - 62f * scale, cy + 4f * scale);
            flamePathOuter.quadTo(cx - 75f * scale, cy - 75f * scale, cx + sway1, cy - 148f * scale * heightPulse);
            flamePathOuter.quadTo(cx + 75f * scale, cy - 75f * scale, cx + 62f * scale, cy + 4f * scale);
            flamePathOuter.close();
            decorPaint.setColor(Color.parseColor("#FF5722"));
            canvas.drawPath(flamePathOuter, decorPaint);

            flamePathMid.reset();
            flamePathMid.moveTo(cx - 44f * scale, cy + 6f * scale);
            flamePathMid.quadTo(cx - 52f * scale, cy - 55f * scale, cx + sway2, cy - 112f * scale * heightPulse);
            flamePathMid.quadTo(cx + 52f * scale, cy - 55f * scale, cx + 44f * scale, cy + 6f * scale);
            flamePathMid.close();
            decorPaint.setColor(Color.parseColor("#FF9800"));
            canvas.drawPath(flamePathMid, decorPaint);

            flamePathCore.reset();
            flamePathCore.moveTo(cx - 24f * scale, cy + 8f * scale);
            flamePathCore.quadTo(cx - 28f * scale, cy - 32f * scale, cx - sway1 * 0.4f, cy - 68f * scale * heightPulse);
            flamePathCore.quadTo(cx + 28f * scale, cy - 32f * scale, cx + 24f * scale, cy + 8f * scale);
            flamePathCore.close();
            decorPaint.setColor(Color.parseColor("#FFEE58"));
            canvas.drawPath(flamePathCore, decorPaint);

            for (int i = 0; i < 6; i++) {
                float cycle = (timeSec * 0.85f + i * 0.17f) % 1.0f;
                float sparkX = cx + ((float) Math.sin(timeSec * 3.5f + i * 1.9f) * 42f * scale);
                float sparkY = (cy - 30f * scale) - cycle * 165f * scale;
                int sparkAlpha = (int) ((1.0f - cycle) * 235);
                decorPaint.setColor(Color.argb(sparkAlpha, 254, 240, 138));
                canvas.drawCircle(sparkX, sparkY, (6.0f - cycle * 4.0f) * scale, decorPaint);
            }
        }

        /**
         * 在角色頭頂繪製精緻圓角對話框（快取 StaticLayout 與 RectF，0 GC 分配）
         */
        private float drawSpeechBubble(Canvas canvas, String text, float anchorX, float bottomY) {
            int maxTextWidth = (int) Math.min(surfaceWidth * 0.78f, dp(265f));

            if (cachedBubbleLayout == null ||
                !text.equals(cachedBubbleLayoutText) ||
                cachedBubbleLayoutWidth != maxTextWidth) {
                cachedBubbleLayoutText = text;
                cachedBubbleLayoutWidth = maxTextWidth;
                cachedBubbleLayout = new StaticLayout(
                    text, textPaint, maxTextWidth,
                    Layout.Alignment.ALIGN_CENTER, 1.18f, 0f, false
                );
            }

            StaticLayout layout = cachedBubbleLayout;
            float padH = dp(14f);
            float padV = dp(10f);
            float bubbleW = Math.min(maxTextWidth + padH * 2f, surfaceWidth * 0.88f);
            float bubbleH = layout.getHeight() + padV * 2f;

            float margin = dp(12f);
            float left = clamp(anchorX - bubbleW * 0.5f, margin, surfaceWidth - bubbleW - margin);
            float top = Math.max(dp(82f), bottomY - bubbleH);
            bubblePillRect.set(left, top, left + bubbleW, top + bubbleH);

            if (petState == PetState.ANGRY) {
                bubblePaint.setColor(Color.argb(236, 38, 12, 22));
                bubbleBorderPaint.setColor(Color.argb(215, 251, 113, 133));
            } else {
                bubblePaint.setColor(Color.argb(232, 17, 24, 39));
                bubbleBorderPaint.setColor(Color.argb(195, 251, 191, 36));
            }

            float radius = dp(14f);
            canvas.drawRoundRect(bubblePillRect, radius, radius, bubblePaint);
            canvas.drawRoundRect(bubblePillRect, radius, radius, bubbleBorderPaint);

            canvas.save();
            canvas.translate(bubblePillRect.centerX() - maxTextWidth * 0.5f, top + padV);
            layout.draw(canvas);
            canvas.restore();
            return top;
        }

        private Bitmap getActiveBitmap() {
            if (scaledBmpIdle != null && !scaledBmpIdle.isRecycled()) {
                switch (petState) {
                    case WALKING:
                    case HAPPY:
                        return (scaledBmpHappy != null && !scaledBmpHappy.isRecycled()) ? scaledBmpHappy : scaledBmpIdle;
                    case ANGRY:
                        return (scaledBmpAngry != null && !scaledBmpAngry.isRecycled()) ? scaledBmpAngry : scaledBmpIdle;
                    case PANIC:
                        return (scaledBmpPanic != null && !scaledBmpPanic.isRecycled()) ? scaledBmpPanic : scaledBmpIdle;
                    case IDLE:
                    default:
                        return scaledBmpIdle;
                }
            }

            if (!isValidBitmap(bmpIdle)) {
                try {
                    bmpIdle = DesktopPetStorage.loadPoseBitmap(getApplicationContext(), "idle");
                } catch (Throwable ignored) {
                }
            }
            switch (petState) {
                case WALKING:
                case HAPPY:
                    return isValidBitmap(bmpHappy) ? bmpHappy : bmpIdle;
                case ANGRY:
                    return isValidBitmap(bmpAngry) ? bmpAngry : bmpIdle;
                case PANIC:
                    return isValidBitmap(bmpPanic) ? bmpPanic : bmpIdle;
                case IDLE:
                default:
                    return bmpIdle;
            }
        }

        private float dp(float value) {
            return value * density;
        }

        private float sp(float value) {
            return TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_SP,
                value,
                getResources().getDisplayMetrics()
            );
        }

        private float clamp(float val, float min, float max) {
            return Math.max(min, Math.min(max, val));
        }

        private int clampInt(int val, int min, int max) {
            return Math.max(min, Math.min(max, val));
        }
    }
}
