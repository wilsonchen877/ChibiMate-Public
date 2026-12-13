# 🍡 ChibiMate — AI 二次元果凍桌寵 ＆ 番茄鐘伴讀

一款結合 **2D 果凍物理桌寵**、**AI 角色魔法轉生**（一張圖召喚專屬 Q 版角色＋性格台詞）、**鎖屏精準番茄鐘＋白噪音伴讀** 與 **Android 動態桌布／跨 App 懸浮寵** 的陪伴型 App，由我獨立設計、開發與上架測試。

▶️ **[16 秒宣傳片 chibimate-promo.mp4](./chibimate-promo.mp4)** — 先看這個就知道它長什麼樣。

## 核心功能

- 🎨 **AI 魔法轉生**：上傳一張圖，自動去背、生成 4 種表情的 Q 版角色與專屬台詞（Gemini 經 Supabase Edge Function 安全代理，客戶端零金鑰）
- 🍅 **番茄鐘伴讀**：鎖屏／背景依然精準倒數，雨聲／營火白噪音，專注完成獎勵小魚乾
- 📱 **Android 原生整合**：Live Wallpaper 動態桌布、跨 App 懸浮桌寵、Google Play Billing 內購與訂閱
- ☁️ **雲端存檔**：Google 登入、Supabase Auth／Postgres RLS 跨裝置備份
- 🌐 **12 國語言**在地化

## 技術

React 18 + TypeScript + Vite + Tailwind CSS · Capacitor 6 + Android 原生橋接（Kotlin/Java）· Supabase（Auth / Postgres RLS / Storage / Edge Functions）· Google Play Billing v8 · AdMob

## 原始碼導覽

| 資料夾 | 內容 |
|---|---|
| [`Part1_WebAndBackend_88files/`](./Part1_WebAndBackend_88files) | Web 前端（src/）、Supabase 後端（migrations、Edge Functions）、完整 README 與部署說明 |
| [`Part2_Android_47files/android/`](./Part2_Android_47files/android) | Android 原生專案（動態桌布、懸浮寵、Billing） |

> 本公開版已移除所有 API 金鑰、簽章檔與個人憑證；自行部署請照 Part1 內 README 的環境變數說明填入自己的設定。

## 作者的其他作品

- **AquaBalance Pro** — 泳池水質檢測 App（試紙掃描判讀＋加藥處方），已上架 Google Play：https://play.google.com/store/apps/details?id=com.aquabalance.aquabalance_pro
- **UniCourse Planner** — 轉學生選課規劃網站：https://unicourseplanner.com
- **Questify Mochi** — AI 兒童數學個人化學習（家長端＋學生端）

GitHub：https://github.com/wilsonchen877

---

# 🍡 ChibiMate — AI Anime Jelly Desktop Pet & Pomodoro Study Companion

A companion app combining a **2D jelly-physics desktop pet**, **AI character summoning** (turn one image into your own chibi character with personality lines), a **lock-screen-accurate Pomodoro timer with white-noise study ambience**, and an **Android live wallpaper / cross-app floating pet** — designed, built, and shipped to closed testing solo by me.

▶️ **[16-second promo video: chibimate-promo.mp4](./chibimate-promo.mp4)** — watch this first to see what it looks like.

## Core Features

- 🎨 **AI Magic Summoning**: Upload one image; automatic background removal generates a chibi character with 4 expressions and custom dialogue (Gemini proxied securely through Supabase Edge Functions — zero API keys on the client)
- 🍅 **Pomodoro Study Companion**: Accurate countdown even on the lock screen / in the background, rain & campfire white noise, fish-treat rewards for completed focus sessions
- 📱 **Native Android Integration**: Live wallpaper, cross-app floating pet, Google Play Billing in-app purchases & subscriptions
- ☁️ **Cloud Saves**: Google sign-in, Supabase Auth / Postgres RLS cross-device backup
- 🌐 **12-language** localization

## Tech Stack

React 18 + TypeScript + Vite + Tailwind CSS · Capacitor 6 + native Android bridge (Kotlin/Java) · Supabase (Auth / Postgres RLS / Storage / Edge Functions) · Google Play Billing v8 · AdMob

## Source Guide

| Folder | Contents |
|---|---|
| [`Part1_WebAndBackend_88files/`](./Part1_WebAndBackend_88files) | Web frontend (src/), Supabase backend (migrations, Edge Functions), full README & deployment guide |
| [`Part2_Android_47files/android/`](./Part2_Android_47files/android) | Native Android project (live wallpaper, floating pet, Billing) |

> This public edition has all API keys, signing files, and personal credentials removed. To self-deploy, follow the environment-variable instructions in the Part 1 README and fill in your own settings.

## Other Works by the Author

- **AquaBalance Pro** — Pool water testing app (test-strip scanning + dosing prescriptions), live on Google Play: https://play.google.com/store/apps/details?id=com.aquabalance.aquabalance_pro
- **UniCourse Planner** — Course-planning website for transfer students: https://unicourseplanner.com
- **Questify Mochi** — AI-powered personalized math learning for kids (parent + student apps)

GitHub: https://github.com/wilsonchen877
