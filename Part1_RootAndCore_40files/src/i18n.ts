import { useSyncExternalStore, useCallback, useEffect } from 'react';
import type { LanguageCode } from './i18nLocales';
import { UI_TRANSLATIONS } from './i18nDictionary';
import {
  translatePhraseByLang,
  isKnownTranslatedString,
  ensurePhraseLocaleLoaded,
  isPhraseLocaleLoaded,
} from './i18nPhraseRuntime';

export type { LanguageCode } from './i18nLocales';
export {
  getLocalizedLunaProfile,
  getLocalizedMioProfile,
  getLocalizedMomoProfile,
  getLocalizedFallbackVoicePack,
  isDefaultLunaName,
  isDefaultMioName,
  isDefaultMomoName,
  isDefaultUserTitle,
  DEFAULT_LUNA_NAMES,
  DEFAULT_MIO_NAMES,
  DEFAULT_MOMO_NAMES,
  DEFAULT_USER_TITLES,
} from './i18nLocales';
export {
  getLocalizedAffectionTitle,
  getLocalizedUnlockedAffectionLines,
  getLocalizedSurpriseGiftLine,
  getLocalizedAffectionLevelUpLine,
  getLocalizedNicknamePresets,
  getLocalizedPersonalityPresets,
  getLocalizedFeaturePresets,
  getLocalizedShakeDizzyLines,
  getLocalizedStudyShakeScoldLines,
  getLocalizedBannerBoostCopy,
  getLocalizedWallpaperFocusCopy,
  getLocalizedStoreComplianceCopy,
  getLocalizedAdminRedeemCopy,
  getLocalizedExperiencePolishCopy,
  getLocalizedSecurityGuardCopy,
} from './i18nPresets';
export type {
  BannerBoostCopy,
  WallpaperFocusCopy,
  StoreComplianceCopy,
  AdminRedeemCopy,
  ExperiencePolishCopy,
  SecurityGuardCopy,
} from './i18nPresets';

export const LANGUAGE_STORAGE_KEY = 'chibimate_language';

export interface LanguageOption {
  code: LanguageCode;
  flag: string;
  nativeName: string;
  label: string;
  aiLangName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'zh-TW', flag: '🇹🇼', nativeName: '繁體中文', label: '🇹🇼 繁體中文', aiLangName: 'Traditional Chinese (繁體中文，台灣用語)' },
  { code: 'en', flag: '🇺🇸', nativeName: 'English', label: '🇺🇸 English', aiLangName: 'English' },
  { code: 'ja', flag: '🇯🇵', nativeName: '日本語', label: '🇯🇵 日本語', aiLangName: 'Japanese (自然な日本のアニメ・ライトノベル口調の日本語)' },
  { code: 'ko', flag: '🇰🇷', nativeName: '한국어', label: '🇰🇷 한국어', aiLangName: 'Korean (자연스러운 서브컬처 캐릭터 말투의 한국어)' },
  { code: 'zh-CN', flag: '🇨🇳', nativeName: '简体中文', label: '🇨🇳 简体中文', aiLangName: 'Simplified Chinese (简体中文)' },
  { code: 'es', flag: '🇪🇸', nativeName: 'Español', label: '🇪🇸 Español', aiLangName: 'Spanish (Español)' },
  { code: 'pt', flag: '🇧🇷', nativeName: 'Português', label: '🇧🇷 Português', aiLangName: 'Portuguese (Português do Brasil)' },
  { code: 'fr', flag: '🇫🇷', nativeName: 'Français', label: '🇫🇷 Français', aiLangName: 'French (Français)' },
  { code: 'de', flag: '🇩🇪', nativeName: 'Deutsch', label: '🇩🇪 Deutsch', aiLangName: 'German (Deutsch)' },
  { code: 'vi', flag: '🇻🇳', nativeName: 'Tiếng Việt', label: '🇻🇳 Tiếng Việt', aiLangName: 'Vietnamese (Tiếng Việt)' },
  { code: 'th', flag: '🇹🇭', nativeName: 'ไทย', label: '🇹🇭 ไทย', aiLangName: 'Thai (ภาษาไทย)' },
  { code: 'id', flag: '🇮🇩', nativeName: 'Bahasa Indonesia', label: '🇮🇩 Bahasa Indonesia', aiLangName: 'Indonesian (Bahasa Indonesia)' },
];

