import React, { useState } from 'react';
import { AlertTriangle, Copy, X } from 'lucide-react';
import type { NativeBillingEnvDiagnostics } from '../services/backupAndBillingService';

export interface BillingToastBannerData {
  id: number;
  tone: 'error' | 'warn' | 'info' | 'success';
  title: string;
  detail: string;
}

export interface BillingDiagnosticModalData {
  productTitle: string;
  productId: string;
  productType: string;
  stage?: string;
  errorCode?: number | string;
  errorCodeName?: string;
  unfetchedStatusCode?: number;
  unfetchedReason?: string;
  message: string;
  debugMessage?: string;
  env?: NativeBillingEnvDiagnostics;
  hints: string[];
}

interface BillingFeedbackOverlayProps {
  toastBanner: BillingToastBannerData | null;
  diagnosticModal: BillingDiagnosticModalData | null;
  onDismissToast: () => void;
  onCloseDiagnostic: () => void;
}

export const BillingFeedbackOverlay: React.FC<BillingFeedbackOverlayProps> = ({
  toastBanner,
  diagnosticModal,
  onDismissToast,
  onCloseDiagnostic,
}) => {
  const [copiedBillingDiag, setCopiedBillingDiag] = useState(false);

  const closeModal = () => {
    setCopiedBillingDiag(false);
    onCloseDiagnostic();
  };

  return (
    <>
      {toastBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[215] flex justify-center px-3">
          <div
            onClick={onDismissToast}
            className={`pointer-events-auto max-w-sm w-full px-3.5 py-2.5 rounded-2xl border shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-xl text-left space-y-0.5 cursor-pointer ${
              toastBanner.tone === 'error'
                ? 'bg-rose-950/90 border-rose-400/50 text-rose-100'
                : toastBanner.tone === 'warn'
                ? 'bg-amber-950/90 border-amber-400/50 text-amber-100'
                : toastBanner.tone === 'success'
                ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-100'
                : 'bg-[#0e1322]/95 border-white/15 text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold leading-tight">
                {toastBanner.title}
              </span>
              <X className="w-3.5 h-3.5 shrink-0 opacity-70" />
            </div>
            <div className="text-[11px] opacity-90 leading-snug break-words">
              {toastBanner.detail}
            </div>
          </div>
        </div>
      )}

      {diagnosticModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[220] bg-black/75 backdrop-blur-md flex items-center justify-center p-3.5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ui-modal w-full max-w-md max-h-[88vh] overflow-y-auto drawer-scroll p-4 text-left text-white space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <div className="text-xs font-black text-rose-200">
                    Google Play 購買診斷報告
                  </div>
                  <div className="text-[11px] font-bold text-slate-300">
                    {diagnosticModal.productTitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs font-bold text-rose-100 leading-relaxed break-words">
              {diagnosticModal.message}
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/90 border border-white/15 space-y-1.5 text-[11px] font-mono">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">商品 ID:</span>
                <span className="text-amber-300 font-bold break-all text-right">
                  {diagnosticModal.productId} ({diagnosticModal.productType})
                </span>
              </div>
              {diagnosticModal.stage && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400 shrink-0">失敗階段:</span>
                  <span className="text-slate-200 font-bold text-right">
                    {diagnosticModal.stage}
                  </span>
                </div>
              )}
              {(diagnosticModal.errorCodeName ||
                diagnosticModal.errorCode !== undefined) && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400 shrink-0">Billing 錯誤碼:</span>
                  <span className="text-rose-300 font-bold text-right break-all">
                    {diagnosticModal.errorCodeName || 'UNKNOWN'}
                    {diagnosticModal.errorCode !== undefined
                      ? ` (${diagnosticModal.errorCode})`
                      : ''}
                  </span>
                </div>
              )}
              {(diagnosticModal.unfetchedReason ||
                diagnosticModal.unfetchedStatusCode !== undefined) && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400 shrink-0">商品未取得原因:</span>
                  <span className="text-orange-300 font-bold text-right break-all">
                    {diagnosticModal.unfetchedReason || 'UNFETCHED'}
                    {diagnosticModal.unfetchedStatusCode !== undefined
                      ? ` (${diagnosticModal.unfetchedStatusCode})`
                      : ''}
                  </span>
                </div>
              )}
              {diagnosticModal.debugMessage && (
                <div className="pt-1 border-t border-white/10">
                  <div className="text-slate-400">原始 Debug 訊息:</div>
                  <div className="text-slate-200 break-all">
                    {diagnosticModal.debugMessage}
                  </div>
                </div>
              )}
              {diagnosticModal.env && (
                <div className="pt-1 border-t border-white/10 space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">套件 / 版本:</span>
                    <span className="text-slate-200 text-right break-all">
                      {diagnosticModal.env.packageName || 'com.wilson.chibimate'} · v
                      {diagnosticModal.env.versionName || '?'} (
                      {diagnosticModal.env.versionCode ?? '?'})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">簽章建置模式:</span>
                    <span
                      className={`font-bold text-right ${
                        diagnosticModal.env.isDebuggable
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {diagnosticModal.env.isDebuggable
                        ? 'Debuggable (請改用 Release 簽章)'
                        : 'Release (非 Debug 簽章)'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">安裝來源:</span>
                    <span
                      className={`font-bold text-right break-all ${
                        diagnosticModal.env.isFromPlayStore
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {diagnosticModal.env.installerPackage || 'sideload_or_adb'}
                      {diagnosticModal.env.isFromPlayStore
                        ? ' (Google Play)'
                        : ' (非 Play 商店安裝)'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">Play 商店 / 連線:</span>
                    <span className="text-slate-200 text-right">
                      {diagnosticModal.env.playStoreInstalled
                        ? '已安裝 Play'
                        : '未安裝 Play'}{' '}
                      · Ready: {String(Boolean(diagnosticModal.env.billingReady))} (
                      {diagnosticModal.env.lastSetupCodeName || 'N/A'})
                    </span>
                  </div>
                </div>
              )}
            </div>

            {diagnosticModal.hints.length > 0 && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-300/35 space-y-1.5">
                <div className="text-[11px] font-black text-amber-200">
                  🔍 排查建議：
                </div>
                <ul className="list-disc pl-4 m-0 space-y-1 text-[11px] text-amber-100/95 leading-relaxed">
                  {diagnosticModal.hints.map((h, idx) => (
                    <li key={`diag-hint-${idx}`}>{h}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  const summaryText = [
                    `Product: ${diagnosticModal.productTitle} (${diagnosticModal.productId} / ${diagnosticModal.productType})`,
                    `Stage: ${diagnosticModal.stage || 'N/A'}`,
                    `ErrorCode: ${diagnosticModal.errorCodeName || 'N/A'} (${diagnosticModal.errorCode ?? 'N/A'})`,
                    `Unfetched: ${diagnosticModal.unfetchedReason || 'N/A'} (${diagnosticModal.unfetchedStatusCode ?? 'N/A'})`,
                    `Message: ${diagnosticModal.message}`,
                    `DebugMessage: ${diagnosticModal.debugMessage || ''}`,
                    `Env: ${JSON.stringify(diagnosticModal.env || {})}`,
                  ].join('\n');
                  try {
                    if (navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(summaryText);
                    } else {
                      const ta = document.createElement('textarea');
                      ta.value = summaryText;
                      document.body.appendChild(ta);
                      ta.select();
                      document.execCommand('copy');
                      document.body.removeChild(ta);
                    }
                    setCopiedBillingDiag(true);
                  } catch {
                    setCopiedBillingDiag(false);
                  }
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-black text-amber-200 flex items-center justify-center gap-1.5 transition"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>{copiedBillingDiag ? '✓ 已複製診斷碼' : '複製錯誤診斷資訊'}</span>
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black transition"
              >
                關閉
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
