import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_ROOT = path.join(PROJECT_ROOT, 'src');

const ALL_LOCALES = ['zh-TW', 'en', 'ja', 'ko', 'zh-CN', 'es', 'pt', 'fr', 'de', 'vi', 'th', 'id'];
const PHRASE_LOCALES = ['en', 'ja', 'ko', 'es', 'pt', 'fr', 'de', 'vi', 'th', 'id'];
const NON_CJK_LOCALES = ['en', 'ko', 'es', 'pt', 'fr', 'de', 'vi', 'th', 'id'];
const CJK_RE = /[\u4e00-\u9fff]/;

// User-facing UI modules audited strictly for 0 untranslated strings across all non-zh locales
const USER_FACING_UI_FILES = [
  'src/App.tsx',
  'src/components/BillingFeedbackOverlay.tsx',
  'src/components/CommercialStoreAndBackupModal.tsx',
  'src/components/DesktopPetAndWallpaperModal.tsx',
  'src/components/MascotApologyTheater.tsx',
  'src/components/OboIntruderEventOverlay.tsx',
  'src/components/PomodoroStudyOverlay.tsx',
  'src/components/SpriteImageEditorModal.tsx',
  'src/components/SystemSettingsModal.tsx',
  'src/services/economyService.ts',
  'src/services/desktopPetService.ts',
  'src/services/backupAndBillingService.ts',
];

// Non-UI canonical identifiers, legacy migration aliases, zh-TW pronoun fallbacks & emote keyword matchers
const IGNORED_CANONICAL_STRINGS = new Set([
  '繁體中文', '简体中文', '日本語', '한국어',
  '你', '老友', '我難過', '呆', '吃',
  '芙莉蓮', '白露', '樱羽桃桃', '葬送的芙莉蓮', '崩壞：星穹鐵道',
  '白髮精靈魔法師', '紫髮龍角小醫仙', '個人伴讀 · 特徵重繪',
]);

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function loadTsData(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', 'require', transpiled);
  fn(mod.exports, mod, () => ({}));
  return mod.exports;
}

function isConsoleCall(node) {
  let curr = node.parent;
  while (curr) {
    if (
      ts.isCallExpression(curr) &&
      ts.isPropertyAccessExpression(curr.expression) &&
      ts.isIdentifier(curr.expression.expression) &&
      curr.expression.expression.text === 'console'
    ) {
      return true;
    }
    curr = curr.parent;
  }
  return false;
}

function getLine(sf, pos) {
  return sf.getLineAndCharacterOfPosition(pos).line + 1;
}

let hasFailure = false;

console.log('=== [1/3] Checking UI_TRANSLATIONS (src/i18nDictionary.ts) ===');
const dictMod = loadTsData(path.join(SRC_ROOT, 'i18nDictionary.ts'));
const UI_TRANSLATIONS = dictMod.UI_TRANSLATIONS;
const allDictKeys = new Set();
for (const l of ALL_LOCALES) {
  Object.keys(UI_TRANSLATIONS[l] || {}).forEach((k) => allDictKeys.add(k));
}
for (const l of ALL_LOCALES) {
  const dict = UI_TRANSLATIONS[l] || {};
  const missing = [...allDictKeys].filter((k) => !(k in dict));
  const cjkLeaks =
    l === 'zh-TW' || l === 'zh-CN' || l === 'ja'
      ? []
      : Object.keys(dict).filter((k) => CJK_RE.test(String(dict[k])));
  if (missing.length > 0 || cjkLeaks.length > 0) {
    hasFailure = true;
    console.error(`  [FAIL] ${l}: missing=${missing.length}, cjkLeaks=${cjkLeaks.length}`);
  }
}

