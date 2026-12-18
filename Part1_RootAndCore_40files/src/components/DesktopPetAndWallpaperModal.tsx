import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Smartphone,
  Sparkles,
  Flame,
  Crown,
  ShieldAlert,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { CharacterProfile } from '../types/chibi';
import { isAdminEmail } from '../services/cloudService';
import { useI18n, getLocalizedStoreComplianceCopy } from '../i18n';
import {
  DesktopPetSettings,
  LiveWallpaperTheme,
  applyCharacterLiveWallpaper,
  checkAndroidOverlayPermission,
  isAndroidNativeBridgeAvailable,
  isFloatingOverlayPetActive,
  loadDesktopPetSettings,
  minimizeAppToDesktopForOverlayPet,
  openAndroidOverlayPermissionSettings,
  saveDesktopPetSettings,
  toggleFloatingOverlayPet,
} from '../services/desktopPetService';

interface DesktopPetAndWallpaperModalProps {
  isOpen: boolean;
  activeCharacter: CharacterProfile;
  isVip: boolean;
  userEmail?: string | null;
  onClose: () => void;
  onUpgradeVipClick: () => void;
}

export const DesktopPetAndWallpaperModal: React.FC<
  DesktopPetAndWallpaperModalProps
> = ({
  isOpen,
  activeCharacter,
  isVip,
  userEmail,
  onClose,
  onUpgradeVipClick,
}) => {
  const { lang, tr } = useI18n();
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  const [settings, setSettings] = useState<DesktopPetSettings>(() =>
    loadDesktopPetSettings()
  );
  const [isApplyingWallpaper, setIsApplyingWallpaper] = useState(false);
  const [isSyncingOverlay, setIsSyncingOverlay] = useState(false);
  const [hasOverlayPermission, setHasOverlayPermission] = useState<boolean>(() =>
    checkAndroidOverlayPermission()
  );
  const [isOverlayRunning, setIsOverlayRunning] = useState<boolean>(() =>
    isFloatingOverlayPetActive()
  );
  const [overlayGuideModalOpen, setOverlayGuideModalOpen] =
    useState<boolean>(false);
  const pendingAutoStartRef = useRef<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isAdmin = isAdminEmail(userEmail);
  const hasVipAccess = Boolean(isVip || isAdmin);
  const isNative = isAndroidNativeBridgeAvailable();

  const showToast = (msg: string, skipTr = false) => {
    const localized = skipTr ? msg : tr(msg);
    setToastMsg(localized);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === localized ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    if (!isOpen) {
      setOverlayGuideModalOpen(false);
      pendingAutoStartRef.current = false;
      return;
    }
    const loaded = loadDesktopPetSettings();
    setSettings(loaded);
    setHasOverlayPermission(checkAndroidOverlayPermission());
    setIsOverlayRunning(isFloatingOverlayPetActive());

    const handleResume = () => {
      const granted = checkAndroidOverlayPermission();
      setHasOverlayPermission(granted);
      const currentlyRunning = isFloatingOverlayPetActive();
      setIsOverlayRunning(currentlyRunning);

      if (hasVipAccess && granted && pendingAutoStartRef.current && !currentlyRunning) {
        pendingAutoStartRef.current = false;
        setOverlayGuideModalOpen(false);
        const latestSettings = loadDesktopPetSettings();
        toggleFloatingOverlayPet(true, activeCharacter, latestSettings)
          .then((res) => {
            if (res === 'STARTED' || res === 'WEB_SIMULATED') {
              setIsOverlayRunning(true);
              setSettings((prev) => ({ ...prev, overlayEnabled: true }));
              const uTitle =
                typeof activeCharacter.userTitle === 'string'
                  ? activeCharacter.userTitle.trim()
                  : activeCharacter.defaultUserTitle?.trim() || '';
              showToast(
                `🐾 已開啟「${activeCharacter.name}」桌面懸浮伴遊！在 App 內會自動隱藏防重疊，退回手機桌面即自動現身陪伴${uTitle || '你'}～`
              );
            }
          })
          .catch(() => {});
      }
    };

    window.addEventListener('chibimate-native-resume', handleResume);
    return () => {
      window.removeEventListener('chibimate-native-resume', handleResume);
    };
  }, [isOpen, activeCharacter, hasVipAccess]);

  const scaleSaveDebounceRef = React.useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (scaleSaveDebounceRef.current !== null) {
        window.clearTimeout(scaleSaveDebounceRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const userTitle =
    typeof activeCharacter.userTitle === 'string'
      ? activeCharacter.userTitle.trim()
      : activeCharacter.defaultUserTitle?.trim() || '同學';
  const addr = userTitle || '你';

  const previewAvatar =
    activeCharacter.spriteSheet?.idle || activeCharacter.avatarDataUrl || null;

  const handleSelectTheme = (theme: LiveWallpaperTheme) => {
    const next: DesktopPetSettings = {
      ...settings,
      wallpaperTheme: theme,
    };
    setSettings(next);
    saveDesktopPetSettings(next);
  };

  const scheduleDebouncedSettingsSave = (next: DesktopPetSettings) => {
    if (scaleSaveDebounceRef.current !== null) {
      window.clearTimeout(scaleSaveDebounceRef.current);
    }
    scaleSaveDebounceRef.current = window.setTimeout(() => {
      scaleSaveDebounceRef.current = null;
      saveDesktopPetSettings(next);
    }, 120);
  };

  const handleWallpaperScaleChange = (valPercent: number) => {
    const scale = Math.round(valPercent) / 100;
    const next: DesktopPetSettings = {
      ...settings,
      wallpaperScale: scale,
    };
    setSettings(next);
    scheduleDebouncedSettingsSave(next);
  };

  const handleOverlayScaleChange = (valPercent: number) => {
    const scale = Math.round(valPercent) / 100;
    const next: DesktopPetSettings = {
      ...settings,
      overlayScale: scale,
    };
    setSettings(next);
    scheduleDebouncedSettingsSave(next);
  };

  const handleApplyLiveWallpaper = async () => {
    if (isApplyingWallpaper) return;
    setIsApplyingWallpaper(true);
    try {
      const res = await applyCharacterLiveWallpaper(activeCharacter, settings);
      if (res.isNative) {
        showToast(
          `✨ 已將「${activeCharacter.name}」4 大姿勢與專屬台詞同步至手機動態桌布選擇器！`
        );
      } else {
        showToast(
          `✨ 已儲存「${activeCharacter.name}」動態桌布設定！（於 Android 手機版將直接喚起系統桌布預覽）`
        );
      }
    } finally {
      setIsApplyingWallpaper(false);
    }
  };

  const handleToggleOverlayPet = async () => {
    if (!hasVipAccess || isSyncingOverlay) return;
    const targetEnable = !isOverlayRunning;
    // Google Play 合規友善引導：若尚未取得 SYSTEM_ALERT_WINDOW 權限，先彈出 12 國語言圖文教學彈窗，由玩家點擊「⚙️ 前往開啟權限」再跳轉系統設定！
    if (targetEnable && isNative && !checkAndroidOverlayPermission()) {
      setHasOverlayPermission(false);
      setOverlayGuideModalOpen(true);
      return;
    }

    setIsSyncingOverlay(true);
    try {
      const result = await toggleFloatingOverlayPet(
        targetEnable,
        activeCharacter,
        settings
      );

      if (result === 'NEEDS_PERMISSION') {
        setHasOverlayPermission(false);
        setOverlayGuideModalOpen(true);
      } else if (result === 'STARTED') {
        setHasOverlayPermission(true);
        setIsOverlayRunning(true);
        setSettings((prev) => ({ ...prev, overlayEnabled: true }));
        showToast(
          `🐾 已開啟「${activeCharacter.name}」桌面懸浮伴遊！在 App 內會自動隱藏防重疊，退回手機桌面即自動現身陪伴${addr}～`
        );
      } else if (result === 'WEB_SIMULATED') {
        setIsOverlayRunning(true);
        setSettings((prev) => ({ ...prev, overlayEnabled: true }));
        showToast(
          `🐾 已開啟「${activeCharacter.name}」跨 App 懸浮隨行設定！（於 Android 實機退回桌面即自動現身）`
        );
      } else {
        setIsOverlayRunning(false);
        setSettings((prev) => ({ ...prev, overlayEnabled: false }));
        showToast(`🐾 已收起「${activeCharacter.name}」跨 App 桌面懸浮寵。`);
      }
    } finally {
      setIsSyncingOverlay(false);
    }
  };

  const isDesktopModalBusy = isApplyingWallpaper || isSyncingOverlay;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in"
      onClick={() => {
        if (!isDesktopModalBusy) onClose();
      }}
    >
      <div
        className="ui-modal w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部標題列 */}
        <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate m-0">
                {tr('桌布與懸浮寵')}
              </h2>
              <p
                className="text-[11px] text-slate-400 truncate m-0"
                data-no-i18n="true"
                translate="no"
              >
                {activeCharacter.name}
                {userTitle ? ` · ${userTitle}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isDesktopModalBusy}
            onClick={() => {
              if (!isDesktopModalBusy) onClose();
            }}
            className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 transition shrink-0 disabled:opacity-40"
            aria-label="關閉"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 即時回饋 Toast */}
        {toastMsg && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-100 text-xs font-semibold flex items-center gap-2">
            <span className="leading-snug">{toastMsg}</span>
          </div>
        )}

        {/* 主內容捲動區 */}
        <div className="p-4 overflow-y-auto drawer-scroll space-y-3.5">
          {/* =========================================================
              卡片 A：手機動態桌布（免費）
             ========================================================= */}
          <div className="ui-card p-3.5 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">
                  {tr('手機動態桌布')}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[10px] font-bold">
                  {tr('免費')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug m-0">
                {tr('點擊桌面角色可互動對話，鎖屏自動省電休眠。')}
              </p>
            </div>

            {/* 動態桌布微縮預覽窗 */}
            <div
              className={`relative h-32 rounded-2xl overflow-hidden border border-white/[0.09] flex items-end justify-center p-3 transition-colors duration-500 ${
                settings.wallpaperTheme === 'campfire'
                  ? 'bg-gradient-to-b from-[#0D0A18] via-[#1D1124] to-[#2A1517]'
                  : 'bg-gradient-to-b from-[#070B19] via-[#131B3A] to-[#1E1B38]'
              }`}
            >
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/50 border border-white/10 text-[10px] font-medium text-slate-200">
                {settings.wallpaperTheme === 'campfire'
                  ? tr('🔥 溫暖營火')
                  : tr('✨ 靜謐星空')}
              </div>

              <div
                className="relative z-10 flex flex-col items-center transition-transform duration-200"
                style={{
                  transform: `scale(${Number(
                    (
                      0.55 +
                      ((Math.min(2.2, Math.max(0.6, settings.wallpaperScale)) - 0.6) /
                        1.6) *
                        0.85
                    ).toFixed(3)
                  )})`,
                  transformOrigin: 'bottom center',
                }}
              >
                {previewAvatar ? (
                  <img
                    src={previewAvatar}
                    alt={activeCharacter.name}
                    className="w-20 h-20 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-indigo-500/30 border border-indigo-300/50 flex items-center justify-center text-2xl">
                    🍡
                  </div>
                )}
              </div>

              {settings.wallpaperTheme === 'campfire' && (
                <div className="absolute right-8 bottom-3 flex flex-col items-center">
                  <div className="w-6 h-8 rounded-full bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-200 blur-[1px] animate-pulse" />
                  <div className="w-8 h-2 rounded-full bg-amber-900 -mt-1" />
                </div>
              )}

              <div
                className={`absolute inset-x-0 bottom-0 h-5 ${
                  settings.wallpaperTheme === 'campfire'
                    ? 'bg-gradient-to-t from-orange-950/90 to-transparent'
                    : 'bg-gradient-to-t from-indigo-950/90 to-transparent'
                }`}
              />
            </div>

            {/* 選擇桌布背景氛圍 */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectTheme('starry')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  settings.wallpaperTheme === 'starry'
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>{tr('靜謐星空')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectTheme('campfire')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  settings.wallpaperTheme === 'campfire'
                    ? 'bg-amber-500/20 border-amber-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:bg-white/[0.08]'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-amber-300" />
                <span>{tr('溫暖營火')}</span>
              </button>
            </div>

            {/* 桌布角色縮放比例 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-300">
                  {tr('角色大小')}
                </span>
                <span className="font-mono font-bold text-indigo-300">
                  {Math.round(settings.wallpaperScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={220}
                step={5}
                value={Math.round(settings.wallpaperScale * 100)}
                onChange={(e) =>
                  handleWallpaperScaleChange(Number(e.target.value))
                }
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            {/* 套用按鈕 */}
            <button
              type="button"
              onClick={handleApplyLiveWallpaper}
              disabled={isApplyingWallpaper}
              className="ui-btn-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isApplyingWallpaper ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{tr('同步中...')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{tr('套用至手機桌布')}</span>
                </>
              )}
            </button>
          </div>

          {/* =========================================================
              卡片 B：跨 App 懸浮桌寵 (VIP)
             ========================================================= */}
          <div className="ui-card-highlight p-3.5 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span>{tr('跨 App 懸浮桌寵')}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[10px] font-bold flex items-center gap-1">
                  <Crown className="w-3 h-3 text-amber-300" />
                  <span>
                    {isAdmin
                      ? tr('站長權限')
                      : hasVipAccess
                      ? tr('VIP 已解鎖')
                      : tr('Mochi VIP')}
                  </span>
                </span>
              </div>

              <p className="text-[11px] text-slate-300 leading-snug m-0">
                {tr('滑社群、看影片時在螢幕角落陪伴，可自由拖曳與摸頭。')}
              </p>
            </div>

            {/* VIP 權限分流檢查 */}
            {!hasVipAccess ? (
              <div className="space-y-2.5 pt-0.5">
                <div className="p-2.5 rounded-xl bg-black/25 border border-white/[0.07] space-y-1 text-[10px] text-slate-300">
                  <div>{tr('· 任意 App 上層螢幕角落陪伴')}</div>
                  <div>{tr('· 支援自由拖曳與摸頭互動台詞')}</div>
                  <div>{tr('· 回到本 App 內自動隱藏不重疊')}</div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onUpgradeVipClick();
                  }}
                  className="ui-btn-gold w-full py-2.5 px-4 text-xs flex items-center justify-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('升級 VIP 解鎖 ($4.99/月)')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-0.5">
                {isNative && !hasOverlayPermission && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
                      <div className="text-[11px] text-amber-100 leading-snug">
                        {tr('需開啟「顯示在其他應用程式上層」權限')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOverlayGuideModalOpen(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-bold shrink-0 flex items-center gap-1"
                    >
                      <span>{tr('授權')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* 懸浮寵開關 */}
                <div className="p-2.5 rounded-xl bg-black/25 border border-white/[0.08] flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{tr('開啟桌面懸浮寵')}</span>
                      {isOverlayRunning && (
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">
                          {tr('運行中')}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isOverlayRunning
                        ? tr('退回桌面即現身，連點兩下可返回')
                        : tr('開啟後將於退回桌面時現身')}
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOverlayRunning}
                    disabled={isSyncingOverlay}
                    onClick={handleToggleOverlayPet}
                    className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 border ${
                      isOverlayRunning
                        ? 'bg-emerald-500 border-emerald-400'
                        : 'bg-white/10 border-white/15'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transform transition-transform duration-200 ${
                        isOverlayRunning ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* 縮放大小滑桿 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">
                      {tr('懸浮寵大小')}
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      {Math.round(settings.overlayScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={200}
                    step={5}
                    value={Math.round(settings.overlayScale * 100)}
                    onChange={(e) =>
                      handleOverlayScaleChange(Number(e.target.value))
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {isOverlayRunning && (
                  <button
                    type="button"
                    onClick={() => {
                      const ok = minimizeAppToDesktopForOverlayPet();
                      if (!ok) {
                        showToast(
                          '📱 請按 Home 鍵退回桌面查看懸浮桌寵！'
                        );
                      }
                    }}
                    className="ui-btn-gold w-full py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1"
                  >
                    <span>{tr('前往桌面查看')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 🐾 Google Play 合規友善引導：SYSTEM_ALERT_WINDOW 權限教學彈窗 */}
        {overlayGuideModalOpen && (
          <div
            onClick={() => setOverlayGuideModalOpen(false)}
            className="fixed inset-0 z-[135] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[360px] p-5 text-white space-y-3.5 animate-slide-up"
            >
              <div className="space-y-1 text-left">
                <h3 className="text-sm font-bold text-white leading-snug m-0">
                  {storeCopy.overlayGuideTitle}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed m-0">
                  {storeCopy.overlayGuideSubtitle}
                </p>
              </div>

              {/* 系統開關模擬示意卡 */}
              <div className="ui-card p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/25 flex items-center justify-center overflow-hidden shrink-0">
                      {previewAvatar ? (
                        <img
                          src={previewAvatar}
                          alt="ChibiMate"
                          className="w-7 h-7 object-contain"
                        />
                      ) : (
                        <span className="text-sm">🐾</span>
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <div className="text-xs font-bold text-white truncate">
                        ChibiMate
                      </div>
                      <div className="text-[10px] text-emerald-300 font-medium truncate">
                        {storeCopy.overlayGuideToggleLabel}
                      </div>
                    </div>
                  </div>
                  <div className="w-10 h-5 rounded-full bg-emerald-500 p-0.5 flex items-center justify-end shrink-0">
                    <div className="w-4 h-4 rounded-full bg-white shadow" />
                  </div>
                </div>

                {/* 三步驟說明 */}
                <div className="space-y-1 text-[11px] text-slate-300 leading-snug text-left px-0.5">
                  <div>{storeCopy.overlayGuideStep1}</div>
                  <div className="text-amber-200">{storeCopy.overlayGuideStep2}</div>
                  <div className="text-emerald-200">{storeCopy.overlayGuideStep3}</div>
                </div>
              </div>

              {/* 隱私安全承諾 */}
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[10px] text-emerald-100 leading-relaxed text-left">
                {storeCopy.overlayGuidePrivacyNote}
              </div>

              <div className="flex flex-col gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    pendingAutoStartRef.current = true;
                    setOverlayGuideModalOpen(false);
                    openAndroidOverlayPermissionSettings();
                  }}
                  className="ui-btn-gold w-full py-2.5 px-4 text-xs flex items-center justify-center gap-1.5"
                >
                  <span>{storeCopy.overlayGuideGoBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setOverlayGuideModalOpen(false)}
                  className="ui-btn-ghost w-full py-2 px-3 text-xs text-slate-300"
                >
                  {storeCopy.overlayGuideLaterBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
