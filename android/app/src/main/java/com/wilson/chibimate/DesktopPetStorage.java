package com.wilson.chibimate;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * 負責在 Android 原生層存取角色 4 大透明姿勢立繪（idle / happy / angry / panic）、
 * 角色名稱、專屬稱呼、互動台詞，以及動態桌布與跨 App 懸浮寵的偏好設定。
 */
public class DesktopPetStorage {
    public static final String ACTION_CHIBI_STATE_CHANGED =
        "com.wilson.chibimate.ACTION_CHIBI_STATE_CHANGED";
    private static final String DIR_NAME = "chibi_desktop_pet";
    private static final String PREF_NAME = "chibimate_desktop_pet_prefs";
    public static final int MAX_SAFE_BITMAP_EDGE = 1024;

    private static int calculateInSampleSize(
        BitmapFactory.Options options,
        int reqWidth,
        int reqHeight
    ) {
        final int height = options.outHeight;
        final int width = options.outWidth;
        int inSampleSize = 1;
        if (height > reqHeight || width > reqWidth) {
            int halfHeight = height / 2;
            int halfWidth = width / 2;
            while ((halfHeight / inSampleSize) >= reqHeight
                || (halfWidth / inSampleSize) >= reqWidth) {
                inSampleSize *= 2;
            }
            while ((height / inSampleSize) > reqHeight * 2
                || (width / inSampleSize) > reqWidth * 2) {
                inSampleSize *= 2;
            }
        }
        return Math.max(1, inSampleSize);
    }

    private static Bitmap capBitmapMaxEdge(Bitmap src, int maxEdge) {
        if (src == null) return null;
        int w = src.getWidth();
        int h = src.getHeight();
        if (w <= 0 || h <= 0) return src;
        if (w <= maxEdge && h <= maxEdge) return src;
        float scale = Math.min((float) maxEdge / (float) w, (float) maxEdge / (float) h);
        int nw = Math.max(1, Math.round(w * scale));
        int nh = Math.max(1, Math.round(h * scale));
        try {
            Bitmap scaled = Bitmap.createScaledBitmap(src, nw, nh, true);
            if (scaled != src) {
                src.recycle();
            }
            return scaled;
        } catch (OutOfMemoryError oom) {
            System.gc();
            return src;
        }
    }

    public static void deletePoseFile(Context context, String poseName) {
        if (context == null || poseName == null || poseName.isEmpty()) return;
        try {
            File f = new File(getStorageDir(context), poseName + ".png");
            if (f.exists()) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        } catch (Throwable ignored) {
        }
    }

    public static class PetConfig {
        public String characterId = "oc-mio";
        public String characterName = "Mio Mizuki";
        public String userTitle = "Partner";
        public String language = "en";
        public String wallpaperTheme = "starry"; // "starry" | "campfire"
        public float wallpaperScale = 1.0f;      // 0.6f ~ 1.35f
        public float overlayScale = 0.9f;        // 0.6f ~ 1.2f
        public String backToAppLabel = "";
        public String hidePetLabel = "";
        public String greetingBubble = "";
        public String focusPausedBubble = "";
        public String fallbackBubble = "";
        public String fgNotifChannelName = "";
        public String fgNotifTitle = "";
        public String fgNotifBody = "";
        public String fgNotifStopAction = "";
        public List<String> idleLines = new ArrayList<>();
        public List<String> happyLines = new ArrayList<>();
        public List<String> angryLines = new ArrayList<>();
        public List<String> panicLines = new ArrayList<>();
    }