const allSrcFiles = walkFiles(SRC_ROOT, ['.ts', '.tsx']);
const missingTKeys = [];
for (const file of allSrcFiles) {
  const rel = path.relative(PROJECT_ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 't' &&
      node.arguments.length >= 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      const key = node.arguments[0].text;
      if (!allDictKeys.has(key)) {
        missingTKeys.push(`${rel}: t('${key}')`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
}
if (missingTKeys.length > 0) {
  hasFailure = true;
  console.error(`  [FAIL] Missing t() keys: ${missingTKeys.join(', ')}`);
} else {
  console.log(`  [PASS] All ${ALL_LOCALES.length} locales have ${allDictKeys.size} keys, 0 CJK leaks, 0 missing t() calls.`);
}

console.log('\n=== [2/3] Checking Phrase Bundles (src/locales/phrases/*.ts) ===');
const phraseBundles = {};
for (const l of PHRASE_LOCALES) {
  const mod = loadTsData(path.join(SRC_ROOT, 'locales', 'phrases', `${l}.ts`));
  const phrases = mod.PHRASES || [];
  const patterns = mod.PATTERNS || [];
  const exactMap = new Map();
  const sortedSubstrings = [];
  for (const [zh, trVal] of phrases) {
    exactMap.set(zh, trVal);
    if (zh.length >= 2) sortedSubstrings.push([zh, trVal]);
  }
  sortedSubstrings.sort((a, b) => b[0].length - a[0].length);
  const compiledPatterns = patterns.map(([src, tpl]) => ({ re: new RegExp(src), tpl }));
  phraseBundles[l] = { phrases, patterns, exactMap, sortedSubstrings, compiledPatterns };
}

const enPhraseKeys = new Set(phraseBundles.en.phrases.map(([zh]) => zh));
const enPatternKeys = new Set(phraseBundles.en.patterns.map(([p]) => p));
let bundleErrors = 0;
for (const l of PHRASE_LOCALES) {
  const b = phraseBundles[l];
  const myPhrases = new Set(b.phrases.map(([zh]) => zh));
  const myPatterns = new Set(b.patterns.map(([p]) => p));
  const missingP = [...enPhraseKeys].filter((k) => !myPhrases.has(k));
  const missingPat = [...enPatternKeys].filter((k) => !myPatterns.has(k));
  const cjkPhraseLeaks = l === 'ja' ? [] : b.phrases.filter(([, trVal]) => CJK_RE.test(trVal));
  const cjkPatLeaks = l === 'ja' ? [] : b.patterns.filter(([, tpl]) => CJK_RE.test(tpl));
  if (missingP.length || missingPat.length || cjkPhraseLeaks.length || cjkPatLeaks.length) {
    bundleErrors++;
    hasFailure = true;
    console.error(
      `  [FAIL] ${l}: missingPhrases=${missingP.length}, missingPatterns=${missingPat.length}, cjkPhraseLeaks=${cjkPhraseLeaks.length}, cjkPatLeaks=${cjkPatLeaks.length}`
    );
  }
}
if (bundleErrors === 0) {
  console.log(
    `  [PASS] All ${PHRASE_LOCALES.length} phrase bundles synced (${phraseBundles.en.phrases.length} phrases, ${phraseBundles.en.patterns.length} patterns), 0 CJK leaks.`
  );
}

function simulateTranslate(input, lang, depth = 0) {
  if (!input || lang === 'zh-TW') return input;
  const bundle = phraseBundles[lang];
  if (!bundle) return input;
  const wsMatch = input.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!wsMatch) return input;
  const [, leadingWs, core, trailingWs] = wsMatch;
  if (!core) return input;
  const exact = bundle.exactMap.get(core);
  if (exact !== undefined) return leadingWs + exact + trailingWs;
  if (depth < 3) {
    for (const { re, tpl } of bundle.compiledPatterns) {
      const m = re.exec(core);
      if (m) {
        const formatted = tpl.replace(/\$(\d+)/g, (_, idxStr) => {
          const captured = m[Number(idxStr)] ?? '';
          return CJK_RE.test(captured) ? simulateTranslate(captured, lang, depth + 1) : captured;
        });
        return leadingWs + formatted + trailingWs;
      }
    }
  }
  let result = core;
  for (const [zh, target] of bundle.sortedSubstrings) {
    if (result.includes(zh)) {
      result = result.split(zh).join(target);
      if (!CJK_RE.test(result)) break;
    }
  }
  return leadingWs + result + trailingWs;
}

console.log('\n=== [3/3] Auditing User-Facing UI Files Across All 9 Non-CJK Locales ===');
let totalScanned = 0;
const untranslatedHits = [];

for (const rel of USER_FACING_UI_FILES) {
  const fullPath = path.join(PROJECT_ROOT, rel);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, 'utf8');
  const sf = ts.createSourceFile(fullPath, content, ts.ScriptTarget.Latest, true);

  function checkText(rawText, node, kind) {
    const text = rawText.replace(/\r\n/g, '\n').trim();
    if (!text || !CJK_RE.test(text)) return;
    if (isConsoleCall(node)) return;
    if (IGNORED_CANONICAL_STRINGS.has(text)) return;

    totalScanned++;
    const failedLocales = [];
    let sampleOut = '';
    for (const loc of NON_CJK_LOCALES) {
      const out = simulateTranslate(text, loc);
      if (CJK_RE.test(out)) {
        failedLocales.push(loc);
        if (!sampleOut) sampleOut = out;
      }
    }
    if (failedLocales.length > 0) {
      untranslatedHits.push({
        file: rel,
        line: getLine(sf, node.getStart(sf)),
        kind,
        locales: failedLocales.join(','),
        orig: text.replace(/\n/g, '\\n').slice(0, 120),
        out: sampleOut.replace(/\n/g, '\\n').slice(0, 120),
      });
    }
  }

  function visit(node) {
    if (ts.isJsxText(node)) {
      checkText(node.getText(sf).replace(/\s+/g, ' '), node, 'JSXText');
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!ts.isImportDeclaration(node.parent) && !ts.isExportDeclaration(node.parent)) {
        checkText(node.text, node, 'String');
      }
    } else if (ts.isTemplateExpression(node)) {
      let sample = node.head.text;
      for (const span of node.templateSpans) {
        const exprText = span.expression.getText(sf);
        const placeholder =
          /(count|num|sec|min|hour|day|fish|ticket|orb|level|exp|limit|max|pct|percent|index|idx|left|remain|total|score|diff|amount|price|cost|size|length|days)/i.test(
            exprText
          )
            ? '5'
            : 'Mio';
        sample += placeholder + span.literal.text;
      }
      checkText(sample, node, 'Template');
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
}

if (untranslatedHits.length > 0) {
  hasFailure = true;
  console.error(`  [FAIL] Found ${untranslatedHits.length} untranslated UI strings out of ${totalScanned} scanned:`);
  for (const h of untranslatedHits.slice(0, 30)) {
    console.error(`    ${h.file}:L${h.line} [${h.kind}] (${h.locales}): "${h.orig}" => "${h.out}"`);
  }
} else {
  console.log(
    `  [PASS] 0 untranslated UI strings across ${USER_FACING_UI_FILES.length} user-facing files (${totalScanned} strings checked × ${NON_CJK_LOCALES.length} non-CJK locales).`
  );
}

if (hasFailure) {
  process.exit(1);
}
console.log('\nALL I18N AUDITS PASSED.');
