package com.wilson.chibimate;

import android.animation.ValueAnimator;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import java.util.List;
import java.util.Random;

/**
 * 👑 Mochi VIP 專屬：跨 App 桌面懸浮隨行服務（FloatingPetService）
 * 支援：
 * 1. WindowManager + TYPE_APPLICATION_OVERLAY + FLAG_NOT_FOCUSABLE + PixelFormat.TRANSLUCENT
 * 2. 全螢幕自由拖曳（拖曳時自動切換為 panic 騰空驚慌表情，放開後自動吸附邊緣並切回 idle）
 * 3. 跨 App 點擊互動（切換 happy 表情並彈出 2 秒頭頂小對話框，100% 靜音無語音）
 * 4. 長按或雙擊喚出迷你控制列（支援「回主程式」與「收起桌寵」）
 */
public class FloatingPetService extends Service {
    public static final String ACTION_START_OR_UPDATE = "com.wilson.chibimate.ACTION_START_OR_UPDATE";
    public static final String ACTION_STOP = "com.wilson.chibimate.ACTION_STOP";
    public static final String ACTION_APP_FOREGROUND = "com.wilson.chibimate.ACTION_APP_FOREGROUND";
    public static final String ACTION_APP_BACKGROUND = "com.wilson.chibimate.ACTION_APP_BACKGROUND";
    private static final String CHANNEL_ID = "chibimate_floating_pet_channel";
    private static final int NOTIFICATION_ID = 2026;

    private static volatile boolean isRunning = false;
    private static volatile boolean isAppInForeground = true;
    private static volatile FloatingPetService activeInstance = null;

    private WindowManager windowManager;
    private WindowManager.LayoutParams windowParams;
    private LinearLayout rootContainer;
    private View floatingView;
    private TextView speechBubbleView;
    private ImageView petImageView;
    private LinearLayout actionMenuLayout;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Random random = new Random();
    private ValueAnimator snapAnimator = null;

    private DesktopPetStorage.PetConfig config;
    private DesktopPetStorage.FocusState focusState;
    private Bitmap bmpIdle;
    private Bitmap bmpHappy;
    private Bitmap bmpAngry;
    private Bitmap bmpPanic;
    private String currentPose = "idle";
    private final long[] recentTapTimestamps = new long[4];
    private int recentTapIdx = 0;