    public static boolean isChineseDeviceLocale() {
        try {
            String lang = java.util.Locale.getDefault().getLanguage();
            return "zh".equalsIgnoreCase(lang);
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static class FocusState {
        public boolean isFocusModeActive = false;
        public boolean isFocusPaused = false;
        public long focusEndTimeMillis = 0L;
        public int focusPausedRemainingSec = 0;
        public String ambientMode = "none"; // "rain" | "fire" | "none"
        public String focusLabel = "專注中";
        public String focusPausedLabel = "已暫停";
        public String focusCompleteLine = "🎉 專注目標完成囉！回 App 領取小魚乾獎勵吧✨";
        public String pauseNotifTitle = "⏸ 番茄鐘倒數已暫停（{time}）";
        public String pauseNotifBody = "不要分心玩手機喔！快回 ChibiMate 繼續專注🍅";
        public String pauseNotifAction = "▶ 回去繼續專注";
        public List<String> focusScoldLines = new ArrayList<>();
    }

    public static void broadcastChibiStateChanged(Context context) {
        if (context == null) return;
        try {
            Intent intent = new Intent(ACTION_CHIBI_STATE_CHANGED);
            intent.setPackage(context.getPackageName());
            context.sendBroadcast(intent);
        } catch (Throwable ignored) {
        }
    }

    public static File getStorageDir(Context context) {
        File dir = new File(context.getFilesDir(), DIR_NAME);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return dir;
    }

    public static boolean savePoseBase64(Context context, String poseName, String base64Data) {
        if (base64Data == null || base64Data.isEmpty()) return false;
        try {
            String cleanBase64 = base64Data;
            int commaIndex = base64Data.indexOf(',');
            if (commaIndex >= 0) {
                cleanBase64 = base64Data.substring(commaIndex + 1);
            }
            byte[] decoded = Base64.decode(cleanBase64, Base64.DEFAULT);
            if (decoded == null || decoded.length == 0) return false;

            BitmapFactory.Options boundsOpts = new BitmapFactory.Options();
            boundsOpts.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(decoded, 0, decoded.length, boundsOpts);
            if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) {
                return false;
            }

            BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
            decodeOpts.inSampleSize = calculateInSampleSize(
                boundsOpts,
                MAX_SAFE_BITMAP_EDGE,
                MAX_SAFE_BITMAP_EDGE
            );
            decodeOpts.inPreferredConfig = Bitmap.Config.ARGB_8888;

            Bitmap bmp = null;
            try {
                bmp = BitmapFactory.decodeByteArray(decoded, 0, decoded.length, decodeOpts);
            } catch (OutOfMemoryError oom) {
                System.gc();
                decodeOpts.inSampleSize = Math.max(2, decodeOpts.inSampleSize * 2);
                bmp = BitmapFactory.decodeByteArray(decoded, 0, decoded.length, decodeOpts);
            }
            if (bmp == null) return false;

            bmp = capBitmapMaxEdge(bmp, MAX_SAFE_BITMAP_EDGE);

            File dir = getStorageDir(context);
            File outFile = new File(dir, poseName + ".png");
            File tmpFile = new File(dir, poseName + ".png.tmp");
            try (FileOutputStream fos = new FileOutputStream(tmpFile)) {
                bmp.compress(Bitmap.CompressFormat.PNG, 100, fos);
                fos.flush();
                try {
                    fos.getFD().sync();
                } catch (Throwable ignored) {
                }
            } finally {
                bmp.recycle();
            }
            if (!tmpFile.renameTo(outFile)) {
                if (outFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    outFile.delete();
                }
                if (!tmpFile.renameTo(outFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tmpFile.delete();
                    return false;
                }
            }
            return true;
        } catch (OutOfMemoryError oom) {
            System.gc();
            return false;
        } catch (Throwable t) {
            t.printStackTrace();
            return false;
        }
    }

    private static Bitmap decodeSafeBitmapFromFile(File file, int maxEdge) {
        if (file == null || !file.exists() || file.length() <= 0) {
            return null;
        }
        String path = file.getAbsolutePath();
        try {
            BitmapFactory.Options boundsOpts = new BitmapFactory.Options();
            boundsOpts.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(path, boundsOpts);
            if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) {
                return null;
            }

            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = calculateInSampleSize(boundsOpts, maxEdge, maxEdge);
            opts.inPreferredConfig = Bitmap.Config.ARGB_8888;

            Bitmap bmp;
            try {
                bmp = BitmapFactory.decodeFile(path, opts);
            } catch (OutOfMemoryError oom) {
                System.gc();
                opts.inSampleSize = Math.max(2, opts.inSampleSize * 2);
                bmp = BitmapFactory.decodeFile(path, opts);
            }
            return capBitmapMaxEdge(bmp, maxEdge);
        } catch (OutOfMemoryError oom) {
            System.gc();
            return null;
        } catch (Throwable ignored) {
            return null;
        }
    }

    private static Bitmap decodeBundledAssetBitmap(Context context, String assetPath, int maxEdge) {
        if (context == null || assetPath == null || assetPath.isEmpty()) {
            return null;
        }
        try {
            BitmapFactory.Options boundsOpts = new BitmapFactory.Options();
            boundsOpts.inJustDecodeBounds = true;
            try (InputStream is = context.getAssets().open(assetPath)) {
                BitmapFactory.decodeStream(is, null, boundsOpts);
            }
            if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) {
                return null;
            }

            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = calculateInSampleSize(boundsOpts, maxEdge, maxEdge);
            opts.inPreferredConfig = Bitmap.Config.ARGB_8888;

            Bitmap bmp;
            try (InputStream is = context.getAssets().open(assetPath)) {
                bmp = BitmapFactory.decodeStream(is, null, opts);
            } catch (OutOfMemoryError oom) {
                System.gc();
                opts.inSampleSize = Math.max(2, opts.inSampleSize * 2);
                try (InputStream isRetry = context.getAssets().open(assetPath)) {
                    bmp = BitmapFactory.decodeStream(isRetry, null, opts);
                }
            }
            return capBitmapMaxEdge(bmp, maxEdge);
        } catch (OutOfMemoryError oom) {
            System.gc();
            return null;
        } catch (Throwable ignored) {
            return null;
        }
    }