const VALID_CODES = new Set<LanguageCode>(SUPPORTED_LANGUAGES.map((l) => l.code));

export function normalizeLanguageCode(raw?: string | null): LanguageCode {
  if (!raw) return 'zh-TW';
  const trimmed = raw.trim();
  if (VALID_CODES.has(trimmed as LanguageCode)) {
    return trimmed as LanguageCode;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('zh')) {
    if (lower.includes('tw') || lower.includes('hk') || lower.includes('mo') || lower.includes('hant')) {
      return 'zh-TW';
    }
    return 'zh-CN';
  }
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('fr')) return 'fr';
  if (lower.startsWith('de')) return 'de';
  if (lower.startsWith('vi')) return 'vi';
  if (lower.startsWith('th')) return 'th';
  if (lower.startsWith('id') || lower.startsWith('in')) return 'id';
  if (lower.startsWith('en')) return 'en';
  return 'en';
}

function detectInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && VALID_CODES.has(saved as LanguageCode)) {
      return saved as LanguageCode;
    }
  } catch {
    // ignore storage access issues
  }
  try {
    const navLang =
      (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages && navigator.languages[0]))) ||
      'zh-TW';
    const detected = normalizeLanguageCode(navLang);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, detected);
    return detected;
  } catch {
    return 'zh-TW';
  }
}

let currentLang: LanguageCode = detectInitialLanguage();
let localeRevision = 0;
const listeners = new Set<() => void>();

function notifyLanguageListeners(): void {
  localeRevision += 1;
  listeners.forEach((listener) => listener());
}

export function getI18nSnapshot(): string {
  return `${currentLang}:${localeRevision}`;
}

export function getCurrentLanguage(): LanguageCode {
  return currentLang;
}

export function getCurrentLanguageOption(lang: LanguageCode = currentLang): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];
}

function loadLocaleAndRefresh(targetLang: LanguageCode): void {
  if (targetLang === 'zh-TW' || isPhraseLocaleLoaded(targetLang)) return;
  void ensurePhraseLocaleLoaded(targetLang).then((loaded) => {
    if (loaded && currentLang === targetLang) {
      notifyLanguageListeners();
      scheduleDomTranslation();
    }
  });
}

export function setCurrentLanguage(nextLang: LanguageCode): void {
  const normalized = VALID_CODES.has(nextLang) ? nextLang : normalizeLanguageCode(nextLang);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch {
    // ignore
  }
  if (currentLang === normalized) return;
  currentLang = normalized;
  if (normalized !== 'zh-TW') {
    loadLocaleAndRefresh(normalized);
  }
  notifyLanguageListeners();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('chibimate-language-change', { detail: { lang: normalized } }));
    scheduleDomTranslation();
  }
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(
  key: string,
  vars?: Record<string, string | number>,
  langOverride?: LanguageCode
): string {
  const lang = langOverride || currentLang;
  const dict = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS['en'];
  let template =
    dict[key] ??
    UI_TRANSLATIONS['en']?.[key] ??
    UI_TRANSLATIONS['zh-TW']?.[key] ??
    key;

  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.split(`{${k}}`).join(String(v));
    }
  }
  return template;
}

export function tr(text: string, langOverride?: LanguageCode): string {
  const lang = langOverride || currentLang;
  return translatePhraseByLang(text, lang);
}

