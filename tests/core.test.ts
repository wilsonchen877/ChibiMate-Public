import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const storageBacking = new Map<string, string>();
const mockLocalStorage: Storage = {
  get length() {
    return storageBacking.size;
  },
  clear() {
    storageBacking.clear();
  },
  getItem(key: string) {
    return storageBacking.has(key) ? storageBacking.get(key)! : null;
  },
  key(index: number) {
    return Array.from(storageBacking.keys())[index] ?? null;
  },
  removeItem(key: string) {
    storageBacking.delete(key);
  },
  setItem(key: string, value: string) {
    storageBacking.set(String(key), String(value));
  },
};

const windowEventTarget = new EventTarget();
const mockWindow: Record<string, unknown> = {
  addEventListener: windowEventTarget.addEventListener.bind(windowEventTarget),
  removeEventListener: windowEventTarget.removeEventListener.bind(windowEventTarget),
  dispatchEvent: windowEventTarget.dispatchEvent.bind(windowEventTarget),
  setTimeout: globalThis.setTimeout.bind(globalThis),
  clearTimeout: globalThis.clearTimeout.bind(globalThis),
  localStorage: mockLocalStorage,
  DesktopPetNative: undefined,
};

if (typeof globalThis.WebSocket === 'undefined') {
  class MockWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = 3;
    close() {}
    send() {}
    addEventListener() {}
    removeEventListener() {}
  }
  Object.defineProperty(globalThis, 'WebSocket', {
    value: MockWebSocket,
    configurable: true,
    writable: true,
  });
}

Object.defineProperty(globalThis, 'localStorage', {
  value: mockLocalStorage,
  configurable: true,
  writable: true,
});
Object.defineProperty(globalThis, 'window', {
  value: mockWindow,
  configurable: true,
  writable: true,
});

const billing = await import('../src/services/backupAndBillingService.ts');
const economy = await import('../src/services/economyService.ts');
const guideService = await import('../src/services/monetizationGuideService.ts');
const dateUtils = await import('../src/utils/dateUtils.ts');
const affectionUtils = await import('../src/utils/affectionUtils.ts');
const cloudService = await import('../src/services/cloudService.ts');
const localMediaDb = await import('../src/services/localMediaDbService.ts');
const aiService = await import('../src/services/aiService.ts');
const poolService = await import('../src/services/characterCachePoolService.ts');
const oboContent = await import('../src/services/oboOwlContent.ts');
const desktopPetService = await import('../src/services/desktopPetService.ts');
const i18n = await import('../src/i18n.ts');
const { UI_TRANSLATIONS } = await import('../src/i18nDictionary.ts');
const i18nPresets = await import('../src/i18nPresets.ts');
const i18nRuntime = await import('../src/i18nPhraseRuntime.ts');

test.beforeEach(() => {
  storageBacking.clear();
  mockWindow.DesktopPetNative = undefined;
  i18n.setCurrentLanguage('zh-TW');
});

// 1. Google Play Billing SKU catalog & summon ad policy
test('1. billing: summon threshold and SKU catalog contracts', () => {
  assert.equal(billing.REQUIRED_SUMMON_ADS, 2);
  assert.equal(billing.SUMMON_REWARDED_REQUIRED_COUNT, 2);
  assert.deepEqual(
    billing.IAP_PRODUCTS.map((p) => p.sku),
    [
      'mochi_vip_monthly',
      'char_obo_owl',
      'summon_ticket_1',
      'summon_ticket_5',
      'fish_pack_small',
      'fish_pack_large',
    ]
  );

  const oboProduct = billing.findIapProductBySku('char_obo_owl');
  assert.equal(oboProduct?.priceUsd, '$2.99 USD');
  assert.equal(oboProduct?.isNonConsumable, true);
  assert.equal(oboProduct?.unlockCharacterId, 'paid-obo-owl');
  assert.equal(billing.isNonConsumableProductSku('char_obo_owl'), true);
  assert.equal(billing.isNonConsumableProductSku('summon_ticket_1'), false);

  const vip = billing.findIapProductBySku('  mochi_vip_monthly  ');
  assert.equal(vip?.grantsVip, true);
  assert.equal(vip?.priceUsd, '$4.99 USD / mo');
  const ticket1 = billing.findIapProductBySku('summon_ticket_1');
  const ticket5 = billing.findIapProductBySku('summon_ticket_5');
  assert.match(ticket1?.subtitle ?? '', /免費玩家不含重新繪製/);
  assert.match(ticket5?.subtitle ?? '', /免費玩家不含重新繪製/);

  const zhStoreCopy = i18nPresets.getLocalizedStoreComplianceCopy('zh-TW');
  const enStoreCopy = i18nPresets.getLocalizedStoreComplianceCopy('en');
  assert.match(zhStoreCopy.skuSubtitle.summon_ticket_1, /不含重新繪製/);
  assert.match(zhStoreCopy.skuSubtitle.summon_ticket_5, /不含重新繪製/);
  assert.match(enStoreCopy.skuSubtitle.summon_ticket_1, /No reroll for free users/i);
  assert.match(enStoreCopy.skuSubtitle.summon_ticket_5, /No reroll for free users/i);

  assert.equal(billing.findIapProductBySku('fish_pack_150')?.sku, 'fish_pack_small');
  assert.equal(billing.findIapProductBySku('single_summon_ticket')?.sku, 'summon_ticket_1');
  assert.equal(billing.findIapProductBySku('fish_pack_large')?.rewardFish, 600);
  assert.equal(billing.findIapProductBySku('fish_pack_large')?.priceUsd, '$2.99 USD');
  assert.equal(billing.findIapProductBySku('unknown_sku'), undefined);

  assert.equal(billing.getSavedSummonRewardedProgress(), 0);
  billing.saveSummonRewardedProgress(1);
  assert.equal(billing.getSavedSummonRewardedProgress(), 1);
  billing.resetSummonRewardedProgress();
  assert.equal(billing.getSavedSummonRewardedProgress(), 0);
});

// 2. Billing native diagnostics & purchase result handling
test('2. billing: launchNativeGooglePlayBilling failure, offline, ITEM_UNAVAILABLE & purchase paths', async () => {
  const vipItem = billing.findIapProductBySku('mochi_vip_monthly')!;
  const ticketItem = billing.findIapProductBySku('summon_ticket_1')!;

  const noBridgeRes = await billing.launchNativeGooglePlayBilling(vipItem);
  assert.equal(noBridgeRes.status, 'product_unavailable');
  assert.equal(noBridgeRes.errorCodeName, 'NOT_ANDROID_NATIVE_BRIDGE');
  assert.equal(noBridgeRes.productType, 'subs');

  mockWindow.DesktopPetNative = {
    isNetworkConnected: () => false,
    purchaseProduct: () => true,
  };
  const offlineRes = await billing.launchNativeGooglePlayBilling(ticketItem);
  assert.equal(offlineRes.status, 'product_unavailable');
  assert.equal(offlineRes.errorCode, 12);
  assert.equal(offlineRes.errorCodeName, 'NETWORK_ERROR');

  const calls: Array<{ id: string; type: string }> = [];
  mockWindow.DesktopPetNative = {
    isNetworkConnected: () => true,
    getBillingDiagnosticsJson: () =>
      JSON.stringify({
        packageName: 'com.wilson.chibimate',
        isDebuggable: false,
        isFromPlayStore: false,
        installerPackage: 'sideload_or_adb',
      }),
    purchaseProduct: (productId: string, productType: string) => {
      calls.push({ id: productId, type: productType });
      queueMicrotask(() => {
        windowEventTarget.dispatchEvent(
          new CustomEvent('chibimate-billing-result', {
            detail: {
              productId,
              productType,
              status: 'product_unavailable',
              stage: 'query_product',
              errorCode: 0,
              errorCodeName: 'OK',
              unfetchedStatusCode: 3,
              unfetchedReason: 'PRODUCT_NOT_FOUND',
              message: 'Google Play 找不到商品',
            },
          })
        );
      });
      return true;
    },
  };

  const notFoundRes = await billing.launchNativeGooglePlayBilling({
    ...ticketItem,
    sku: 'single_summon_ticket',
  });
  assert.deepEqual(calls[0], { id: 'summon_ticket_1', type: 'inapp' });
  assert.equal(notFoundRes.unfetchedStatusCode, 3);
  assert.equal(notFoundRes.unfetchedReason, 'PRODUCT_NOT_FOUND');
  assert.equal(notFoundRes.env?.installerPackage, 'sideload_or_adb');

  mockWindow.DesktopPetNative = {
    isNetworkConnected: () => true,
    purchaseProduct: (productId: string, productType: string) => {
      queueMicrotask(() => {
        windowEventTarget.dispatchEvent(
          new CustomEvent('chibimate-billing-result', {
            detail: {
              productId,
              productType,
              status: 'purchased',
              purchaseToken: 'tok_vip_123',
            },
          })
        );
      });
      return true;
    },
  };
  const okRes = await billing.launchNativeGooglePlayBilling(vipItem);
  assert.equal(okRes.status, 'purchased');
  assert.equal(okRes.productType, 'subs');
  assert.equal(okRes.purchaseToken, 'tok_vip_123');
});

// 3. Billing diagnostics & restore purchases
test('3. billing: readNativeBillingEnvDiagnostics and queryNativeGooglePlayPurchases', async () => {
  mockWindow.DesktopPetNative = {
    getBillingDiagnosticsJson: () => '{bad-json',
  };
  assert.equal(billing.readNativeBillingEnvDiagnostics(), undefined);

  mockWindow.DesktopPetNative = {
    getBillingDiagnosticsJson: () =>
      JSON.stringify({ billingReady: true, versionCode: 43, versionName: '2.0.0' }),
    restorePurchases: () => {
      queueMicrotask(() => {
        windowEventTarget.dispatchEvent(
          new CustomEvent('chibimate-billing-restore', {
            detail: {
              hasActiveVipSub: true,
              restoredProducts: ['mochi_vip_monthly', 'fish_pack_small'],
              success: true,
            },
          })
        );
      });
      return true;
    },
  };
  assert.equal(billing.readNativeBillingEnvDiagnostics()?.versionCode, 43);

  const restoreRes = await billing.queryNativeGooglePlayPurchases();
  assert.equal(restoreRes.success, true);
  assert.equal(restoreRes.hasActiveVipSub, true);
  assert.deepEqual(restoreRes.restoredProducts, ['mochi_vip_monthly', 'fish_pack_small']);
});

