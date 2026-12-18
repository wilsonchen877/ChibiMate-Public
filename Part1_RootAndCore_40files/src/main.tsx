import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { getCurrentLanguage } from './i18n';
import { ensurePhraseLocaleLoaded } from './i18nPhraseRuntime';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  override componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[ChibiMate ErrorBoundary]', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="text-4xl">🍡</div>
          <h2 className="text-base font-black text-amber-300">
            哎呀！桌寵畫面遇到了一點小問題
          </h2>
          <p className="text-xs text-slate-300 max-w-xs break-words">
            {this.state.errorMessage || '發生未預期的顯示錯誤'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-pink-500 to-amber-500 text-xs font-black text-white shadow-lg"
          >
            🔄 重新整理並恢復桌寵
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// P2-13 FIX: Preload active non-zh-TW phrase bundle BEFORE first React render so foreign-language users never see a Traditional Chinese flash on startup
async function bootstrapApp() {
  const initialLang = getCurrentLanguage();
  if (initialLang !== 'zh-TW') {
    await Promise.race([
      ensurePhraseLocaleLoaded(initialLang).catch(() => false),
      new Promise<void>((resolve) => window.setTimeout(resolve, 750)),
    ]);
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  );
}

void bootstrapApp();
