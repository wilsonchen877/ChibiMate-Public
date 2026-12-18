package com.wilson.chibimate;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.InstallSourceInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.annotation.NonNull;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.android.billingclient.api.AccountIdentifiers;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.android.billingclient.api.UnfetchedProduct;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewarded.ServerSideVerificationOptions;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public class MainActivity extends ComponentActivity {
    private FrameLayout rootLayout;
    private WebView webView;
    private ValueCallback<Uri[]> uploadMessage;
    private String pendingDeepLinkUrl = null;
    private volatile boolean isWebViewPageLoaded = false;
    private static final int FILECHOOSER_RESULTCODE = 100;
    private static final int RC_GOOGLE_SIGN_IN = 9001;
    private static final String VIRTUAL_HOST = "appassets.androidplatform.net";
    public static final String DEFAULT_WEB_CLIENT_ID = "";
    public static final String OFFICIAL_REWARDED_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/5224354917";
    public static final String DEFAULT_TEST_REWARDED_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/5224354917";
    public static final String OFFICIAL_INTERSTITIAL_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/1033173712";
    public static final String DEFAULT_TEST_INTERSTITIAL_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/1033173712";
    public static final String OFFICIAL_BANNER_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/6300978111";
    public static final String DEFAULT_TEST_BANNER_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/6300978111";
    public static final String OFFICIAL_REWARDED_INTERSTITIAL_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/5354046379";
    public static final String DEFAULT_TEST_REWARDED_INTERSTITIAL_AD_UNIT_ID =
        "ca-app-pub-3940256099942544/5354046379";

    // 通道 A：Google AdMob 激勵廣告快取（AI 魔法召喚集能量專用，與其他通道 100% 隔離）
    private RewardedAd preloadedRewardedAd = null;
    private String preloadedRewardedUnitId = null;
    private boolean isPreloadingRewardedAd = false;
    private String pendingRewardedShowTag = null;
    private String pendingRewardedClientNonce = "";
    private volatile String currentSsvUserId = "";

    // 通道 B：Google AdMob 5 秒插頁廣告快取（商城領魚 + 原圖直出專用，與其他通道 100% 隔離）
    private InterstitialAd preloadedInterstitialAd = null;
    private String preloadedInterstitialUnitId = null;
    private boolean isPreloadingInterstitialAd = false;
    private String pendingInterstitialShowTag = null;

    // 通道 C：Google AdMob 主頁頂部自適應橫幅廣告 (TOP_CENTER / ADAPTIVE_BANNER)
    private AdView topBannerAdView = null;
    private String activeBannerUnitId = null;
    private boolean isTopBannerVisible = false;
    private int currentBannerHeightDp = 50;
    private int latestSafeTopInsetPx = 0;

    // 通道 D：Google AdMob 插頁式獎勵廣告快取（角色新語言翻譯專用 5354046379 — 0% SSV 混合風險）
    private RewardedInterstitialAd preloadedRewardedInterstitialAd = null;
    private String preloadedRewardedInterstitialUnitId = null;
    private boolean isPreloadingRewardedInterstitialAd = false;
    private String pendingRewardedInterstitialShowTag = null;

    private boolean isAdMobFullScreenShowing = false;

    // 🍅 番茄鐘防分心偵測、螢幕常亮與解鎖監聽狀態
    private volatile boolean isActivityInForeground = false;
    private volatile boolean isRequestingSystemPermission = false;
    private volatile long internalSystemFlowUntilElapsedMs = 0L;
    private volatile int pendingDistractionPausedSec = -1;
    private BroadcastReceiver userPresentReceiver = null;

    // Google Play Billing 原生內購與訂閱客戶端
    private interface BillingConnectFailureCallback {
        void onFailure(int responseCode, String debugMessage);
    }

    private BillingClient billingClient = null;
    private final Object billingLock = new Object();
    private boolean isBillingConnecting = false;
    private final List<Runnable> pendingBillingConnectedCallbacks = new ArrayList<>();
    private final List<BillingConnectFailureCallback> pendingBillingFailureCallbacks = new ArrayList<>();
    private volatile int lastBillingSetupResponseCode = Integer.MIN_VALUE;
    private volatile String lastBillingSetupDebugMessage = "";
    private String activeBillingProductId = "summon_ticket_1";
    private String activeBillingProductType = "inapp";
    private String activeBillingObfuscatedAccountId = null;
    private final Handler billingRetryHandler = new Handler(Looper.getMainLooper());
    private static final String BILLING_PREF_NAME = "chibimate_billing_tokens_v1";

    // 🛡️ 權威伺服器時間校準錨點（HttpURLConnection.getDate() + SystemClock.elapsedRealtime()）
    private volatile long calibratedServerEpochMs = 0L;
    private volatile long calibratedAtElapsedMs = 0L;

    private final PurchasesUpdatedListener purchasesUpdatedListener = (billingResult, purchases) -> {
        int code = billingResult.getResponseCode();
        String codeName = billingResponseCodeToName(code);
        String dbg = billingResult.getDebugMessage();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            // P1-12 FIX: Prioritize the purchase matching activeBillingProductId first, and stagger additional purchases
            // in multi-item batches so JS active listener never drops a 2nd purchase!
            List<Purchase> ordered = new ArrayList<>();
            List<Purchase> extras = new ArrayList<>();
            for (Purchase p : purchases) {
                if (p == null) continue;
                if (activeBillingProductId != null
                    && !activeBillingProductId.isEmpty()
                    && p.getProducts() != null
                    && p.getProducts().contains(activeBillingProductId)) {
                    ordered.add(p);
                } else {
                    extras.add(p);
                }
            }
            ordered.addAll(extras);
            for (int i = 0; i < ordered.size(); i++) {
                final Purchase item = ordered.get(i);
                if (i == 0) {
                    handleVerifiedPurchase(item);
                } else {
                    final long delayMs = 650L * i;
                    billingRetryHandler.postDelayed(() -> handleVerifiedPurchase(item), delayMs);
                }
            }
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            // 🛡️ 防卡單保護：若上次購買後尚未完成 consumeAsync / acknowledgePurchase，立即自動查詢補完成並消耗解鎖！
            recoverAlreadyOwnedPurchase(activeBillingProductId, activeBillingProductType);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            dispatchBillingResultToJs(
                activeBillingProductId,
                activeBillingProductType,
                "cancelled",
                null,
                "已取消 Google Play 結帳 (USER_CANCELED / 1)",
                "purchase_updated",
                code,
                codeName,
                null,
                null,
                dbg
            );
        } else {
            String msg = "Google Play 結帳失敗 (" + codeName + " / " + code + ")"
                + (dbg != null && !dbg.isEmpty() ? ": " + dbg : "");
            dispatchBillingResultToJs(
                activeBillingProductId,
                activeBillingProductType,
                "product_unavailable",
                null,
                msg,
                "purchase_updated",
                code,
                codeName,
                null,
                null,
                dbg
            );
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.dark(Color.TRANSPARENT),
                SystemBarStyle.dark(Color.TRANSPARENT)
            );
        } catch (Throwable ignored) {
        }

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#090D16"));
        rootLayout.setFitsSystemWindows(false);
        rootLayout.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#090D16"));
        webView.setFitsSystemWindows(false);
        FrameLayout.LayoutParams webParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        );
        rootLayout.addView(webView, webParams);
        setContentView(rootLayout);

        // Android 15+ 無邊框（Edge-to-Edge）標準 WindowInsets 處理：
        // 1. 動態取得前鏡頭挖孔安全高度供頂部橫幅廣告避讓
        // 2. 軟鍵盤（IME）彈出時自動補償底部內距，收起時恢復全螢幕
        ViewCompat.setOnApplyWindowInsetsListener(rootLayout, (view, windowInsets) -> {
            try {
                Insets cutoutInsets = windowInsets.getInsetsIgnoringVisibility(
                    WindowInsetsCompat.Type.displayCutout()
                );
                int newSafeTopPx = Math.max(0, cutoutInsets.top);
                if (newSafeTopPx != latestSafeTopInsetPx) {
                    latestSafeTopInsetPx = newSafeTopPx;
                    if (topBannerAdView != null && isTopBannerVisible) {
                        FrameLayout.LayoutParams lp =
                            (FrameLayout.LayoutParams) topBannerAdView.getLayoutParams();
                        if (lp != null && lp.topMargin != latestSafeTopInsetPx) {
                            lp.topMargin = latestSafeTopInsetPx;
                            topBannerAdView.setLayoutParams(lp);
                        }
                        dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                    }
                }

                Insets imeInsets = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int imeBottom = Math.max(0, imeInsets.bottom);
                if (view.getPaddingBottom() != imeBottom) {
                    view.setPadding(0, 0, 0, imeBottom);
                }
            } catch (Throwable ignored) {
            }

            return windowInsets;
        });
        ViewCompat.requestApplyInsets(rootLayout);
        rootLayout.post(this::hideSystemBars);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            webView.setForceDarkAllowed(false);
        }

        // 註冊原生動態桌布、跨 App 桌面懸浮寵、AdMob 與 Google Play Billing 橋接插件 (window.DesktopPetNative)
        webView.addJavascriptInterface(new DesktopPetPlugin(this), "DesktopPetNative");

        // 初始化 Google AdMob SDK 並預載第 1 支激勵廣告
        initAdMobSdk();

        // 初始化 Google Play BillingClient 並於連線成功時自動檢查有效訂閱/未消耗訂單
        initBillingClient();

        // 啟動時靜默校準權威伺服器時間（供防快轉時間作弊機制使用）
        syncAuthoritativeServerTimeAsync(null);

        // 監聽裝置解鎖（若玩家在背景直奔其他 App 分心，立即於頂端提醒不要分心玩手機）
        userPresentReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || !Intent.ACTION_USER_PRESENT.equals(intent.getAction())) {
                    return;
                }
                new Handler(Looper.getMainLooper()).postDelayed(() -> {
                    if (!isActivityInForeground && !isAdMobFullScreenShowing) {
                        handleFocusDistractionExitIfNeeded();
                    }
                }, 650L);
            }
        };
        try {
            IntentFilter userPresentFilter = new IntentFilter(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(userPresentReceiver, userPresentFilter, Context.RECEIVER_EXPORTED);
            } else {
                registerReceiver(userPresentReceiver, userPresentFilter);
            }
        } catch (Throwable ignored) {
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null) {
                    Uri uri = request.getUrl();
                    String scheme = uri.getScheme();
                    if ("chibimate".equalsIgnoreCase(scheme)) {
                        dispatchDeepLinkToWebView(uri.toString());
                        return true;
                    }
                }
                return super.shouldOverrideUrlLoading(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                isWebViewPageLoaded = true;
                if (pendingDeepLinkUrl != null) {
                    String toDispatch = pendingDeepLinkUrl;
                    pendingDeepLinkUrl = null;
                    dispatchDeepLinkToWebView(toDispatch);
                }
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null) {
                    Uri uri = request.getUrl();
                    if (VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                        String path = uri.getPath();
                        if (path == null || path.isEmpty() || "/".equals(path)) {
                            path = "/index.html";
                        }
                        String relativePath = path.startsWith("/") ? path.substring(1) : path;
                        String assetPath = relativePath.startsWith("public/")
                            ? relativePath
                            : "public/" + relativePath;
                        try {
                            InputStream is = getAssets().open(assetPath);
                            String mime = guessMimeType(assetPath);
                            WebResourceResponse resp = new WebResourceResponse(mime, "UTF-8", is);
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                                Map<String, String> headers = new HashMap<>();
                                headers.put("Access-Control-Allow-Origin", "*");
                                resp.setResponseHeaders(headers);
                            }
                            return resp;
                        } catch (Exception ignored) {
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> filePathCallback,
                FileChooserParams fileChooserParams
            ) {
                if (uploadMessage != null) {
                    uploadMessage.onReceiveValue(null);
                }
                uploadMessage = filePathCallback;
                Intent intent = fileChooserParams.createIntent();
                try {
                    markInternalSystemFlowLaunched();
                    startActivityForResult(intent, FILECHOOSER_RESULTCODE);
                } catch (Exception e) {
                    uploadMessage = null;
                    return false;
                }
                return true;
            }
        });

        // P1-25 FIX: Use ONLY AndroidX OnBackPressedDispatcher (automatically bridges Android 13+ OnBackInvokedCallback without double-firing!)
        // 絕不直接 finish() Activity，統一轉交給 React 前端執行「三層返回狀態堆疊 + 主畫面連按兩次退出」邏輯！
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                dispatchSystemBackToWebView();
            }
        });

        handleIncomingDeepLinkIntent(getIntent());
        webView.loadUrl("https://" + VIRTUAL_HOST + "/index.html");
    }

    // =========================================================================
    // 🎬 雙軌隔離 Google AdMob 原生廣告系統：
    //   - 通道 A：激勵廣告 RewardedAd (5224354917) ── 嚴格驗證 onUserEarnedReward
    //   - 通道 B：5秒可略過插頁廣告 InterstitialAd (1033173712) ── 監聽 Dismissed
    // =========================================================================
    private String resolveRewardedAdUnitId(String customAdUnitId) {
        if (customAdUnitId != null && !customAdUnitId.trim().isEmpty()) {
            return customAdUnitId.trim();
        }
        try {
            String fromRes = getString(R.string.admob_rewarded_ad_unit_id);
            if (fromRes != null && !fromRes.trim().isEmpty()) {
                return fromRes.trim();
            }
        } catch (Throwable ignored) {
        }
        return OFFICIAL_REWARDED_AD_UNIT_ID;
    }

    private String resolveInterstitialAdUnitId(String customAdUnitId) {
        if (customAdUnitId != null && !customAdUnitId.trim().isEmpty()) {
            String trimmed = customAdUnitId.trim();
            // 嚴格禁止插頁通道誤傳長影片 Rewarded 單元 ID (5224354917 / 5224354917)
            if (!trimmed.equals(OFFICIAL_REWARDED_AD_UNIT_ID)
                && !trimmed.equals(DEFAULT_TEST_REWARDED_AD_UNIT_ID)) {
                return trimmed;
            }
        }
        try {
            String fromRes = getString(R.string.admob_interstitial_ad_unit_id);
            if (fromRes != null && !fromRes.trim().isEmpty()) {
                return fromRes.trim();
            }
        } catch (Throwable ignored) {
        }
        return OFFICIAL_INTERSTITIAL_AD_UNIT_ID;
    }

    private String resolveRewardedInterstitialAdUnitId(String customAdUnitId) {
        if (customAdUnitId != null && !customAdUnitId.trim().isEmpty()) {
            String trimmed = customAdUnitId.trim();
            if (!trimmed.equals(OFFICIAL_REWARDED_AD_UNIT_ID)
                && !trimmed.equals(OFFICIAL_INTERSTITIAL_AD_UNIT_ID)
                && !trimmed.equals(OFFICIAL_BANNER_AD_UNIT_ID)) {
                return trimmed;
            }
        }
        try {
            String fromRes = getString(R.string.admob_rewarded_interstitial_ad_unit_id);
            if (fromRes != null && !fromRes.trim().isEmpty()) {
                return fromRes.trim();
            }
        } catch (Throwable ignored) {
        }
        return OFFICIAL_REWARDED_INTERSTITIAL_AD_UNIT_ID;
    }

    private void initAdMobSdk() {
        try {
            // P1-8 FIX: Only initialize MobileAds SDK at startup; do NOT eagerly preload PROD ad units
            // so Webmaster zero-ad guard & debug test ad unit IDs requested from JS are strictly respected!
            MobileAds.initialize(this, initializationStatus -> {});
        } catch (Throwable ignored) {
        }
    }

    public void cancelPendingAdShow(String channel) {
        final String ch = channel != null ? channel.trim().toLowerCase(Locale.US) : "all";
        runOnUiThread(() -> {
            if ("all".equals(ch) || "rewarded".equals(ch)) {
                pendingRewardedShowTag = null;
                pendingRewardedClientNonce = "";
            }
            if ("all".equals(ch) || "interstitial".equals(ch)) {
                pendingInterstitialShowTag = null;
            }
            if ("all".equals(ch) || "rewarded_interstitial".equals(ch)) {
                pendingRewardedInterstitialShowTag = null;
            }
        });
    }

    public void setVipExpiryMillis(long expiryMillis) {
        DesktopPetStorage.saveVipExpiryMillis(this, expiryMillis);
        if (DesktopPetStorage.isVipExplicitlyExpired(this) && FloatingPetService.isServiceRunning()) {
            runOnUiThread(() -> {
                try {
                    Intent stopIntent = new Intent(MainActivity.this, FloatingPetService.class);
                    stopIntent.setAction(FloatingPetService.ACTION_STOP);
                    stopService(stopIntent);
                } catch (Throwable ignored) {
                }
            });
        }
    }

    public void setAdMobSsvUserId(String userId) {
        this.currentSsvUserId = userId != null ? userId.trim() : "";
    }

    public void prepareNativeRewardedAd(String adUnitId) {
        preloadNativeRewardedAd(resolveRewardedAdUnitId(adUnitId));
    }

    private void preloadNativeRewardedAd(String adUnitId) {
        final String targetUnitId = resolveRewardedAdUnitId(adUnitId);
        runOnUiThread(() -> {
            if ((preloadedRewardedAd != null && targetUnitId.equals(preloadedRewardedUnitId))
                || isPreloadingRewardedAd) {
                return;
            }
            isPreloadingRewardedAd = true;
            try {
                AdRequest adRequest = new AdRequest.Builder().build();
                RewardedAd.load(
                    this,
                    targetUnitId,
                    adRequest,
                    new RewardedAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull RewardedAd rewardedAd) {
                            isPreloadingRewardedAd = false;
                            String waitingTag = pendingRewardedShowTag;
                            String waitingNonce = pendingRewardedClientNonce;
                            if (waitingTag != null) {
                                pendingRewardedShowTag = null;
                                pendingRewardedClientNonce = "";
                                dispatchAdMobResultToJs(waitingTag, "loaded", 0, null);
                                presentRewardedAdFullScreen(rewardedAd, targetUnitId, waitingTag, waitingNonce);
                            } else {
                                preloadedRewardedAd = rewardedAd;
                                preloadedRewardedUnitId = targetUnitId;
                            }
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingRewardedAd = false;
                            preloadedRewardedAd = null;
                            preloadedRewardedUnitId = null;
                            String waitingTag = pendingRewardedShowTag;
                            if (waitingTag != null) {
                                pendingRewardedShowTag = null;
                                dispatchAdMobResultToJs(
                                    waitingTag,
                                    "failed_to_load",
                                    loadAdError.getCode(),
                                    loadAdError.getMessage()
                                );
                            }
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingRewardedAd = false;
                String waitingTag = pendingRewardedShowTag;
                if (waitingTag != null) {
                    pendingRewardedShowTag = null;
                    dispatchAdMobResultToJs(waitingTag, "failed_to_load", -1, t.getMessage());
                }
            }
        });
    }

    public void showNativeRewardedAd(String adUnitId, String placementTag) {
        showNativeRewardedAd(adUnitId, placementTag, "");
    }

    public void showNativeRewardedAd(String adUnitId, String placementTag, String clientNonce) {
        final String unitId = resolveRewardedAdUnitId(adUnitId);
        final String safeTag = (placementTag != null && !placementTag.isEmpty())
            ? placementTag
            : "ai_summon_rewarded";
        final String safeNonce = clientNonce != null ? clientNonce.trim() : "";

        runOnUiThread(() -> {
            try {
                if (preloadedRewardedAd != null && unitId.equals(preloadedRewardedUnitId)) {
                    RewardedAd adToShow = preloadedRewardedAd;
                    preloadedRewardedAd = null;
                    preloadedRewardedUnitId = null;
                    dispatchAdMobResultToJs(safeTag, "loaded", 0, null);
                    presentRewardedAdFullScreen(adToShow, unitId, safeTag, safeNonce);
                    return;
                }

                if (isPreloadingRewardedAd) {
                    pendingRewardedShowTag = safeTag;
                    pendingRewardedClientNonce = safeNonce;
                    return;
                }

                isPreloadingRewardedAd = true;
                pendingRewardedShowTag = safeTag;
                pendingRewardedClientNonce = safeNonce;
                AdRequest adRequest = new AdRequest.Builder().build();
                RewardedAd.load(
                    MainActivity.this,
                    unitId,
                    adRequest,
                    new RewardedAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull RewardedAd rewardedAd) {
                            isPreloadingRewardedAd = false;
                            String activeTag = pendingRewardedShowTag;
                            String activeNonce = pendingRewardedClientNonce;
                            pendingRewardedShowTag = null;
                            pendingRewardedClientNonce = "";
                            if (activeTag == null) {
                                // P1-11 FIX: JS already timed out and cancelled pending show; cache for next time instead of popping unexpectedly
                                preloadedRewardedAd = rewardedAd;
                                preloadedRewardedUnitId = unitId;
                                return;
                            }
                            dispatchAdMobResultToJs(activeTag, "loaded", 0, null);
                            presentRewardedAdFullScreen(rewardedAd, unitId, activeTag, activeNonce);
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingRewardedAd = false;
                            String activeTag = pendingRewardedShowTag;
                            pendingRewardedShowTag = null;
                            pendingRewardedClientNonce = "";
                            if (activeTag == null) {
                                return;
                            }
                            dispatchAdMobResultToJs(
                                activeTag,
                                "failed_to_load",
                                loadAdError.getCode(),
                                loadAdError.getMessage()
                            );
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingRewardedAd = false;
                pendingRewardedShowTag = null;
                pendingRewardedClientNonce = "";
                dispatchAdMobResultToJs(safeTag, "failed_to_load", -1, t.getMessage());
            }
        });
    }

    private void presentRewardedAdFullScreen(
        @NonNull RewardedAd rewardedAd,
        String unitId,
        String placementTag,
        String clientNonce
    ) {
        final boolean[] earnedReward = { false };

        rewardedAd.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                isAdMobFullScreenShowing = true;
                FloatingPetService.notifyAppForegroundState(MainActivity.this, true);
                dispatchAdMobResultToJs(placementTag, "showed", 0, null);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchAdMobResultToJs(
                    placementTag,
                    "failed_to_show",
                    adError.getCode(),
                    adError.getMessage()
                );
                preloadNativeRewardedAd(unitId);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchAdMobResultToJs(
                    placementTag,
                    "dismissed",
                    0,
                    null,
                    earnedReward[0]
                );
                preloadNativeRewardedAd(unitId);
            }
        });

        try {
            isAdMobFullScreenShowing = true;
            String ssvUid = currentSsvUserId;
            if (ssvUid != null && !ssvUid.isEmpty()) {
                String rewardKind = ("store_fish_rewarded".equals(placementTag)
                    || "chat_fish_rewarded".equals(placementTag))
                    ? "chat_fish"
                    : "energy";
                // P0-7 FIX: Build SSV customData safely with JSONObject and include clientNonce for exact cross-channel dedup
                JSONObject customJson = new JSONObject();
                customJson.put("rewardKind", rewardKind);
                customJson.put("placementTag", placementTag);
                if (clientNonce != null && !clientNonce.isEmpty()) {
                    customJson.put("clientNonce", clientNonce);
                }
                ServerSideVerificationOptions ssvOptions = new ServerSideVerificationOptions.Builder()
                    .setUserId(ssvUid)
                    .setCustomData(customJson.toString())
                    .build();
                rewardedAd.setServerSideVerificationOptions(ssvOptions);
            }
            rewardedAd.show(MainActivity.this, rewardItem -> {
                earnedReward[0] = true;
                dispatchAdMobResultToJs(placementTag, "rewarded", 0, null, true);
            });
        } catch (Throwable t) {
            isAdMobFullScreenShowing = false;
            hideSystemBars();
            dispatchAdMobResultToJs(placementTag, "failed_to_show", -1, t.getMessage(), false);
        }
    }

    private void dispatchAdMobResultToJs(
        String placementTag,
        String status,
        int errorCode,
        String errorMsg
    ) {
        dispatchAdMobResultToJs(
            placementTag,
            status,
            errorCode,
            errorMsg,
            "rewarded".equals(status)
        );
    }

    private void dispatchAdMobResultToJs(
        String placementTag,
        String status,
        int errorCode,
        String errorMsg,
        boolean earnedRewardFlag
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                String safeTag = (placementTag != null && !placementTag.trim().isEmpty())
                    ? placementTag.trim()
                    : "ai_summon_rewarded";
                String safeStatus = status != null ? status : "failed_to_load";
                JSONObject detail = new JSONObject();
                detail.put("placementTag", safeTag);
                detail.put("rewardType", safeTag);
                detail.put("status", safeStatus);
                detail.put("errorCode", errorCode);
                detail.put("earnedReward", earnedRewardFlag || "rewarded".equals(safeStatus));
                if (errorMsg != null) {
                    detail.put("error", errorMsg);
                }
                String js = "window.dispatchEvent(new CustomEvent('chibimate-admob-reward', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    // -------------------------------------------------------------------------
    // 通道 B：AdMob InterstitialAd（5 秒可略過插頁廣告 1033173712 — 與 RewardedAd 100% 獨立隔離）
    // -------------------------------------------------------------------------
    public void prepareNativeInterstitialAd(String adUnitId) {
        preloadNativeInterstitialAd(resolveInterstitialAdUnitId(adUnitId));
    }

    private void preloadNativeInterstitialAd(String adUnitId) {
        final String targetUnitId = resolveInterstitialAdUnitId(adUnitId);
        runOnUiThread(() -> {
            if ((preloadedInterstitialAd != null && targetUnitId.equals(preloadedInterstitialUnitId))
                || isPreloadingInterstitialAd) {
                return;
            }
            isPreloadingInterstitialAd = true;
            try {
                AdRequest adRequest = new AdRequest.Builder().build();
                InterstitialAd.load(
                    this,
                    targetUnitId,
                    adRequest,
                    new InterstitialAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull InterstitialAd interstitialAd) {
                            isPreloadingInterstitialAd = false;
                            String waitingTag = pendingInterstitialShowTag;
                            if (waitingTag != null) {
                                pendingInterstitialShowTag = null;
                                dispatchInterstitialResultToJs(waitingTag, "Loaded", 0, null);
                                presentInterstitialAdFullScreen(interstitialAd, targetUnitId, waitingTag);
                            } else {
                                preloadedInterstitialAd = interstitialAd;
                                preloadedInterstitialUnitId = targetUnitId;
                            }
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingInterstitialAd = false;
                            preloadedInterstitialAd = null;
                            preloadedInterstitialUnitId = null;
                            String waitingTag = pendingInterstitialShowTag;
                            if (waitingTag != null) {
                                pendingInterstitialShowTag = null;
                                dispatchInterstitialResultToJs(
                                    waitingTag,
                                    "FailedToLoad",
                                    loadAdError.getCode(),
                                    loadAdError.getMessage()
                                );
                            }
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingInterstitialAd = false;
                String waitingTag = pendingInterstitialShowTag;
                if (waitingTag != null) {
                    pendingInterstitialShowTag = null;
                    dispatchInterstitialResultToJs(waitingTag, "FailedToLoad", -1, t.getMessage());
                }
            }
        });
    }

    public void showNativeInterstitialAd(String adUnitId, String placementTag) {
        final String unitId = resolveInterstitialAdUnitId(adUnitId);
        final String safeTag = (placementTag != null && !placementTag.isEmpty())
            ? placementTag
            : "interstitial_5s";

        runOnUiThread(() -> {
            try {
                if (preloadedInterstitialAd != null && unitId.equals(preloadedInterstitialUnitId)) {
                    InterstitialAd adToShow = preloadedInterstitialAd;
                    preloadedInterstitialAd = null;
                    preloadedInterstitialUnitId = null;
                    dispatchInterstitialResultToJs(safeTag, "Loaded", 0, null);
                    presentInterstitialAdFullScreen(adToShow, unitId, safeTag);
                    return;
                }

                if (isPreloadingInterstitialAd) {
                    pendingInterstitialShowTag = safeTag;
                    return;
                }

                isPreloadingInterstitialAd = true;
                pendingInterstitialShowTag = safeTag;
                AdRequest adRequest = new AdRequest.Builder().build();
                InterstitialAd.load(
                    MainActivity.this,
                    unitId,
                    adRequest,
                    new InterstitialAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull InterstitialAd interstitialAd) {
                            isPreloadingInterstitialAd = false;
                            String activeTag = pendingInterstitialShowTag;
                            pendingInterstitialShowTag = null;
                            if (activeTag == null) {
                                preloadedInterstitialAd = interstitialAd;
                                preloadedInterstitialUnitId = unitId;
                                return;
                            }
                            dispatchInterstitialResultToJs(activeTag, "Loaded", 0, null);
                            presentInterstitialAdFullScreen(interstitialAd, unitId, activeTag);
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingInterstitialAd = false;
                            String activeTag = pendingInterstitialShowTag;
                            pendingInterstitialShowTag = null;
                            if (activeTag == null) {
                                return;
                            }
                            dispatchInterstitialResultToJs(
                                activeTag,
                                "FailedToLoad",
                                loadAdError.getCode(),
                                loadAdError.getMessage()
                            );
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingInterstitialAd = false;
                pendingInterstitialShowTag = null;
                dispatchInterstitialResultToJs(safeTag, "FailedToLoad", -1, t.getMessage());
            }
        });
    }

    private void presentInterstitialAdFullScreen(
        @NonNull InterstitialAd interstitialAd,
        String unitId,
        String placementTag
    ) {
        interstitialAd.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                isAdMobFullScreenShowing = true;
                FloatingPetService.notifyAppForegroundState(MainActivity.this, true);
                dispatchInterstitialResultToJs(placementTag, "Showed", 0, null);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchInterstitialResultToJs(
                    placementTag,
                    "FailedToShow",
                    adError.getCode(),
                    adError.getMessage()
                );
                preloadNativeInterstitialAd(unitId);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchInterstitialResultToJs(placementTag, "Dismissed", 0, null);
                preloadNativeInterstitialAd(unitId);
            }
        });

        try {
            isAdMobFullScreenShowing = true;
            interstitialAd.show(MainActivity.this);
        } catch (Throwable t) {
            isAdMobFullScreenShowing = false;
            hideSystemBars();
            dispatchInterstitialResultToJs(placementTag, "FailedToShow", -1, t.getMessage());
        }
    }

    private void dispatchInterstitialResultToJs(
        String placementTag,
        String eventName,
        int errorCode,
        String errorMsg
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                String safeTag = (placementTag != null && !placementTag.trim().isEmpty())
                    ? placementTag.trim()
                    : "interstitial_5s";
                String safeEvent = eventName != null ? eventName : "FailedToLoad";
                JSONObject detail = new JSONObject();
                detail.put("placementTag", safeTag);
                detail.put("event", safeEvent);
                detail.put("errorCode", errorCode);
                if (errorMsg != null) {
                    detail.put("error", errorMsg);
                }
                String js = "window.dispatchEvent(new CustomEvent('chibimate-admob-interstitial', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    // -------------------------------------------------------------------------
    // 通道 D：AdMob RewardedInterstitialAd（角色新語言翻譯專用 5354046379 — 獨立隔離、不掛 SSV）
    // -------------------------------------------------------------------------
    public void prepareNativeRewardedInterstitialAd(String adUnitId) {
        preloadNativeRewardedInterstitialAd(resolveRewardedInterstitialAdUnitId(adUnitId));
    }

    private void preloadNativeRewardedInterstitialAd(String adUnitId) {
        final String targetUnitId = resolveRewardedInterstitialAdUnitId(adUnitId);
        runOnUiThread(() -> {
            if ((preloadedRewardedInterstitialAd != null
                    && targetUnitId.equals(preloadedRewardedInterstitialUnitId))
                || isPreloadingRewardedInterstitialAd) {
                return;
            }
            isPreloadingRewardedInterstitialAd = true;
            try {
                AdRequest adRequest = new AdRequest.Builder().build();
                RewardedInterstitialAd.load(
                    this,
                    targetUnitId,
                    adRequest,
                    new RewardedInterstitialAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull RewardedInterstitialAd ad) {
                            isPreloadingRewardedInterstitialAd = false;
                            String waitingTag = pendingRewardedInterstitialShowTag;
                            if (waitingTag != null) {
                                pendingRewardedInterstitialShowTag = null;
                                dispatchRewardedInterstitialResultToJs(waitingTag, "loaded", 0, null, false);
                                presentRewardedInterstitialFullScreen(ad, targetUnitId, waitingTag);
                            } else {
                                preloadedRewardedInterstitialAd = ad;
                                preloadedRewardedInterstitialUnitId = targetUnitId;
                            }
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingRewardedInterstitialAd = false;
                            preloadedRewardedInterstitialAd = null;
                            preloadedRewardedInterstitialUnitId = null;
                            String waitingTag = pendingRewardedInterstitialShowTag;
                            if (waitingTag != null) {
                                pendingRewardedInterstitialShowTag = null;
                                dispatchRewardedInterstitialResultToJs(
                                    waitingTag,
                                    "failed_to_load",
                                    loadAdError.getCode(),
                                    loadAdError.getMessage(),
                                    false
                                );
                            }
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingRewardedInterstitialAd = false;
                String waitingTag = pendingRewardedInterstitialShowTag;
                if (waitingTag != null) {
                    pendingRewardedInterstitialShowTag = null;
                    dispatchRewardedInterstitialResultToJs(
                        waitingTag,
                        "failed_to_load",
                        -1,
                        t.getMessage(),
                        false
                    );
                }
            }
        });
    }

    public void showNativeRewardedInterstitialAd(String adUnitId, String placementTag) {
        final String unitId = resolveRewardedInterstitialAdUnitId(adUnitId);
        final String safeTag = (placementTag != null && !placementTag.isEmpty())
            ? placementTag
            : "translate_character_lang";

        runOnUiThread(() -> {
            try {
                if (preloadedRewardedInterstitialAd != null
                    && unitId.equals(preloadedRewardedInterstitialUnitId)) {
                    RewardedInterstitialAd adToShow = preloadedRewardedInterstitialAd;
                    preloadedRewardedInterstitialAd = null;
                    preloadedRewardedInterstitialUnitId = null;
                    dispatchRewardedInterstitialResultToJs(safeTag, "loaded", 0, null, false);
                    presentRewardedInterstitialFullScreen(adToShow, unitId, safeTag);
                    return;
                }

                if (isPreloadingRewardedInterstitialAd) {
                    pendingRewardedInterstitialShowTag = safeTag;
                    return;
                }

                isPreloadingRewardedInterstitialAd = true;
                pendingRewardedInterstitialShowTag = safeTag;
                AdRequest adRequest = new AdRequest.Builder().build();
                RewardedInterstitialAd.load(
                    MainActivity.this,
                    unitId,
                    adRequest,
                    new RewardedInterstitialAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull RewardedInterstitialAd ad) {
                            isPreloadingRewardedInterstitialAd = false;
                            String activeTag = pendingRewardedInterstitialShowTag;
                            pendingRewardedInterstitialShowTag = null;
                            if (activeTag == null) {
                                preloadedRewardedInterstitialAd = ad;
                                preloadedRewardedInterstitialUnitId = unitId;
                                return;
                            }
                            dispatchRewardedInterstitialResultToJs(activeTag, "loaded", 0, null, false);
                            presentRewardedInterstitialFullScreen(ad, unitId, activeTag);
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                            isPreloadingRewardedInterstitialAd = false;
                            String activeTag = pendingRewardedInterstitialShowTag;
                            pendingRewardedInterstitialShowTag = null;
                            if (activeTag == null) {
                                return;
                            }
                            dispatchRewardedInterstitialResultToJs(
                                activeTag,
                                "failed_to_load",
                                loadAdError.getCode(),
                                loadAdError.getMessage(),
                                false
                            );
                        }
                    }
                );
            } catch (Throwable t) {
                isPreloadingRewardedInterstitialAd = false;
                pendingRewardedInterstitialShowTag = null;
                dispatchRewardedInterstitialResultToJs(safeTag, "failed_to_load", -1, t.getMessage(), false);
            }
        });
    }

    private void presentRewardedInterstitialFullScreen(
        @NonNull RewardedInterstitialAd ad,
        String unitId,
        String placementTag
    ) {
        final boolean[] earnedReward = { false };
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                isAdMobFullScreenShowing = true;
                FloatingPetService.notifyAppForegroundState(MainActivity.this, true);
                dispatchRewardedInterstitialResultToJs(placementTag, "showed", 0, null, false);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchRewardedInterstitialResultToJs(
                    placementTag,
                    "failed_to_show",
                    adError.getCode(),
                    adError.getMessage(),
                    false
                );
                preloadNativeRewardedInterstitialAd(unitId);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                isAdMobFullScreenShowing = false;
                hideSystemBars();
                dispatchRewardedInterstitialResultToJs(
                    placementTag,
                    "dismissed",
                    0,
                    null,
                    earnedReward[0]
                );
                preloadNativeRewardedInterstitialAd(unitId);
            }
        });

        try {
            isAdMobFullScreenShowing = true;
            // 不掛 SSV：與召喚能量／小魚乾 100% 物理隔離，絕不產生獎勵混合！
            ad.show(MainActivity.this, rewardItem -> {
                earnedReward[0] = true;
                dispatchRewardedInterstitialResultToJs(placementTag, "rewarded", 0, null, true);
            });
        } catch (Throwable t) {
            isAdMobFullScreenShowing = false;
            hideSystemBars();
            dispatchRewardedInterstitialResultToJs(placementTag, "failed_to_show", -1, t.getMessage(), false);
        }
    }

    private void dispatchRewardedInterstitialResultToJs(
        String placementTag,
        String status,
        int errorCode,
        String errorMsg,
        boolean earnedReward
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                String safeTag = (placementTag != null && !placementTag.trim().isEmpty())
                    ? placementTag.trim()
                    : "translate_character_lang";
                JSONObject detail = new JSONObject();
                detail.put("placementTag", safeTag);
                detail.put("status", status);
                detail.put("earnedReward", earnedReward);
                detail.put("errorCode", errorCode);
                if (errorMsg != null) {
                    detail.put("error", errorMsg);
                }
                String js = "window.dispatchEvent(new CustomEvent('chibimate-admob-rewarded-interstitial', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    // -------------------------------------------------------------------------
    // 通道 C：AdMob BannerAd（主頁頂部自選自適應橫幅廣告 — TOP_CENTER / ADAPTIVE_BANNER）
    // -------------------------------------------------------------------------
    private String resolveBannerAdUnitId(String customAdUnitId) {
        if (customAdUnitId != null && !customAdUnitId.trim().isEmpty()) {
            return customAdUnitId.trim();
        }
        try {
            String fromRes = getString(R.string.admob_banner_ad_unit_id);
            if (fromRes != null && !fromRes.trim().isEmpty()) {
                return fromRes.trim();
            }
        } catch (Throwable ignored) {
        }
        return OFFICIAL_BANNER_AD_UNIT_ID;
    }

    private int getSafeCutoutTopInsetPx() {
        try {
            if (rootLayout != null) {
                WindowInsetsCompat rootInsets = ViewCompat.getRootWindowInsets(rootLayout);
                if (rootInsets != null) {
                    Insets cutout = rootInsets.getInsetsIgnoringVisibility(
                        WindowInsetsCompat.Type.displayCutout()
                    );
                    if (cutout.top > 0) {
                        return cutout.top;
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return Math.max(0, latestSafeTopInsetPx);
    }

    private int getBannerBottomDp(int bannerHeightDp) {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        float density = dm.density > 0f ? dm.density : 1f;
        int cutoutTopDp = Math.round(getSafeCutoutTopInsetPx() / density);
        return cutoutTopDp + Math.max(50, bannerHeightDp);
    }

    private void dispatchBannerStateToJs(boolean visible, int bannerBottomDp) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                JSONObject detail = new JSONObject();
                detail.put("visible", visible);
                detail.put("bannerBottomDp", visible ? bannerBottomDp : 0);
                String js = "window.dispatchEvent(new CustomEvent('chibimate-admob-banner', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    public void showNativeBannerAd(String adUnitId) {
        final String targetUnitId = resolveBannerAdUnitId(adUnitId);
        runOnUiThread(() -> {
            try {
                if (rootLayout == null) return;
                isTopBannerVisible = true;

                if (topBannerAdView != null && targetUnitId.equals(activeBannerUnitId)) {
                    FrameLayout.LayoutParams lp =
                        (FrameLayout.LayoutParams) topBannerAdView.getLayoutParams();
                    int safeTopPx = getSafeCutoutTopInsetPx();
                    if (lp != null && lp.topMargin != safeTopPx) {
                        lp.topMargin = safeTopPx;
                        topBannerAdView.setLayoutParams(lp);
                    }
                    topBannerAdView.setVisibility(View.VISIBLE);
                    topBannerAdView.resume();
                    dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                    return;
                }

                if (topBannerAdView != null) {
                    try {
                        rootLayout.removeView(topBannerAdView);
                        topBannerAdView.destroy();
                    } catch (Throwable ignored) {
                    }
                    topBannerAdView = null;
                }

                DisplayMetrics outMetrics = getResources().getDisplayMetrics();
                float density = outMetrics.density > 0f ? outMetrics.density : 1f;
                int adWidthDp = Math.max(320, (int) (outMetrics.widthPixels / density));
                AdSize adaptiveSize = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(
                    MainActivity.this,
                    adWidthDp
                );
                currentBannerHeightDp = Math.max(50, adaptiveSize.getHeight());

                AdView adView = new AdView(MainActivity.this);
                adView.setAdUnitId(targetUnitId);
                adView.setAdSize(adaptiveSize);

                FrameLayout.LayoutParams bannerParams = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                );
                bannerParams.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
                bannerParams.topMargin = getSafeCutoutTopInsetPx();

                adView.setAdListener(new AdListener() {
                    @Override
                    public void onAdLoaded() {
                        if (adView.getAdSize() != null && adView.getAdSize().getHeight() > 0) {
                            currentBannerHeightDp = Math.max(50, adView.getAdSize().getHeight());
                        }
                        if (isTopBannerVisible) {
                            adView.setVisibility(View.VISIBLE);
                            dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                        } else {
                            adView.setVisibility(View.GONE);
                        }
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        // 即使暫時無廣告填充，仍維持預留安全距離，不閃爍 UI
                        if (isTopBannerVisible) {
                            dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                        }
                    }
                });

                rootLayout.addView(adView, bannerParams);
                topBannerAdView = adView;
                activeBannerUnitId = targetUnitId;

                if (!isTopBannerVisible) {
                    adView.setVisibility(View.GONE);
                } else {
                    dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                }

                adView.loadAd(new AdRequest.Builder().build());
            } catch (Throwable ignored) {
            }
        });
    }

    public void hideNativeBannerAd() {
        runOnUiThread(() -> {
            try {
                isTopBannerVisible = false;
                if (topBannerAdView != null) {
                    topBannerAdView.pause();
                    topBannerAdView.setVisibility(View.GONE);
                }
                dispatchBannerStateToJs(false, 0);
            } catch (Throwable ignored) {
            }
        });
    }

    public void resumeNativeBannerAd(String adUnitId) {
        final String targetUnitId = resolveBannerAdUnitId(adUnitId);
        runOnUiThread(() -> {
            try {
                if (topBannerAdView != null && targetUnitId.equals(activeBannerUnitId)) {
                    isTopBannerVisible = true;
                    FrameLayout.LayoutParams lp =
                        (FrameLayout.LayoutParams) topBannerAdView.getLayoutParams();
                    int safeTopPx = getSafeCutoutTopInsetPx();
                    if (lp != null && lp.topMargin != safeTopPx) {
                        lp.topMargin = safeTopPx;
                        topBannerAdView.setLayoutParams(lp);
                    }
                    topBannerAdView.setVisibility(View.VISIBLE);
                    topBannerAdView.resume();
                    dispatchBannerStateToJs(true, getBannerBottomDp(currentBannerHeightDp));
                } else {
                    showNativeBannerAd(targetUnitId);
                }
            } catch (Throwable ignored) {
            }
        });
    }

    public void removeNativeBannerAd() {
        runOnUiThread(() -> {
            try {
                isTopBannerVisible = false;
                if (topBannerAdView != null) {
                    if (rootLayout != null) {
                        rootLayout.removeView(topBannerAdView);
                    }
                    topBannerAdView.destroy();
                    topBannerAdView = null;
                    activeBannerUnitId = null;
                }
                dispatchBannerStateToJs(false, 0);
            } catch (Throwable ignored) {
            }
        });
    }

    // =========================================================================
    // 🛡️ 權威雲端伺服器時間校準（防離線或快轉系統時間作弊）
    // =========================================================================
    public long getCalibratedServerTimeMillis() {
        long base = calibratedServerEpochMs;
        long atElapsed = calibratedAtElapsedMs;
        if (base > 1700000000000L && atElapsed > 0L) {
            long delta = Math.max(0L, SystemClock.elapsedRealtime() - atElapsed);
            return base + delta;
        }
        return 0L;
    }

    public void syncAuthoritativeServerTimeAsync(String callbackId) {
        new Thread(() -> {
            long fetchedServerMs = 0L;
            boolean isOnline = false;
            String[] endpoints = new String[]{
                "https://clients3.google.com/generate_204",
                "https://www.google.com/generate_204"
            };
            for (String endpoint : endpoints) {
                HttpURLConnection conn = null;
                try {
                    URL url = new URL(endpoint);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("HEAD");
                    conn.setInstanceFollowRedirects(false);
                    conn.setUseCaches(false);
                    conn.setConnectTimeout(2800);
                    conn.setReadTimeout(2800);
                    int status = conn.getResponseCode();
                    if (status > 0) {
                        isOnline = true;
                        long srvDate = conn.getDate();
                        if (srvDate > 1700000000000L) {
                            fetchedServerMs = srvDate;
                            break;
                        }
                    }
                } catch (Throwable ignored) {
                } finally {
                    if (conn != null) {
                        try {
                            conn.disconnect();
                        } catch (Throwable ignored) {
                        }
                    }
                }
            }

            if (fetchedServerMs > 1700000000000L) {
                if (fetchedServerMs > calibratedServerEpochMs) {
                    calibratedServerEpochMs = fetchedServerMs;
                    calibratedAtElapsedMs = SystemClock.elapsedRealtime();
                }
            }

            final boolean finalOnline = isOnline;
            final long finalServerMs = getCalibratedServerTimeMillis();
            if (callbackId != null && !callbackId.isEmpty() && webView != null) {
                webView.post(() -> {
                    try {
                        JSONObject detail = new JSONObject();
                        detail.put("callbackId", callbackId);
                        detail.put("online", finalOnline);
                        detail.put("serverTimeMs", finalServerMs);
                        String js = "window.dispatchEvent(new CustomEvent('chibimate-server-time', { detail: "
                            + detail.toString() + " }));";
                        webView.evaluateJavascript(js, null);
                    } catch (Throwable ignored) {
                    }
                });
            }
        }).start();
    }

    // =========================================================================
    // 💎 Google Play Billing (BillingClient 8.0.0) 原生內購與訂閱（防 72h 自動退款 ＋ 防已擁有卡單）
    // =========================================================================
    private boolean isTokenAlreadyGrantedLocally(String token) {
        if (token == null || token.isEmpty()) return false;
        try {
            SharedPreferences prefs = getSharedPreferences(BILLING_PREF_NAME, MODE_PRIVATE);
            Set<String> set = prefs.getStringSet("granted_tokens", Collections.emptySet());
            return set != null && set.contains(token);
        } catch (Throwable ignored) {
            return false;
        }
    }

    private void markTokenGrantedLocally(String token) {
        if (token == null || token.isEmpty()) return;
        try {
            SharedPreferences prefs = getSharedPreferences(BILLING_PREF_NAME, MODE_PRIVATE);
            Set<String> orig = prefs.getStringSet("granted_tokens", Collections.emptySet());
            Set<String> next = new HashSet<>(orig != null ? orig : Collections.emptySet());
            if (next.size() > 200) {
                next.clear();
            }
            next.add(token);
            prefs.edit().putStringSet("granted_tokens", next).apply();
        } catch (Throwable ignored) {
        }
    }

    private BillingClient buildBillingClientInstance() {
        return BillingClient.newBuilder(this)
            .setListener(purchasesUpdatedListener)
            .enableAutoServiceReconnection()
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder()
                    .enableOneTimeProducts()
                    .enablePrepaidPlans()
                    .build()
            )
            .build();
    }

    private void initBillingClient() {
        try {
            synchronized (billingLock) {
                if (billingClient == null || billingClient.getConnectionState() == BillingClient.ConnectionState.CLOSED) {
                    billingClient = buildBillingClientInstance();
                }
            }
            // P0-6 FIX: NEVER blindly acknowledge unverified purchases at startup; wait for backend verify-play-purchase!
            ensureBillingConnected(null, null);
        } catch (Throwable ignored) {
        }
    }

    private String billingResponseCodeToName(int code) {
        switch (code) {
            case BillingClient.BillingResponseCode.SERVICE_TIMEOUT: return "SERVICE_TIMEOUT";
            case BillingClient.BillingResponseCode.FEATURE_NOT_SUPPORTED: return "FEATURE_NOT_SUPPORTED";
            case BillingClient.BillingResponseCode.SERVICE_DISCONNECTED: return "SERVICE_DISCONNECTED";
            case BillingClient.BillingResponseCode.OK: return "OK";
            case BillingClient.BillingResponseCode.USER_CANCELED: return "USER_CANCELED";
            case BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE: return "SERVICE_UNAVAILABLE";
            case BillingClient.BillingResponseCode.BILLING_UNAVAILABLE: return "BILLING_UNAVAILABLE";
            case BillingClient.BillingResponseCode.ITEM_UNAVAILABLE: return "ITEM_UNAVAILABLE";
            case BillingClient.BillingResponseCode.DEVELOPER_ERROR: return "DEVELOPER_ERROR";
            case BillingClient.BillingResponseCode.ERROR: return "ERROR";
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED: return "ITEM_ALREADY_OWNED";
            case BillingClient.BillingResponseCode.ITEM_NOT_OWNED: return "ITEM_NOT_OWNED";
            case BillingClient.BillingResponseCode.NETWORK_ERROR: return "NETWORK_ERROR";
            case Integer.MIN_VALUE: return "NOT_INITIALIZED";
            case -999: return "INTERNAL_EXCEPTION";
            default: return "CODE_" + code;
        }
    }

    private String unfetchedStatusCodeToName(int code) {
        switch (code) {
            case UnfetchedProduct.StatusCode.INVALID_PRODUCT_ID_FORMAT: return "INVALID_PRODUCT_ID_FORMAT";
            case UnfetchedProduct.StatusCode.PRODUCT_NOT_FOUND: return "PRODUCT_NOT_FOUND";
            case UnfetchedProduct.StatusCode.NO_ELIGIBLE_OFFER: return "NO_ELIGIBLE_OFFER";
            case UnfetchedProduct.StatusCode.UNKNOWN:
            default:
                return "UNKNOWN(" + code + ")";
        }
    }

    private String unfetchedStatusCodeToHint(int code) {
        switch (code) {
            case UnfetchedProduct.StatusCode.PRODUCT_NOT_FOUND:
                return "Google Play 後台找不到此商品 ID，或商品尚未啟用／此版本尚未發布至測試軌道 (Internal/Closed Testing)";
            case UnfetchedProduct.StatusCode.NO_ELIGIBLE_OFFER:
                return "商品已存在，但目前帳號或地區無符合資格的定價／Base Plan／Offer";
            case UnfetchedProduct.StatusCode.INVALID_PRODUCT_ID_FORMAT:
                return "商品 ID 格式不合法";
            default:
                return "Google Play 回傳未取得商品狀態 (" + code + ")";
        }
    }

    public String getBillingDiagnosticsJson() {
        JSONObject diag = new JSONObject();
        try {
            String pkg = getPackageName();
            PackageManager pm = getPackageManager();
            boolean isDebuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            String versionName = "";
            long versionCode = 0L;
            try {
                PackageInfo pInfo = pm.getPackageInfo(pkg, 0);
                versionName = pInfo.versionName != null ? pInfo.versionName : "";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    versionCode = pInfo.getLongVersionCode();
                } else {
                    versionCode = pInfo.versionCode;
                }
            } catch (Throwable ignored) {
            }

            String installer = null;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    InstallSourceInfo src = pm.getInstallSourceInfo(pkg);
                    if (src != null) {
                        installer = src.getInstallingPackageName();
                        if (installer == null) installer = src.getInitiatingPackageName();
                    }
                } else {
                    installer = pm.getInstallerPackageName(pkg);
                }
            } catch (Throwable ignored) {
            }

            boolean playStoreInstalled = false;
            try {
                pm.getPackageInfo("com.android.vending", 0);
                playStoreInstalled = true;
            } catch (Throwable ignored) {
            }

            BillingClient client = billingClient;
            boolean ready = client != null && client.isReady();
            int connState = client != null ? client.getConnectionState() : -1;
            int subsSupported = -99;
            int pdSupported = -99;
            if (ready) {
                try {
                    subsSupported = client.isFeatureSupported(BillingClient.FeatureType.SUBSCRIPTIONS).getResponseCode();
                    pdSupported = client.isFeatureSupported(BillingClient.FeatureType.PRODUCT_DETAILS).getResponseCode();
                } catch (Throwable ignored) {
                }
            }

            diag.put("packageName", pkg);
            diag.put("isDebuggable", isDebuggable);
            diag.put("versionName", versionName);
            diag.put("versionCode", versionCode);
            diag.put("installerPackage", installer != null ? installer : "sideload_or_adb");
            diag.put("isFromPlayStore", "com.android.vending".equals(installer));
            diag.put("playStoreInstalled", playStoreInstalled);
            diag.put("billingReady", ready);
            diag.put("billingConnectionState", connState);
            diag.put("lastSetupCode", lastBillingSetupResponseCode);
            diag.put("lastSetupCodeName", billingResponseCodeToName(lastBillingSetupResponseCode));
            diag.put("lastSetupDebugMessage", lastBillingSetupDebugMessage != null ? lastBillingSetupDebugMessage : "");
            diag.put("subsSupported", subsSupported);
            diag.put("productDetailsSupported", pdSupported);
        } catch (Throwable t) {
            try {
                diag.put("error", String.valueOf(t.getMessage()));
            } catch (Throwable ignored) {
            }
        }
        return diag.toString();
    }

    private void ensureBillingConnected(Runnable onConnected, BillingConnectFailureCallback onFailure) {
        boolean readyNow = false;
        boolean shouldStartConnection = false;
        BillingClient clientRef = null;

        try {
            synchronized (billingLock) {
                if (billingClient == null || billingClient.getConnectionState() == BillingClient.ConnectionState.CLOSED) {
                    billingClient = buildBillingClientInstance();
                    isBillingConnecting = false;
                }
                if (billingClient.isReady()) {
                    readyNow = true;
                } else {
                    if (onConnected != null) pendingBillingConnectedCallbacks.add(onConnected);
                    if (onFailure != null) pendingBillingFailureCallbacks.add(onFailure);
                    int connState = billingClient.getConnectionState();
                    if (!isBillingConnecting && connState != BillingClient.ConnectionState.CONNECTING) {
                        isBillingConnecting = true;
                        shouldStartConnection = true;
                    }
                    clientRef = billingClient;
                }
            }

            if (readyNow) {
                if (onConnected != null) onConnected.run();
                return;
            }

            if (shouldStartConnection && clientRef != null) {
                clientRef.startConnection(new BillingClientStateListener() {
                    @Override
                    public void onBillingSetupFinished(@NonNull BillingResult billingResult) {
                        int rc = billingResult.getResponseCode();
                        String dbg = billingResult.getDebugMessage();
                        lastBillingSetupResponseCode = rc;
                        lastBillingSetupDebugMessage = dbg != null ? dbg : "";

                        final List<Runnable> successList;
                        final List<BillingConnectFailureCallback> failList;
                        synchronized (billingLock) {
                            isBillingConnecting = false;
                            successList = new ArrayList<>(pendingBillingConnectedCallbacks);
                            failList = new ArrayList<>(pendingBillingFailureCallbacks);
                            pendingBillingConnectedCallbacks.clear();
                            pendingBillingFailureCallbacks.clear();
                        }

                        if (rc == BillingClient.BillingResponseCode.OK) {
                            for (Runnable cb : successList) {
                                try {
                                    cb.run();
                                } catch (Throwable ignored) {
                                }
                            }
                        } else {
                            for (BillingConnectFailureCallback cb : failList) {
                                try {
                                    cb.onFailure(rc, dbg != null ? dbg : "");
                                } catch (Throwable ignored) {
                                }
                            }
                        }
                    }

                    @Override
                    public void onBillingServiceDisconnected() {
                        final List<BillingConnectFailureCallback> failList;
                        synchronized (billingLock) {
                            isBillingConnecting = false;
                            failList = new ArrayList<>(pendingBillingFailureCallbacks);
                            pendingBillingConnectedCallbacks.clear();
                            pendingBillingFailureCallbacks.clear();
                        }
                        for (BillingConnectFailureCallback cb : failList) {
                            try {
                                cb.onFailure(
                                    BillingClient.BillingResponseCode.SERVICE_DISCONNECTED,
                                    "Google Play Billing 服務連線中斷"
                                );
                            } catch (Throwable ignored) {
                            }
                        }
                    }
                });
            }
        } catch (Throwable t) {
            final List<BillingConnectFailureCallback> failList;
            synchronized (billingLock) {
                isBillingConnecting = false;
                failList = new ArrayList<>(pendingBillingFailureCallbacks);
                pendingBillingConnectedCallbacks.clear();
                pendingBillingFailureCallbacks.clear();
            }
            for (BillingConnectFailureCallback cb : failList) {
                try {
                    cb.onFailure(-999, t.getClass().getSimpleName() + ": " + t.getMessage());
                } catch (Throwable ignored) {
                }
            }
            if (failList.isEmpty() && onFailure != null) {
                try {
                    onFailure.onFailure(-999, t.getClass().getSimpleName() + ": " + t.getMessage());
                } catch (Throwable ignored) {
                }
            }
        }
    }

    public void launchNativeBillingPurchase(String productId, String productTypeRaw) {
        launchNativeBillingPurchase(productId, productTypeRaw, null);
    }

    public void launchNativeBillingPurchase(
        String productId,
        String productTypeRaw,
        String obfuscatedAccountId
    ) {
        final String cleanId = (productId != null && !productId.trim().isEmpty())
            ? productId.trim()
            : "summon_ticket_1";
        final String cleanObfuscatedUid =
            (obfuscatedAccountId != null && !obfuscatedAccountId.trim().isEmpty())
                ? obfuscatedAccountId.trim()
                : null;
        final boolean isSub = "subs".equalsIgnoreCase(productTypeRaw) || "mochi_vip_monthly".equals(cleanId);
        final String billingProductType = isSub
            ? BillingClient.ProductType.SUBS
            : BillingClient.ProductType.INAPP;
        final String jsProductType = isSub ? "subs" : "inapp";

        activeBillingProductId = cleanId;
        activeBillingProductType = jsProductType;
        activeBillingObfuscatedAccountId = cleanObfuscatedUid;

        ensureBillingConnected(
            () -> {
                try {
                    BillingResult pdSupport = billingClient.isFeatureSupported(BillingClient.FeatureType.PRODUCT_DETAILS);
                    if (pdSupport.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        int fc = pdSupport.getResponseCode();
                        String fName = billingResponseCodeToName(fc);
                        String fDbg = pdSupport.getDebugMessage();
                        dispatchBillingResultToJs(
                            cleanId,
                            jsProductType,
                            "product_unavailable",
                            null,
                            "裝置上的 Google Play 商店版本不支援商品查詢 (" + fName + " / " + fc + ")，請先更新 Google Play 商店",
                            "feature_check",
                            fc,
                            fName,
                            null,
                            null,
                            fDbg
                        );
                        return;
                    }
                    if (isSub) {
                        BillingResult subSupport = billingClient.isFeatureSupported(BillingClient.FeatureType.SUBSCRIPTIONS);
                        if (subSupport.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                            int fc = subSupport.getResponseCode();
                            String fName = billingResponseCodeToName(fc);
                            String fDbg = subSupport.getDebugMessage();
                            dispatchBillingResultToJs(
                                cleanId,
                                jsProductType,
                                "product_unavailable",
                                null,
                                "裝置上的 Google Play 商店不支援訂閱功能 (" + fName + " / " + fc + ")，請先更新 Google Play 商店",
                                "feature_check",
                                fc,
                                fName,
                                null,
                                null,
                                fDbg
                            );
                            return;
                        }
                    }

                    QueryProductDetailsParams.Product product =
                        QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(cleanId)
                            .setProductType(billingProductType)
                            .build();

                    QueryProductDetailsParams queryParams =
                        QueryProductDetailsParams.newBuilder()
                            .setProductList(Collections.singletonList(product))
                            .build();

                    billingClient.queryProductDetailsAsync(queryParams, (billingResult, productDetailsResult) -> {
                        int qCode = billingResult.getResponseCode();
                        String qCodeName = billingResponseCodeToName(qCode);
                        String qDbg = billingResult.getDebugMessage();
                        List<ProductDetails> productDetailsList =
                            productDetailsResult != null ? productDetailsResult.getProductDetailsList() : null;
                        List<UnfetchedProduct> unfetchedList =
                            productDetailsResult != null ? productDetailsResult.getUnfetchedProductList() : null;

                        if (qCode != BillingClient.BillingResponseCode.OK
                            || productDetailsList == null
                            || productDetailsList.isEmpty()) {
                            Integer unfetchedCode = null;
                            String unfetchedName = null;
                            String unfetchedHint = null;
                            if (unfetchedList != null && !unfetchedList.isEmpty()) {
                                UnfetchedProduct targetUnfetched = unfetchedList.get(0);
                                for (UnfetchedProduct u : unfetchedList) {
                                    if (u != null && cleanId.equals(u.getProductId())) {
                                        targetUnfetched = u;
                                        break;
                                    }
                                }
                                if (targetUnfetched != null) {
                                    unfetchedCode = targetUnfetched.getStatusCode();
                                    unfetchedName = unfetchedStatusCodeToName(unfetchedCode);
                                    unfetchedHint = unfetchedStatusCodeToHint(unfetchedCode);
                                }
                            }
                            String msg;
                            if (qCode != BillingClient.BillingResponseCode.OK) {
                                msg = "查詢 Google Play 商品 [" + cleanId + "] 失敗 (" + qCodeName + " / " + qCode + ")"
                                    + (qDbg != null && !qDbg.isEmpty() ? ": " + qDbg : "");
                            } else if (unfetchedCode != null) {
                                msg = "Google Play 找不到或無法販售商品 [" + cleanId + "] (" + unfetchedName + "): " + unfetchedHint;
                            } else {
                                msg = "Google Play 未回傳商品 [" + cleanId + "]（請確認商品已於 Play Console 啟用且使用來自測試軌道的簽章版本）";
                            }
                            dispatchBillingResultToJs(
                                cleanId,
                                jsProductType,
                                "product_unavailable",
                                null,
                                msg,
                                "query_product",
                                qCode,
                                qCodeName,
                                unfetchedCode,
                                unfetchedName,
                                qDbg
                            );
                            return;
                        }

                        ProductDetails details = productDetailsList.get(0);
                        BillingFlowParams.ProductDetailsParams.Builder pdParamsBuilder =
                            BillingFlowParams.ProductDetailsParams.newBuilder()
                                .setProductDetails(details);

                        if (isSub) {
                            List<ProductDetails.SubscriptionOfferDetails> offers =
                                details.getSubscriptionOfferDetails();
                            if (offers == null || offers.isEmpty()) {
                                dispatchBillingResultToJs(
                                    cleanId,
                                    jsProductType,
                                    "product_unavailable",
                                    null,
                                    "訂閱商品 [" + cleanId + "] 尚未設定有效 Base Plan / Offer (NO_ELIGIBLE_OFFER)",
                                    "query_offer",
                                    0,
                                    "OK",
                                    UnfetchedProduct.StatusCode.NO_ELIGIBLE_OFFER,
                                    "NO_ELIGIBLE_OFFER",
                                    null
                                );
                                return;
                            }
                            pdParamsBuilder.setOfferToken(offers.get(0).getOfferToken());
                        }

                        BillingFlowParams.Builder flowBuilder = BillingFlowParams.newBuilder()
                            .setProductDetailsParamsList(
                                Collections.singletonList(pdParamsBuilder.build())
                            );
                        if (cleanObfuscatedUid != null) {
                            // P0-12 FIX: Bind purchase flow to the logged-in Supabase account UID
                            flowBuilder.setObfuscatedAccountId(cleanObfuscatedUid);
                        }
                        BillingFlowParams flowParams = flowBuilder.build();

                        runOnUiThread(() -> {
                            try {
                                markInternalSystemFlowLaunched();
                                BillingResult launchRes =
                                    billingClient.launchBillingFlow(MainActivity.this, flowParams);
                                int respCode = launchRes.getResponseCode();
                                if (respCode == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                                    recoverAlreadyOwnedPurchase(cleanId, jsProductType);
                                } else if (respCode != BillingClient.BillingResponseCode.OK) {
                                    String respName = billingResponseCodeToName(respCode);
                                    String dbg = launchRes.getDebugMessage();
                                    dispatchBillingResultToJs(
                                        cleanId,
                                        jsProductType,
                                        "product_unavailable",
                                        null,
                                        "無法喚醒 Google Play 結帳面板 [" + cleanId + "] (" + respName + " / " + respCode + ")"
                                            + (dbg != null && !dbg.isEmpty() ? ": " + dbg : ""),
                                        "launch_flow",
                                        respCode,
                                        respName,
                                        null,
                                        null,
                                        dbg
                                    );
                                }
                            } catch (Throwable t) {
                                dispatchBillingResultToJs(
                                    cleanId,
                                    jsProductType,
                                    "product_unavailable",
                                    null,
                                    "呼叫 Google Play launchBillingFlow 發生例外: " + t.getMessage(),
                                    "launch_flow",
                                    -999,
                                    "INTERNAL_EXCEPTION",
                                    null,
                                    null,
                                    t.getClass().getSimpleName() + ": " + t.getMessage()
                                );
                            }
                        });
                    });
                } catch (Throwable t) {
                    dispatchBillingResultToJs(
                        cleanId,
                        jsProductType,
                        "product_unavailable",
                        null,
                        "查詢 Google Play 商品過程發生例外: " + t.getMessage(),
                        "query_product",
                        -999,
                        "INTERNAL_EXCEPTION",
                        null,
                        null,
                        t.getClass().getSimpleName() + ": " + t.getMessage()
                    );
                }
            },
            (connCode, connDbg) -> {
                String codeName = billingResponseCodeToName(connCode);
                String extraHint = connCode == BillingClient.BillingResponseCode.BILLING_UNAVAILABLE
                    ? "（請確認裝置已安裝並登入 Google Play 商店，且地區支援 Google Play 內購）"
                    : (connCode == BillingClient.BillingResponseCode.SERVICE_TIMEOUT
                        ? "（Google Play 服務連線逾時）"
                        : "");
                String msg = "Google Play 服務無法連線 (" + codeName + " / " + connCode + ")"
                    + extraHint
                    + (connDbg != null && !connDbg.isEmpty() ? ": " + connDbg : "");
                dispatchBillingResultToJs(
                    cleanId,
                    jsProductType,
                    "product_unavailable",
                    null,
                    msg,
                    "connect",
                    connCode,
                    codeName,
                    null,
                    null,
                    connDbg
                );
            }
        );
    }

    private String extractPurchaseObfuscatedAccountId(Purchase p) {
        if (p == null) return "";
        try {
            AccountIdentifiers ids = p.getAccountIdentifiers();
            if (ids == null) return "";
            String raw = ids.getObfuscatedAccountId();
            return raw != null ? raw.trim() : "";
        } catch (Throwable ignored) {
            return "";
        }
    }

    /**
     * 當發生 `ITEM_ALREADY_OWNED`（例如上次結帳瞬間斷線尚未 consumeAsync）時自動補消耗並發貨，徹底杜絕「已擁有此商品」卡單！
     * 同時比對 Purchase 內建的 obfuscatedAccountId，嚴格防止同手機小帳盜領主帳號的已購買商品！
     */
    private void recoverAlreadyOwnedPurchase(String productId, String jsProductType) {
        final boolean isSub = "subs".equalsIgnoreCase(jsProductType) || "mochi_vip_monthly".equals(productId);
        final String queryType = isSub ? BillingClient.ProductType.SUBS : BillingClient.ProductType.INAPP;
        ensureBillingConnected(
            () -> {
                QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(queryType)
                    .build();
                billingClient.queryPurchasesAsync(params, (res, list) -> {
                    int rc = res.getResponseCode();
                    String rcName = billingResponseCodeToName(rc);
                    String dbg = res.getDebugMessage();
                    if (rc == BillingClient.BillingResponseCode.OK && list != null) {
                        for (Purchase p : list) {
                            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED
                                && p.getProducts() != null
                                && p.getProducts().contains(productId)) {
                                String purchaseOwnerUid = extractPurchaseObfuscatedAccountId(p);
                                if (activeBillingObfuscatedAccountId != null
                                    && !activeBillingObfuscatedAccountId.isEmpty()
                                    && !purchaseOwnerUid.isEmpty()
                                    && !activeBillingObfuscatedAccountId.equals(purchaseOwnerUid)) {
                                    dispatchBillingResultToJs(
                                        productId,
                                        jsProductType,
                                        "product_unavailable",
                                        null,
                                        "此購買憑證已綁定同裝置的其他帳號，無法於目前帳號恢復或重複解鎖！請切換回原購買帳號。",
                                        "account_binding_check",
                                        BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED,
                                        "BOUND_TO_OTHER_ACCOUNT",
                                        null,
                                        null,
                                        dbg
                                    );
                                    return;
                                }
                                handleVerifiedPurchase(p);
                                return;
                            }
                        }
                        dispatchBillingResultToJs(
                            productId,
                            jsProductType,
                            "product_unavailable",
                            null,
                            "Google Play 回報已擁有商品 [" + productId + "]，但暫無待處理憑證，請點選「恢復購買」同步",
                            "recover_owned",
                            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED,
                            "ITEM_ALREADY_OWNED",
                            null,
                            null,
                            dbg
                        );
                    } else {
                        dispatchBillingResultToJs(
                            productId,
                            jsProductType,
                            "product_unavailable",
                            null,
                            "補領已購買商品 [" + productId + "] 查詢失敗 (" + rcName + " / " + rc + ")",
                            "recover_owned",
                            rc,
                            rcName,
                            null,
                            null,
                            dbg
                        );
                    }
                });
            },
            (connCode, connDbg) -> {
                String codeName = billingResponseCodeToName(connCode);
                dispatchBillingResultToJs(
                    productId,
                    jsProductType,
                    "product_unavailable",
                    null,
                    "補領商品時 Google Play 服務未連線 (" + codeName + " / " + connCode + ")",
                    "recover_owned",
                    connCode,
                    codeName,
                    null,
                    null,
                    connDbg
                );
            }
        );
    }

    /**
     * 處理已完成付款的 Purchase：先將 purchaseToken 送交後端驗證與入帳，
     * 確認成功後再由前端呼叫 finishVerifiedPurchase 執行含指數退避重試的 acknowledgePurchase / consumeAsync。
     */
    private void handleVerifiedPurchase(Purchase purchase) {
        if (purchase == null) {
            return;
        }
        int state = purchase.getPurchaseState();
        List<String> skus = purchase.getProducts();
        final String sku = (skus != null && !skus.isEmpty())
            ? skus.get(0)
            : activeBillingProductId;
        final boolean isSub = "mochi_vip_monthly".equals(sku);

        if (state == Purchase.PurchaseState.PENDING) {
            dispatchBillingResultToJs(
                sku,
                isSub ? "subs" : "inapp",
                "product_unavailable",
                null,
                "交易處理中（超商／延遲付款待入帳確認，完成付款後將自動發貨）",
                "purchase_pending",
                null,
                "PURCHASE_PENDING",
                null,
                null,
                null
            );
            return;
        }
        if (state != Purchase.PurchaseState.PURCHASED) {
            dispatchBillingResultToJs(
                sku,
                isSub ? "subs" : "inapp",
                "product_unavailable",
                null,
                "未知的購買狀態碼: " + state,
                "purchase_updated",
                state,
                "UNSPECIFIED_STATE",
                null,
                null,
                null
            );
            return;
        }

        final String token = purchase.getPurchaseToken();
        if (token == null || token.trim().isEmpty()) {
            dispatchBillingResultToJs(
                sku,
                isSub ? "subs" : "inapp",
                "product_unavailable",
                null,
                "未取得有效的 Google Play purchaseToken，已拒絕發貨",
                "purchase_token_missing",
                -1,
                "MISSING_PURCHASE_TOKEN",
                null,
                null,
                null
            );
            return;
        }
        // 先將 purchaseToken 送交後端驗證與入帳，確認成功後再由前端呼叫 finishVerifiedPurchase 進行 consume / acknowledge
        dispatchBillingResultToJs(sku, isSub ? "subs" : "inapp", "purchased", token, null);
    }

    /**
     * 後端驗證並入帳完成後，才執行 Google Play 的 acknowledgePurchase (subs 與非消耗型永久限定角色 inapp_ack) 或 consumeAsync (消耗型 inapp)，
     * 避免先消耗卻因斷網或驗證失敗造成掉單，同時確保永久解鎖角色（如 char_obo_owl）保留於 Google Play 擁有權紀錄並支援恢復購買！
     */
    public void finishVerifiedNativePurchase(String productType, String purchaseToken) {
        if (purchaseToken == null || purchaseToken.trim().isEmpty()) return;
        final String cleanToken = purchaseToken.trim();
        final boolean shouldAcknowledge =
            "subs".equalsIgnoreCase(productType)
                || "inapp_ack".equalsIgnoreCase(productType)
                || "non_consumable".equalsIgnoreCase(productType);
        markTokenGrantedLocally(cleanToken);
        finishVerifiedNativePurchaseWithRetry(shouldAcknowledge, cleanToken, 1);
    }

    // P0-6 FIX: Exponential backoff retry for BOTH acknowledgePurchase (prevents 72h Google Play auto-refund) and consumeAsync (prevents ITEM_ALREADY_OWNED lock)
    private void finishVerifiedNativePurchaseWithRetry(
        boolean shouldAcknowledge,
        String cleanToken,
        int attempt
    ) {
        final int maxAttempts = 4;
        ensureBillingConnected(
            () -> {
                if (shouldAcknowledge) {
                    AcknowledgePurchaseParams ackParams = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(cleanToken)
                        .build();
                    billingClient.acknowledgePurchase(ackParams, res -> {
                        int rc = res.getResponseCode();
                        if (rc != BillingClient.BillingResponseCode.OK
                            && rc != BillingClient.BillingResponseCode.ITEM_NOT_OWNED
                            && attempt < maxAttempts) {
                            billingRetryHandler.postDelayed(
                                () -> finishVerifiedNativePurchaseWithRetry(true, cleanToken, attempt + 1),
                                1500L * attempt
                            );
                        }
                    });
                } else {
                    ConsumeParams cp = ConsumeParams.newBuilder()
                        .setPurchaseToken(cleanToken)
                        .build();
                    billingClient.consumeAsync(cp, (res, outToken) -> {
                        int rc = res.getResponseCode();
                        if (rc != BillingClient.BillingResponseCode.OK
                            && rc != BillingClient.BillingResponseCode.ITEM_NOT_OWNED
                            && attempt < maxAttempts) {
                            billingRetryHandler.postDelayed(
                                () -> finishVerifiedNativePurchaseWithRetry(false, cleanToken, attempt + 1),
                                1500L * attempt
                            );
                        }
                    });
                }
            },
            (connCode, connDbg) -> {
                if (attempt < maxAttempts) {
                    billingRetryHandler.postDelayed(
                        () -> finishVerifiedNativePurchaseWithRetry(shouldAcknowledge, cleanToken, attempt + 1),
                        1500L * attempt
                    );
                }
            }
        );
    }

    /**
     * 啟動時與點擊「🔄 恢復購買」時，呼叫 `queryPurchasesAsync` 檢查有效訂閱 (`SUBS`) 與未消耗單次購買 (`INAPP`)
     * 回傳每筆訂單的 productId / productType / purchaseToken 供前端強制送交後端 verify-play-purchase 驗單！
     */
    public void restoreNativePurchases() {
        ensureBillingConnected(
            () -> {
                try {
                    QueryPurchasesParams subsParams = QueryPurchasesParams.newBuilder()
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build();

                    billingClient.queryPurchasesAsync(subsParams, (subsRes, subsList) -> {
                        boolean foundActiveVip = false;
                        final List<String> restoredSkus = new ArrayList<>();
                        final List<JSONObject> restoredPurchases = new ArrayList<>();
                        int subsRc = subsRes.getResponseCode();
                        String subsDbg = subsRes.getDebugMessage();

                        if (subsRc == BillingClient.BillingResponseCode.OK && subsList != null) {
                            for (Purchase p : subsList) {
                                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                    String pToken = p.getPurchaseToken();
                                    List<String> prods = p.getProducts();
                                    if (prods != null && prods.contains("mochi_vip_monthly") && pToken != null && !pToken.trim().isEmpty()) {
                                        foundActiveVip = true;
                                        restoredSkus.add("mochi_vip_monthly");
                                        try {
                                            JSONObject item = new JSONObject();
                                            item.put("productId", "mochi_vip_monthly");
                                            item.put("productType", "subs");
                                            item.put("purchaseToken", pToken.trim());
                                            String subOwnerUid = extractPurchaseObfuscatedAccountId(p);
                                            if (!subOwnerUid.isEmpty()) {
                                                item.put("obfuscatedAccountId", subOwnerUid);
                                            }
                                            restoredPurchases.add(item);
                                        } catch (Throwable ignored) {
                                        }
                                    }
                                }
                            }
                        }

                        final boolean finalActiveVip = foundActiveVip;
                        QueryPurchasesParams inappParams = QueryPurchasesParams.newBuilder()
                            .setProductType(BillingClient.ProductType.INAPP)
                            .build();

                        billingClient.queryPurchasesAsync(inappParams, (inappRes, inappList) -> {
                            int inappRc = inappRes.getResponseCode();
                            String inappDbg = inappRes.getDebugMessage();
                            if (inappRc == BillingClient.BillingResponseCode.OK && inappList != null) {
                                for (Purchase p : inappList) {
                                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                        final String pToken = p.getPurchaseToken();
                                        final List<String> prods = p.getProducts();
                                        if (prods != null && pToken != null && !pToken.trim().isEmpty()) {
                                            for (String sku : prods) {
                                                restoredSkus.add(sku);
                                                try {
                                                    JSONObject item = new JSONObject();
                                                    item.put("productId", sku);
                                                    item.put("productType", "inapp");
                                                    item.put("purchaseToken", pToken.trim());
                                                    String inappOwnerUid = extractPurchaseObfuscatedAccountId(p);
                                                    if (!inappOwnerUid.isEmpty()) {
                                                        item.put("obfuscatedAccountId", inappOwnerUid);
                                                    }
                                                    restoredPurchases.add(item);
                                                } catch (Throwable ignored) {
                                                }
                                            }
                                        }
                                    }
                                }
                            }

                            if (subsRc != BillingClient.BillingResponseCode.OK || inappRc != BillingClient.BillingResponseCode.OK) {
                                int errRc = subsRc != BillingClient.BillingResponseCode.OK ? subsRc : inappRc;
                                String errName = billingResponseCodeToName(errRc);
                                String errDbg = subsRc != BillingClient.BillingResponseCode.OK ? subsDbg : inappDbg;
                                dispatchBillingRestoreToJs(
                                    finalActiveVip,
                                    restoredSkus,
                                    restoredPurchases,
                                    false,
                                    "查詢 Google Play 購買紀錄失敗 (" + errName + " / " + errRc + ")"
                                        + (errDbg != null && !errDbg.isEmpty() ? ": " + errDbg : ""),
                                    errRc,
                                    errName,
                                    errDbg
                                );
                            } else {
                                dispatchBillingRestoreToJs(
                                    finalActiveVip,
                                    restoredSkus,
                                    restoredPurchases,
                                    true,
                                    null,
                                    0,
                                    "OK",
                                    null
                                );
                            }
                        });
                    });
                } catch (Throwable t) {
                    dispatchBillingRestoreToJs(
                        false,
                        Collections.emptyList(),
                        Collections.emptyList(),
                        false,
                        "恢復購買過程發生例外: " + t.getMessage(),
                        -999,
                        "INTERNAL_EXCEPTION",
                        t.getClass().getSimpleName() + ": " + t.getMessage()
                    );
                }
            },
            (connCode, connDbg) -> {
                String codeName = billingResponseCodeToName(connCode);
                dispatchBillingRestoreToJs(
                    false,
                    Collections.emptyList(),
                    Collections.emptyList(),
                    false,
                    "恢復購買失敗：Google Play 服務未連線 (" + codeName + " / " + connCode + ")"
                        + (connDbg != null && !connDbg.isEmpty() ? ": " + connDbg : ""),
                    connCode,
                    codeName,
                    connDbg
                );
            }
        );
    }

    /**
     * P3-5 FIX: Query localized regional prices from Google Play Billing for all store SKUs
     * and dispatch `chibimate-billing-prices` event to JS so store cards show real local currency prices.
     */
    public void queryNativeProductPrices() {
        ensureBillingConnected(
            () -> {
                try {
                    final JSONObject priceMap = new JSONObject();

                    List<QueryProductDetailsParams.Product> subProducts = new ArrayList<>();
                    subProducts.add(
                        QueryProductDetailsParams.Product.newBuilder()
                            .setProductId("mochi_vip_monthly")
                            .setProductType(BillingClient.ProductType.SUBS)
                            .build()
                    );
                    QueryProductDetailsParams subQuery = QueryProductDetailsParams.newBuilder()
                        .setProductList(subProducts)
                        .build();

                    List<QueryProductDetailsParams.Product> inappProducts = new ArrayList<>();
                    String[] inappSkus = new String[]{
                        "char_obo_owl",
                        "summon_ticket_1",
                        "summon_ticket_5",
                        "fish_pack_small",
                        "fish_pack_large"
                    };
                    for (String sku : inappSkus) {
                        inappProducts.add(
                            QueryProductDetailsParams.Product.newBuilder()
                                .setProductId(sku)
                                .setProductType(BillingClient.ProductType.INAPP)
                                .build()
                        );
                    }
                    QueryProductDetailsParams inappQuery = QueryProductDetailsParams.newBuilder()
                        .setProductList(inappProducts)
                        .build();

                    billingClient.queryProductDetailsAsync(subQuery, (subRes, subResult) -> {
                        if (subRes.getResponseCode() == BillingClient.BillingResponseCode.OK
                            && subResult != null
                            && subResult.getProductDetailsList() != null) {
                            for (ProductDetails pd : subResult.getProductDetailsList()) {
                                List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
                                if (offers != null && !offers.isEmpty()) {
                                    ProductDetails.PricingPhases phases = offers.get(0).getPricingPhases();
                                    if (phases != null && phases.getPricingPhaseList() != null && !phases.getPricingPhaseList().isEmpty()) {
                                        List<ProductDetails.PricingPhase> phaseList = phases.getPricingPhaseList();
                                        String formatted = phaseList.get(phaseList.size() - 1).getFormattedPrice();
                                        if (formatted != null && !formatted.trim().isEmpty()) {
                                            try {
                                                priceMap.put(pd.getProductId(), formatted.trim() + " / mo");
                                            } catch (Throwable ignored) {}
                                        }
                                    }
                                }
                            }
                        }

                        billingClient.queryProductDetailsAsync(inappQuery, (inRes, inResult) -> {
                            if (inRes.getResponseCode() == BillingClient.BillingResponseCode.OK
                                && inResult != null
                                && inResult.getProductDetailsList() != null) {
                                for (ProductDetails pd : inResult.getProductDetailsList()) {
                                    ProductDetails.OneTimePurchaseOfferDetails offer = pd.getOneTimePurchaseOfferDetails();
                                    if (offer != null && offer.getFormattedPrice() != null && !offer.getFormattedPrice().trim().isEmpty()) {
                                        try {
                                            priceMap.put(pd.getProductId(), offer.getFormattedPrice().trim());
                                        } catch (Throwable ignored) {}
                                    }
                                }
                            }
                            dispatchBillingPricesToJs(priceMap);
                        });
                    });
                } catch (Throwable t) {
                    dispatchBillingPricesToJs(new JSONObject());
                }
            },
            (connCode, connDbg) -> dispatchBillingPricesToJs(new JSONObject())
        );
    }

    private void dispatchBillingPricesToJs(JSONObject priceMap) {
        try {
            JSONObject detail = new JSONObject();
            detail.put("prices", priceMap != null ? priceMap : new JSONObject());
            final String js = "window.dispatchEvent(new CustomEvent('chibimate-billing-prices',{detail:" + detail.toString() + "}));";
            runOnUiThread(() -> {
                try {
                    if (webView != null) {
                        webView.evaluateJavascript(js, null);
                    }
                } catch (Throwable ignored) {}
            });
        } catch (Throwable ignored) {}
    }

    private void dispatchBillingResultToJs(
        String productId,
        String productType,
        String status,
        String purchaseToken,
        String message
    ) {
        dispatchBillingResultToJs(
            productId,
            productType,
            status,
            purchaseToken,
            message,
            null,
            null,
            null,
            null,
            null,
            null
        );
    }

    private void dispatchBillingResultToJs(
        String productId,
        String productType,
        String status,
        String purchaseToken,
        String message,
        String stage,
        Integer errorCode,
        String errorCodeName,
        Integer unfetchedStatusCode,
        String unfetchedReason,
        String debugMessage
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                JSONObject detail = new JSONObject();
                detail.put("productId", productId != null ? productId : "");
                detail.put("productType", productType != null ? productType : "inapp");
                detail.put("status", status != null ? status : "product_unavailable");
                if (purchaseToken != null) detail.put("purchaseToken", purchaseToken);
                if (message != null) detail.put("message", message);
                if (stage != null) detail.put("stage", stage);
                if (errorCode != null) detail.put("errorCode", errorCode.intValue());
                if (errorCodeName != null) detail.put("errorCodeName", errorCodeName);
                if (unfetchedStatusCode != null) detail.put("unfetchedStatusCode", unfetchedStatusCode.intValue());
                if (unfetchedReason != null) detail.put("unfetchedReason", unfetchedReason);
                if (debugMessage != null && !debugMessage.isEmpty()) detail.put("debugMessage", debugMessage);
                try {
                    detail.put("env", new JSONObject(getBillingDiagnosticsJson()));
                } catch (Throwable ignored) {
                }

                String js = "window.dispatchEvent(new CustomEvent('chibimate-billing-result', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    private void dispatchBillingRestoreToJs(boolean hasActiveVipSub, List<String> restoredProducts) {
        dispatchBillingRestoreToJs(hasActiveVipSub, restoredProducts, Collections.emptyList(), true, null, 0, "OK", null);
    }

    private void dispatchBillingRestoreToJs(
        boolean hasActiveVipSub,
        List<String> restoredProducts,
        List<JSONObject> restoredPurchases,
        boolean success,
        String errorMessage,
        Integer errorCode,
        String errorCodeName,
        String debugMessage
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                JSONObject detail = new JSONObject();
                detail.put("hasActiveVipSub", hasActiveVipSub);
                detail.put("success", success);
                JSONArray arr = new JSONArray();
                if (restoredProducts != null) {
                    for (String s : restoredProducts) {
                        arr.put(s);
                    }
                }
                detail.put("restoredProducts", arr);
                JSONArray purchArr = new JSONArray();
                if (restoredPurchases != null) {
                    for (JSONObject pObj : restoredPurchases) {
                        purchArr.put(pObj);
                    }
                }
                detail.put("restoredPurchases", purchArr);
                if (errorMessage != null) detail.put("errorMessage", errorMessage);
                if (errorCode != null) detail.put("errorCode", errorCode.intValue());
                if (errorCodeName != null) detail.put("errorCodeName", errorCodeName);
                if (debugMessage != null && !debugMessage.isEmpty()) detail.put("debugMessage", debugMessage);
                try {
                    detail.put("env", new JSONObject(getBillingDiagnosticsJson()));
                } catch (Throwable ignored) {
                }

                String js = "window.dispatchEvent(new CustomEvent('chibimate-billing-restore', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingDeepLinkIntent(intent);
    }

    public void markInternalSystemFlowLaunched() {
        internalSystemFlowUntilElapsedMs = SystemClock.elapsedRealtime() + 2500L;
    }

    public void requestNotificationPermissionSafely() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> {
                    try {
                        isRequestingSystemPermission = true;
                        ActivityCompat.requestPermissions(
                            MainActivity.this,
                            new String[]{Manifest.permission.POST_NOTIFICATIONS},
                            4289
                        );
                    } catch (Throwable ignored) {
                        isRequestingSystemPermission = false;
                    }
                });
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        @NonNull String[] permissions,
        @NonNull int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        isRequestingSystemPermission = false;
    }

    public void refreshFocusKeepScreenOnFromPrefs() {
        runOnUiThread(() -> {
            try {
                DesktopPetStorage.FocusState focus = DesktopPetStorage.loadFocusState(this);
                boolean keepAwake = focus != null && focus.isFocusModeActive && !focus.isFocusPaused;
                if (keepAwake) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            } catch (Throwable ignored) {
            }
        });
    }

    public int consumePendingDistractionPauseSec() {
        int val = pendingDistractionPausedSec;
        pendingDistractionPausedSec = -1;
        return val;
    }

    private boolean handleFocusDistractionExitIfNeeded() {
        try {
            DesktopPetStorage.FocusState focus = DesktopPetStorage.loadFocusState(this);
            if (focus == null || !focus.isFocusModeActive) {
                return false;
            }
            int remainingSec;
            if (!focus.isFocusPaused) {
                long remMs = focus.focusEndTimeMillis - System.currentTimeMillis();
                if (remMs <= 0L) {
                    return false;
                }
                remainingSec = Math.max(1, (int) Math.ceil(remMs / 1000.0));
                DesktopPetStorage.pauseActiveFocusSessionInPrefs(this, remainingSec);
                FocusAlarmReceiver.cancelScheduledCompletionAlarm(this);
                pendingDistractionPausedSec = remainingSec;
                runOnUiThread(() -> {
                    try {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } catch (Throwable ignored) {
                    }
                });
                if (webView != null) {
                    final int capturedSec = remainingSec;
                    webView.post(() -> {
                        try {
                            webView.evaluateJavascript(
                                "window.dispatchEvent(new CustomEvent('chibimate-pomodoro-distraction-pause', { detail: { remainingSeconds: "
                                    + capturedSec
                                    + " } }));",
                                null
                            );
                        } catch (Throwable ignored) {
                        }
                    });
                }
            } else {
                remainingSec = focus.focusPausedRemainingSec;
                if (remainingSec <= 0) {
                    return false;
                }
            }

            String mmss = String.format(Locale.US, "%02d:%02d", remainingSec / 60, remainingSec % 60);
            String titleTemplate = (focus.pauseNotifTitle != null && !focus.pauseNotifTitle.isEmpty())
                ? focus.pauseNotifTitle
                : "⏸ 番茄鐘倒數已暫停（{time}）";
            String notifTitle = titleTemplate.replace("{time}", mmss);
            FocusAlarmReceiver.showFocusPausedDistractionNotification(
                this,
                notifTitle,
                focus.pauseNotifBody,
                focus.pauseNotifAction
            );
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        isActivityInForeground = true;
        isAdMobFullScreenShowing = false;
        isRequestingSystemPermission = false;
        internalSystemFlowUntilElapsedMs = 0L;
        FocusAlarmReceiver.cancelFocusPausedDistractionNotification(this);
        // 當玩家進入或停留在 ChibiMate App 內部時（Foreground 前景）：
        // 自動通知 FloatingPetService 將系統懸浮窗設為暫時隱藏 (View.GONE)，避免與主畫面大隻桌寵重疊！
        FloatingPetService.notifyAppForegroundState(this, true);
        hideSystemBars();
        refreshFocusKeepScreenOnFromPrefs();
        syncAuthoritativeServerTimeAsync(null);
        if (topBannerAdView != null && isTopBannerVisible) {
            try {
                topBannerAdView.resume();
            } catch (Throwable ignored) {
            }
        }
        if (webView != null) {
            final int pausedSecSnapshot = pendingDistractionPausedSec;
            webView.post(() -> {
                try {
                    if (pausedSecSnapshot > 0) {
                        webView.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('chibimate-pomodoro-distraction-pause', { detail: { remainingSeconds: "
                                + pausedSecSnapshot
                                + " } }));",
                            null
                        );
                    }
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('chibimate-native-resume'));",
                        null
                    );
                } catch (Throwable ignored) {
                }
            });
        }
    }

    @Override
    protected void onPause() {
        if (topBannerAdView != null) {
            try {
                topBannerAdView.pause();
            } catch (Throwable ignored) {
            }
        }
        super.onPause();
        // 當玩家離開 ChibiMate App 退回手機桌面或切換到其他 App 時（onPause 背景狀態）：
        // 若已開啟桌面懸浮模式，立刻自動將系統懸浮窗恢復為顯示 (View.VISIBLE)！
        if (!isAdMobFullScreenShowing) {
            FloatingPetService.notifyAppForegroundState(this, false);
        }
    }

    @Override
    protected void onDestroy() {
        if (userPresentReceiver != null) {
            try {
                unregisterReceiver(userPresentReceiver);
            } catch (Throwable ignored) {
            }
            userPresentReceiver = null;
        }
        try {
            billingRetryHandler.removeCallbacksAndMessages(null);
        } catch (Throwable ignored) {
        }
        try {
            if (billingClient != null) {
                billingClient.endConnection();
                billingClient = null;
            }
        } catch (Throwable ignored) {
        }
        if (topBannerAdView != null) {
            try {
                topBannerAdView.destroy();
            } catch (Throwable ignored) {
            }
            topBannerAdView = null;
        }
        // P2-10 FIX: Properly detach & destroy WebView to prevent Chromium renderer/memory leaks
        if (webView != null) {
            try {
                if (rootLayout != null) {
                    rootLayout.removeView(webView);
                }
                webView.stopLoading();
                webView.setWebChromeClient(null);
                webView.setWebViewClient(new WebViewClient());
                webView.removeJavascriptInterface("DesktopPetNative");
                webView.destroy();
            } catch (Throwable ignored) {
            }
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    protected void onStop() {
        super.onStop();
        isActivityInForeground = false;
        // 雙重保險：進入 onStop 背景狀態時確保系統懸浮窗恢復為顯示 (View.VISIBLE)
        if (!isAdMobFullScreenShowing) {
            FloatingPetService.notifyAppForegroundState(this, false);
        }
        boolean suppressed = isChangingConfigurations()
            || isAdMobFullScreenShowing
            || isRequestingSystemPermission
            || (SystemClock.elapsedRealtime() < internalSystemFlowUntilElapsedMs);
        if (!suppressed) {
            boolean interactive = true;
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                interactive = (pm == null) || pm.isInteractive();
            } catch (Throwable ignored) {
            }
            if (interactive) {
                boolean handledFocus = handleFocusDistractionExitIfNeeded();
                if (!handledFocus && webView != null) {
                    try {
                        webView.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('chibimate-native-screen-off'));",
                            null
                        );
                    } catch (Throwable ignored) {
                    }
                }
            } else if (webView != null) {
                try {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('chibimate-native-screen-off'));",
                        null
                    );
                } catch (Throwable ignored) {
                }
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    /**
     * 100% 沉浸式全螢幕（Immersive Sticky Mode）：
     * 同時隱藏頂部狀態列 statusBars() 與底部回主頁導航列 navigationBars()，
     * 並設定 BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE（僅從螢幕最邊緣滑動時短暫半透明浮出，幾秒後自動收起）。
     */
    private void hideSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) return;
            View decorView = window.getDecorView();
            if (decorView == null) return;

            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, decorView);
            if (controller != null) {
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
                controller.hide(WindowInsetsCompat.Type.systemBars());
                controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } catch (Throwable ignored) {
        }
    }

    private String guessMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private GoogleSignInClient buildGoogleSignInClient(String serverClientId) {
        String resolvedClientId = (serverClientId != null && !serverClientId.trim().isEmpty())
            ? serverClientId.trim()
            : DEFAULT_WEB_CLIENT_ID;
        if (resolvedClientId.isEmpty() || resolvedClientId.contains("YOUR_GOOGLE_WEB_CLIENT_ID")) {
            try {
                String fromRes = getString(R.string.default_web_client_id);
                if (fromRes != null && !fromRes.trim().isEmpty() && !fromRes.contains("YOUR_GOOGLE_WEB_CLIENT_ID")) {
                    resolvedClientId = fromRes.trim();
                }
            } catch (Throwable ignored) {
            }
        }
        GoogleSignInOptions.Builder gsoBuilder = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestEmail()
            .requestProfile();
        if (!resolvedClientId.isEmpty()) {
            gsoBuilder.requestIdToken(resolvedClientId);
        }
        GoogleSignInOptions gso = gsoBuilder.build();
        return GoogleSignIn.getClient(this, gso);
    }

    

    /**
     * 啟動 Android 系統原生 Google 登入面板（先執行 signOut 確保每次點擊皆乾淨彈出底部 Google 帳號選擇器）
     */
    public void launchNativeGoogleSignIn(String serverClientId) {
        runOnUiThread(() -> {
            try {
                GoogleSignInClient client = buildGoogleSignInClient(serverClientId);
                client.signOut().addOnCompleteListener(this, task -> {
                    try {
                        markInternalSystemFlowLaunched();
                        Intent signInIntent = client.getSignInIntent();
                        startActivityForResult(signInIntent, RC_GOOGLE_SIGN_IN);
                    } catch (Throwable t) {
                        dispatchNativeGoogleResultToJs(false, null, null, null, null, -1, t.getMessage());
                    }
                });
            } catch (Throwable t) {
                dispatchNativeGoogleResultToJs(false, null, null, null, null, -1, t.getMessage());
            }
        });
    }

    /**
     * 打開 Android 系統 Chrome Custom Tabs 進行 Google OAuth 保底授權（共用手機 Chrome 已登入的 Google 帳號）
     */
    public void openChromeCustomTab(String url) {
        if (url == null || url.trim().isEmpty()) return;
        runOnUiThread(() -> {
            markInternalSystemFlowLaunched();
            Uri uri = Uri.parse(url.trim());
            try {
                CustomTabsIntent customTabsIntent = new CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .build();
                customTabsIntent.launchUrl(this, uri);
            } catch (Throwable fallbackErr) {
                try {
                    Intent browserIntent = new Intent(Intent.ACTION_VIEW, uri);
                    browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(browserIntent);
                } catch (Throwable ignored) {
                }
            }
        });
    }

    private void handleIncomingDeepLinkIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;
        String url = data.toString();
        if (url == null || !url.startsWith("chibimate://")) return;
        // P1-25 FIX: Avoid double-dispatching deep links on cold start; queue until onPageFinished if page not loaded yet
        if (isWebViewPageLoaded && webView != null) {
            pendingDeepLinkUrl = null;
            dispatchDeepLinkToWebView(url);
        } else {
            pendingDeepLinkUrl = url;
        }
    }

    private void dispatchDeepLinkToWebView(String url) {
        if (webView == null || url == null) return;
        webView.post(() -> {
            try {
                JSONObject detail = new JSONObject();
                detail.put("url", url);
                String js =
                    "(function(){"
                    + "var payload = " + detail.toString() + ";"
                    + "if (typeof window.__chibimateHandleDeepLink === 'function') {"
                    + "  window.__chibimateHandleDeepLink(payload.url);"
                    + "}"
                    + "window.dispatchEvent(new CustomEvent('chibimate-deep-link', { detail: payload }));"
                    + "})();";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    /**
     * 登出原生 Google Sign-In 狀態，以便下次切換帳號
     */
    public void signOutNativeGoogle(String serverClientId) {
        // P1-8 FIX: Clear SSV user_id immediately on sign-out so previous user never receives next user's ad rewards
        this.currentSsvUserId = "";
        runOnUiThread(() -> {
            try {
                GoogleSignInClient client = buildGoogleSignInClient(serverClientId);
                client.signOut();
            } catch (Throwable ignored) {
            }
        });
    }

    private void dispatchNativeGoogleResultToJs(
        boolean success,
        String idToken,
        String email,
        String displayName,
        String photoUrl,
        int statusCode,
        String errorMessage
    ) {
        if (webView == null) return;
        webView.post(() -> {
            try {
                JSONObject detail = new JSONObject();
                detail.put("success", success);
                if (idToken != null) detail.put("idToken", idToken);
                if (email != null) detail.put("email", email);
                if (displayName != null) detail.put("displayName", displayName);
                if (photoUrl != null) detail.put("photoUrl", photoUrl);
                detail.put("statusCode", statusCode);
                if (errorMessage != null) detail.put("error", errorMessage);

                String js = "window.dispatchEvent(new CustomEvent('chibimate-native-google-auth', { detail: "
                    + detail.toString() + " }));";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (uploadMessage != null) {
                uploadMessage.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                uploadMessage = null;
            }
        } else if (requestCode == RC_GOOGLE_SIGN_IN) {
            try {
                Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
                GoogleSignInAccount account = task.getResult(ApiException.class);
                if (account != null && account.getIdToken() != null) {
                    String photo = account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : "";
                    dispatchNativeGoogleResultToJs(
                        true,
                        account.getIdToken(),
                        account.getEmail(),
                        account.getDisplayName(),
                        photo,
                        0,
                        null
                    );
                } else {
                    dispatchNativeGoogleResultToJs(
                        false,
                        null,
                        null,
                        null,
                        null,
                        -2,
                        "未取得 Google idToken，請確認 Google Cloud Console 已建立 Android Client ID 並綁定 SHA-1 指紋"
                    );
                }
            } catch (ApiException e) {
                int code = e.getStatusCode();
                String errMsg = (code == 12501)
                    ? "已取消 Google 帳號選擇"
                    : "NATIVE_FALLBACK_" + code;
                dispatchNativeGoogleResultToJs(false, null, null, null, null, code, errMsg);
            } catch (Throwable t) {
                dispatchNativeGoogleResultToJs(false, null, null, null, null, -1, t.getMessage());
            }
        }
        hideSystemBars();
    }

    /**
     * 將系統返回鍵或側邊滑動返回手勢安全轉發至 React WebView，
     * 觸發前端三層返回堆疊（1. 關閉子彈窗 -> 2. 關閉功能頁回主頁 -> 3. 主頁防誤觸連按兩次退出）。
     */
    public void dispatchSystemBackToWebView() {
        if (webView == null) {
            return;
        }
        webView.post(() -> {
            try {
                String js =
                    "(function(){"
                    + "if (typeof window.__chibimateHandleBackButton === 'function') {"
                    + "  window.__chibimateHandleBackButton();"
                    + "} else {"
                    + "  window.dispatchEvent(new CustomEvent('chibimate-native-back'));"
                    + "}"
                    + "})();";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
            }
        });
    }
}