// 4. Server Play Receipt verification client contracts (strict fail-closed)
test('4. billing: verifyPlayPurchaseWithServer is strictly fail-closed across verified, empty token, 403, 409, 429, 404, 5xx & network errors', async () => {
  const origFetch = globalThis.fetch;
  try {
    const emptyRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'mochi_vip_monthly',
      productType: 'subs',
      purchaseToken: '   ',
    });
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.status, 'rejected');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          ok: true,
          status: 'verified',
          orderId: 'GPA.123',
          expiresAt: '2027-01-15T00:00:00Z',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      )) as typeof fetch;
    const okRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'mochi_vip_monthly',
      productType: 'subs',
      purchaseToken: 'tok_ok',
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.status, 'verified');
    assert.equal(okRes.orderId, 'GPA.123');
    assert.equal(okRes.expiresAt, '2027-01-15T00:00:00Z');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ ok: false, status: 'already_claimed', message: 'Already claimed' }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;
    const replayRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'summon_ticket_1',
      productType: 'inapp',
      purchaseToken: 'tok_dup',
    });
    assert.equal(replayRes.ok, false);
    assert.equal(replayRes.status, 'already_claimed');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ ok: false, status: 'rejected', message: 'Invalid token' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;
    const rejRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'mochi_vip_monthly',
      productType: 'subs',
      purchaseToken: 'tok_bad',
    });
    assert.equal(rejRes.ok, false);
    assert.equal(rejRes.status, 'rejected');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ ok: false, status: 'rate_limited', message: 'Slow down' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;
    const rlRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'mochi_vip_monthly',
      productType: 'subs',
      purchaseToken: 'tok_rl',
    });
    assert.equal(rlRes.ok, false);
    assert.equal(rlRes.status, 'rate_limited');

    globalThis.fetch = (async () => new Response('Not Found', { status: 404 })) as typeof fetch;
    const notDeployedRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'fish_pack_small',
      productType: 'inapp',
      purchaseToken: 'tok_404',
    });
    assert.equal(notDeployedRes.ok, false);
    assert.equal(notDeployedRes.status, 'verify_unavailable');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: false, message: 'Internal error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const err500Res = await billing.verifyPlayPurchaseWithServer({
      productId: 'mochi_vip_monthly',
      productType: 'subs',
      purchaseToken: 'tok_500',
    });
    assert.equal(err500Res.ok, false);
    assert.equal(err500Res.status, 'verify_unavailable');

    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;
    const netErrRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'fish_pack_small',
      productType: 'inapp',
      purchaseToken: 'tok_net',
    });
    assert.equal(netErrRes.ok, false);
    assert.equal(netErrRes.status, 'verify_unavailable');
  } finally {
    globalThis.fetch = origFetch;
  }
});

// 5. dateUtils: version 5.0.1, timestamps, VIP expiry, anti-tamper clock, storage slimming, non-repeating picker
test('5. dateUtils: v5.0.1 metadata, VIP expiry, server time anti-tamper, non-repeating picker, and safe storage', () => {
  assert.equal(dateUtils.APP_VERSION, '5.0.1');

  const sampleDate = new Date(2026, 10, 14, 9, 5, 7);
  assert.equal(dateUtils.getLocalDateKey(sampleDate), '2026-11-14');
  assert.equal(dateUtils.getLocalMonthKey(sampleDate), '2026-11');
  assert.match(
    dateUtils.getLocalTimestampString(sampleDate),
    /^2026-11-14T09:05:07[+-]\d{2}:\d{2}$/
  );

  const futureMs = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const pastMs = Date.now() - 60 * 60 * 1000;
  assert.equal(dateUtils.isVipActiveNow(true, futureMs), true);
  assert.equal(dateUtils.isVipActiveNow(false, futureMs), false);
  assert.equal(dateUtils.isVipActiveNow(true, pastMs), false);
  assert.equal(dateUtils.isVipActiveNow(true, 'invalid-date'), false);
  assert.equal(dateUtils.formatVipExpiryDate(null), '未開通');
  assert.match(dateUtils.formatVipExpiryDate(new Date(2026, 11, 31).getTime()), /^2026\/12\/31$/);

  assert.equal(dateUtils.isSystemClockTampered(Date.now()), false);
  assert.equal(dateUtils.isSystemClockTampered(Date.now() + 60 * 60 * 1000), true);

  const trustedAnchorMs = Date.now() + 2 * 60 * 60 * 1000;
  const expectedUtcKey = new Date(trustedAnchorMs).toISOString().slice(0, 10);
  dateUtils.recordTrustedServerTimestamp(trustedAnchorMs);
  assert.equal(dateUtils.getTrustedUtcDateKey(), expectedUtcKey);
  assert.ok(dateUtils.getTrustedNowMs() >= trustedAnchorMs - 100);

  assert.equal(dateUtils.isLegacyNumericVipGrantTimestamp('1732924800000'), true);
  assert.equal(dateUtils.isLegacyNumericVipGrantTimestamp('2026-11'), false);
  assert.equal(dateUtils.hasRecordedVipGrantForMonth('2026-11', '2026-11'), true);
  assert.equal(dateUtils.hasRecordedVipGrantForMonth('2026-10', '2026-11'), false);

  const lines = ['line-a', 'line-b'];
  const first = dateUtils.pickNonRepeatingLine(lines, 'test-bucket');
  for (let i = 0; i < 6; i++) {
    const next = dateUtils.pickNonRepeatingLine(lines, 'test-bucket');
    assert.notEqual(next, i === 0 ? first : undefined);
  }
  assert.equal(dateUtils.pickNonRepeatingLine([], 'empty'), '');

  const okWrite = dateUtils.safeLocalStorageSetItem(
    'test_img_strip',
    JSON.stringify({ img: 'data:image/png;base64,AAAA' })
  );
  assert.equal(okWrite, true);
  assert.equal(storageBacking.get('test_img_strip'), JSON.stringify({ img: '' }));
});

// 6. affectionUtils: level boundaries, cooldowns, and daily surprise gift quota
test('6. affectionUtils: Lv.1..Lv.5 boundaries, constants, and daily surprise gift counter', () => {
  assert.equal(affectionUtils.AFFECTION_COOLDOWN_MS, 5000);
  assert.equal(affectionUtils.AFFECTION_EXP_PER_PET, 2);
  assert.equal(affectionUtils.SURPRISE_GIFT_PROBABILITY, 0.15);
  assert.equal(affectionUtils.MAX_DAILY_SURPRISE_GIFTS, 6);
  assert.equal(affectionUtils.LEVEL_UP_BONUS_FISH, 10);

  assert.equal(affectionUtils.getAffectionInfo(0).level, 1);
  assert.equal(affectionUtils.getAffectionInfo(19).level, 1);
  assert.equal(affectionUtils.getAffectionInfo(20).level, 2);
  assert.equal(affectionUtils.getAffectionInfo(59).level, 2);
  assert.equal(affectionUtils.getAffectionInfo(60).level, 3);
  assert.equal(affectionUtils.getAffectionInfo(120).level, 4);
  assert.equal(affectionUtils.getAffectionInfo(200).level, 5);
  assert.equal(affectionUtils.getAffectionInfo(999).level, 5);

  assert.equal(affectionUtils.getDailySurpriseGiftCount(), 0);
  assert.equal(affectionUtils.incrementDailySurpriseGiftCount(), 1);
  assert.equal(affectionUtils.incrementDailySurpriseGiftCount(), 2);
  assert.equal(affectionUtils.getDailySurpriseGiftCount(), 2);
});

// 7. cloudService: JSON sanitization, PostgREST payload cleanup, admin & VIP checks, deleted tombstones
test('7. cloudService: surrogate pairs, PostgREST cleanup, admin VIP check, and deleted tombstones', () => {
  const broken = `Hello\u0000🍡\uD800World\uDFFF!`;
  const cleanedStr = cloudService.sanitizeStringForJson(broken);
  assert.equal(cleanedStr.includes('\u0000'), false);
  assert.equal(cleanedStr.includes('🍡'), true);
  assert.equal(
    cleanedStr.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '').match(/[\uD800-\uDFFF]/),
    null
  );
  assert.equal(cloudService.sliceByCodePoints('🍡✨Chibi', 3), '🍡✨C');

  const cleaned = cloudService.sanitizePayloadForPostgrest({
    name: 'Test\uD800',
    badNum: Number.NaN,
    skipMe: undefined,
    tags: ['a', 'b\uDFFF'],
  });
  assert.equal(cleaned.name.startsWith('Test'), true);
  assert.equal(cleaned.badNum, 0);
  assert.equal('skipMe' in cleaned, false);

  assert.equal(cloudService.isAdminEmail('  Admin@Example.com '), true);
  assert.equal(cloudService.isAdminEmail('player@example.com'), false);
  assert.equal(cloudService.isAdminEmail(null), false);

  assert.equal(cloudService.isAdminVipTimestamp(4102444800000), true);
  assert.equal(cloudService.isAdminVipTimestamp('2099-12-31T00:00:00Z'), true);
  assert.equal(cloudService.isAdminVipTimestamp(Date.now() + 86400000), false);

  assert.equal(cloudService.isOfficialStarterCharacterId('oc-mio'), true);
  assert.equal(cloudService.isOfficialStarterCharacterId('oc-custom-123'), false);

  // Tombstones should deduplicate, trim, and ignore official starter IDs
  const saved = cloudService.saveDeletedCharacterIds('user-1', [
    'oc-mio',
    '  custom-a  ',
    'custom-a',
    'custom-b',
  ]);
  assert.deepEqual(saved, ['custom-a', 'custom-b']);
  assert.deepEqual(cloudService.loadDeletedCharacterIds('user-1'), ['custom-a', 'custom-b']);
  cloudService.clearDeletedCharacterIds('user-1');
  assert.deepEqual(cloudService.loadDeletedCharacterIds('user-1'), []);
});

// 8. localMediaDbService: regression check verifying dizzy/normal non-Base64 sprites are preserved while Base64 is stripped
test('8. localMediaDbService: preserves asset URL sprites (including dizzy & normal) and strips data: Base64 blobs', () => {
  const charSample = {
    id: 'oc-mio',
    name: '水月澪 (Mio)',
    personality: 'gentle' as const,
    customPersonality: '',
    avatarDataUrl: 'data:image/png;base64,AAA',
    originalImage: '/assets/mio/idle.png',
    originalThumbUrl: '/assets/mio/avatar.jpg',
    hairColor: '#8ecae6',
    outfitColor: '#7aa2bd',
    eyeColor: '#c96a6a',
    spriteSheet: {
      idle: '/assets/mio/idle.png',
      happy: '/assets/mio/happy.png',
      angry: '/assets/mio/angry.png',
      panic: '/assets/mio/panic.png',
      dizzy: '/assets/mio/dizzy.png',
      normal: 'data:image/png;base64,BBB',
    },
    undoStack: [
      {
        avatarDataUrl: 'data:image/png;base64,CCC',
        spriteSheet: null,
      },
    ],
  };

  const slimChar = localMediaDb.stripBase64FromCharacterForLocalStorage(charSample);
  assert.equal(slimChar.avatarDataUrl, null);
  assert.equal(slimChar.originalImage, '/assets/mio/idle.png');
  assert.equal(slimChar.spriteSheet?.idle, '/assets/mio/idle.png');
  assert.equal(slimChar.spriteSheet?.dizzy, '/assets/mio/dizzy.png');
  assert.equal(slimChar.spriteSheet?.normal, undefined);
  assert.deepEqual(slimChar.undoStack, []);

  const slimPresetWp = localMediaDb.stripBase64FromWallpaperForLocalStorage({
    id: 'wp-1',
    name: 'Test',
    type: 'custom',
    dataUrl: 'data:image/jpeg;base64,ZZZ',
  });
  assert.equal(slimPresetWp.dataUrl, undefined);
});

