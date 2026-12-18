import React, { useEffect, useState } from 'react';
import {
  X,
  Settings,
  Cloud,
  RefreshCw,
  Crown,
  Loader2,
  CreditCard,
  KeyRound,
  Calendar,
  Trash2,
} from 'lucide-react';
import { UserCloudAccount } from '../types/chibi';
import {
  fetchPendingCharactersForAdmin,
  isAdminEmail,
  isAdminVipTimestamp,
} from '../services/cloudService';
import {
  getConfiguredGeminiApiKey,
  isValidByokGeminiKeyFormat,
  setConfiguredGeminiApiKey,
} from '../services/aiService';
import {
  APP_VERSION,
  formatVipExpiryDate,
  isVipActiveNow,
} from '../utils/dateUtils';
import {
  useI18n,
  SUPPORTED_LANGUAGES,
  getLocalizedStoreComplianceCopy,
  type LanguageCode,
} from '../i18n';

interface SystemSettingsModalProps {
  isOpen: boolean;
  isVip: boolean;
  vipExpiresAt: number | string | null;
  totalCheckInDays: number;
  cloudAccount: UserCloudAccount;
  collectionCount: number;
  enableGoogleBindBonus?: boolean;
  onClose: () => void;
  onLanguageSelected?: (nextLang: LanguageCode, prevLang: LanguageCode) => void;
  onSignInGoogleOAuth: () => Promise<string | void> | void;
  onGoogleLogout: () => Promise<void> | void;
  onSyncCloudNow: () => Promise<string | void> | void;
  onRestoreCloudNow?: () => Promise<string | void> | void;
  onResetAccountCloudSave?: () => Promise<string | void> | void;
  onDeleteAccountPermanently?: () => Promise<string | boolean | void> | string | boolean | void;
  onRestorePurchases: () => Promise<string | void> | string | void;
  onUpgradeVipClick: () => void;
  onOpenAdminPanel?: () => void;
}