export function useI18n() {
  const snapshot = useSyncExternalStore(subscribeLanguage, getI18nSnapshot, getI18nSnapshot);
  const lang = (snapshot.split(':')[0] || currentLang) as LanguageCode;

  useEffect(() => {
    scheduleDomTranslation();
  }, [lang]);

  const translateKey = useCallback(
    (key: string, vars?: Record<string, string | number>) => t(key, vars, lang),
    [lang]
  );

  const translatePhrase = useCallback(
    (text: string) => tr(text, lang),
    [lang]
  );

  return {
    lang,
    setLang: setCurrentLanguage,
    t: translateKey,
    tr: translatePhrase,
    languages: SUPPORTED_LANGUAGES,
  };
}

/**
 * Automatic DOM phrase synchronizer so any static or dynamic zh-TW labels/subtitles/placeholders/titles
 * in deep sub-modals also switch instantaneously across all 12 languages.
 */
const originalTextNodeMap = new WeakMap<Text, string>();
const lastTranslatedTextNodeMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();
const lastTranslatedPlaceholderMap = new WeakMap<Element, string>();
const originalTitleAttrMap = new WeakMap<Element, string>();
const lastTranslatedTitleAttrMap = new WeakMap<Element, string>();
const originalAriaLabelMap = new WeakMap<Element, string>();
const lastTranslatedAriaLabelMap = new WeakMap<Element, string>();
let isMutatingDom = false;
let rafId: number | null = null;
let hasTranslatedDomOnce = false;
let needsFullBodyPass = false;
const pendingMutationRoots = new Set<Node>();

function isInsideNoI18nZone(node: Node | null): boolean {
  if (!node) return false;
  const el =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  if (!el) return false;
  return Boolean(el.closest('[data-no-i18n], [translate="no"]'));
}

function shouldCaptureAsZhSource(
  str: string,
  lang: LanguageCode,
  existingOrig?: string
): boolean {
  if (!/[\u4e00-\u9fff]/.test(str)) return false;
  // P0-16 FIX: Never overwrite stored zh-TW source with its own zh-CN conversion (preserves clean zh-TW & non-CJK round-trips)
  if (lang === 'zh-CN' && existingOrig !== undefined) {
    if (translatePhraseByLang(existingOrig, 'zh-CN') === str) {
      return false;
    }
  }
  if (lang !== 'zh-TW' && lang !== 'zh-CN' && isKnownTranslatedString(str, lang)) {
    return false;
  }
  return true;
}