// 9. aiService: chroma key collision avoidance & bubble truncation
test('9. aiService: selectDynamicChromaKeyColor & truncateBubbleReply code-point safe clamping', () => {
  assert.equal(aiService.selectDynamicChromaKeyColor('金髮紅瞳校服').hex, '#00FF00');
  assert.equal(aiService.selectDynamicChromaKeyColor('薄荷綠雙馬尾').hex, '#FF00FF');
  assert.equal(aiService.selectDynamicChromaKeyColor('翠綠長髮搭配粉紅蝴蝶結').hex, '#0000FF');

  assert.equal(aiService.truncateBubbleReply('  你好呀  ', 80), '你好呀');
  const longText = '🍡'.repeat(25);
  const clamped = aiService.truncateBubbleReply(longText, 10);
  assert.equal(clamped, `${'🍡'.repeat(10)}...`);
});

// 10. characterCachePoolService: official OCs, cache key normalization, userTitle replacement
test('10. characterCachePoolService: starter OCs, cache normalization, and userTitle adaptation', () => {
  assert.deepEqual(
    poolService.OFFICIAL_ORIGINAL_CHARACTERS.map((c) => c.id),
    ['oc-mio', 'oc-momo', 'oc-luna']
  );
  assert.equal(
    poolService.normalizeCharacterCacheKey('  Frieren (Sousou no Frieren)  '),
    poolService.normalizeCharacterCacheKey('frieren(sousounofrieren)')
  );

  const adapted = poolService.adaptVoicePackToUserTitle(
    {
      idle: ['夥伴，今天也一起加油吧！'],
      drag: ['哇啊夥伴快放手！'],
      drop: ['夥伴壞壞！'],
      poke: ['夥伴別戳啦！'],
      pet: ['喜歡夥伴摸摸～'],
    },
    '指揮官',
    '夥伴'
  );
  assert.equal(adapted.idle[0], '指揮官，今天也一起加油吧！');
  assert.equal(adapted.pet[0], '喜歡指揮官摸摸～');
});

// 11. desktopPetService: out-of-range fallback & valid range persistence
test('11. desktopPetService: range validation fallback and valid settings persistence', () => {
  const defaults = desktopPetService.loadDesktopPetSettings();
  assert.equal(defaults.wallpaperTheme, 'starry');
  assert.equal(defaults.wallpaperScale, 1.0);
  assert.equal(defaults.overlayScale, 0.9);
  assert.equal(defaults.overlayEnabled, false);

  desktopPetService.saveDesktopPetSettings({
    wallpaperTheme: 'campfire',
    wallpaperScale: 99,
    overlayScale: 0.1,
    overlayEnabled: true,
  });

  const clamped = desktopPetService.loadDesktopPetSettings();
  assert.equal(clamped.wallpaperTheme, 'campfire');
  assert.equal(clamped.wallpaperScale, 1.0);
  assert.equal(clamped.overlayScale, 0.9);
  assert.equal(clamped.overlayEnabled, true);

  desktopPetService.saveDesktopPetSettings({
    wallpaperTheme: 'campfire',
    wallpaperScale: 1.8,
    overlayScale: 1.4,
    overlayEnabled: true,
  });
  const valid = desktopPetService.loadDesktopPetSettings();
  assert.equal(valid.wallpaperScale, 1.8);
  assert.equal(valid.overlayScale, 1.4);
  assert.equal(desktopPetService.isAndroidNativeBridgeAvailable(), false);
});

// 12. i18n reactivity bugfix regression: snapshot increments after async locale load
test('12. i18n: useSyncExternalStore snapshot advances when lazy locale chunk finishes loading', async () => {
  const notifications: string[] = [];
  const unsubscribe = i18n.subscribeLanguage(() => {
    notifications.push(i18n.getI18nSnapshot());
  });
  try {
    const initialSnap = i18n.getI18nSnapshot();
    assert.match(initialSnap, /^zh-TW:/);

    i18n.setCurrentLanguage('es');
    const syncSnap = i18n.getI18nSnapshot();
    assert.match(syncSnap, /^es:/);
    assert.notEqual(syncSnap, initialSnap);

    // Wait for dynamic phrase chunk to finish loading via loadLocaleAndRefresh
    for (let i = 0; i < 40 && !i18nRuntime.isPhraseLocaleLoaded('es'); i++) {
      await new Promise((r) => setTimeout(r, 15));
    }
    await new Promise((r) => setTimeout(r, 15));

    const postLoadSnap = i18n.getI18nSnapshot();
    assert.equal(i18nRuntime.isPhraseLocaleLoaded('es'), true);
    assert.notEqual(postLoadSnap, syncSnap);
    assert.ok(notifications.includes(postLoadSnap));
    assert.notEqual(i18n.tr('↙ 回主畫面', 'es'), '↙ 回主畫面');
  } finally {
    unsubscribe();
  }
});

// 13. All 12 languages dictionary, preset factories & lazy phrase chunks completeness
test('13. i18n: all 12 supported languages have complete UI dictionaries, preset copy, and loadable phrase chunks', async () => {
  const langs = i18n.SUPPORTED_LANGUAGES.map((l) => l.code);
  assert.equal(langs.length, 12);

  const baseKeys = Object.keys(UI_TRANSLATIONS['zh-TW']);
  assert.ok(baseKeys.length > 50);

  for (const code of langs) {
    const dict = UI_TRANSLATIONS[code];
    assert.ok(dict, `Missing UI_TRANSLATIONS for ${code}`);
    for (const k of baseKeys) {
      assert.equal(typeof dict[k], 'string', `Missing UI key ${k} for ${code}`);
      assert.ok(dict[k].length > 0, `Empty UI key ${k} for ${code}`);
    }

    assert.ok(i18nPresets.getLocalizedBannerBoostCopy(code).shopCardTitle.length > 0);
    assert.ok(i18nPresets.getLocalizedWallpaperFocusCopy(code, 'Partner').focusLabel.length > 0);
    assert.ok(i18nPresets.getLocalizedStoreComplianceCopy(code).redeemBtn.length > 0);
    assert.ok(i18nPresets.getLocalizedAdminRedeemCopy(code).createBtn.length > 0);
    assert.ok(i18nPresets.getLocalizedExperiencePolishCopy(code, 'Partner', 'Mio').mediaTitleRain.length > 0);
    assert.ok(i18nPresets.getLocalizedSecurityGuardCopy(code).offlineRewardNotice.length > 0);

    const loaded = await i18nRuntime.ensurePhraseLocaleLoaded(code);
    assert.equal(loaded, true, `Phrase locale failed to load: ${code}`);
    assert.equal(i18nRuntime.isPhraseLocaleLoaded(code), true);
  }
});