    public static Bitmap loadPoseBitmap(Context context, String poseName) {
        try {
            if (context != null && poseName != null && !poseName.isEmpty()) {
                File file = new File(getStorageDir(context), poseName + ".png");
                Bitmap bmp = decodeSafeBitmapFromFile(file, MAX_SAFE_BITMAP_EDGE);
                if (bmp != null) return bmp;

                // 原圖直出或單圖角色 Fallback：若缺少 happy / angry / panic 差分，100% 安全回退至 idle.png！
                if (!"idle".equals(poseName)) {
                    File idleFile = new File(getStorageDir(context), "idle.png");
                    Bitmap idleBmp = decodeSafeBitmapFromFile(idleFile, MAX_SAFE_BITMAP_EDGE);
                    if (idleBmp != null) return idleBmp;
                }

                // 初次安裝尚未開啟 App 同步私有目錄時，載入 APK 內建預設初始角色「水月澪 (oc-mio)」透明立繪！
                Bitmap bundledPose = decodeBundledAssetBitmap(
                    context,
                    "public/assets/mio/" + poseName + ".png",
                    MAX_SAFE_BITMAP_EDGE
                );
                if (bundledPose != null) return bundledPose;

                if (!"idle".equals(poseName)) {
                    Bitmap bundledIdle = decodeBundledAssetBitmap(
                        context,
                        "public/assets/mio/idle.png",
                        MAX_SAFE_BITMAP_EDGE
                    );
                    if (bundledIdle != null) return bundledIdle;
                }
            }
        } catch (OutOfMemoryError oom) {
            System.gc();
        } catch (Throwable ignored) {
        }
        return createFallbackChibiBitmap(poseName);
    }

    public static void saveConfigJson(Context context, String jsonStr) {
        if (jsonStr == null || jsonStr.isEmpty()) return;
        SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString("config_json", jsonStr)
            .putLong("updated_at", System.currentTimeMillis())
            .apply();
    }

    public static long getLastUpdatedTimestamp(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        return prefs.getLong("updated_at", 0L);
    }

