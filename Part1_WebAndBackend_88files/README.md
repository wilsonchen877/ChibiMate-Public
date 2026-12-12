# 🍡 ChibiMate — AI 二次元果凍桌寵 ＆ 番茄鐘動態桌布伴讀夥伴

> **Package ID:** `com.wilson.chibimate`  
> **Release Version:** `v3.0.0` (`versionCode 46`)  
> **Supported Languages:** 12 國語言（繁體中文、English、日本語、한국어、简体中文、Español、Português、Français、Deutsch、Tiếng Việt、ไทย、Bahasa Indonesia）

**ChibiMate** 是一款結合 **2D 果凍物理彈跳互動**、**AI 角色魔法轉生（Q 版立繪＋30 句專屬台詞）**、**防休眠番茄鐘專注伴讀（含雨聲／營火白噪音）** 與 **Android 原生互動動態桌布／跨 App 桌面懸浮寵** 的療癒陪伴應用程式。

---

## 📌 最新版本更新紀錄（Changelog v1.4.9 / versionCode 34）

1. **🛡️ 站長（Admin）全域絕對免廣告攔截防呆：**
   - **頂端橫幅 Banner 零載入：** 站長帳號全域強制關閉 Banner 廣告，登入即時調用 `removeBanner()`，底層 Service 嚴禁向 AdMob 發送請求，徹底防止開發者誤觸正式廣告造成違規。
   - **全域免廣告直通：** 站長執行任何需看廣告功能（魔法轉生、原圖直出、每日補給）直接判定成功並秒發獎勵。
   - **UI 貼頂與專屬特權：** 主畫面頂部緊湊貼頂安全區、永久隱藏右下角禮物盒推廣彈窗；站長無需開廣告即自動常駐享有最高 `⚡ 簽到x2` 特權，商店卡片呈現安全鎖定。
2. **💳 Google Play Billing 升級至 8.0.0：**
   - 強化 Android 原生金流連線穩定性與訂閱（Mochi VIP）/ 消耗品（召喚券、小魚乾）核銷機制。
3. **☁️ 雲端角色審核與快取池加固：**
   - 完善 Supabase RLS 安全政策與雙向審核 Trigger（`20261110_character_pool_moderation_rls.sql`）。
4. **🚀 自動化建置腳本適應性升級：**
   - 自動相容非 ASCII 專案路徑（`android.overridePathCheck=true`），`build_android.ps1` 與清理腳本全面動態路徑化。

---

## ✨ 核心功能亮點

1. **🎨 AI 魔法轉生與原圖直出雙軌召喚**
   - 透過雲端安全代理 `gemini-proxy`（Supabase Edge Function，客戶端零金鑰暴露、120 秒長連線保護與單步自動重試），一鍵將角色轉化為 **4 種表情動作 Q 版糰子立繪** 與 **30 句符合原作性格的互動台詞**。
   - 支援使用魔法召喚券、單次內購，或觀看 **1 部獎勵廣告（`REQUIRED_SUMMON_ADS = 1`）** 免費召喚（內建失敗 100% 退券與持久化免重看廣告重試保護）。
   - 提供「原圖直出不重繪」快速通道，搭配本地智慧去背與魔術棒微調。
2. **🍅 防休眠精準番茄鐘伴讀 ＆ 白噪音氛圍**
   - 採用目標結束時間戳動態計算剩餘秒數，鎖屏或退至背景依然 100% 精準倒數，完成瞬間觸發彩帶慶祝與小魚乾／好感度結算。
   - 內建柔和微雨與溫暖營火白噪音（支援 MediaSession 背景續播）。
3. **📱 Android 原生動態桌布（Live Wallpaper）＆ VIP 跨 App 桌面懸浮寵**
   - 即時橋接番茄鐘專注狀態至 Android `WallpaperService` 與 `FloatingPetService`，桌面同步呈現微雨／營火粒子、專注倒數與日夜光影變化。
4. **☁️ Google 帳號跨裝置雲端備份、Google Play Billing 內購與親友禮包碼**
   - 整合 Google OAuth 雲端存檔繼承與合併保護、Google Play 正式訂閱／消耗型商品金流，以及原子化 RPC `redeem_gift_code` 禮包兌換系統。

---