// 14. Physical asset & version audit across filesystem
test('14. release audit: public starter assets exist and version 5.0.1 / versionCode 52 match across manifests', () => {
  const rootDir = process.cwd();
  const requiredAssets = [
    'public/app-icon.png',
    'public/assets/luna/idle.png',
    'public/assets/luna/happy.png',
    'public/assets/luna/angry.png',
    'public/assets/luna/panic.png',
    'public/assets/mio/avatar.jpg',
    'public/assets/mio/idle.png',
    'public/assets/mio/happy.png',
    'public/assets/mio/angry.png',
    'public/assets/mio/panic.png',
    'public/assets/mio/dizzy.png',
    'public/assets/momo/avatar.jpg',
    'public/assets/momo/idle.png',
    'public/assets/momo/happy.png',
    'public/assets/momo/angry.png',
    'public/assets/momo/panic.png',
    'public/assets/momo/dizzy.png',
    'public/assets/obo/avatar.jpg',
    'public/assets/obo/idle.png',
    'public/assets/obo/happy.png',
    'public/assets/obo/angry.png',
    'public/assets/obo/panic.png',
    'public/assets/obo/dizzy.png',
    'public/assets/obo/smug.png',
    'public/assets/obo/confused.png',
    'public/assets/obo/sad.png',
    'public/assets/obo/shy.png',
    'public/assets/obo/sleepy.png',
    'public/assets/obo/peace.png',
    'public/assets/obo/music.png',
    'public/assets/obo/speechless.png',
    'public/assets/obo/dismissive.png',
    'public/assets/obo/grumpy.png',
    'public/assets/obo/sigh.png',
    'public/assets/obo/sweat.png',
  ];

  for (const rel of requiredAssets) {
    const abs = path.join(rootDir, rel);
    assert.equal(fs.existsSync(abs), true, `Missing asset: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1000, `Suspiciously tiny asset: ${rel}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(rootDir, 'android/app/build.gradle'), 'utf8');
  assert.equal(pkg.version, '5.0.1');
  assert.equal(dateUtils.APP_VERSION, '5.0.1');
  assert.match(gradle, /versionCode\s+52\b/);
  assert.match(gradle, /versionName\s+"5\.0\.1"/);
});

// 15. cloudService: non-destructive character merge prevents pre-hydration overwrites while respecting deletions
test('15. cloudService: mergeCloudCharactersNonDestructive preserves remote characters unless explicitly deleted', () => {
  const starterMio = {
    id: 'oc-mio',
    name: '水月澪',
    personality: 'gentle' as const,
    customPersonality: '',
    avatarDataUrl: '/assets/mio/avatar.jpg',
    hairColor: '#8ecae6',
    outfitColor: '#7aa2bd',
    eyeColor: '#c96a6a',
    affectionExp: 4,
    spriteSheet: {
      idle: '/assets/mio/idle.png',
      happy: '/assets/mio/happy.png',
      angry: '/assets/mio/angry.png',
      panic: '/assets/mio/panic.png',
    },
  };
  const starterMomo = {
    ...starterMio,
    id: 'oc-momo',
    name: '櫻羽桃桃',
    affectionExp: 0,
  };
  const starterLuna = {
    ...starterMio,
    id: 'oc-luna',
    name: '星野露娜',
    affectionExp: 0,
  };
  const remoteCustom1 = {
    ...starterMio,
    id: 'chibi-1',
    name: '銀狼',
    affectionExp: 40,
    avatarDataUrl: 'https://example.com/sw_idle.webp',
    spriteSheet: {
      idle: 'https://example.com/sw_idle.webp',
      happy: 'https://example.com/sw_happy.webp',
      angry: 'https://example.com/sw_angry.webp',
      panic: 'https://example.com/sw_panic.webp',
    },
  };
  const remoteCustom2 = {
    ...starterMio,
    id: 'chibi-2',
    name: '芙莉蓮',
    affectionExp: 18,
  };

  // Case A: Stale 3-starter local list merged with 5-char remote list preserves remote custom chars & max EXP
  const mergedNoDelete = cloudService.mergeCloudCharactersNonDestructive(
    [{ ...starterMio, affectionExp: 12 }, starterMomo, starterLuna],
    [{ ...starterMio, affectionExp: 6 }, starterMomo, starterLuna, remoteCustom1, remoteCustom2],
    []
  );
  assert.deepEqual(
    mergedNoDelete.map((c) => c.id),
    ['oc-mio', 'oc-momo', 'oc-luna', 'chibi-1', 'chibi-2']
  );
  assert.equal(mergedNoDelete.find((c) => c.id === 'oc-mio')?.affectionExp, 12);

  // Case B: Explicit deletion removes chibi-1 while preserving chibi-2 & protected oc-mio starter
  const mergedWithDelete = cloudService.mergeCloudCharactersNonDestructive(
    [starterMio, starterMomo, starterLuna],
    [starterMio, starterMomo, starterLuna, remoteCustom1, remoteCustom2],
    ['chibi-1', 'oc-mio']
  );
  assert.deepEqual(
    mergedWithDelete.map((c) => c.id),
    ['oc-mio', 'oc-momo', 'oc-luna', 'chibi-2']
  );

  // Case C: Local character with empty spriteSheet/avatarDataUrl falls back to remote assets & takes max remote EXP
  const localSparseCustom1 = {
    ...remoteCustom1,
    affectionExp: 10,
    avatarDataUrl: '',
    spriteSheet: { idle: '', happy: '', angry: '', panic: '' },
  };
  const mergedFallback = cloudService.mergeCloudCharactersNonDestructive(
    [localSparseCustom1],
    [remoteCustom1],
    []
  );
  assert.equal(mergedFallback[0].affectionExp, 40);
  assert.equal(mergedFallback[0].avatarDataUrl, 'https://example.com/sw_idle.webp');
  assert.equal(mergedFallback[0].spriteSheet?.idle, 'https://example.com/sw_idle.webp');
});

// 16. billing: authoritative server expiresAt & pending play receipt queue
test('16. billing: resolveAuthoritativeVipExpiryMs and pending play receipt queue', () => {
  const fixedNow = Date.UTC(2026, 10, 30, 12, 0, 0);
  const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;

  // Authoritative ISO server expiry overrides local +31d estimate
  const serverIso = '2026-12-10T12:00:00Z';
  assert.equal(
    billing.resolveAuthoritativeVipExpiryMs({
      currentVipExpiresAt: null,
      serverExpiresAt: serverIso,
      nowMs: fixedNow,
    }),
    Date.parse(serverIso)
  );

  // Authoritative epoch ms respects Math.max(currentExp, serverExp)
  const higherCurrentExp = Date.UTC(2027, 1, 1, 0, 0, 0);
  assert.equal(
    billing.resolveAuthoritativeVipExpiryMs({
      currentVipExpiresAt: higherCurrentExp,
      serverExpiresAt: String(Date.parse(serverIso)),
      nowMs: fixedNow,
    }),
    higherCurrentExp
  );

  // Falls back to max(current, now) + 31d when serverExpiresAt is missing or invalid
  assert.equal(
    billing.resolveAuthoritativeVipExpiryMs({
      currentVipExpiresAt: null,
      serverExpiresAt: undefined,
      nowMs: fixedNow,
    }),
    fixedNow + thirtyOneDaysMs
  );
  assert.equal(
    billing.resolveAuthoritativeVipExpiryMs({
      currentVipExpiresAt: higherCurrentExp,
      serverExpiresAt: 'not-a-date',
      nowMs: fixedNow,
    }),
    higherCurrentExp + thirtyOneDaysMs
  );

  // Pending receipt queue: enqueue, deduplicate by purchaseToken, load, remove
  assert.deepEqual(billing.loadPendingPlayReceipts(), []);
  billing.enqueuePendingPlayReceipt({
    productId: 'mochi_vip_monthly',
    productType: 'subs',
    purchaseToken: 'tok_pending_1',
  });
  billing.enqueuePendingPlayReceipt({
    productId: 'fish_pack_small',
    productType: 'inapp',
    purchaseToken: 'tok_pending_2',
  });
  billing.enqueuePendingPlayReceipt({
    productId: 'mochi_vip_monthly',
    productType: 'subs',
    purchaseToken: 'tok_pending_1',
  });

  const queued = billing.loadPendingPlayReceipts();
  assert.equal(queued.length, 2);
  assert.deepEqual(
    queued.map((r) => r.purchaseToken),
    ['tok_pending_2', 'tok_pending_1']
  );

  billing.removePendingPlayReceipt('tok_pending_1');
  assert.deepEqual(
    billing.loadPendingPlayReceipts().map((r) => r.purchaseToken),
    ['tok_pending_2']
  );
  billing.removePendingPlayReceipt('tok_pending_2');
  assert.deepEqual(billing.loadPendingPlayReceipts(), []);
});

// 17. economy & cost-guard: energy crafting, chat limits, exact UI copy, recovery broadcast dedup & initial defaults
test('17. economy: energy crafting, chat refill limits, exact copy, broadcast dedup, and initial quota defaults', () => {
  assert.equal(economy.ENERGY_ORBS_PER_TICKET, 6);
  assert.equal(economy.MAX_DAILY_ENERGY_ADS, 2);
  assert.equal(economy.MAX_DAILY_CHAT_REFILL_ADS, 2);
  assert.equal(economy.CHAT_REFILL_FISH_PER_AD, 10);
  assert.equal(economy.AD_REWARD_COOLDOWN_SECONDS, 30);
  assert.equal(economy.FREE_DAILY_CHAT_BASE_LIMIT, 20);
  assert.equal(economy.VIP_DAILY_CHAT_LIMIT, 40);
  assert.equal(aiService.FREE_CHAT_MEMORY_LIMIT, 6);
  assert.equal(aiService.VIP_CHAT_MEMORY_LIMIT, 10);

  // Exact required UI copies from final commercialization spec
  assert.equal(
    economy.ENERGY_CRAFT_UI_COPY,
    '🙏 很抱歉 AI 生圖 API 費用真的太貴了，只能請你多看點廣告幫幫忙！每天最多看 2 次廣告集能量，集滿 6 顆（3 天）免費換 1 張召喚券；不想等？$0.99 單抽 / $4.99 月卡立領 2 券（滿簽最高 5 券）'
  );
  assert.equal(
    economy.CHAT_REFILL_AD_UI_COPY,
    '今天聊滿啦，看 5 秒短廣告補給 10 條小魚乾繼續聊，或升級月卡每天 40 則'
  );
  assert.equal(
    economy.HUMOROUS_IMAGE_PAUSED_IOU_COPY,
    '🚨 開發者暫時破產啦！請稍等我一下，我先去刷卡儲值 😭 你的生成額度與召喚券已安全鎖定保留，不會消失，等我刷完卡馬上開工！'
  );
  assert.equal(
    economy.DEFAULT_RECOVERY_BROADCAST_COPY,
    '💳 刷卡成功！開發者原地復活，API 額度已補滿，快回來召喚你的 Q 版桌寵吧！'
  );

  // One-time recovery broadcast deduplication per broadcastId
  assert.equal(economy.shouldShowRecoveryBroadcast(null), false);
  assert.equal(economy.shouldShowRecoveryBroadcast(''), false);
  assert.equal(economy.shouldShowRecoveryBroadcast('resumed-2026-12-15-a'), true);
  economy.markRecoveryBroadcastSeen('resumed-2026-12-15-a');
  assert.equal(economy.shouldShowRecoveryBroadcast('resumed-2026-12-15-a'), false);
  assert.equal(economy.shouldShowRecoveryBroadcast('resumed-2026-12-16-b'), true);

  // Clean initial backup payload starts at 0 summon tickets and 20 fish
  const cleanInitial = cloudService.createCleanInitialBackupPayload();
  assert.equal(cleanInitial.summonTickets, 0);
  assert.equal(cleanInitial.fishCount, 20);
  assert.equal(cleanInitial.isVip, false);
});

// 18. aiService & billing: GeminiProxyError structured codes and native restore purchaseToken forwarding
test('18. security: GeminiProxyError codes and native restore purchases include purchaseToken', async () => {
  const errPaused = new aiService.GeminiProxyError({
    code: 'IMAGE_GEN_PAUSED',
    message: economy.HUMOROUS_IMAGE_PAUSED_IOU_COPY,
    status: 503,
  });
  assert.equal(errPaused instanceof Error, true);
  assert.equal(errPaused.code, 'IMAGE_GEN_PAUSED');
  assert.equal(errPaused.status, 503);

  const err429 = new aiService.GeminiProxyError({
    code: 'TRANSIENT_429',
    message: '系統忙碌中，請 10 秒後再試',
    status: 429,
  });
  assert.equal(err429.code, 'TRANSIENT_429');

  // Native restorePurchases must forward restoredPurchases containing purchaseToken for server verification
  let finishedCall: { type: string; token: string } | null = null;
  mockWindow.DesktopPetNative = {
    restorePurchases: () => {
      setTimeout(() => {
        windowEventTarget.dispatchEvent(
          new CustomEvent('chibimate-billing-restore', {
            detail: {
              success: true,
              hasActiveVipSub: true,
              restoredProducts: ['mochi_vip_monthly', 'summon_ticket_1'],
              restoredPurchases: [
                {
                  productId: 'mochi_vip_monthly',
                  productType: 'subs',
                  purchaseToken: 'tok_vip_live_123',
                },
                {
                  productId: 'summon_ticket_1',
                  productType: 'inapp',
                  purchaseToken: 'tok_ticket_live_456',
                },
              ],
            },
          })
        );
      }, 5);
      return true;
    },
    finishVerifiedPurchase: (type: string, token: string) => {
      finishedCall = { type, token };
      return true;
    },
  };

  const restoreRes = await billing.queryNativeGooglePlayPurchases();
  assert.equal(restoreRes.success, true);
  assert.equal(restoreRes.restoredPurchases?.length, 2);
  assert.equal(restoreRes.restoredPurchases?.[0]?.purchaseToken, 'tok_vip_live_123');
  assert.equal(restoreRes.restoredPurchases?.[1]?.purchaseToken, 'tok_ticket_live_456');

  billing.finishVerifiedNativePurchase('inapp', 'tok_ticket_live_456');
  assert.deepEqual(finishedCall, { type: 'inapp', token: 'tok_ticket_live_456' });
});

// 19. paid character Obo Owl: $2.99 non-consumable billing ack, 17 Live2D expressions, organic everyday triggers & OvOy easter eggs
test('19. paid character Obo Owl: non-consumable ack, 17 Live2D expressions, organic triggers, OvOy easter eggs, extended AI emotions & storage preservation', () => {
  oboContent.resetOboEasterEggCooldownsForTest();
  const oboChar = oboContent.buildLocalizedOboOwlCharacter('zh-TW');
  assert.equal(oboChar.id, 'paid-obo-owl');
  assert.equal(oboChar.isPaidCharacter, true);
  assert.equal(oboChar.unlockSku, 'char_obo_owl');
  assert.equal(oboChar.hasLive2DRig, true);
  assert.equal(oboContent.OBO_EXPRESSIONS_CATALOG.length, 17);
  assert.equal(poolService.isProtectedCharacterId('paid-obo-owl'), true);
  assert.equal(poolService.isOfficialOriginalCharacterId('paid-obo-owl'), false);

  // Verify non-consumable char_obo_owl sends inapp_ack instead of consumable inapp
  let lastFinish: { type: string; token: string } | null = null;
  mockWindow.DesktopPetNative = {
    finishVerifiedPurchase: (type: string, token: string) => {
      lastFinish = { type, token };
      return true;
    },
  };
  billing.finishVerifiedNativePurchase('inapp', 'tok_obo_299', 'char_obo_owl');
  assert.deepEqual(lastFinish, { type: 'inapp_ack', token: 'tok_obo_299' });
  billing.finishVerifiedNativePurchase('inapp', 'tok_fish_099', 'fish_pack_small');
  assert.deepEqual(lastFinish, { type: 'inapp', token: 'tok_fish_099' });

  // Verify organic everyday scenario triggers & OvOy easter eggs
  const tapRes = oboContent.pickOboTapReaction({
    userTitle: '老友',
    fishCount: 2,
    ambientMode: 'campfire',
    wallpaperSceneKey: 'sakura_sky',
  });
  assert.ok(tapRes.text.length > 0);
  assert.ok(tapRes.expression.length > 0);
  assert.equal(oboContent.pickOboPokeWarnReaction('grumpy').expression, 'GRUMPY');
  assert.equal(oboContent.pickOboPokeWarnReaction('speechless').expression, 'SPEECHLESS');
  const regret = oboContent.pickOboHeadphoneRegretFollowup();
  assert.equal(regret.expression, 'SWEAT');
  assert.equal(regret.easterEggId, 'headphone_regret');
  assert.equal(oboContent.pickOboAfkScenario(2).expression, 'SAD');
  assert.equal(oboContent.pickOboPetReaction(3).expression !== 'ANGRY', true);
  assert.ok(oboContent.pickOboTeleportReaction().text.length > 0);
  assert.ok(oboContent.pickOboShakeReaction(false).text.length > 0);
  assert.ok(oboContent.getOboAffectionLevelUpLine(5, '靈魂伴侶', '老友').includes('已讀必回'));

  // Wallpaper, scale, pomodoro, autonomous mood, and return-from-away natural hooks
  const wpSakura = oboContent.pickOboWallpaperReaction({
    id: 'preset-sakura-sky',
    name: '粉櫻午後茶屋',
    type: 'preset',
    sceneKey: 'sakura_sky',
  });
  assert.ok(wpSakura.expression === 'SWEAT' || wpSakura.expression === 'MUSIC');
  assert.equal(oboContent.pickOboScaleReaction(2.5)?.expression, 'SMUG');
  assert.equal(oboContent.pickOboScaleReaction(0.6)?.expression, 'SPEECHLESS');
  assert.equal(oboContent.pickOboScaleReaction(1.2), null);
  assert.equal(oboContent.pickOboPomodoroReaction('start').expression, 'SIGH');
  assert.equal(oboContent.pickOboPomodoroReaction('pause').expression, 'SPEECHLESS');
  const abandonRes = oboContent.pickOboPomodoroReaction('abandon');
  assert.equal(abandonRes.expression, 'GRUMPY');
  assert.ok(abandonRes.text.includes('OvOy'));
  assert.equal(oboContent.pickOboPomodoroReaction('ambient_campfire').expression, 'SWEAT');

  const returnLong = oboContent.pickOboReturnFromAwayReaction(
    14 * 60 * 60 * 1000,
    new Date('2026-12-16T14:00:00')
  );
  assert.ok(returnLong !== null && returnLong.easterEggId === 'ovoy_bankrupt');
  const autoMood = oboContent.pickOboAutonomousMoodReaction({
    wallpaperSceneKey: 'neon_lofi',
    fishCount: 3,
  });
  assert.ok(autoMood.expression.length > 0);

  // Verify AI chat extended 17-expression tag parsing
  assert.equal(
    aiService.parseEmotionReply('{"reply":"……你認真的嗎","emotion":"speechless"}').emotion,
    'speechless'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"算了懶得理你","emotion":"dismissive"}').emotion,
    'dismissive'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"喂別一直煩我","emotion":"grumpy"}').emotion,
    'grumpy'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"唉前東家倒了","emotion":"sigh"}').emotion,
    'sigh'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"那是誤會啦","emotion":"sweat"}').emotion,
    'sweat'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"北七逆！","emotion":"smug"}').emotion,
    'smug'
  );
  assert.equal(
    aiService.parseEmotionReply('{"reply":"剛播完費玉清切千本櫻","emotion":"music"}').emotion,
    'music'
  );

  // Verify localMediaDb preserves all 17 extended Obo asset URLs
  const slimObo = localMediaDb.stripBase64FromCharacterForLocalStorage(oboChar);
  assert.equal(slimObo.spriteSheet?.smug, '/assets/obo/smug.png');
  assert.equal(slimObo.spriteSheet?.speechless, '/assets/obo/speechless.png');
  assert.equal(slimObo.spriteSheet?.dismissive, '/assets/obo/dismissive.png');
  assert.equal(slimObo.spriteSheet?.grumpy, '/assets/obo/grumpy.png');
  assert.equal(slimObo.spriteSheet?.sigh, '/assets/obo/sigh.png');
  assert.equal(slimObo.spriteSheet?.sweat, '/assets/obo/sweat.png');

  // Verify admin redeem code normalization supports unlocking Obo Owl (paid-obo-owl)
  const oboRedeemRow = cloudService.normalizeRedeemCodeRow({
    code: 'OBOVIP88',
    reward_type: 'char_obo_owl',
    vip_days: 0,
    bonus_tickets: 0,
    bonus_fish: 0,
    unlock_character_id: 'paid-obo-owl',
    max_uses: 5,
    used_count: 1,
    note: '[META:vip=0,tickets=0,fish=0,max=5,exp=,char=paid-obo-owl] 親友測試歐波鷹',
  });
  assert.equal(oboRedeemRow.reward_type, 'char_obo_owl');
  assert.equal(oboRedeemRow.unlock_character_id, 'paid-obo-owl');
  assert.equal(oboRedeemRow.vip_days, 0);
  assert.equal(oboRedeemRow.bonus_fish, 0);
  assert.equal(oboRedeemRow.note, '親友測試歐波鷹');

  // Verify Super VVVVVIP redeem code normalization, pass check & cloud character converter
  const vvvvvipRow = cloudService.normalizeRedeemCodeRow({
    code: 'VVVVVIP9',
    reward_type: 'super_vvvvvip',
    vip_days: 3650,
    bonus_tickets: 10,
    bonus_fish: 500,
    unlock_character_id: cloudService.SUPER_VVVVVIP_UNLOCK_FLAG,
    max_uses: 3,
    used_count: 0,
    note: '[META:vip=3650,tickets=10,fish=500,max=3,exp=,char=__super_vvvvvip__] 超級親友全角色通票',
  });
  assert.equal(vvvvvipRow.reward_type, 'super_vvvvvip');
  assert.equal(vvvvvipRow.unlock_character_id, '__super_vvvvvip__');
  assert.equal(vvvvvipRow.vip_days, 3650);
  assert.equal(vvvvvipRow.bonus_fish, 500);
  assert.equal(cloudService.hasSuperVvvvvipPass(['__super_vvvvvip__'], false), true);
  assert.equal(cloudService.hasSuperVvvvvipPass(['paid-obo-owl'], false), false);
  assert.equal(cloudService.hasSuperVvvvvipPass([], true), true);

  const cloudProfile = cloudService.buildCharacterProfileFromCloudVariant({
    character_key: '五條悟',
    display_name: '五條悟',
    personality: '最強毒舌自信老師',
    dialogues: {
      idle: ['放心吧，我可是最強的。'],
      drag: ['別隨便拎老師啊'],
      drop: ['無下限忘了開'],
      poke: ['戳什麼戳'],
      pet: ['頭髮會亂啦'],
    },
    variants: [
      {
        id: 'var-gojo-01',
        sprites: {
          idle: 'https://example.com/gojo_idle.png',
          happy: 'https://example.com/gojo_happy.png',
          angry: 'https://example.com/gojo_angry.png',
          panic: 'https://example.com/gojo_panic.png',
        },
        qualityScore: 96,
        createdAt: 1700000000000,
      },
    ],
  });
  assert.ok(cloudProfile !== null);
  assert.equal(cloudProfile?.name, '五條悟');
  assert.equal(cloudProfile?.spriteSheet?.idle, 'https://example.com/gojo_idle.png');
  assert.equal(cloudProfile?.voicePack?.idle[0], '放心吧，我可是最強的。');

  // Verify Obo Owl desktop intruder sales pack event cooldown & script integrity
  assert.equal(
    oboContent.shouldTriggerOboIntruderEvent({
      hasUnlockedObo: false,
      isAdmin: false,
      lastTriggeredAtMs: 0,
      nowMs: 1_700_000_000_000,
    }),
    true
  );
  assert.equal(
    oboContent.shouldTriggerOboIntruderEvent({
      hasUnlockedObo: true,
      isAdmin: false,
      lastTriggeredAtMs: 0,
      nowMs: 1_700_000_000_000,
    }),
    false
  );
  assert.equal(
    oboContent.shouldTriggerOboIntruderEvent({
      hasUnlockedObo: false,
      isAdmin: false,
      lastTriggeredAtMs: 1_700_000_000_000 - 1000,
      nowMs: 1_700_000_000_000,
    }),
    false
  );
  assert.equal(
    oboContent.shouldTriggerOboIntruderEvent({
      hasUnlockedObo: false,
      isAdmin: false,
      lastTriggeredAtMs: 1_700_000_000_000 - oboContent.OBO_INTRUDER_COOLDOWN_MS - 1,
      nowMs: 1_700_000_000_000,
    }),
    true
  );
  assert.equal(oboContent.OBO_INTRUDER_HITS_TO_BLAST, 3);
  assert.ok(oboContent.OBO_INTRUDER_STAGE_SCRIPTS.initialPitches.length >= 2);
  assert.ok(oboContent.OBO_INTRUDER_STAGE_SCRIPTS.blastOffLines.length >= 2);
  assert.equal(slimObo.spriteSheet?.music, '/assets/obo/music.png');
  assert.equal(slimObo.spriteSheet?.sleepy, '/assets/obo/sleepy.png');

  // Verify localized store compliance copy contains char_obo_owl across locales
  for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja', 'ko'] as const) {
    const copy = i18nPresets.getLocalizedStoreComplianceCopy(lang);
    assert.ok(copy.skuTitle.char_obo_owl && copy.skuTitle.char_obo_owl.length > 0);
    assert.ok(copy.skuSubtitle.char_obo_owl && copy.skuSubtitle.char_obo_owl.length > 0);
  }
});

