# 🍡 ChibiMate — AI 二次元果凍桌寵 ＆ 番茄鐘動態桌布伴讀夥伴

> **Package ID:** `com.wilson.chibimate`  
> **Release Version:** `v5.0.1` (`versionCode 52`)  
> **Supported Languages:** 12 國語言（繁體中文、English、日本語、한국어、简体中文、Español、Português、Français、Deutsch、Tiếng Việt、ไทย、Bahasa Indonesia）

**ChibiMate** 是一款結合 **2D 果凍物理彈跳互動**、**AI 角色魔法轉生（Q 版 4 姿勢立繪＋專屬互動台詞）**、**歐波鷹 Live2D 軟骨渲染引擎**、**防休眠番茄鐘專注伴讀（含雨聲／營火白噪音）** 與 **Android 原生互動動態桌布／跨 App 桌面懸浮寵** 的療癒陪伴應用程式。

---

## ✨ v5.0.1 正式版核心亮點

1. **🎨 AI 魔法轉生 ＆ 原圖直出雙軌召喚**
   - 透過 Supabase Edge Function 安全代理（`gemini-proxy`，支援 Gemini 3.5 Flash-Lite / 3.8 Flash 與 Flash Image，客戶端零金鑰暴露、原子預扣與失敗自動退券），將圖片轉化為 Q 版 4 動作角色與專屬性格台詞。
   - 支援「原圖去背直出」模式與本地魔術棒精修編輯器。
2. **🦉 Live2D 軟骨動畫引擎（歐波鷹）**
   - 60fps 離屏無陰影 32 切片軟骨變形渲染、17 款表情平滑切換、2.5D 視線追蹤與自主瞬移特效。
3. **🍅 防休眠番茄鐘伴讀 ＆ 原生桌布／跨 App 懸浮寵**
   - 即時同步專注倒數狀態至 Android 原生 `WallpaperService` 與 `FloatingPetService`，並提供雨聲／營火環境白噪音與分心提醒。
4. **🛡️ 商業化風控與後端權威經濟系統**
   - 全權威伺服器端經濟計算（`economy-actions`）、Fail-Closed Google Play Billing 8.0.0 驗單與跨帳號防盜用（`verify-play-purchase`）、Google AdMob ECDSA 伺服器端獎勵驗證（`admob-ssv-callback`）與預算自動熔斷保護。
5. **🌍 完整 12 國語系在地化 ＆ 自動化測試**
   - 內建 12 語系延遲載入詞庫與完整自動化檢查腳本（`npm test`、`npm run audit:i18n`）。

---

## 🛠️ 技術架構

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS
- **Mobile Runtime:** Capacitor 6 + Custom Android Native Bridge（`MainActivity`、`DesktopPetPlugin`、`ChibiWallpaperService`、`FloatingPetService`、Google Play Billing 8.0.0、Google Mobile Ads SDK）
- **Backend & Security:** Supabase Auth / Postgres RLS & Atomic RPCs / Storage + 4 Edge Functions（`gemini-proxy`、`economy-actions`、`verify-play-purchase`、`admob-ssv-callback`）

---

## 🚀 本機開發與部署設定（Public Repo Setup）

本公開儲存庫已完整移除所有個人憑證、API 金鑰、正式版廣告 ID、OAuth Client ID、簽章金鑰與私密遷移腳本，請依下列步驟填入自己的環境設定：

### 1. 前端與 AdMob 環境變數
1. 複製 `.env.example` 為 `.env`（已被 `.gitignore` 排除，切勿提交）。
2. 填入您自己的 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`、`VITE_GOOGLE_WEB_CLIENT_ID`、`VITE_ADMIN_EMAIL` 與 AdMob ID（未設定時預設使用 Google 官方測試 ID）。
3. 若建置 Android 原生 Google 登入，請同步更新 `capacitor.config.ts` 與 `android/app/src/main/res/values/strings.xml` 中的 `YOUR_GOOGLE_WEB_CLIENT_ID.apps.googleusercontent.com`。

### 2. Supabase 後端與 Edge Function Secrets
1. 執行 `supabase/migrations/*.sql` 前，請先將 SQL 內的 `admin@example.com` 替換為您的管理員信箱。
2. 於 Supabase Edge Function Secrets 設定伺服器端密鑰：
   - `GEMINI_API_KEY`（必要：供 `gemini-proxy` 使用）
   - `ADMIN_EMAIL`（建議：您的管理員信箱）
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`（正式版內購驗單必要：供 `verify-play-purchase` 使用）
   - `ADMOB_REWARDED_AD_UNIT_SUFFIX`（選填：正式版通道 A 激勵廣告單元尾碼，供 `admob-ssv-callback` 白名單驗證）
   - `RESEND_API_KEY`（選填：預算 80% 與自動熔斷 Email 告警）

### 3. 安裝依賴、測試與建置
```bash
npm install
npm test
npm run audit:i18n
npm run build
npm run cap:sync
```

### 4. Android 簽章打包（不進 Git 版控）
1. 複製 `android/key.properties.example` 為 `android/key.properties` 並填入您的 Keystore 密碼與 Alias。
2. 將您的正式簽章檔置於 `android/app/chibimate-release.keystore`（請妥善離線備份，切勿提交）。
3. 執行自動化打包腳本：
```powershell
powershell -ExecutionPolicy Bypass -File ./build_android.ps1
```