    public static void updateQuickSettings(Context context, String wallpaperTheme, float wallpaperScale, float overlayScale) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString("config_json", "{}");
            JSONObject obj = new JSONObject(raw != null ? raw : "{}");
            if (wallpaperTheme != null && !wallpaperTheme.isEmpty()) {
                obj.put("wallpaperTheme", wallpaperTheme);
            }
            if (wallpaperScale > 0) {
                obj.put("wallpaperScale", wallpaperScale);
            }
            if (overlayScale > 0) {
                obj.put("overlayScale", overlayScale);
            }
            prefs.edit()
                .putString("config_json", obj.toString())
                .putLong("updated_at", System.currentTimeMillis())
                .apply();
        } catch (Throwable ignored) {
        }
    }

    public static PetConfig loadConfig(Context context) {
        PetConfig cfg = new PetConfig();
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString("config_json", null);
            if (raw != null && !raw.isEmpty()) {
                JSONObject obj = new JSONObject(raw);
                cfg.characterId = obj.optString("characterId", cfg.characterId);
                cfg.characterName = obj.optString("characterName", cfg.characterName);
                cfg.userTitle = obj.optString("userTitle", cfg.userTitle);
                cfg.language = obj.optString("language", cfg.language);
                cfg.wallpaperTheme = obj.optString("wallpaperTheme", cfg.wallpaperTheme);
                cfg.wallpaperScale = (float) obj.optDouble("wallpaperScale", cfg.wallpaperScale);
                cfg.overlayScale = (float) obj.optDouble("overlayScale", cfg.overlayScale);
                cfg.backToAppLabel = obj.optString("backToAppLabel", "");
                cfg.hidePetLabel = obj.optString("hidePetLabel", "");
                cfg.greetingBubble = obj.optString("greetingBubble", "");
                cfg.focusPausedBubble = obj.optString("focusPausedBubble", "");
                cfg.fallbackBubble = obj.optString("fallbackBubble", "");
                cfg.fgNotifChannelName = obj.optString("fgNotifChannelName", "");
                cfg.fgNotifTitle = obj.optString("fgNotifTitle", "");
                cfg.fgNotifBody = obj.optString("fgNotifBody", "");
                cfg.fgNotifStopAction = obj.optString("fgNotifStopAction", "");

                parseStringArray(obj.optJSONArray("idleLines"), cfg.idleLines);
                parseStringArray(obj.optJSONArray("happyLines"), cfg.happyLines);
                parseStringArray(obj.optJSONArray("angryLines"), cfg.angryLines);
                parseStringArray(obj.optJSONArray("panicLines"), cfg.panicLines);
            } else if (isChineseDeviceLocale()) {
                cfg.characterName = "水月澪";
                cfg.userTitle = "夥伴";
                cfg.language = "zh-TW";
            }
        } catch (Throwable ignored) {
        }

        // P2-10 FIX: Explicit app language takes precedence over device locale
        boolean useZhFallback = (cfg.language != null && !cfg.language.trim().isEmpty())
            ? cfg.language.trim().toLowerCase().startsWith("zh")
            : isChineseDeviceLocale();
        if (cfg.idleLines.isEmpty()) {
            if (useZhFallback) {
                cfg.idleLines.add("今天也要陪在" + cfg.userTitle + "身邊～✨");
                cfg.idleLines.add(cfg.userTitle + "累了隨時摸摸我的頭喔！");
            } else {
                cfg.idleLines.add("Right here keeping you company today, " + cfg.userTitle + "~ ✨");
                cfg.idleLines.add("Give me a headpat anytime you need a break, " + cfg.userTitle + "!");
            }
        }
        if (cfg.happyLines.isEmpty()) {
            if (useZhFallback) {
                cfg.happyLines.add("嘿嘿～謝謝" + cfg.userTitle + "來看我！💕");
                cfg.happyLines.add("只要能陪著" + cfg.userTitle + "，心情就超好！");
                cfg.happyLines.add("蹭蹭" + cfg.userTitle + "～今天也一起加油吧！");
            } else {
                cfg.happyLines.add("Hehe~ Thanks for checking in on me, " + cfg.userTitle + "! 💕");
                cfg.happyLines.add("Hanging out with you makes my day so bright!");
                cfg.happyLines.add("Let's do our best today, " + cfg.userTitle + "! ✨");
            }
        }
        if (cfg.angryLines.isEmpty()) {
            if (useZhFallback) {
                cfg.angryLines.add("哼！" + cfg.userTitle + "又偷戳我的臉頰了！");
                cfg.angryLines.add("再戳我就要鼓起臉頰生氣囉！💢");
            } else {
                cfg.angryLines.add("Hmph! Stop poking my cheeks, " + cfg.userTitle + "!");
                cfg.angryLines.add("Poke me again and I'll pout for real! 💢");
            }
        }
        if (cfg.panicLines.isEmpty()) {
            if (useZhFallback) {
                cfg.panicLines.add("哇啊啊！飛起來啦～！🌀");
                cfg.panicLines.add("欸欸欸？" + cfg.userTitle + "要把我拎去哪裡！");
            } else {
                cfg.panicLines.add("Waaah! I'm flying~! 🌀");
                cfg.panicLines.add("Hey! Where are you carrying me, " + cfg.userTitle + "?");
            }
        }
        return cfg;
    }

    public static void saveFocusStateJson(Context context, String focusJson) {
        if (context == null || focusJson == null || focusJson.isEmpty()) return;
        SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString("focus_state_json", focusJson)
            .putLong("focus_updated_at", System.currentTimeMillis())
            .apply();
    }

    public static long getFocusUpdatedTimestamp(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        return prefs.getLong("focus_updated_at", 0L);
    }

    public static void pauseActiveFocusSessionInPrefs(Context context, int remainingSec) {
        if (context == null) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString("focus_state_json", null);
            JSONObject obj = (raw != null && !raw.isEmpty()) ? new JSONObject(raw) : new JSONObject();
            obj.put("isFocusModeActive", true);
            obj.put("isFocusPaused", true);
            obj.put("focusEndTimeMillis", 0L);
            obj.put("focusPausedRemainingSec", Math.max(1, remainingSec));
            saveFocusStateJson(context, obj.toString());
            broadcastChibiStateChanged(context);
        } catch (Throwable ignored) {
        }
    }

    // P1-10 FIX: Persist server-authoritative VIP expiry timestamp for FloatingPetService background guard
    public static void saveVipExpiryMillis(Context context, long expiryMillis) {
        if (context == null) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                .putBoolean("vip_expiry_known", true)
                .putLong("vip_expiry_millis", Math.max(0L, expiryMillis))
                .apply();
        } catch (Throwable ignored) {
        }
    }

    public static boolean isVipExplicitlyExpired(Context context) {
        if (context == null) return false;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            if (!prefs.getBoolean("vip_expiry_known", false)) {
                return false;
            }
            long expiryMs = prefs.getLong("vip_expiry_millis", 0L);
            return expiryMs <= 0L || expiryMs < System.currentTimeMillis();
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static FocusState loadFocusState(Context context) {
        FocusState state = new FocusState();
        boolean useZh = isChineseDeviceLocale();
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
            String cfgRaw = prefs.getString("config_json", null);
            if (cfgRaw != null && !cfgRaw.isEmpty()) {
                JSONObject cfgObj = new JSONObject(cfgRaw);
                String appLang = cfgObj.optString("language", "").trim();
                if (!appLang.isEmpty()) {
                    useZh = appLang.toLowerCase().startsWith("zh");
                }
            }
            if (!useZh) {
                state.focusLabel = "Focusing";
                state.focusPausedLabel = "Paused";
                state.focusCompleteLine = "🎉 Focus goal complete! Open ChibiMate to claim your rewards ✨";
                state.pauseNotifTitle = "⏸ Pomodoro Paused ({time})";
                state.pauseNotifBody = "Stay focused! Return to ChibiMate to resume your timer 🍅";
                state.pauseNotifAction = "▶ Resume Focus";
            }
            String raw = prefs.getString("focus_state_json", null);
            if (raw != null && !raw.isEmpty()) {
                JSONObject obj = new JSONObject(raw);
                state.isFocusModeActive = obj.optBoolean("isFocusModeActive", false);
                state.isFocusPaused = obj.optBoolean("isFocusPaused", false);
                state.focusEndTimeMillis = obj.optLong("focusEndTimeMillis", 0L);
                state.focusPausedRemainingSec = obj.optInt("focusPausedRemainingSec", 0);
                state.ambientMode = obj.optString("ambientMode", "none");
                state.focusLabel = obj.optString("focusLabel", state.focusLabel);
                state.focusPausedLabel = obj.optString("focusPausedLabel", state.focusPausedLabel);
                state.focusCompleteLine = obj.optString("focusCompleteLine", state.focusCompleteLine);
                state.pauseNotifTitle = obj.optString("pauseNotifTitle", state.pauseNotifTitle);
                state.pauseNotifBody = obj.optString("pauseNotifBody", state.pauseNotifBody);
                state.pauseNotifAction = obj.optString("pauseNotifAction", state.pauseNotifAction);
                parseStringArray(obj.optJSONArray("focusScoldLines"), state.focusScoldLines);
            }
        } catch (Throwable ignored) {
        }
        if (state.focusScoldLines.isEmpty()) {
            if (useZh) {
                state.focusScoldLines.add("分心的話，學習效率可是會減半的！💢");
                state.focusScoldLines.add("💢 番茄鐘還在倒數耶，快放下手機專心衝刺！");
            } else {
                state.focusScoldLines.add("Getting distracted cuts your study efficiency in half! 💢");
                state.focusScoldLines.add("💢 Pomodoro is still ticking—put the phone down and focus!");
            }
        }
        return state;
    }

    private static void parseStringArray(JSONArray arr, List<String> target) {
        if (arr == null) return;
        for (int i = 0; i < arr.length(); i++) {
            String s = arr.optString(i, "").trim();
            if (!s.isEmpty()) {
                target.add(s);
            }
        }
    }

    /**
     * 當使用者尚未同步立繪時，產生一個精緻可愛的 Q 版預設麻糬立繪 Bitmap，確保永遠有角色顯示。
     */
    private static Bitmap createFallbackChibiBitmap(String poseName) {
        int size = 360;
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

        // Soft shadow
        p.setColor(Color.argb(65, 15, 23, 42));
        c.drawOval(new RectF(95, 305, 265, 336), p);

        // Cape / Dress body
        p.setColor(Color.parseColor("#6366F1"));
        Path dress = new Path();
        dress.moveTo(135, 195);
        dress.lineTo(225, 195);
        dress.lineTo(248, 305);
        dress.lineTo(112, 305);
        dress.close();
        c.drawPath(dress, p);

        // Gold trim
        p.setColor(Color.parseColor("#FBBF24"));
        c.drawRoundRect(new RectF(158, 200, 202, 238), 10, 10, p);

        // Head / Mochi face
        p.setColor(Color.parseColor("#FFF1E6"));
        c.drawOval(new RectF(105, 78, 255, 212), p);

        // Hair back & bangs
        p.setColor(Color.parseColor("#FDE68A"));
        c.drawArc(new RectF(98, 66, 262, 185), 180, 180, true, p);

        // Witch/Mage Hat
        p.setColor(Color.parseColor("#3B82F6"));
        Path hat = new Path();
        hat.moveTo(82, 96);
        hat.lineTo(278, 96);
        hat.lineTo(180, 24);
        hat.close();
        c.drawPath(hat, p);

        // Blush cheeks
        p.setColor(Color.argb(135, 244, 114, 182));
        c.drawOval(new RectF(122, 154, 148, 170), p);
        c.drawOval(new RectF(212, 154, 238, 170), p);

        // Eyes & Mouth by pose
        p.setColor(Color.parseColor("#1E293B"));
        p.setStrokeWidth(5f);
        if ("happy".equals(poseName)) {
            p.setStyle(Paint.Style.STROKE);
            c.drawArc(new RectF(134, 132, 162, 156), 200, 140, false, p);
            c.drawArc(new RectF(198, 132, 226, 156), 200, 140, false, p);
            c.drawArc(new RectF(165, 162, 195, 182), 0, 180, false, p);
        } else if ("angry".equals(poseName)) {
            p.setStyle(Paint.Style.FILL);
            c.drawCircle(148, 145, 9, p);
            c.drawCircle(212, 145, 9, p);
            p.setStyle(Paint.Style.STROKE);
            c.drawLine(132, 126, 162, 136, p);
            c.drawLine(228, 126, 198, 136, p);
            c.drawArc(new RectF(166, 168, 194, 184), 195, 150, false, p);
        } else if ("panic".equals(poseName)) {
            p.setStyle(Paint.Style.STROKE);
            c.drawCircle(148, 144, 10, p);
            c.drawCircle(212, 144, 10, p);
            c.drawOval(new RectF(170, 162, 190, 184), p);
        } else {
            p.setStyle(Paint.Style.FILL);
            c.drawCircle(148, 144, 10, p);
            c.drawCircle(212, 144, 10, p);
            p.setColor(Color.WHITE);
            c.drawCircle(145, 140, 3.5f, p);
            c.drawCircle(209, 140, 3.5f, p);
            p.setColor(Color.parseColor("#1E293B"));
            p.setStyle(Paint.Style.STROKE);
            c.drawArc(new RectF(168, 162, 192, 176), 15, 150, false, p);
        }

        return bmp;
    }
}