// 20. Pre-release regression guards: invisible-char rendering, reinstall cloud safety, account deletion RPC, & Android manifest
test('20. pre-release regressions: Obo deletion protection, anti-CORS canvas guard, physics dt guard, account deletion RPC & manifest flags', () => {
  const rootDir = process.cwd();

  // 1) paid-obo-owl must be protected from deletion tombstones in both saveDeletedCharacterIds & mergeCloudCharactersNonDestructive
  const savedDeleted = cloudService.saveDeletedCharacterIds('user-obo-guard', [
    'paid-obo-owl',
    'oc-mio',
    'custom-del-1',
  ]);
  assert.deepEqual(savedDeleted, ['custom-del-1']);

  const oboChar = oboContent.buildLocalizedOboOwlCharacter('zh-TW');
  const mergedWithOboTombstone = cloudService.mergeCloudCharactersNonDestructive(
    [oboChar],
    [oboChar],
    ['paid-obo-owl']
  );
  assert.equal(mergedWithOboTombstone.some((c) => c.id === 'paid-obo-owl'), true);

  // 2) PhoebeChibiSvg must not set crossOrigin = 'anonymous' (prevents Chromium non-CORS HTTP cache poisoning making character invisible)
  const phoebeSrc = fs.readFileSync(path.join(rootDir, 'src/components/PhoebeChibiSvg.tsx'), 'utf8');
  const phoebeCodeOnly = phoebeSrc.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/img\.crossOrigin\s*=/.test(phoebeCodeOnly), false);
  assert.match(phoebeSrc, /isValidLoadedImage/);
  assert.match(phoebeSrc, /chibimate-native-resume/);

  // 3) ChibiStage must not tear down physics rAF on onPhysicsEvent identity changes and must guard non-negative dt
  const stageSrc = fs.readFileSync(path.join(rootDir, 'src/components/ChibiStage.tsx'), 'utf8');
  assert.match(stageSrc, /onPhysicsEventRef\.current/);
  assert.equal(/\[\s*onPhysicsEvent\s*,/.test(stageSrc), false);
  assert.match(stageSrc, /Number\.isFinite\(rawDeltaMs\)\s*&&\s*rawDeltaMs\s*>\s*0/);

  // 4) cloudService account deletion must invoke the live Postgres RPC `delete_my_account`
  const cloudSrc = fs.readFileSync(path.join(rootDir, 'src/services/cloudService.ts'), 'utf8');
  assert.match(cloudSrc, /rpc\('delete_my_account'\)/);
  assert.equal(/rpc\('delete_user_account'\)/.test(cloudSrc), false);

  // 5) AndroidManifest must disable allowBackup (prevents broken partial localStorage restores on reinstall) & cleartext traffic
  const manifestSrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/AndroidManifest.xml'),
    'utf8'
  );
  assert.match(manifestSrc, /android:allowBackup="false"/);
  assert.match(manifestSrc, /android:usesCleartextTraffic="false"/);

  // 6) SystemSettingsModal bind bonus copy must match backend (1 ticket, not stale 2 tickets)
  const settingsSrc = fs.readFileSync(
    path.join(rootDir, 'src/components/SystemSettingsModal.tsx'),
    'utf8'
  );
  assert.equal(settingsSrc.includes('首次綁定贈 2 張召喚券'), false);
  assert.equal(settingsSrc.includes('首次綁定贈 1 張召喚券'), true);
});