function processDomTree(root: Node) {
  if (typeof document === 'undefined') return;
  if (isInsideNoI18nZone(root)) return;
  const lang = currentLang;
  if (lang === 'zh-TW' && !hasTranslatedDomOnce) return;
  if (lang !== 'zh-TW' && !isPhraseLocaleLoaded(lang)) return;
  if (lang !== 'zh-TW') {
    hasTranslatedDomOnce = true;
  }
  isMutatingDom = true;
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let node: Node | null = walker.currentNode;
    while (node) {
      if (isInsideNoI18nZone(node)) {
        node = walker.nextNode();
        continue;
      }
      if (node.nodeType === Node.TEXT_NODE) {
        const textNode = node as Text;
        const parentTag = textNode.parentElement?.tagName;
        if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE' && parentTag !== 'TEXTAREA') {
          const currentVal = textNode.nodeValue || '';
          const lastOut = lastTranslatedTextNodeMap.get(textNode);
          let orig = originalTextNodeMap.get(textNode);
          if ((orig === undefined || currentVal !== lastOut) && shouldCaptureAsZhSource(currentVal, lang, orig)) {
            orig = currentVal;
            originalTextNodeMap.set(textNode, orig);
          }
          if (orig !== undefined) {
            const nextVal = lang === 'zh-TW' ? orig : translatePhraseByLang(orig, lang);
            lastTranslatedTextNodeMap.set(textNode, nextVal);
            if (textNode.nodeValue !== nextVal) {
              textNode.nodeValue = nextVal;
            }
          }
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        const ph = el.getAttribute('placeholder');
        if (ph !== null) {
          const lastPh = lastTranslatedPlaceholderMap.get(el);
          let origPh = originalPlaceholderMap.get(el);
          if ((origPh === undefined || ph !== lastPh) && shouldCaptureAsZhSource(ph, lang, origPh)) {
            origPh = ph;
            originalPlaceholderMap.set(el, origPh);
          }
          if (origPh !== undefined) {
            const nextPh = lang === 'zh-TW' ? origPh : translatePhraseByLang(origPh, lang);
            lastTranslatedPlaceholderMap.set(el, nextPh);
            if (ph !== nextPh) {
              el.setAttribute('placeholder', nextPh);
            }
          }
        }
        const titleAttr = el.getAttribute('title');
        if (titleAttr !== null) {
          const lastTitle = lastTranslatedTitleAttrMap.get(el);
          let origTitle = originalTitleAttrMap.get(el);
          if ((origTitle === undefined || titleAttr !== lastTitle) && shouldCaptureAsZhSource(titleAttr, lang, origTitle)) {
            origTitle = titleAttr;
            originalTitleAttrMap.set(el, origTitle);
          }
          if (origTitle !== undefined) {
            const nextTitle = lang === 'zh-TW' ? origTitle : translatePhraseByLang(origTitle, lang);
            lastTranslatedTitleAttrMap.set(el, nextTitle);
            if (titleAttr !== nextTitle) {
              el.setAttribute('title', nextTitle);
            }
          }
        }
        const ariaLabel = el.getAttribute('aria-label');
        if (ariaLabel !== null) {
          const lastAria = lastTranslatedAriaLabelMap.get(el);
          let origAria = originalAriaLabelMap.get(el);
          if ((origAria === undefined || ariaLabel !== lastAria) && shouldCaptureAsZhSource(ariaLabel, lang, origAria)) {
            origAria = ariaLabel;
            originalAriaLabelMap.set(el, origAria);
          }
          if (origAria !== undefined) {
            const nextAria = lang === 'zh-TW' ? origAria : translatePhraseByLang(origAria, lang);
            lastTranslatedAriaLabelMap.set(el, nextAria);
            if (ariaLabel !== nextAria) {
              el.setAttribute('aria-label', nextAria);
            }
          }
        }
      }
      node = walker.nextNode();
    }
    if (lang === 'zh-TW' && root === document.body) {
      hasTranslatedDomOnce = false;
    }
  } finally {
    isMutatingDom = false;
  }
}

export function scheduleDomTranslation(root?: Node) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (currentLang === 'zh-TW' && !hasTranslatedDomOnce) return;

  if (!root) {
    needsFullBodyPass = true;
    pendingMutationRoots.clear();
  } else if (!needsFullBodyPass) {
    pendingMutationRoots.add(root);
  }

  if (rafId !== null) return;
  rafId = requestAnimationFrame(() => {
    rafId = null;
    if (!document.body) {
      needsFullBodyPass = false;
      pendingMutationRoots.clear();
      return;
    }
    if (currentLang === 'zh-TW' && !hasTranslatedDomOnce) {
      needsFullBodyPass = false;
      pendingMutationRoots.clear();
      return;
    }
    const fullPass = needsFullBodyPass || pendingMutationRoots.size > 24;
    needsFullBodyPass = false;
    const roots = Array.from(pendingMutationRoots);
    pendingMutationRoots.clear();
    if (fullPass) {
      processDomTree(document.body);
    } else {
      for (const target of roots) {
        if (target.isConnected) {
          processDomTree(target);
        }
      }
    }
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const initObserver = () => {
    if (!document.body) return;
    if (currentLang !== 'zh-TW') {
      if (isPhraseLocaleLoaded(currentLang)) {
        processDomTree(document.body);
      } else {
        loadLocaleAndRefresh(currentLang);
      }
    }
    const observer = new MutationObserver((mutations) => {
      if (isMutatingDom) return;
      if (currentLang === 'zh-TW' && !hasTranslatedDomOnce) return;
      if (currentLang !== 'zh-TW' && !isPhraseLocaleLoaded(currentLang)) return;
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => scheduleDomTranslation(n));
        } else if (m.target) {
          scheduleDomTranslation(m.target);
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver, { once: true });
  } else {
    initObserver();
  }
}