export const SystemSettingsModal: React.FC<SystemSettingsModalProps> = ({
  isOpen,
  isVip,
  vipExpiresAt,
  totalCheckInDays,
  cloudAccount,
  collectionCount,
  enableGoogleBindBonus = true,
  onClose,
  onLanguageSelected,
  onSignInGoogleOAuth,
  onGoogleLogout,
  onSyncCloudNow,
  onRestoreCloudNow,
  onResetAccountCloudSave,
  onDeleteAccountPermanently,
  onRestorePurchases,
  onUpgradeVipClick,
  onOpenAdminPanel,
}) => {
  const { lang, setLang, t, tr } = useI18n();
  const storeCopy = getLocalizedStoreComplianceCopy(lang);
  // H1: 自備 Gemini API Key (`chibimate_gemini_api_key`)
  const [apiKeyDraft, setApiKeyDraft] = useState<string>(() =>
    getConfiguredGeminiApiKey()
  );
  const [hasSavedApiKey, setHasSavedApiKey] = useState<boolean>(() =>
    Boolean(getConfiguredGeminiApiKey())
  );

  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [isRestoringCloud, setIsRestoringCloud] = useState(false);
  const [isResettingCloudSave, setIsResettingCloudSave] = useState(false);
  const [isRestoringPurchases, setIsRestoringPurchases] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<boolean>(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState<boolean>(false);
  const [inlineToast, setInlineToast] = useState<string | null>(null);
  const [pendingModerationCount, setPendingModerationCount] =
    useState<number>(0);

  const isAnyAsyncBusy =
    isSyncingCloud ||
    isRestoringCloud ||
    isResettingCloudSave ||
    isRestoringPurchases ||
    isSigningOut ||
    isDeletingAccount;

  // 站長權限控制：統一經由 isAdminEmail 單一入口與 cloudAccount.isAdmin 判定
  const isAdminUser = Boolean(
    cloudAccount.isAdmin ||
      (cloudAccount.isLoggedIn && isAdminEmail(cloudAccount.email))
  );
  // H3: 嚴格檢查 VIP 到期時間戳（非站長帳號嚴禁繼承 2099/12/31 站長永久 VIP）
  const sanitizedVipExp =
    !isAdminUser && isAdminVipTimestamp(vipExpiresAt) ? null : vipExpiresAt;
  const vipActive =
    !isAdminUser && isAdminVipTimestamp(vipExpiresAt)
      ? false
      : isVipActiveNow(isVip, sanitizedVipExp);

  const triggerToast = (msg: string, skipTr = false) => {
    const localized = skipTr ? msg : tr(msg);
    setInlineToast(localized);
    window.setTimeout(() => {
      setInlineToast((prev) => (prev === localized ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    const currentKey = getConfiguredGeminiApiKey(cloudAccount.uid);
    setApiKeyDraft(currentKey);
    setHasSavedApiKey(isValidByokGeminiKeyFormat(currentKey));
    if (isOpen) {
      setInlineToast(null);
      setDeleteConfirmOpen(false);
      setIsDeletingAccount(false);
    }
  }, [isOpen, cloudAccount.uid]);

  useEffect(() => {
    if (!isOpen || !isAdminUser) return;
    let cancelled = false;
    fetchPendingCharactersForAdmin()
      .then((res) => {
        if (!cancelled) {
          setPendingModerationCount(res.items.length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAdminUser]);

  if (!isOpen) return null;

  const handleSaveApiKey = () => {
    const clean = apiKeyDraft.trim();
    if (clean && !isValidByokGeminiKeyFormat(clean)) {
      triggerToast(
        '⚠️ API Key 格式無效（請貼上完整的 Google Gemini API Key，例如 AIza...，至少 20 字元且不含空白）。'
      );
      return;
    }
    setConfiguredGeminiApiKey(clean, cloudAccount.uid);
    setHasSavedApiKey(Boolean(clean));
    if (clean) {
      triggerToast(
        '🔑 已啟用自備 API Key！生圖與台詞翻譯將完全透過您的 Google 帳號直連（開發者不對生成內容與費用負責；聊天仍消耗小魚乾）。'
      );
    } else {
      triggerToast('🧹 已清除自備 Gemini API Key，切換回官方預設通道。');
    }
  };

  const handleClickSyncNow = async () => {
    if (isSyncingCloud || isRestoringCloud) return;
    setIsSyncingCloud(true);
    try {
      const msg = await onSyncCloudNow();
      triggerToast(typeof msg === 'string' && msg ? msg : '✅ 雲端存檔同步完成！');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleClickRestoreCloudNow = async () => {
    if (!onRestoreCloudNow || isRestoringCloud || isSyncingCloud) return;
    setIsRestoringCloud(true);
    try {
      const msg = await onRestoreCloudNow();
      triggerToast(typeof msg === 'string' && msg ? msg : '📥 已從雲端還原存檔！');
    } finally {
      setIsRestoringCloud(false);
    }
  };

  const formatLastSyncedLabel = (timestamp: number | null): string => {
    if (!timestamp) return '剛剛';
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return '剛剛';
    try {
      const d = new Date(timestamp);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    } catch {
      return '剛剛';
    }
  };

  const handleClickResetCloudSave = async () => {
    if (!onResetAccountCloudSave || isResettingCloudSave) return;
    setIsResettingCloudSave(true);
    try {
      const msg = await onResetAccountCloudSave();
      triggerToast(
        typeof msg === 'string' && msg
          ? msg
          : '🔄 已將此帳號雲端與本地存檔重置為預設初始角色陣營的全新狀態！'
      );
    } finally {
      setIsResettingCloudSave(false);
    }
  };

  const handleClickLogout = async () => {
    if (isAnyAsyncBusy) return;
    setIsSigningOut(true);
    try {
      await onGoogleLogout();
      setApiKeyDraft('');
      setHasSavedApiKey(false);
      triggerToast(
        '🚪 已登出 Google 雲端帳號，當前記憶體與畫面已徹底重置為乾淨初始狀態！'
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleClickRestore = async () => {
    if (isRestoringPurchases) return;
    setIsRestoringPurchases(true);
    try {
      const msg = await onRestorePurchases();
      triggerToast(
        typeof msg === 'string' && msg ? msg : '⚠️ 查無購買紀錄'
      );
    } finally {
      setIsRestoringPurchases(false);
    }
  };

  return (
    <div
      onClick={() => {
        if (!isAnyAsyncBusy) onClose();
      }}
      className="fixed inset-0 z-[115] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ui-modal w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden text-white"
      >
        {/* 頂部標題列 */}
        <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.09] flex items-center justify-center">
              <Settings className="w-4 h-4 text-slate-300" />
            </div>
            <h2 className="text-sm font-bold text-white m-0">
              {tr('系統設定')}
            </h2>
          </div>

          <button
            type="button"
            disabled={isAnyAsyncBusy}
            onClick={() => {
              if (!isAnyAsyncBusy) onClose();
            }}
            className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-slate-300 transition disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 即時回饋 Toast */}
        {inlineToast && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-100 text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0">
            <span>{inlineToast}</span>
            <button
              type="button"
              onClick={() => setInlineToast(null)}
              className="text-xs text-emerald-300 hover:text-white shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {/* 捲動內容區 */}
        <div className="p-4 overflow-y-auto drawer-scroll space-y-3">
          {/* =========================================================
              🌐 全球 12 國語言切換區塊
             ========================================================= */}
          <div className="ui-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-white m-0">
                  {t('lang.title')}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5 m-0">
                  {t('lang.subtitle')}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[10px] font-semibold text-slate-300 shrink-0">
                12
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {SUPPORTED_LANGUAGES.map((item) => {
                const isSelected = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      const prevLang = lang;
                      setLang(item.code);
                      triggerToast(`🌐 ${item.flag} ${item.nativeName}`);
                      if (item.code !== prevLang) {
                        onLanguageSelected?.(item.code, prevLang);
                      }
                    }}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition-all border ${
                      isSelected
                        ? 'bg-indigo-500/25 text-white border-indigo-400/50'
                        : 'bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 border-white/[0.07]'
                    }`}
                  >
                    <span className="text-sm leading-none">{item.flag}</span>
                    <span className="truncate">{item.nativeName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* =========================================================
              🛡️ 站長雲端審核中心
             ========================================================= */}
          {isAdminUser && (
            <div className="ui-card-highlight p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-200">
                  🛡️ 站長管理員
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[9px] font-bold shrink-0">
                  {cloudAccount.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminPanel?.();
                }}
                className="ui-btn-gold w-full py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5"
              >
                <span>
                  {tr(
                    pendingModerationCount > 0
                      ? `開啟審核中心 (待審: ${pendingModerationCount})`
                      : '開啟審核中心'
                  )}
                </span>
              </button>
              {onResetAccountCloudSave && (
                <button
                  type="button"
                  disabled={isResettingCloudSave}
                  onClick={handleClickResetCloudSave}
                  className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-[11px] font-bold text-amber-200 flex items-center justify-center gap-1.5 transition"
                >
                  {isResettingCloudSave ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>重置中...</span>
                    </>
                  ) : (
                    <span>🔄 重置測試存檔</span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* =========================================================
              0. 我的 VIP 與進度
             ========================================================= */}
          <div className="ui-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{tr('VIP 與進度')}</span>
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  vipActive
                    ? 'bg-amber-400/15 border-amber-300/30 text-amber-200'
                    : 'bg-white/[0.06] border-white/[0.08] text-slate-300'
                }`}
              >
                {vipActive
                  ? tr('VIP 生效中')
                  : isVip && sanitizedVipExp
                  ? tr('已到期')
                  : tr('免費版')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-black/25 border border-white/[0.06]">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Crown className="w-3 h-3 text-amber-300" />
                  <span>{tr('VIP 到期日')}</span>
                </div>
                <div className="text-xs font-bold text-amber-200 mt-0.5">
                  {vipActive
                    ? formatVipExpiryDate(sanitizedVipExp)
                    : isVip && sanitizedVipExp
                    ? tr(`${formatVipExpiryDate(sanitizedVipExp)} (已到期)`)
                    : tr('未開通')}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-white/[0.06]">
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-emerald-300" />
                  <span>{tr('累計進度')}</span>
                </div>
                <div className="text-xs font-bold text-emerald-300 mt-0.5">
                  {tr(`${totalCheckInDays} 天 · ${collectionCount} 位角色`)}
                </div>
              </div>
            </div>

            {!vipActive && (
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-amber-400/[0.06] border border-amber-300/20 text-[10px] text-slate-200 leading-relaxed space-y-0.5">
                  <div>
                    {tr('🎟️ 開通立領 2 張召喚券 · 🔄 專屬重新繪製（含加購券）')}
                  </div>
                  <div>
                    {tr('🧠 進階 AI + 5 輪（10 則）記憶 · 🐟 每日 +10🐟（橫幅 +20🐟）· 🎁 10日寶箱 +100🐟 + 🎟️×1')}
                  </div>
                  <div>{tr('🐾 跨 App 桌面懸浮寵 · ⚡ 原圖直出免看廣告')}</div>
                </div>
                <button
                  type="button"
                  onClick={onUpgradeVipClick}
                  className="ui-btn-gold w-full py-2 px-3 rounded-xl text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('開通 Mochi VIP ($4.99/月)')}</span>
                </button>
              </div>
            )}
          </div>

          {/* =========================================================
              1. 帳號與雲端備份
             ========================================================= */}
          <div className="ui-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-sky-300" />
                <span>{tr('帳號與雲端備份')}</span>
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  cloudAccount.isLoggedIn
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                    : 'bg-white/[0.06] border-white/[0.08] text-slate-300'
                }`}
              >
                {cloudAccount.isLoggedIn ? tr('已綁定') : tr('訪客')}
              </span>
            </div>

            {cloudAccount.isLoggedIn ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-black/25 border border-white/[0.07] space-y-2">
                  <div className="min-w-0" data-no-i18n="true" translate="no">
                    <div className="text-xs font-bold text-white truncate">
                      {cloudAccount.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {cloudAccount.email}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isSyncingCloud || isRestoringCloud}
                      onClick={handleClickSyncNow}
                      className="ui-btn-ghost py-1.5 px-2.5 text-[10px] text-sky-200 flex items-center justify-center gap-1"
                    >
                      {isSyncingCloud ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>{tr('同步中')}</span>
                        </>
                      ) : (
                        <span>{tr('立即同步')}</span>
                      )}
                    </button>
                    {onRestoreCloudNow && (
                      <button
                        type="button"
                        disabled={isRestoringCloud || isSyncingCloud}
                        onClick={handleClickRestoreCloudNow}
                        className="ui-btn-ghost py-1.5 px-2.5 text-[10px] text-emerald-200 flex items-center justify-center gap-1"
                      >
                        {isRestoringCloud ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>{tr('讀取中')}</span>
                          </>
                        ) : (
                          <span>{tr('從雲端還原')}</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 px-0.5 flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>
                    {tr(
                      `上次同步：${formatLastSyncedLabel(
                        cloudAccount.lastSyncedAt
                      )} · 已備份 ${collectionCount} 位角色`
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={isAnyAsyncBusy}
                    onClick={handleClickLogout}
                    className="ui-btn-ghost py-2 px-3 text-[11px] flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    {isSigningOut && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>{tr('登出帳號')}</span>
                  </button>

                  {/* Google Play 合規必備：永久刪除帳號與雲端資料 */}
                  <button
                    type="button"
                    disabled={isAnyAsyncBusy}
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="py-2 px-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 text-[11px] font-semibold text-rose-200 flex items-center justify-center transition truncate disabled:opacity-50"
                    title={storeCopy.deleteAccBtn}
                  >
                    <span className="truncate">{storeCopy.deleteAccBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-[11px] text-amber-200/90 font-medium leading-snug">
                  {enableGoogleBindBonus
                    ? tr('首次綁定贈 1 張召喚券並開啟雲端同步')
                    : tr('登入 Google 帳號開啟雲端同步與安全備份')}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const msg = await onSignInGoogleOAuth();
                    if (typeof msg === 'string' && msg) {
                      triggerToast(msg);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow transition"
                >
                  <span>{tr('Google 帳號登入')}</span>
                </button>
              </div>
            )}
          </div>

          {/* =========================================================
              2. 自備 Gemini API Key
             ========================================================= */}
          <div className="ui-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-emerald-300" />
                <span>{tr('自備 Gemini API Key')}</span>
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  hasSavedApiKey
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                    : 'bg-white/[0.06] border-white/[0.08] text-slate-400'
                }`}
              >
                {hasSavedApiKey ? tr('已啟用') : tr('預設通道')}
              </span>
            </div>

            <p className="text-[10px] text-slate-400 leading-snug m-0">
              {tr('選填。填寫後 AI 辨識／生圖／台詞翻譯將 100% 透過您的 Google API Key 直連（不消耗官方召喚券與免看廣告）；聊天互動仍維持每則消耗 1 🐟 小魚乾。')}
            </p>

            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[10px] text-amber-100/95 leading-relaxed">
              {tr('⚠️ 免責聲明：使用自備 API Key 生成之圖片與文字完全由您的 Google 帳號直連產生（不經官方伺服器或審核），開發者不對生成內容、畫質、合規性或您的 API 帳單費用負責。')}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIza... (選填)"
                className="ui-input flex-1 px-2.5 py-1.5 text-[11px] select-text"
              />
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold shrink-0 transition"
              >
                {tr('儲存')}
              </button>
              {hasSavedApiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyDraft('');
                    setConfiguredGeminiApiKey('', cloudAccount.uid);
                    setHasSavedApiKey(false);
                    triggerToast('已清除 API Key');
                  }}
                  className="ui-btn-ghost px-2.5 py-1.5 text-[11px] shrink-0"
                >
                  {tr('清除')}
                </button>
              )}
            </div>
          </div>

          {/* =========================================================
              3. 購買管理 (Restore Purchases)
             ========================================================= */}
          <div className="ui-card p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 text-slate-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">{tr('購買管理')}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {tr('同步雲端與商店購買紀錄')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClickRestore}
              disabled={isRestoringPurchases}
              className="ui-btn-ghost px-3 py-1.5 text-[11px] text-slate-200 flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isRestoringPurchases ? 'animate-spin' : ''
                }`}
              />
              <span>{storeCopy.restoreBtnLabel}</span>
            </button>
          </div>

          <div className="pt-1 pb-0.5 text-center text-[10px] font-medium text-slate-500 tracking-wide">
            ChibiMate v{APP_VERSION}
          </div>
        </div>

        {/* Google Play 合規必備：永久刪除帳號二次確認視窗 */}
        {deleteConfirmOpen && (
          <div
            onClick={() => !isDeletingAccount && setDeleteConfirmOpen(false)}
            className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-modal w-full max-w-[360px] p-5 text-white space-y-3.5 animate-slide-up"
            >
              <div className="flex items-center gap-2 text-rose-200 font-bold text-sm">
                <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{storeCopy.deleteAccModalTitle}</span>
              </div>

              <p className="text-xs leading-relaxed text-slate-200 m-0 text-left">
                {storeCopy.deleteAccModalDesc(
                  cloudAccount.email || cloudAccount.displayName
                )}
              </p>

              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[10px] text-amber-200/90 leading-relaxed text-left">
                {storeCopy.deleteAccSubNote}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDeletingAccount}
                  onClick={() => setDeleteConfirmOpen(false)}
                  className="ui-btn-ghost py-2.5 px-3 text-xs disabled:opacity-50"
                >
                  {storeCopy.deleteAccCancelBtn}
                </button>
                <button
                  type="button"
                  disabled={isDeletingAccount}
                  onClick={async () => {
                    if (isDeletingAccount) return;
                    setIsDeletingAccount(true);
                    try {
                      const res = await onDeleteAccountPermanently?.();
                      if (typeof res === 'string' && res) {
                        setDeleteConfirmOpen(false);
                        triggerToast(res);
                      } else if (res === false) {
                        setDeleteConfirmOpen(false);
                      } else {
                        setDeleteConfirmOpen(false);
                      }
                    } finally {
                      setIsDeletingAccount(false);
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                >
                  {isDeletingAccount && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  )}
                  <span>
                    {isDeletingAccount
                      ? storeCopy.deleteAccDeletingBtn
                      : storeCopy.deleteAccConfirmBtn}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