// 21. Economy consistency, Channel D translation ad isolation, BYOK strict routing & 12-locale Obo reactions
test('21. economy consistency, Channel D ad isolation, BYOK rules, Obo 3-day cooldown & localized reactions', () => {
  const rootDir = process.cwd();

  // 1) Channel D Rewarded Interstitial ad unit ID must be isolated from Channel A/B/C
  assert.equal(
    billing.OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID,
    'ca-app-pub-3940256099942544/5354046379'
  );
  assert.notEqual(
    billing.OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID,
    billing.OFFICIAL_ADMOB_REWARDED_AD_UNIT_ID
  );
  assert.notEqual(
    billing.OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID,
    billing.OFFICIAL_ADMOB_INTERSTITIAL_AD_UNIT_ID
  );
  assert.notEqual(
    billing.OFFICIAL_ADMOB_REWARDED_INTERSTITIAL_AD_UNIT_ID,
    billing.OFFICIAL_ADMOB_BANNER_AD_UNIT_ID
  );

  // 2) SQL migration enforces free users NEVER receive summon tickets on check-in milestones
  const migrationSql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261217_economy_checkin_and_interstitial_fix.sql'),
    'utf8'
  );
  assert.match(migrationSql, /CASE\s+WHEN\s+v_is_milestone\s+AND\s+v_is_vip_active\s+THEN\s+1\s+ELSE\s+0\s+END/);
  assert.match(migrationSql, /claim_rewarded_ad_chat_fish/);

  // 3) Free-user check-in modal and store badge never advertise a summon ticket for free users
  const storeSrc = fs.readFileSync(
    path.join(rootDir, 'src/components/CommercialStoreAndBackupModal.tsx'),
    'utf8'
  );
  assert.match(storeSrc, /滿10天 \+50🐟/);
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  assert.equal(appSrc.includes('呼叫歐波鷹上桌推銷'), false);
  assert.match(appSrc, /claimActivityFishServer\('banner_retro'/);

  // 4) BYOK chat routes to official proxy while vision/image/translation routes strictly to BYOK key
  const aiSrc = fs.readFileSync(path.join(rootDir, 'src/services/aiService.ts'), 'utf8');
  assert.match(aiSrc, /isChatMode \|\| !hasCustomGeminiApiKey\(\)/);
  assert.match(aiSrc, /if \(!hasCustomGeminiApiKey\(\)\)\s*\{\s*try\s*\{\s*const pendingRes = await submitSelectedCharacterToPendingPool/);

  // 5) Obo Owl auto-intruder cooldown is 3 days and runtime reactions localize cleanly for non-zh locales
  assert.equal(oboContent.OBO_INTRUDER_COOLDOWN_MS, 3 * 24 * 60 * 60 * 1000);
  i18n.setCurrentLanguage('en');
  oboContent.resetOboEasterEggCooldownsForTest();
  const enTap = oboContent.pickOboTapReaction({ userTitle: 'Pal', fishCount: 20 });
  assert.equal(/[\u4e00-\u9fff]/.test(enTap.text), false);
  const enPomo = oboContent.pickOboPomodoroReaction('start');
  assert.equal(/[\u4e00-\u9fff]/.test(enPomo.text), false);
  const enLvl = oboContent.getOboAffectionLevelUpLine(5, 'Soulmate', 'Pal');
  assert.equal(/[\u4e00-\u9fff]/.test(enLvl), false);
  const enIntruder = oboContent.getLocalizedOboIntruderScripts('en');
  assert.equal(/[\u4e00-\u9fff]/.test(enIntruder.initialPitches[0].text), false);

  i18n.setCurrentLanguage('ja');
  const jaPomo = oboContent.pickOboPomodoroReaction('complete');
  assert.ok(jaPomo.text.length > 0);
  i18n.setCurrentLanguage('ko');
  const koPomo = oboContent.pickOboPomodoroReaction('abandon');
  assert.equal(/[\u4e00-\u9fff]/.test(koPomo.text), false);
});

// 22. char_obo_owl single-account purchaseToken binding & two-account restore isolation
test('22. security: char_obo_owl purchaseToken binds to first user_id, alt account restore returns already_claimed & stays locked', async () => {
  const rootDir = process.cwd();
  const origFetch = globalThis.fetch;

  try {
    // 1) Simulate server-side receipt ledger bound strictly to Account A (first claimer)
    const tokenLedger = new Map<string, string>();
    const serverEntitlements = new Map<string, string[]>([
      ['user-main-a', []],
      ['user-alt-b', []],
    ]);

    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const headers = (init?.headers || {}) as Record<string, string>;
      const auth = String(headers.Authorization || headers.authorization || '');
      const uid = auth.replace(/^Bearer\s+/i, '').trim();
      const body = JSON.parse(String(init?.body || '{}')) as {
        productId?: string;
        purchaseToken?: string;
      };
      const tok = String(body.purchaseToken || '').trim();
      const existingOwner = tokenLedger.get(tok);

      if (existingOwner && existingOwner !== uid) {
        return new Response(
          JSON.stringify({
            ok: false,
            status: 'already_claimed',
            boundToOtherAccount: true,
            message: '此購買憑證已綁定其他帳號，無法於此帳號恢復或重複領取',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const alreadyOwnedBySame = existingOwner === uid;
      tokenLedger.set(tok, uid);
      const list = serverEntitlements.get(uid) || [];
      if (!list.includes('paid-obo-owl')) {
        list.push('paid-obo-owl');
        serverEntitlements.set(uid, list);
      }
      return new Response(
        JSON.stringify({
          ok: true,
          status: alreadyOwnedBySame ? 'already_verified' : 'verified',
          unlockedCharacterId: 'paid-obo-owl',
          unlockedCharacters: [...list],
          state: { ok: true, userId: uid, unlockedCharacters: [...list] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const sharedDeviceToken = 'play_tok_obo_unique_device_12345';

    // Step A: Main account A purchases char_obo_owl -> binds token to user-main-a & unlocks
    const mainPurchaseRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'char_obo_owl',
      productType: 'inapp',
      purchaseToken: sharedDeviceToken,
      accessToken: 'user-main-a',
    });
    assert.equal(mainPurchaseRes.ok, true);
    assert.equal(mainPurchaseRes.status, 'verified');
    assert.equal(mainPurchaseRes.unlockedCharacterId, 'paid-obo-owl');
    assert.equal(
      billing.isPaidCharacterAuthorizedByServer(
        'paid-obo-owl',
        serverEntitlements.get('user-main-a'),
        true
      ),
      true
    );

    // Step B: Main account A restores purchase on same account -> idempotent already_verified
    const mainRestoreRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'char_obo_owl',
      productType: 'inapp',
      purchaseToken: sharedDeviceToken,
      accessToken: 'user-main-a',
    });
    assert.equal(mainRestoreRes.ok, true);
    assert.equal(mainRestoreRes.status, 'already_verified');
    assert.deepEqual(mainRestoreRes.unlockedCharacters, ['paid-obo-owl']);

    // Step C: Main account A logs out -> pending receipts cleared & guest is NOT authorized
    billing.enqueuePendingPlayReceipt({
      productId: 'char_obo_owl',
      productType: 'inapp',
      purchaseToken: sharedDeviceToken,
    });
    assert.equal(billing.loadPendingPlayReceipts().length, 1);
    billing.clearPendingPlayReceipts();
    assert.equal(billing.loadPendingPlayReceipts().length, 0);
    assert.equal(
      billing.isPaidCharacterAuthorizedByServer('paid-obo-owl', ['paid-obo-owl'], false),
      false
    );

    // Step D: Alt account B logs in on the SAME phone & attempts Restore Purchases with A's token
    const altRestoreRes = await billing.verifyPlayPurchaseWithServer({
      productId: 'char_obo_owl',
      productType: 'inapp',
      purchaseToken: sharedDeviceToken,
      accessToken: 'user-alt-b',
    });
    assert.equal(altRestoreRes.ok, false);
    assert.equal(altRestoreRes.status, 'already_claimed');
    assert.equal(altRestoreRes.boundToOtherAccount, true);
    // Alt account B backend entitlements remain empty & UI authorization is strictly false
    assert.deepEqual(serverEntitlements.get('user-alt-b'), []);
    assert.equal(
      billing.isPaidCharacterAuthorizedByServer(
        'paid-obo-owl',
        serverEntitlements.get('user-alt-b'),
        true
      ),
      false
    );
    // Main account A remains bound & unlocked
    assert.equal(tokenLedger.get(sharedDeviceToken), 'user-main-a');
    assert.deepEqual(serverEntitlements.get('user-main-a'), ['paid-obo-owl']);
  } finally {
    globalThis.fetch = origFetch;
  }

  // 2) Verify backend SQL migration & Edge Function enforce immutable single-account binding
  const bindingSql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261217_purchase_token_account_binding.sql'),
    'utf8'
  );
  assert.match(bindingSql, /trg_prevent_play_receipt_rebind/);
  assert.match(bindingSql, /IF v_existing\.user_id IS DISTINCT FROM v_uid THEN/);
  assert.match(bindingSql, /'status',\s*'already_claimed'/);

  const edgeSrc = fs.readFileSync(
    path.join(rootDir, 'supabase/functions/verify-play-purchase/index.ts'),
    'utf8'
  );
  assert.match(edgeSrc, /play_purchase_receipts\?select=purchase_token,user_id,product_id/);
  assert.match(edgeSrc, /boundToOtherAccount:\s*true/);

  // 3) Verify frontend App.tsx never trusts local collection for Obo unlock & clears cache on logout/switch
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  assert.equal(
    appSrc.includes('collection.some((c) => c.id === OBO_OWL_CHARACTER_ID) ||'),
    false
  );
  assert.equal(
    /hasUnlockedOboOwl[\s\S]{0,220}collection\.some\(/.test(appSrc),
    false
  );
  assert.match(appSrc, /replaceAuthoritativeUnlockedCharacters\(state\.unlockedCharacters,\s*uid\)/);
  assert.match(appSrc, /clearLocalUnlockedCharactersCache\(loggingOutUid\)/);
  assert.match(appSrc, /clearLocalUnlockedCharactersCache\(prevUidBeforeSwitch\)/);
});

// 23. Full 66-finding audit regression suite (Phases 1-3)
test('23. audit regressions: BYOK isolation/validation, admin anti-tamper, >18h clock, lang inference, zh-CN & anti-gibberish, Obo 12-locale, Android native contracts', async () => {
  const rootDir = process.cwd();

  // A. BYOK key format validation & per-account isolation (P0-4, P0-13)
  aiService.clearAllCustomGeminiApiKeys();
  aiService.setActiveByokAccountScope('uid-alpha');
  assert.equal(aiService.isValidByokGeminiKeyFormat('x'), false);
  assert.equal(aiService.isValidByokGeminiKeyFormat('AIza short key with spaces'), false);
  assert.equal(aiService.isValidByokGeminiKeyFormat('AIzaSyD1234567890abcdefghijk'), true);
  // Saving dummy short key never activates BYOK
  aiService.setConfiguredGeminiApiKey('a', 'uid-alpha');
  assert.equal(aiService.hasCustomGeminiApiKey('uid-alpha'), false);
  aiService.setConfiguredGeminiApiKey('AIzaSyD1234567890abcdefghijk', 'uid-alpha');
  assert.equal(aiService.hasCustomGeminiApiKey('uid-alpha'), true);
  // Switching to uid-beta must NOT inherit uid-alpha's BYOK key!
  aiService.setActiveByokAccountScope('uid-beta');
  assert.equal(aiService.hasCustomGeminiApiKey(), false);
  assert.equal(aiService.getConfiguredGeminiApiKey(), '');
  aiService.clearCustomGeminiApiKeyForAccount('uid-alpha');
  assert.equal(aiService.hasCustomGeminiApiKey('uid-alpha'), false);

  // B. Admin anti-tamper: editing localStorage chibimate_cloud_account_v1 MUST NOT grant admin (P0-15)
  billing.setRuntimeAdminFlag(false);
  mockLocalStorage.setItem(
    'chibimate_cloud_account_v1',
    JSON.stringify({ email: 'admin@example.com', isAdmin: true, isLoggedIn: true })
  );
  assert.equal(billing.isCurrentSessionAdmin(), false);
  billing.setRuntimeAdminFlag(true);
  assert.equal(billing.isCurrentSessionAdmin(), true);
  billing.setRuntimeAdminFlag(false);

  // C. System clock anti-tamper must NOT false-trigger after > 18h normal offline gap (P1-7)
  dateUtils.recordTrustedServerTimestamp(Date.now());
  const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
  mockLocalStorage.setItem(
    'chibimate_trusted_clock_v1',
    JSON.stringify({ maxSeenMs: twentyFourHoursAgo, updatedAt: twentyFourHoursAgo })
  );
  assert.equal(dateUtils.isSystemClockTampered(), false);

  // D. Character voice pack language inference: accurate es/pt/fr/de vs vi, and ignores Chinese fallback tag (P1-15)
  assert.equal(
    aiService.inferCharacterVoicePackLanguage({
      personalityTag: '專屬直出夥伴',
      voicePack: {
        idle: ['¡Hola amigo! ¿Cómo estás hoy? Qué bonito día.'],
        drag: ['¡Bájame por favor!'],
        drop: ['¡Aterrizaje seguro!'],
        poke: ['¡Oye no me piques!'],
        pet: ['¡Gracias por la caricia!'],
      },
    }),
    'es'
  );
  assert.equal(
    aiService.inferCharacterVoicePackLanguage({
      personalityTag: '專屬直出夥伴',
      voicePack: {
        idle: ['Olá parceiro! Tudo bem com você hoje? Que dia ótimo!'],
        drag: ['Ei, me solta!'],
        drop: ['Pouso seguro!'],
        poke: ['Para de me cutucar!'],
        pet: ['Adorei o cafuné!'],
      },
    }),
    'pt'
  );
  assert.equal(
    aiService.inferCharacterVoicePackLanguage({
      personalityTag: '專屬直出夥伴',
      voicePack: {
        idle: ['Bonjour mon ami ! Comment ça va aujourd’hui ? C’est super.'],
        drag: ['Hé, pose-moi !'],
        drop: ['Bien atterri !'],
        poke: ['Arrête de me taquiner !'],
        pet: ['Merci pour les caresses !'],
      },
    }),
    'fr'
  );
  assert.equal(
    aiService.inferCharacterVoicePackLanguage({
      personalityTag: '專屬直出夥伴',
      voicePack: {
        idle: ['Hallo Freund! Wie geht es dir heute? Schön dich zu sehen.'],
        drag: ['Hey, lass mich runter!'],
        drop: ['Sicher gelandet!'],
        poke: ['Hör auf mich anzustupsen!'],
        pet: ['Danke für das Streicheln!'],
      },
    }),
    'de'
  );
  assert.equal(
    aiService.inferCharacterVoicePackLanguage({
      personalityTag: '專屬直出夥伴',
      voicePack: {
        idle: ['Xin chào bạn thân! Hôm nay của bạn thế nào rồi?'],
        drag: ['Thả tôi xuống nào!'],
        drop: ['Hạ cánh an toàn rồi!'],
        poke: ['Đừng chọc nữa mà!'],
        pet: ['Thích được xoa đầu quá!'],
      },
    }),
    'vi'
  );

  // E. Complete zh-CN conversion & anti-Franken-gibberish guard (P0-16)
  await i18nRuntime.ensurePhraseLocaleLoaded('zh-CN');
  await i18nRuntime.ensurePhraseLocaleLoaded('en');
  const cnConverted = i18n.tr('歐波鷹兌換碼每日簽到：他們會來這裡嗎？怎麼經過這麼久還沒讓樣子變得更順眼？', 'zh-CN');
  assert.equal(cnConverted, '欧波鹰兑换码每日签到：他们会来这里吗？怎么经过这么久还没让样子变得更顺眼？');
  // Unknown arbitrary Chinese sentence in English mode must NOT become Franken-gibberish
  const dynamicZhSentence = '今天去公園散步的時候遇到一隻超可愛的橘貓正在睡覺';
  const enSafe = i18n.tr(dynamicZhSentence, 'en');
  assert.equal(enSafe, dynamicZhSentence);

  // F. isDefaultLunaName('') must be false (P3-2)
  assert.equal(i18n.isDefaultLunaName(''), false);
  assert.equal(i18n.isDefaultLunaName('   '), false);
  assert.equal(i18n.isDefaultLunaName('星野露娜'), true);

  // G. Obo Owl 12-locale completeness (P1-22)
  for (const loc of ['zh-TW', 'zh-CN', 'en', 'ja', 'ko', 'es', 'pt', 'fr', 'de', 'vi', 'th', 'id'] as const) {
    const meta = oboContent.getOboLocalizedMeta(loc);
    assert.ok(meta.name.length > 0);
    assert.ok(meta.storeTitle.length > 0);
    const scripts = oboContent.getLocalizedOboIntruderScripts(loc);
    assert.ok(scripts.initialPitches.length > 0);
    if (loc === 'zh-CN') {
      assert.equal(scripts.initialPitches[0].text.includes('這'), false);
      assert.equal(scripts.initialPitches[0].text.includes('斷'), false);
    }
    const expLabel = oboContent.getLocalizedOboExpressionLabel(oboContent.OBO_EXPRESSIONS_CATALOG[0], loc);
    assert.ok(expLabel.length > 0);
  }

  // H. Android native & backend contract assertions (P0-6, P0-7, P1-25)
  const mainActivitySrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/java/com/wilson/chibimate/MainActivity.java'),
    'utf8'
  );
  assert.equal(mainActivitySrc.includes('sweepPendingAcknowledgementsSilently'), false);
  assert.match(mainActivitySrc, /finishVerifiedNativePurchaseWithRetry/);
  assert.match(mainActivitySrc, /setObfuscatedAccountId/);
  assert.match(mainActivitySrc, /cancelPendingAdShow/);
  assert.equal(mainActivitySrc.includes('registerOnBackInvokedCallback'), false);
  assert.equal(mainActivitySrc.includes('onKeyDown(int keyCode'), false);

  const pluginSrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/java/com/wilson/chibimate/DesktopPetPlugin.java'),
    'utf8'
  );
  assert.match(pluginSrc, /setAndAllowWhileIdle/);
  assert.match(pluginSrc, /showRewardedAdWithNonce/);
  assert.match(pluginSrc, /purchaseProductForAccount/);

  const focusAlarmSrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/java/com/wilson/chibimate/FocusAlarmReceiver.java'),
    'utf8'
  );
  assert.equal(focusAlarmSrc.includes('R.mipmap.ic_launcher'), false);
  assert.match(focusAlarmSrc, /R\.drawable\.ic_stat_chibimate/);
});

// 24. ChibiMate monetization guidance spec (4 triggers, daily cap, API pause IOU, cross-account obfuscatedAccountId guard)
test('24. monetization guide spec: 4 triggers, daily cap & dismiss memory, API pause priority, no startup popup & cross-account obfuscatedAccountId guard', () => {
  const rootDir = process.cwd();
  const uid = 'uid-guide-test-1';
  const today = '2026-12-17';
  const tomorrow = '2026-12-18';
  guideService.clearMonetizationGuideState(uid);

  // 1) Summon wall resolution priority: API pause > unbound Google bonus > summon empty > proceed
  assert.equal(
    guideService.resolveSummonWallAction({
      summonMode: 'ai_reincarnate',
      isAdmin: false,
      hasCustomByokKey: false,
      isImageGenPaused: true,
      summonTickets: 0,
      isLoggedInWithGoogle: false,
      enableGoogleBindBonus: true,
    }),
    'api_paused_iou'
  );
  assert.equal(
    guideService.resolveSummonWallAction({
      summonMode: 'ai_reincarnate',
      isAdmin: false,
      hasCustomByokKey: false,
      isImageGenPaused: false,
      summonTickets: 0,
      isLoggedInWithGoogle: false,
      enableGoogleBindBonus: true,
    }),
    'google_bind_bonus'
  );
  assert.equal(
    guideService.resolveSummonWallAction({
      summonMode: 'ai_reincarnate',
      isAdmin: false,
      hasCustomByokKey: false,
      isImageGenPaused: false,
      summonTickets: 0,
      isLoggedInWithGoogle: true,
      enableGoogleBindBonus: true,
    }),
    'summon_empty'
  );
  assert.equal(
    guideService.resolveSummonWallAction({
      summonMode: 'ai_reincarnate',
      isAdmin: false,
      hasCustomByokKey: false,
      isImageGenPaused: false,
      summonTickets: 1,
      isLoggedInWithGoogle: true,
      enableGoogleBindBonus: true,
    }),
    'proceed'
  );

  // 2) Trigger 1 model: free path remaining X/2, exhausted 0/2 removes watch-ad button & shows grey text, clear USD pricing
  const t1Fresh = guideService.buildSummonEmptyGuideModel({
    dailyEnergyAdWatchCount: 0,
    adEnergyCount: 2,
  });
  assert.equal(t1Fresh.title, '召喚券用完啦');
  assert.equal(t1Fresh.remainingAdsToday, 2);
  assert.equal(t1Fresh.isAdQuotaExhausted, false);
  assert.equal(t1Fresh.freePathText, '看廣告集能量（今天還能看 2/2 支，集滿 6 顆換 1 張券）');
  assert.equal(t1Fresh.freeButtonLabel, '看廣告集能量');
  assert.equal(t1Fresh.paidPathText, 'US$0.99 立即生成 1 次');
  assert.equal(t1Fresh.paidButtonLabel, 'US$0.99 立即生成');
  assert.equal(t1Fresh.vipSubtext, '或月卡 US$4.99/月，含 5 次額度');
  assert.equal(t1Fresh.dismissLabel, '先不要');

  const t1Exhausted = guideService.buildSummonEmptyGuideModel({
    dailyEnergyAdWatchCount: 2,
    adEnergyCount: 4,
  });
  assert.equal(t1Exhausted.isAdQuotaExhausted, true);
  assert.equal(t1Exhausted.remainingAdsToday, 0);
  assert.equal(t1Exhausted.freePathText, '今天的廣告能量集滿了，明天再來集');
  assert.equal(t1Exhausted.freeButtonLabel, null);
  assert.equal(t1Exhausted.paidButtonLabel, 'US$0.99 立即生成');

  // 3) Trigger 2 model: Google bind reward before billing
  const t2 = guideService.buildGoogleBindGuideModel();
  assert.equal(t2.title, '綁定 Google 帳號，送你 1 次免費生成');
  assert.equal(t2.ctaLabel, '綁定領取');
  assert.equal(t2.subtext, '一個帳號只能領一次');
  assert.equal(t2.dismissLabel, '先不要');

  // 4) Trigger 3 model: non-blocking chat banner (remaining X/2, exhausted 0/2, VIP 40, API pause hides VIP upsell)
  const t3Free = guideService.buildChatLimitBannerModel({
    reason: 'daily_limit',
    isVip: false,
    dailyChatAdWatchCount: 1,
  });
  assert.equal(t3Free.remainingChatAdsToday, 1);
  assert.ok(t3Free.message.includes('今天還能看 1/2 支'));
  assert.ok(t3Free.message.includes('US$4.99/月'));
  assert.equal(t3Free.adButtonLabel, '看廣告換小魚乾');
  assert.equal(t3Free.vipButtonLabel, '看月卡');

  const t3Exhausted = guideService.buildChatLimitBannerModel({
    reason: 'daily_limit',
    isVip: false,
    dailyChatAdWatchCount: 2,
  });
  assert.equal(t3Exhausted.isAdQuotaExhausted, true);
  assert.equal(t3Exhausted.adButtonLabel, null);
  assert.ok(t3Exhausted.message.includes('明天重置'));
  assert.equal(t3Exhausted.vipButtonLabel, '看月卡');

  const t3Vip = guideService.buildChatLimitBannerModel({
    reason: 'daily_limit',
    isVip: true,
    dailyChatAdWatchCount: 0,
  });
  assert.equal(t3Vip.adButtonLabel, null);
  assert.equal(t3Vip.vipButtonLabel, null);
  assert.ok(t3Vip.message.includes('40'));

  const t3Paused = guideService.buildChatLimitBannerModel({
    reason: 'daily_limit',
    isVip: false,
    dailyChatAdWatchCount: 0,
    isApiPaused: true,
  });
  assert.equal(t3Paused.vipButtonLabel, null);

  // 5) Trigger 4 model: 6/6 orbs celebration
  const t4 = guideService.buildEnergyCraftedGuideModel();
  assert.equal(t4.title, '集滿啦！合成 1 張召喚券 🎉');
  assert.equal(t4.primaryCtaLabel, '現在就召喚');
  assert.equal(t4.secondaryCtaLabel, '先收著');

  // 6) Daily cap, "先不要" memory, Pomodoro/pet/API-pause guards & user-initiated exception
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: true,
      isPomodoroActive: true,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    false
  );
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: true,
      isPetInteracting: true,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    false
  );
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: true,
      isApiPaused: true,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    false
  );

  // Proactive cap: max 1x/day; dismissing with "先不要" suppresses proactive triggers today, resets tomorrow
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: false,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    true
  );
  guideService.markGuideDismissedToday('summon_empty', uid, today);
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: false,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    false
  );
  // Explicit user re-tap on Summon is still allowed even after dismissing today
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: true,
      accountUid: uid,
      todayKey: today,
    }).allowed,
    true
  );
  // Next day resets cleanly
  assert.equal(
    guideService.canShowMonetizationGuide({
      guideId: 'summon_empty',
      isUserInitiatedAction: false,
      accountUid: uid,
      todayKey: tomorrow,
    }).allowed,
    true
  );
  guideService.clearMonetizationGuideState(uid);

  // 7) UI & cross-account source invariants
  const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  // Free path comes BEFORE paid path in Trigger 1 bottom sheet and both buttons share min-h-[48px]
  const freeIdx = appSrc.indexOf('guide.freePathText');
  const paidIdx = appSrc.indexOf('guide.paidPathText');
  assert.ok(freeIdx > 0 && paidIdx > 0 && freeIdx < paidIdx);
  // Old blocking chat modal removed, replaced by inline chatLimitBanner above chat form
  assert.equal(appSrc.includes('chatRefillModal'), false);
  assert.match(appSrc, /chatLimitBanner/);
  assert.match(appSrc, /energyCraftCelebrationModalOpen/);
  assert.match(appSrc, /googleBindGuideModalOpen/);
  // Payment failure closes summon guide instead of bouncing user back to buy again
  assert.match(appSrc, /if \(!purchased\) \{\s*\/\/ 指引原則[\s\S]{0,120}setSummon30sAdModalOpen\(false\)/);
  // Cross-account obfuscatedAccountId defense in depth
  const verifyEdgeSrc = fs.readFileSync(
    path.join(rootDir, 'supabase/functions/verify-play-purchase/index.ts'),
    'utf8'
  );
  assert.match(verifyEdgeSrc, /obfuscatedExternalAccountId/);
  assert.match(verifyEdgeSrc, /playRes\.obfuscatedAccountId !== verifiedUser\.id/);

  const mainActivitySrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/java/com/wilson/chibimate/MainActivity.java'),
    'utf8'
  );
  assert.match(mainActivitySrc, /BOUND_TO_OTHER_ACCOUNT/);
  assert.match(mainActivitySrc, /extractPurchaseObfuscatedAccountId/);
});