## 🛠️ 技術架構

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS（預編譯正式版 CSS）
- **Mobile Runtime:** Capacitor 6 + Custom Android Native Bridge (`MainActivity`, `ChibiLiveWallpaperService`, `FloatingPetService`, Google Play Billing v7, Google Mobile Ads SDK)
- **Cloud & Security:** Supabase Auth / Postgres RLS / Storage + Edge Function (`supabase/functions/gemini-proxy/index.ts`)

---

## 🚀 環境變數與部署設定（Public Repo Setup）

本公開儲存庫已移除所有個人憑證、API 金鑰、簽章金鑰與正式版 ID，請於本機依下列步驟填入您自己的設定：

### 1. 前端與 AdMob 環境變數
1. 複製 `.env.example` 為 `.env`（已被 `.gitignore` 排除，切勿提交）。
2. 填入您自己的 Supabase 專案 URL (`VITE_SUPABASE_URL`)、Anon/Publishable Key (`VITE_SUPABASE_ANON_KEY`)、Google OAuth Web Client ID (`VITE_GOOGLE_WEB_CLIENT_ID`)、站長信箱 (`VITE_ADMIN_EMAIL`) 以及正式 AdMob ID（未設定時預設使用 Google 官方測試廣告 ID）。
3. 若使用 Android 原生 Google 登入與 Capacitor 設定，請同步將 `capacitor.config.ts` 與 `android/app/src/main/res/values/strings.xml` 中的 `YOUR_GOOGLE_WEB_CLIENT_ID.apps.googleusercontent.com` 替換為您的 Web Client ID。

### 2. Supabase 後端與 Edge Function Secrets
1. 於執行 `supabase/migrations/*.sql` 前，先將檔案中的 `admin@example.com` 替換為您的管理員信箱。
2. 於 Supabase Edge Function Secrets 設定伺服器端密鑰（客戶端不會暴露）：
   - `GEMINI_API_KEY`（必要：供 `gemini-proxy` 使用）
   - `ADMIN_EMAIL`（選填：管理員信箱）
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`（選填：供 `verify-play-purchase` 驗證 Google Play 內購）

### 3. 安裝依賴與前端編譯
```bash
npm install
npm run build
npm run cap:sync
```

### 4. Android 簽章設定（不進 Git 版控）
1. 複製 `android/key.properties.example` 為 `android/key.properties`，並填入您的 Keystore 密碼與 Alias。
2. 將您的正式簽章檔置於 `android/app/chibimate-release.keystore`（兩者皆已被 `.gitignore` 嚴格排除，請妥善離線備份）。
3. 執行自動化簽章打包腳本（同時產出 Google Play `.aab` 與實機測試 `.apk`）：
```powershell
powershell -ExecutionPolicy Bypass -File ./build_android.ps1
```

---

## 📋 Google Play 封閉測試版本說明（Release Notes — `v1.4.9` / `versionCode 34`）

可直接複製貼上至 Google Play Console「封閉測試 ➔ 版本說明」：

```text
<zh-TW>
🍡 ChibiMate v1.4.9 封閉測試版更新內容：
• 站長安全防呆升級：落實站長帳號全域免廣告攔截，自動享有 2x 簽到加成，防止測試誤觸正式廣告。
• Google Play Billing 8.0.0：全面提升內購金流與 Mochi VIP 訂閱穩定度。
• 召喚體驗優化：觀看 1 部獎勵廣告即可免費召喚專屬 Q 版角色與 30 句性格台詞（具備失敗退券與重試保護）。
• 完整支援 12 國語言在地化、番茄鐘鎖屏精準伴讀與 Android 原生互動動態桌布同步！
</zh-TW>
<en-US>
🍡 ChibiMate v1.4.9 Closed Beta Release Notes:
• Admin Zero-Ad Protection: Complete ad blocking and auto 2x check-in perks for administrative accounts.
• Google Play Billing 8.0.0: Enhanced in-app purchase and Mochi VIP subscription stability.
• Effortless AI Summons: Awaken your custom AI Chibi & 30 voice lines with just 1 Rewarded Ad (includes failure ticket refund & retry protection).
• Full 12-language localization, precise lock-screen Pomodoro timer, and native Live Wallpaper sync!
</en-US>
```