    private final BroadcastReceiver stateChangedReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            loadPetAssets();
            applyCurrentConfigToView();
        }
    };

    private final Runnable resetIdleRunnable = new Runnable() {
        @Override
        public void run() {
            setPose("idle");
            if (speechBubbleView != null) {
                speechBubbleView.setVisibility(View.GONE);
            }
        }
    };

    private final Runnable hideMenuRunnable = new Runnable() {
        @Override
        public void run() {
            if (actionMenuLayout != null) {
                actionMenuLayout.setVisibility(View.GONE);
            }
        }
    };

    // 柔和呼吸動畫計時器（僅在懸浮窗可見時執行，背景休眠省電）
    private final Runnable breathingRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || petImageView == null || floatingView == null || floatingView.getVisibility() != View.VISIBLE) {
                return;
            }
            if ("idle".equals(currentPose)) {
                float t = SystemClock.uptimeMillis() / 1000f;
                float bob = (float) Math.sin(t * 2.6f) * 4.5f;
                petImageView.setTranslationY(bob);
            } else {
                petImageView.setTranslationY(0f);
            }
            handler.postDelayed(this, 50L);
        }
    };

    public static boolean isServiceRunning() {
        return isRunning;
    }

    /**
     * App 前景／背景智慧互斥顯示機制：
     * - 當玩家進入或停留在 ChibiMate App 內部時 (inForeground = true)：自動將系統懸浮窗設為 View.GONE，並停止呼吸計時器
     * - 當玩家離開 ChibiMate App 退回桌面或切換至其他 App 時 (inForeground = false)：自動將系統懸浮窗恢復為 View.VISIBLE，並恢復呼吸計時器
     */
    public static void notifyAppForegroundState(Context context, boolean inForeground) {
        isAppInForeground = inForeground;
        FloatingPetService instance = activeInstance;
        if (instance != null) {
            instance.handler.post(() -> instance.applyForegroundVisibilityState(inForeground));
        } else if (isRunning && context != null) {
            try {
                Intent intent = new Intent(context, FloatingPetService.class);
                intent.setAction(inForeground ? ACTION_APP_FOREGROUND : ACTION_APP_BACKGROUND);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ContextCompat.startForegroundService(context, intent);
                } else {
                    context.startService(intent);
                }
            } catch (Throwable ignored) {
            }
        }
    }

    private void applyForegroundVisibilityState(boolean inForeground) {
        if (floatingView == null) return;
        if (inForeground) {
            handler.removeCallbacks(breathingRunnable);
            if (actionMenuLayout != null) {
                actionMenuLayout.setVisibility(View.GONE);
            }
            if (speechBubbleView != null) {
                speechBubbleView.setVisibility(View.GONE);
            }
            floatingView.setVisibility(View.GONE);
        } else {
            boolean wasHidden = floatingView.getVisibility() != View.VISIBLE;
            floatingView.setVisibility(View.VISIBLE);
            focusState = DesktopPetStorage.loadFocusState(getApplicationContext());
            handler.removeCallbacks(breathingRunnable);
            handler.post(breathingRunnable);
            if (wasHidden && focusState != null && focusState.isFocusModeActive && focusState.isFocusPaused) {
                setPose("angry");
                String pauseMsg = (config != null && config.focusPausedBubble != null && !config.focusPausedBubble.isEmpty())
                    ? config.focusPausedBubble
                    : (DesktopPetStorage.isChineseDeviceLocale()
                        ? "💢 倒數已暫停！不要分心玩手機喔！"
                        : "💢 Timer paused! Stay focused and avoid distractions!");
                showBubbleLine(pauseMsg, 3500L);
            } else {
                setPose("idle");
                if (wasHidden && config != null) {
                    String greetMsg = (config.greetingBubble != null && !config.greetingBubble.isEmpty())
                        ? config.greetingBubble
                        : (DesktopPetStorage.isChineseDeviceLocale()
                            ? "🐾 " + config.characterName + "來陪" + config.userTitle + "囉！"
                            : "🐾 " + config.characterName + " is here with you!");
                    showBubbleLine(greetMsg, 2400L);
                }
            }
        }
    }

    private void launchMainApp() {
        if (actionMenuLayout != null) {
            actionMenuLayout.setVisibility(View.GONE);
        }
        try {
            Intent launchIntent = new Intent(FloatingPetService.this, MainActivity.class);
            launchIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
            );
            startActivity(launchIntent);
        } catch (Throwable t) {
            t.printStackTrace();
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
        // P1-25 FIX: Load localized config & pet assets BEFORE building foreground notification
        loadPetAssets();
        startForegroundServiceNotification();
        try {
            IntentFilter filter = new IntentFilter(DesktopPetStorage.ACTION_CHIBI_STATE_CHANGED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(stateChangedReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(stateChangedReceiver, filter);
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_APP_FOREGROUND.equals(action)) {
                isAppInForeground = true;
                applyForegroundVisibilityState(true);
                return START_STICKY;
            }
            if (ACTION_APP_BACKGROUND.equals(action)) {
                isAppInForeground = false;
                applyForegroundVisibilityState(false);
                return START_STICKY;
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        // P1-10 FIX: Automatically stop VIP floating pet service if server-synced VIP has expired
        if (DesktopPetStorage.isVipExplicitlyExpired(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        loadPetAssets();
        if (rootContainer == null) {
            createFloatingOverlayView();
        } else {
            applyCurrentConfigToView();
        }
        applyForegroundVisibilityState(isAppInForeground);
        isRunning = true;
        handler.removeCallbacks(breathingRunnable);
        handler.post(breathingRunnable);
        return START_STICKY;
    }

    private boolean isValidBitmap(Bitmap b) {
        return b != null && !b.isRecycled() && b.getWidth() > 0 && b.getHeight() > 0;
    }

    private void loadPetAssets() {
        try {
            Context appCtx = getApplicationContext();
            config = DesktopPetStorage.loadConfig(appCtx);
            focusState = DesktopPetStorage.loadFocusState(appCtx);
            bmpIdle = DesktopPetStorage.loadPoseBitmap(appCtx, "idle");
            bmpHappy = DesktopPetStorage.loadPoseBitmap(appCtx, "happy");
            bmpAngry = DesktopPetStorage.loadPoseBitmap(appCtx, "angry");
            bmpPanic = DesktopPetStorage.loadPoseBitmap(appCtx, "panic");
            if (!isValidBitmap(bmpHappy)) bmpHappy = bmpIdle;
            if (!isValidBitmap(bmpAngry)) bmpAngry = bmpIdle;
            if (!isValidBitmap(bmpPanic)) bmpPanic = bmpIdle;
        } catch (OutOfMemoryError oom) {
            System.gc();
        } catch (Throwable ignored) {
        }
    }

    private void createFloatingOverlayView() {
        windowManager = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        if (windowManager == null) return;

        DisplayMetrics dm = getResources().getDisplayMetrics();
        int screenW = dm.widthPixels;
        int screenH = dm.heightPixels;

        rootContainer = new LinearLayout(this);
        floatingView = rootContainer;
        rootContainer.setOrientation(LinearLayout.VERTICAL);
        rootContainer.setGravity(Gravity.CENTER_HORIZONTAL);
        rootContainer.setClipChildren(false);
        rootContainer.setClipToPadding(false);

        // 1. 頭頂迷你對話框（預設隱藏，點擊或拖曳時顯示 2 秒）
        speechBubbleView = new TextView(this);
        speechBubbleView.setTextColor(Color.parseColor("#FFFBEB"));
        speechBubbleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
        speechBubbleView.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        speechBubbleView.setMaxWidth(dpToPx(175));
        speechBubbleView.setGravity(Gravity.CENTER);
        speechBubbleView.setPadding(dpToPx(10), dpToPx(6), dpToPx(10), dpToPx(6));

        GradientDrawable bubbleBg = new GradientDrawable();
        bubbleBg.setColor(Color.argb(232, 15, 23, 42));
        bubbleBg.setCornerRadius(dpToPx(14));
        bubbleBg.setStroke(dpToPx(1), Color.argb(195, 251, 191, 36));
        speechBubbleView.setBackground(bubbleBg);
        speechBubbleView.setVisibility(View.GONE);

        LinearLayout.LayoutParams bubbleLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        bubbleLp.bottomMargin = dpToPx(4);
        rootContainer.addView(speechBubbleView, bubbleLp);

        // 2. 角色 Q 版立繪 ImageView
        petImageView = new ImageView(this);
        petImageView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        int petPx = getScaledPetSizePx();
        LinearLayout.LayoutParams petLp = new LinearLayout.LayoutParams(petPx, petPx);
        rootContainer.addView(petImageView, petLp);

        // 3. 長按或雙擊喚出的迷你控制膠囊（回主程式 / 收起桌寵）
        actionMenuLayout = new LinearLayout(this);
        actionMenuLayout.setOrientation(LinearLayout.HORIZONTAL);
        actionMenuLayout.setGravity(Gravity.CENTER);
        actionMenuLayout.setPadding(dpToPx(6), dpToPx(4), dpToPx(6), dpToPx(4));

        GradientDrawable menuBg = new GradientDrawable();
        menuBg.setColor(Color.argb(235, 17, 24, 39));
        menuBg.setCornerRadius(dpToPx(16));
        menuBg.setStroke(dpToPx(1), Color.argb(150, 148, 163, 184));
        actionMenuLayout.setBackground(menuBg);
        actionMenuLayout.setVisibility(View.GONE);

        boolean isZh = DesktopPetStorage.isChineseDeviceLocale();
        String openAppLabel = (config != null && config.backToAppLabel != null && !config.backToAppLabel.isEmpty())
            ? config.backToAppLabel
            : (isZh ? "🏠 回主程式" : "🏠 Open App");
        TextView openAppBtn = createMiniButton(openAppLabel, Color.parseColor("#93C5FD"));
        openAppBtn.setOnClickListener(v -> launchMainApp());

        View divider = new View(this);
        LinearLayout.LayoutParams divLp = new LinearLayout.LayoutParams(dpToPx(1), dpToPx(14));
        divLp.setMargins(dpToPx(6), 0, dpToPx(6), 0);
        divider.setBackgroundColor(Color.argb(80, 255, 255, 255));

        String hidePetLabel = (config != null && config.hidePetLabel != null && !config.hidePetLabel.isEmpty())
            ? config.hidePetLabel
            : (isZh ? "✖ 收起" : "✖ Hide");
        TextView closePetBtn = createMiniButton(hidePetLabel, Color.parseColor("#FCA5A5"));
        closePetBtn.setOnClickListener(v -> stopSelf());

        actionMenuLayout.addView(openAppBtn);
        actionMenuLayout.addView(divider, divLp);
        actionMenuLayout.addView(closePetBtn);

        LinearLayout.LayoutParams menuLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        menuLp.topMargin = dpToPx(4);
        rootContainer.addView(actionMenuLayout, menuLp);

        setPose("idle");
        setupTouchAndDragListener();

        int overlayType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        windowParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        windowParams.gravity = Gravity.TOP | Gravity.START;
        windowParams.x = Math.max(dpToPx(12), screenW - petPx - dpToPx(20));
        windowParams.y = (int) (screenH * 0.52f);

        try {
            if (isAppInForeground) {
                floatingView.setVisibility(View.GONE);
            } else {
                floatingView.setVisibility(View.VISIBLE);
            }
            windowManager.addView(rootContainer, windowParams);
            if (!isAppInForeground && config != null) {
                String greetMsg = (config.greetingBubble != null && !config.greetingBubble.isEmpty())
                    ? config.greetingBubble
                    : (DesktopPetStorage.isChineseDeviceLocale()
                        ? "🐾 " + config.characterName + "來陪" + config.userTitle + "囉！"
                        : "🐾 " + config.characterName + " is here with you!");
                showBubbleLine(greetMsg, 2400L);
            }
        } catch (Throwable t) {
            t.printStackTrace();
        }
    }

    private TextView createMiniButton(String label, int textColor) {
        TextView tv = new TextView(this);
        tv.setText(label);
        tv.setTextColor(textColor);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f);
        tv.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        tv.setPadding(dpToPx(6), dpToPx(3), dpToPx(6), dpToPx(3));
        return tv;
    }

    private void applyCurrentConfigToView() {
        if (petImageView == null || rootContainer == null || windowManager == null) return;
        int petPx = getScaledPetSizePx();
        LinearLayout.LayoutParams petLp = (LinearLayout.LayoutParams) petImageView.getLayoutParams();
        if (petLp != null) {
            petLp.width = petPx;
            petLp.height = petPx;
            petImageView.setLayoutParams(petLp);
        }
        setPose(currentPose);
        try {
            windowManager.updateViewLayout(rootContainer, windowParams);
        } catch (Throwable ignored) {
        }
    }

    private int getScaledPetSizePx() {
        float scale = (config != null && config.overlayScale >= 0.5f && config.overlayScale <= 2.2f)
            ? config.overlayScale
            : 0.9f;
        return dpToPx(Math.round(118f * scale));
    }

    private void setupTouchAndDragListener() {
        final int touchSlop = dpToPx(8);
        petImageView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX;
            private int initialY;
            private float initialTouchX;
            private float initialTouchY;
            private boolean isDragging = false;
            private long downTime = 0L;
            private long lastTapUpTime = 0L;
            private long lastLayoutUpdateMs = 0L;

            private final Runnable longPressRunnable = new Runnable() {
                @Override
                public void run() {
                    if (!isDragging && actionMenuLayout != null) {
                        toggleActionMenu();
                    }
                }
            };

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (windowParams == null || windowManager == null) return false;

                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        if (snapAnimator != null) {
                            snapAnimator.cancel();
                            snapAnimator = null;
                        }
                        initialX = windowParams.x;
                        initialY = windowParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        isDragging = false;
                        downTime = SystemClock.uptimeMillis();
                        lastLayoutUpdateMs = downTime;
                        handler.postDelayed(longPressRunnable, 550L);
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - initialTouchX;
                        float dy = event.getRawY() - initialTouchY;
                        if (!isDragging && (Math.abs(dx) > touchSlop || Math.abs(dy) > touchSlop)) {
                            isDragging = true;
                            handler.removeCallbacks(longPressRunnable);
                            handler.removeCallbacks(resetIdleRunnable);
                            // 拖曳騰空時自動切換為 panic 表情
                            setPose("panic");
                            showBubbleLine(
                                pickRandomLine(config != null ? config.panicLines : null),
                                3000L
                            );
                        }
                        if (isDragging) {
                            long nowMove = SystemClock.uptimeMillis();
                            // 拖曳節流：限制更新頻率不超過 28 FPS (~35ms 一次)，避免塞爆 SurfaceFlinger
                            if (nowMove - lastLayoutUpdateMs >= 35L) {
                                lastLayoutUpdateMs = nowMove;
                                windowParams.x = initialX + Math.round(dx);
                                windowParams.y = initialY + Math.round(dy);
                                try {
                                    windowManager.updateViewLayout(rootContainer, windowParams);
                                } catch (Throwable ignored) {
                                }
                            }
                        }
                        return true;

                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        handler.removeCallbacks(longPressRunnable);
                        long now = SystemClock.uptimeMillis();
                        if (isDragging) {
                            snapToNearestHorizontalEdge();
                            setPose("idle");
                            handler.removeCallbacks(resetIdleRunnable);
                            handler.postDelayed(resetIdleRunnable, 900L);
                        } else if (now - downTime < 520L) {
                            if (now - lastTapUpTime < 380L) {
                                // 雙擊桌面上的小懸浮寵：隨時喚醒回到 ChibiMate App 主畫面！
                                lastTapUpTime = 0L;
                                handler.removeCallbacks(resetIdleRunnable);
                                launchMainApp();
                            } else {
                                // 單擊摸頭互動：切換為 happy 表情並彈出 2 秒頭頂小對話框
                                onPetTapped();
                                lastTapUpTime = now;
                            }
                        }
                        return true;
                }
                return false;
            }
        });
    }

    private void onPetTapped() {
        // P1-25 FIX: Never synchronously decode 4x PNG bitmaps from disk on UI thread per tap;
        // bitmaps & config stay cached in memory and refresh via stateChangedReceiver broadcast!
        if (config == null || !isValidBitmap(bmpIdle)) {
            loadPetAssets();
        } else {
            focusState = DesktopPetStorage.loadFocusState(getApplicationContext());
        }
        long nowWall = System.currentTimeMillis();
        boolean isFocusingNow = focusState != null
            && focusState.isFocusModeActive
            && !focusState.isFocusPaused
            && focusState.focusEndTimeMillis > nowWall;

        if (isFocusingNow) {
            setPose("angry");
            String scold = pickRandomLine(focusState.focusScoldLines);
            showBubbleLine(scold, 3000L);
            return;
        }

        long nowUp = SystemClock.uptimeMillis();
        recentTapTimestamps[recentTapIdx % recentTapTimestamps.length] = nowUp;
        recentTapIdx++;
        int tapsIn1500ms = 0;
        for (long ts : recentTapTimestamps) {
            if (ts > 0L && nowUp - ts <= 1500L) {
                tapsIn1500ms++;
            }
        }
        if (tapsIn1500ms >= 3) {
            boolean choosePanic = random.nextBoolean();
            setPose(choosePanic ? "panic" : "angry");
            String line = pickRandomLine(
                config != null
                    ? (choosePanic ? config.panicLines : config.angryLines)
                    : null
            );
            showBubbleLine(line, 3000L);
            return;
        }

        setPose("happy");
        String line = pickRandomLine(config != null ? config.happyLines : null);
        showBubbleLine(line, 2400L);
    }

    private void toggleActionMenu() {
        if (actionMenuLayout == null) return;
        if (actionMenuLayout.getVisibility() == View.VISIBLE) {
            actionMenuLayout.setVisibility(View.GONE);
            handler.removeCallbacks(hideMenuRunnable);
        } else {
            actionMenuLayout.setVisibility(View.VISIBLE);
            handler.removeCallbacks(hideMenuRunnable);
            handler.postDelayed(hideMenuRunnable, 5000L);
        }
    }

    private void showBubbleLine(String text, long durationMs) {
        if (speechBubbleView == null || text == null || text.isEmpty()) return;
        speechBubbleView.setText(text);
        speechBubbleView.setVisibility(View.VISIBLE);
        handler.removeCallbacks(resetIdleRunnable);
        handler.postDelayed(resetIdleRunnable, durationMs);
    }

    private void setPose(String pose) {
        this.currentPose = pose;
        if (petImageView == null) return;
        if (!isValidBitmap(bmpIdle)) {
            bmpIdle = DesktopPetStorage.loadPoseBitmap(getApplicationContext(), "idle");
        }
        Bitmap target = bmpIdle;
        if ("happy".equals(pose) && isValidBitmap(bmpHappy)) {
            target = bmpHappy;
        } else if ("angry".equals(pose) && isValidBitmap(bmpAngry)) {
            target = bmpAngry;
        } else if ("panic".equals(pose) && isValidBitmap(bmpPanic)) {
            target = bmpPanic;
        }
        if (isValidBitmap(target)) {
            petImageView.setImageBitmap(target);
        }
    }

    private void snapToNearestHorizontalEdge() {
        if (windowManager == null || windowParams == null || rootContainer == null) return;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int screenW = dm.widthPixels;
        int screenH = dm.heightPixels;
        int viewW = rootContainer.getWidth() > 0 ? rootContainer.getWidth() : getScaledPetSizePx();
        int viewH = rootContainer.getHeight() > 0 ? rootContainer.getHeight() : getScaledPetSizePx();

        int margin = dpToPx(8);
        int minY = dpToPx(36);
        int maxY = Math.max(minY, screenH - viewH - dpToPx(48));
        windowParams.y = Math.max(minY, Math.min(maxY, windowParams.y));

        int startX = windowParams.x;
        int targetX = (startX + viewW / 2 < screenW / 2)
            ? margin
            : Math.max(margin, screenW - viewW - margin);

        if (snapAnimator != null) {
            snapAnimator.cancel();
            snapAnimator = null;
        }
        ValueAnimator animator = ValueAnimator.ofInt(startX, targetX);
        snapAnimator = animator;
        animator.setDuration(220L);
        animator.setInterpolator(new DecelerateInterpolator());
        final long[] lastAnimUpdateMs = new long[]{0L};
        animator.addUpdateListener(animation -> {
            if (windowParams == null || windowManager == null || rootContainer == null) return;
            long nowAnim = SystemClock.uptimeMillis();
            if (nowAnim - lastAnimUpdateMs[0] >= 35L) {
                lastAnimUpdateMs[0] = nowAnim;
                windowParams.x = (int) animation.getAnimatedValue();
                try {
                    windowManager.updateViewLayout(rootContainer, windowParams);
                } catch (Throwable ignored) {
                }
            }
        });
        animator.addListener(new android.animation.AnimatorListenerAdapter() {
            @Override
            public void onAnimationEnd(android.animation.Animator animation) {
                if (snapAnimator == animator) {
                    snapAnimator = null;
                }
                if (windowParams == null || windowManager == null || rootContainer == null) return;
                windowParams.x = targetX;
                try {
                    windowManager.updateViewLayout(rootContainer, windowParams);
                } catch (Throwable ignored) {
                }
            }

            @Override
            public void onAnimationCancel(android.animation.Animator animation) {
                if (snapAnimator == animator) {
                    snapAnimator = null;
                }
            }
        });
        animator.start();
    }

    private String pickRandomLine(List<String> lines) {
        if (lines == null || lines.isEmpty()) {
            if (config != null && config.fallbackBubble != null && !config.fallbackBubble.isEmpty()) {
                return config.fallbackBubble;
            }
            return DesktopPetStorage.isChineseDeviceLocale()
                ? "嘿嘿～一直陪著你喔！✨"
                : "Hehe~ Always right here with you! ✨";
        }
        return lines.get(random.nextInt(lines.size()));
    }

    private void startForegroundServiceNotification() {
        boolean isZh = DesktopPetStorage.isChineseDeviceLocale();
        String channelName = (config != null && config.fgNotifChannelName != null && !config.fgNotifChannelName.isEmpty())
            ? config.fgNotifChannelName
            : (isZh ? "ChibiMate 跨 App 桌面懸浮寵" : "ChibiMate Floating Desktop Pet");
        String notifTitle = (config != null && config.fgNotifTitle != null && !config.fgNotifTitle.isEmpty())
            ? config.fgNotifTitle
            : (isZh ? "ChibiMate 跨 App 懸浮桌寵隨行中" : "ChibiMate Floating Pet Active");
        String notifBody = (config != null && config.fgNotifBody != null && !config.fgNotifBody.isEmpty())
            ? config.fgNotifBody
            : (isZh ? "點擊返回主程式，或點擊右側按鈕收起" : "Tap to open app, or tap Hide to dismiss");
        String stopAction = (config != null && config.fgNotifStopAction != null && !config.fgNotifStopAction.isEmpty())
            ? config.fgNotifStopAction
            : (isZh ? "❌ 關閉隨行與伴讀" : "❌ Hide Pet");

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                channelName,
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription(notifBody);
            channel.setShowBadge(false);
            nm.createNotificationChannel(channel);
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        int pendingFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent contentPendingIntent = PendingIntent.getActivity(this, 0, openIntent, pendingFlags);

        Intent stopIntent = new Intent(this, FloatingPetService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPendingIntent = PendingIntent.getService(this, 1, stopIntent, pendingFlags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        builder.setSmallIcon(R.drawable.ic_stat_chibimate)
            .setContentTitle(notifTitle)
            .setContentText(notifBody)
            .setContentIntent(contentPendingIntent)
            .setOngoing(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, stopAction, stopPendingIntent);

        Notification notification = builder.build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private int dpToPx(int dp) {
        return Math.round(
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                dp,
                getResources().getDisplayMetrics()
            )
        );
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        // 當使用者將 App 從「最近任務」滑掉時，立刻停止 Service 釋放所有資源，絕不留殭屍程序
        stopSelf();
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        if (activeInstance == this) {
            activeInstance = null;
        }
        try {
            unregisterReceiver(stateChangedReceiver);
        } catch (Throwable ignored) {
        }
        handler.removeCallbacksAndMessages(null);
        if (snapAnimator != null) {
            try {
                snapAnimator.cancel();
            } catch (Throwable ignored) {
            }
            snapAnimator = null;
        }
        if (petImageView != null) {
            try {
                petImageView.setImageDrawable(null);
            } catch (Throwable ignored) {
            }
        }
        bmpIdle = null;
        bmpHappy = null;
        bmpAngry = null;
        bmpPanic = null;
        if (windowManager != null && rootContainer != null) {
            try {
                windowManager.removeViewImmediate(rootContainer);
            } catch (Throwable ignored) {
                try {
                    windowManager.removeView(rootContainer);
                } catch (Throwable ignored2) {
                }
            }
            rootContainer = null;
            floatingView = null;
        }
        super.onDestroy();
    }
}