// 25. v5.0.1 pre-launch audit fixes: Obo Owl stripe-free offscreen mesh, SSV clientNonce, Super VIP pool table, fish pack SKUs
test('25. v5.0.1 launch fixes: Obo Owl shadowless offscreen mesh, SSV clientNonce dedup, Super VIP quota table & fish pack price SKUs', () => {
  const rootDir = process.cwd();

  const oboRigSrc = fs.readFileSync(
    path.join(rootDir, 'src/components/OboOwlLive2DRig.ts'),
    'utf8'
  );
  assert.match(oboRigSrc, /getMeshScratchBuffer/);
  assert.match(oboRigSrc, /renderMeshToOffscreen/);
  assert.match(oboRigSrc, /sCtx\.shadowBlur = 0/);
  assert.match(oboRigSrc, /const srcOverlap = i === SLICES - 1 \? 0 : \(dstOverlap \/ sliceDstH\) \* srcStep/);

  const ssvEdgeSrc = fs.readFileSync(
    path.join(rootDir, 'supabase/functions/admob-ssv-callback/index.ts'),
    'utf8'
  );
  assert.match(ssvEdgeSrc, /parsed\.clientNonce \|\| parsed\.nonce \|\| parsed\.txId/);

  const econEdgeSrc = fs.readFileSync(
    path.join(rootDir, 'supabase/functions/economy-actions/index.ts'),
    'utf8'
  );
  assert.equal(
    econEdgeSrc.includes('user_profiles?user_id=eq.${encodeURIComponent(user.id)}&select=unlocked_characters'),
    false
  );
  assert.match(
    econEdgeSrc,
    /user_quota_state\?user_id=eq\.\$\{encodeURIComponent\(user\.id\)\}&select=unlocked_characters/
  );

  const mainActivitySrc = fs.readFileSync(
    path.join(rootDir, 'android/app/src/main/java/com/wilson/chibimate/MainActivity.java'),
    'utf8'
  );
  assert.match(mainActivitySrc, /"fish_pack_small"/);
  assert.match(mainActivitySrc, /"fish_pack_large"/);
  assert.equal(mainActivitySrc.includes('"fish_pack_600"'), false);

  const geminiProxySrc = fs.readFileSync(
    path.join(rootDir, 'supabase/functions/gemini-proxy/index.ts'),
    'utf8'
  );
  assert.match(geminiProxySrc, /'models\/gemini-3\.5-flash-lite'/);
  assert.equal(geminiProxySrc.includes("'models/gemini-2.5-flash'"), false);
  assert.equal(geminiProxySrc.includes("'models/gemini-2.5-flash-lite'"), false);
});
