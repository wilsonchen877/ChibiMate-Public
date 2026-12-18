import type { LanguageCode } from './i18nLocales';

export type PhraseTuple = readonly [string, string];

interface CompiledLocaleBundle {
  exactMap: Map<string, string>;
  knownTargets: Set<string>;
  compiledPatterns: Array<{ re: RegExp; tpl: string }>;
  sortedSubstrings: PhraseTuple[];
  cnMap?: Record<string, string>;
}

const loadedBundles = new Map<LanguageCode, CompiledLocaleBundle>();
const inflightLoads = new Map<LanguageCode, Promise<boolean>>();
const translationCacheByLang = new Map<LanguageCode, Map<string, string>>();
const MAX_CACHE_ENTRIES_PER_LANG = 2000;

async function loadLocaleModule(
  lang: Exclude<LanguageCode, 'zh-TW'>
): Promise<CompiledLocaleBundle> {
  if (lang === 'zh-CN') {
    const mod = await import('./locales/phrases/zh-CN');
    return {
      exactMap: new Map(),
      knownTargets: new Set(),
      compiledPatterns: [],
      sortedSubstrings: [],
      cnMap: mod.TW_TO_CN_CHARS,
    };
  }

  let mod: {
    PHRASES: readonly PhraseTuple[];
    PATTERNS: readonly PhraseTuple[];
  };
  switch (lang) {
    case 'en':
      mod = await import('./locales/phrases/en');
      break;
    case 'ja':
      mod = await import('./locales/phrases/ja');
      break;
    case 'ko':
      mod = await import('./locales/phrases/ko');
      break;
    case 'es':
      mod = await import('./locales/phrases/es');
      break;
    case 'pt':
      mod = await import('./locales/phrases/pt');
      break;
    case 'fr':
      mod = await import('./locales/phrases/fr');
      break;
    case 'de':
      mod = await import('./locales/phrases/de');
      break;
    case 'vi':
      mod = await import('./locales/phrases/vi');
      break;
    case 'th':
      mod = await import('./locales/phrases/th');
      break;
    case 'id':
      mod = await import('./locales/phrases/id');
      break;
  }

  const exactMap = new Map<string, string>();
  const knownTargets = new Set<string>();
  const sortedSubstrings: PhraseTuple[] = [];
  for (const pair of mod.PHRASES) {
    const [zh, translated] = pair;
    exactMap.set(zh, translated);
    if (translated) knownTargets.add(translated.trim());
    if (zh.length >= 2) sortedSubstrings.push(pair);
  }
  sortedSubstrings.sort((a, b) => b[0].length - a[0].length);

  const compiledPatterns = mod.PATTERNS.map(([src, tpl]) => ({
    re: new RegExp(src),
    tpl,
  }));

  return {
    exactMap,
    knownTargets,
    compiledPatterns,
    sortedSubstrings,
  };
}

export function isPhraseLocaleLoaded(lang: LanguageCode): boolean {
  return lang === 'zh-TW' || loadedBundles.has(lang);
}

export function ensurePhraseLocaleLoaded(lang: LanguageCode): Promise<boolean> {
  if (lang === 'zh-TW') return Promise.resolve(true);
  if (loadedBundles.has(lang)) return Promise.resolve(true);

  const existing = inflightLoads.get(lang);
  if (existing) return existing;

  const p = loadLocaleModule(lang)
    .then((bundle) => {
      loadedBundles.set(lang, bundle);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      inflightLoads.delete(lang);
    });
  inflightLoads.set(lang, p);
  return p;
}

function convertTwToCnWithMap(
  text: string,
  cnMap: Record<string, string>
): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += cnMap[ch] || ch;
  }
  return out;
}

export function isKnownTranslatedString(
  text: string,
  lang: LanguageCode
): boolean {
  if (!text) return true;
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (lang === 'ja' && /[\u3040-\u30ff]/.test(trimmed)) return true;
  if (lang === 'ko' && /[\uac00-\ud7af]/.test(trimmed)) return true;
  return loadedBundles.get(lang)?.knownTargets.has(trimmed) ?? false;
}

export function translatePhraseByLang(
  input: string,
  lang: LanguageCode,
  depth = 0
): string {
  if (!input || lang === 'zh-TW') return input;

  const bundle = loadedBundles.get(lang);
  if (!bundle) return input;

  if (depth === 0) {
    const cached = translationCacheByLang.get(lang)?.get(input);
    if (cached !== undefined) return cached;
  }

  let finalOut: string;
  if (lang === 'zh-CN') {
    finalOut = bundle.cnMap ? convertTwToCnWithMap(input, bundle.cnMap) : input;
  } else {
    const wsMatch = input.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!wsMatch) {
      finalOut = input;
    } else {
      const [, leadingWs, core, trailingWs] = wsMatch;
      if (!core) {
        finalOut = input;
      } else {
        const exact = bundle.exactMap.get(core);
        if (exact !== undefined) {
          finalOut = leadingWs + exact + trailingWs;
        } else {
          let patternMatched: string | null = null;
          if (depth < 3) {
            for (const { re, tpl } of bundle.compiledPatterns) {
              const m = re.exec(core);
              if (m) {
                const formatted = tpl.replace(/\$(\d+)/g, (_, idxStr) => {
                  const gIdx = Number(idxStr);
                  const captured = m[gIdx] ?? '';
                  return /[\u4e00-\u9fff]/.test(captured)
                    ? translatePhraseByLang(captured, lang, depth + 1)
                    : captured;
                });
                patternMatched = leadingWs + formatted + trailingWs;
                break;
              }
            }
          }

          if (patternMatched !== null) {
            finalOut = patternMatched;
          } else {
            let result = core;
            let didReplace = false;
            for (const [zh, target] of bundle.sortedSubstrings) {
              if (result.includes(zh)) {
                result = result.split(zh).join(target);
                didReplace = true;
                if (!/[\u4e00-\u9fff]/.test(result)) break;
              }
            }
            // P0-16 FIX: Prevent Franken-gibberish on unknown dynamic Chinese sentences/names:
            // If substring pass left >= 3 untranslated CJK chars (non-Japanese), abort partial mangling and preserve original text cleanly.
            const remainingCjkCount =
              lang === 'ja'
                ? 0
                : (result.match(/[\u4e00-\u9fff]/g) || []).length;
            if (didReplace && remainingCjkCount >= 3) {
              finalOut = input;
            } else {
              finalOut = leadingWs + result + trailingWs;
            }
          }
        }
      }
    }
  }

  if (depth === 0) {
    let langCache = translationCacheByLang.get(lang);
    if (!langCache) {
      langCache = new Map<string, string>();
      translationCacheByLang.set(lang, langCache);
    }
    if (langCache.size >= MAX_CACHE_ENTRIES_PER_LANG) {
      const oldestKey = langCache.keys().next().value;
      if (oldestKey !== undefined) {
        langCache.delete(oldestKey);
      }
    }
    langCache.set(input, finalOut);
  }

  return finalOut;
}
