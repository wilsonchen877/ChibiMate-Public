package com.wilson.chibimate;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

/**
 * 橋接 React WebView 與 Android 原生動態桌布（ChibiWallpaperService）
 * 及跨 App 懸浮視窗桌寵（FloatingPetService）的插件介面（window.DesktopPetNative）。
 */
public class DesktopPetPlugin {
    private final Activity activity;

    public DesktopPetPlugin(Activity activity) {
        this.activity = activity;
    }

    /**
     * 同步當前角色的 4 張去背姿勢 PNG Base64 與台詞設定至原生私有目錄
     */
    @JavascriptInterface
    public boolean syncCharacterAssets(
        String configJson,
        String idleBase64,
        String happyBase64,
        String angryBase64,
        String panicBase64
    ) {
        try {
            if (idleBase64 != null && !idleBase64.isEmpty()) {
                DesktopPetStorage.savePoseBase64(activity, "idle", idleBase64);
            }
            if (happyBase64 != null && !happyBase64.isEmpty()) {
                DesktopPetStorage.savePoseBase64(activity, "happy", happyBase64);
            } else {
                // 原圖直出或單圖角色無差分圖：清除舊角色的殘留差分檔，讓原生服務 100% 安全回退使用 idle.png
                DesktopPetStorage.deletePoseFile(activity, "happy");
            }
            if (angryBase64 != null && !angryBase64.isEmpty()) {
                DesktopPetStorage.savePoseBase64(activity, "angry", angryBase64);
            } else {
                DesktopPetStorage.deletePoseFile(activity, "angry");
            }
            if (panicBase64 != null && !panicBase64.isEmpty()) {
                DesktopPetStorage.savePoseBase64(activity, "panic", panicBase64);
            } else {
                DesktopPetStorage.deletePoseFile(activity, "panic");
            }
            if (configJson != null && !configJson.isEmpty()) {
                DesktopPetStorage.saveConfigJson(activity, configJson);
            }

            // 立即發送 Broadcast，讓動態桌布與跨 App 懸浮寵 0 延遲重載 4 張表情圖與台詞
            DesktopPetStorage.broadcastChibiStateChanged(activity);

            // 若跨 App 懸浮桌寵正在執行中，即時刷新其角色圖片與縮放設定
            if (FloatingPetService.isServiceRunning()) {
                activity.runOnUiThread(() -> {
                    Intent updateIntent = new Intent(activity, FloatingPetService.class);
                    updateIntent.setAction(FloatingPetService.ACTION_START_OR_UPDATE);
                    startPetServiceCompat(updateIntent);
                });
            }
            return true;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 快速更新桌布氛圍主題、桌布角色縮放與懸浮寵縮放比例
     */
    @JavascriptInterface
    public boolean updateDesktopSettings(String wallpaperTheme, float wallpaperScale, float overlayScale) {
        try {
            DesktopPetStorage.updateQuickSettings(activity, wallpaperTheme, wallpaperScale, overlayScale);
            DesktopPetStorage.broadcastChibiStateChanged(activity);
            if (FloatingPetService.isServiceRunning()) {
                activity.runOnUiThread(() -> {
                    Intent updateIntent = new Intent(activity, FloatingPetService.class);
                    updateIntent.setAction(FloatingPetService.ACTION_START_OR_UPDATE);
                    startPetServiceCompat(updateIntent);
                });
            }
            return true;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 🍅 番茄鐘專注模式即時橋接（寫入 SharedPreferences 並發送 ACTION_CHIBI_STATE_CHANGED 廣播，讓動態桌布與懸浮寵 0 延遲同步）
     */
    @JavascriptInterface
    public boolean syncFocusModeState(String focusJson) {
        try {
            if (focusJson != null && !focusJson.isEmpty()) {
                DesktopPetStorage.saveFocusStateJson(activity, focusJson);
                DesktopPetStorage.broadcastChibiStateChanged(activity);
                if (activity instanceof MainActivity) {
                    ((MainActivity) activity).refreshFocusKeepScreenOnFromPrefs();
                }
                if (FloatingPetService.isServiceRunning()) {
                    activity.runOnUiThread(() -> {
                        Intent updateIntent = new Intent(activity, FloatingPetService.class);
                        updateIntent.setAction(FloatingPetService.ACTION_START_OR_UPDATE);
                        startPetServiceCompat(updateIntent);
                    });
                }
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 🍅 提前向使用者申請 Android 13+ 系統通知權限（確保退出時頂端防分心提醒與完成通知能正常彈出）
     */
    @JavascriptInterface
    public boolean ensureNotificationPermission() {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).requestNotificationPermissionSafely();
                return true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                    activity.runOnUiThread(() -> {
                        try {
                            ActivityCompat.requestPermissions(
                                activity,
                                new String[]{Manifest.permission.POST_NOTIFICATIONS},
                                4289
                            );
                        } catch (Throwable ignored) {
                        }
                    });
                }
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    /**
     * 🍅 讀取並消費背景分心觸發的暫停剩餘秒數（若無則回傳 -1）
     */
    @JavascriptInterface
    public int consumePendingDistractionPauseSec() {
        try {
            if (activity instanceof MainActivity) {
                return ((MainActivity) activity).consumePendingDistractionPauseSec();
            }
        } catch (Throwable ignored) {
        }
        return -1;
    }

    /**
     * 🍅 預約番茄鐘鎖屏／背景完成通知與震動（使用 AlarmManager.setWindow，無需特殊精確鬧鐘危險權限）
     */
    @JavascriptInterface
    public boolean scheduleFocusNotification(long endTimeMillis, String title, String body) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).requestNotificationPermissionSafely();
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                    activity.runOnUiThread(() -> {
                        try {
                            ActivityCompat.requestPermissions(
                                activity,
                                new String[]{Manifest.permission.POST_NOTIFICATIONS},
                                4289
                            );
                        } catch (Throwable ignored) {
                        }
                    });
                }
            }

            AlarmManager am = (AlarmManager) activity.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return false;

            Intent alarmIntent = new Intent(activity, FocusAlarmReceiver.class);
            alarmIntent.putExtra(FocusAlarmReceiver.EXTRA_TITLE, title);
            alarmIntent.putExtra(FocusAlarmReceiver.EXTRA_BODY, body);

            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(
                activity,
                FocusAlarmReceiver.NOTIFICATION_ID,
                alarmIntent,
                flags
            );

            am.cancel(pi);
            long now = System.currentTimeMillis();
            long triggerAt = Math.max(now + 500L, endTimeMillis);
            // P1-25 FIX: Use setAndAllowWhileIdle on API 23+ so Pomodoro completion alarms fire reliably in Doze mode without special SCHEDULE_EXACT_ALARM permission
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                am.setWindow(AlarmManager.RTC_WAKEUP, triggerAt, 2000L, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
            return true;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 🍅 取消已預約的番茄鐘完成通知（暫停、放棄或已在前景結算時呼叫；不清除防分心暫停提醒）
     */
    @JavascriptInterface
    public boolean cancelFocusNotification() {
        try {
            FocusAlarmReceiver.cancelScheduledCompletionAlarm(activity);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 🍅 觸發番茄鐘完成的原生手機震動回饋
     */
    @JavascriptInterface
    public boolean vibrateFocusComplete() {
        try {
            FocusAlarmReceiver.vibrateDevice(activity);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 喚起 Android 系統動態桌布預覽與套用選擇器（免費功能）
     */
    @JavascriptInterface
    public boolean applyLiveWallpaper() {
        try {
            activity.runOnUiThread(() -> {
                if (activity instanceof MainActivity) {
                    ((MainActivity) activity).markInternalSystemFlowLaunched();
                }
                try {
                    Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
                    intent.putExtra(
                        WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                        new ComponentName(activity, ChibiWallpaperService.class)
                    );
                    activity.startActivity(intent);
                } catch (Throwable fallbackErr) {
                    try {
                        Intent chooser = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
                        activity.startActivity(chooser);
                    } catch (Throwable err2) {
                        String msg = DesktopPetStorage.isChineseDeviceLocale()
                            ? "此裝置不支援系統動態桌布選擇器"
                            : "Live Wallpaper picker is not supported on this device";
                        Toast.makeText(activity, msg, Toast.LENGTH_SHORT).show();
                    }
                }
            });
            return true;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 檢查是否已取得「顯示在其他應用程式上層 (SYSTEM_ALERT_WINDOW)」權限
     */
    @JavascriptInterface
    public boolean canDrawOverlays() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(activity);
        }
        return true;
    }

    /**
     * 引導使用者前往系統「顯示在其他應用程式上層」權限設定頁
     */
    @JavascriptInterface
    public void requestOverlayPermission() {
        activity.runOnUiThread(() -> {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).markInternalSystemFlowLaunched();
            }
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    Intent intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + activity.getPackageName())
                    );
                    activity.startActivity(intent);
                    String msg = DesktopPetStorage.isChineseDeviceLocale()
                        ? "請開啟「允許顯示在其他應用程式上層」權限🐾"
                        : "Please enable \"Display over other apps\" permission 🐾";
                    Toast.makeText(activity, msg, Toast.LENGTH_LONG).show();
                }
            } catch (Throwable t) {
                t.printStackTrace();
            }
        });
    }

    /**
     * 啟動 👑 VIP 跨 App 桌面懸浮寵服務
     * 回傳狀態字串："STARTED" | "NEEDS_PERMISSION" | "ERROR"
     */
    @JavascriptInterface
    public String startFloatingPet() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(activity)) {
                // 先回傳 NEEDS_PERMISSION 讓前端彈出多語系友善圖文引導視窗，待使用者點擊「前往開啟權限」再跳轉系統設定頁
                return "NEEDS_PERMISSION";
            }
            activity.runOnUiThread(() -> {
                // 玩家目前人在 App 內開啟開關，先標記為前景（暫時隱藏懸浮窗避免重疊，退回桌面即自動現身）
                FloatingPetService.notifyAppForegroundState(activity, true);
                Intent serviceIntent = new Intent(activity, FloatingPetService.class);
                serviceIntent.setAction(FloatingPetService.ACTION_START_OR_UPDATE);
                startPetServiceCompat(serviceIntent);
            });
            return "STARTED";
        } catch (Throwable t) {
            t.printStackTrace();
            return "ERROR";
        }
    }

    /**
     * 停止跨 App 桌面懸浮寵服務
     */
    @JavascriptInterface
    public boolean stopFloatingPet() {
        try {
            activity.runOnUiThread(() -> {
                Intent stopIntent = new Intent(activity, FloatingPetService.class);
                stopIntent.setAction(FloatingPetService.ACTION_STOP);
                activity.stopService(stopIntent);
            });
            return true;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 查詢跨 App 桌面懸浮寵是否正在運行
     */
    @JavascriptInterface
    public boolean isFloatingPetRunning() {
        return FloatingPetService.isServiceRunning();
    }

    /**
     * 啟動 Android 原生 Google 帳號選擇器（底部滑出系統原生面板，取得 idToken 供 Supabase signInWithIdToken 使用）
     */
    @JavascriptInterface
    public boolean signInWithGoogle(String serverClientId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).launchNativeGoogleSignIn(serverClientId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 登出 Android 原生 Google 帳號快取（讓下次點擊登入時可重新選擇不同 Google 帳號）
     */
    @JavascriptInterface
    public boolean signOutGoogle(String serverClientId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).signOutNativeGoogle(serverClientId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 打開 Android 系統 Chrome Custom Tabs 進行 Google OAuth 授權（100% 保底自動切換機制）
     */
    @JavascriptInterface
    public boolean openCustomTab(String url) {
        try {
            if (activity instanceof MainActivity && url != null && !url.trim().isEmpty()) {
                ((MainActivity) activity).openChromeCustomTab(url);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 通道 A：預載與啟動 Android 原生 Google AdMob 全螢幕激勵廣告 (RewardedAd — 5224354917)
     * 結果透過 window.dispatchEvent(new CustomEvent('chibimate-admob-reward', { detail })) 回傳
     */
    @JavascriptInterface
    public boolean setAdMobSsvUserId(String userId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setAdMobSsvUserId(userId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean prepareRewardVideoAd(String adUnitId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).prepareNativeRewardedAd(adUnitId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean showRewardedAd(String adUnitId, String placementTag) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).showNativeRewardedAd(adUnitId, placementTag, "");
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean showRewardedAdWithNonce(String adUnitId, String placementTag, String clientNonce) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).showNativeRewardedAd(adUnitId, placementTag, clientNonce);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean cancelPendingAdShow(String channel) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).cancelPendingAdShow(channel);
                return true;
            }
            return false;
        } catch (Throwable t) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean setVipExpiryMillis(long expiryMillis) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).setVipExpiryMillis(expiryMillis);
                return true;
            }
            DesktopPetStorage.saveVipExpiryMillis(activity, expiryMillis);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 通道 B：預載與啟動 Android 原生 Google AdMob 5 秒可略過插頁廣告 (InterstitialAd — 1033173712)
     * 結果透過獨立事件 window.dispatchEvent(new CustomEvent('chibimate-admob-interstitial', { detail })) 回傳
     */
    @JavascriptInterface
    public boolean prepareInterstitial(String adUnitId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).prepareNativeInterstitialAd(adUnitId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean showInterstitial(String adUnitId, String placementTag) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).showNativeInterstitialAd(adUnitId, placementTag);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 通道 D：預載與啟動 Android 原生 Google AdMob 插頁式獎勵廣告 (RewardedInterstitialAd — 5354046379)
     * 專供「角色新語言翻譯」使用，透過獨立事件 window.dispatchEvent(new CustomEvent('chibimate-admob-rewarded-interstitial', { detail })) 回傳
     */
    @JavascriptInterface
    public boolean prepareRewardedInterstitialAd(String adUnitId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).prepareNativeRewardedInterstitialAd(adUnitId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean showRewardedInterstitialAd(String adUnitId, String placementTag) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).showNativeRewardedInterstitialAd(adUnitId, placementTag);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 通道 C：主頁頂部自選自適應橫幅廣告 (BannerAd — TOP_CENTER / ADAPTIVE_BANNER)
     * 僅在主頁 24h 應援加成生效中顯示；進入全螢幕面板時暫時隱藏 (hideBannerAd)，回到主頁恢復顯示 (resumeBannerAd)
     */
    @JavascriptInterface
    public boolean showBannerAd(String adUnitId, String position, String size) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).showNativeBannerAd(adUnitId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean hideBannerAd() {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).hideNativeBannerAd();
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean resumeBannerAd(String adUnitId) {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).resumeNativeBannerAd(adUnitId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean removeBannerAd() {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).removeNativeBannerAd();
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 啟動 Android 原生 Google Play Billing (BillingClient 8.0.0) 購買單次消耗品或月卡訂閱
     * 結果透過 window.dispatchEvent(new CustomEvent('chibimate-billing-result', { detail })) 回傳
     */
    @JavascriptInterface
    public boolean purchaseProduct(String productId, String productType) {
        try {
            if (activity instanceof MainActivity && productId != null && !productId.trim().isEmpty()) {
                ((MainActivity) activity).launchNativeBillingPurchase(productId.trim(), productType, null);
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean purchaseProductForAccount(String productId, String productType, String obfuscatedAccountId) {
        try {
            if (activity instanceof MainActivity && productId != null && !productId.trim().isEmpty()) {
                ((MainActivity) activity).launchNativeBillingPurchase(
                    productId.trim(),
                    productType,
                    obfuscatedAccountId
                );
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    @JavascriptInterface
    public boolean finishVerifiedPurchase(String productType, String purchaseToken) {
        try {
            if (activity instanceof MainActivity && purchaseToken != null && !purchaseToken.trim().isEmpty()) {
                ((MainActivity) activity).finishVerifiedNativePurchase(productType, purchaseToken.trim());
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 查詢並恢復 Google Play 帳號下有效中的訂閱 (mochi_vip_monthly) 與未消耗完的單次購買商品
     * 結果透過 window.dispatchEvent(new CustomEvent('chibimate-billing-restore', { detail })) 回傳
     */
    @JavascriptInterface
    public boolean restorePurchases() {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).restoreNativePurchases();
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * P3-5 FIX: Query localized Google Play Billing product prices (emits `chibimate-billing-prices`).
     */
    @JavascriptInterface
    public boolean queryProductPrices() {
        try {
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).queryNativeProductPrices();
                return true;
            }
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    /**
     * 取得目前 Android App 的安裝來源、簽章 Debug 狀態、版本號與 BillingClient 連線狀態 JSON
     * 供前端在購買失敗時顯示明確診斷訊息
     */
    @JavascriptInterface
    public String getBillingDiagnosticsJson() {
        try {
            if (activity instanceof MainActivity) {
                return ((MainActivity) activity).getBillingDiagnosticsJson();
            }
            return "{}";
        } catch (Throwable t) {
            return "{\"error\":\"" + String.valueOf(t.getMessage()).replace("\"", "'") + "\"}";
        }
    }

    /**
     * 🛡️ 檢查真實系統網路連線狀態（防飛航模式或斷網繞過廣告漏洞）
     */
    @JavascriptInterface
    public boolean isNetworkConnected() {
        try {
            ConnectivityManager cm =
                (ConnectivityManager) activity.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network activeNet = cm.getActiveNetwork();
                if (activeNet == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(activeNet);
                if (caps == null) return false;
                return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                        || caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                        || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                        || caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN));
            } else {
                @SuppressWarnings("deprecation")
                NetworkInfo info = cm.getActiveNetworkInfo();
                return info != null && info.isConnected();
            }
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 🛡️ 取得 Android 核心開機單調遞增毫秒數 (`SystemClock.elapsedRealtime()`)
     * 使用者手動調整手機系統日期時間完全不會改變此計時器，用於防快轉時間秒關 24h 橫幅！
     */
    @JavascriptInterface
    public long getElapsedRealtimeMillis() {
        return SystemClock.elapsedRealtime();
    }

    /**
     * 🛡️ 取得目前已校準之伺服器權威 UTC 時間戳
     */
    @JavascriptInterface
    public long getCachedServerTimeMillis() {
        try {
            if (activity instanceof MainActivity) {
                return ((MainActivity) activity).getCalibratedServerTimeMillis();
            }
        } catch (Throwable ignored) {
        }
        return 0L;
    }

    /**
     * 🛡️ 發起背景執行緒連線校準權威伺服器時間並驗證外網暢通（結果透過 `chibimate-server-time` 事件回傳）
     */
    @JavascriptInterface
    public boolean requestServerTimeSync(String callbackId) {
        try {
            if (!isNetworkConnected()) {
                return false;
            }
            if (activity instanceof MainActivity) {
                ((MainActivity) activity).syncAuthoritativeServerTimeAsync(callbackId);
                return true;
            }
            return false;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 顯示 Android 系統原生輕量 Toast 提示（例如：「再按一次返回鍵即可離開 ChibiMate 🐾」）
     */
    @JavascriptInterface
    public void showToast(String message) {
        if (message == null || message.trim().isEmpty()) return;
        activity.runOnUiThread(() -> {
            try {
                Toast.makeText(activity, message, Toast.LENGTH_SHORT).show();
            } catch (Throwable ignored) {
            }
        });
    }

    /**
     * 一鍵退回手機桌面查看跨 App 懸浮桌寵（呼叫 moveTaskToBack(true) 並立即顯示懸浮窗）
     */
    @JavascriptInterface
    public boolean minimizeToHomeScreen() {
        try {
            activity.runOnUiThread(() -> {
                try {
                    FloatingPetService.notifyAppForegroundState(activity, false);
                    activity.moveTaskToBack(true);
                } catch (Throwable ignored) {
                }
            });
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * 當使用者在主畫面 2 秒內連續按第 2 次返回鍵時，將 App 平滑退回手機桌面（moveTaskToBack(true)）
     */
    @JavascriptInterface
    public void exitApp() {
        activity.runOnUiThread(() -> {
            try {
                FloatingPetService.notifyAppForegroundState(activity, false);
                if (!activity.moveTaskToBack(true)) {
                    activity.finish();
                }
            } catch (Throwable t) {
                try {
                    activity.finish();
                } catch (Throwable ignored) {
                }
            }
        });
    }

    private void startPetServiceCompat(Intent serviceIntent) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                activity.startForegroundService(serviceIntent);
            } else {
                activity.startService(serviceIntent);
            }
        } catch (Throwable t) {
            try {
                activity.startService(serviceIntent);
            } catch (Throwable ignored) {
            }
        }
    }
}
