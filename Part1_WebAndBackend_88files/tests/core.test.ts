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
const dateUtils = await import('../src/utils/dateUtils.ts');
const affectionUtils = await import('../src/utils/affectionUtils.ts');
const cloudService = await import('../src/services/cloudService.ts');
const localMediaDb = await import('../src/services/localMediaDbService.ts');
const aiService = await import('../src/services/aiService.ts');
const poolService = await import('../src/services/characterCachePoolService.ts');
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
      'summon_ticket_1',
      'summon_ticket_5',
      'fish_pack_small',
      'fish_pack_large',
    ]
  );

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

// 5. dateUtils: version 3.0.0, timestamps, VIP expiry, anti-tamper clock, storage slimming, non-repeating picker
test('5. dateUtils: v3.0.0 metadata, VIP expiry, server time anti-tamper, non-repeating picker, and safe storage', () => {
  assert.equal(dateUtils.APP_VERSION, '3.0.0');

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

  const trustedAnchorMs = Date.now() + 60 * 1000;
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
test('14. release audit: public starter assets exist and version 3.0.0 / versionCode 46 match across manifests', () => {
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
  ];

  for (const rel of requiredAssets) {
    const abs = path.join(rootDir, rel);
    assert.equal(fs.existsSync(abs), true, `Missing asset: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1000, `Suspiciously tiny asset: ${rel}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(rootDir, 'android/app/build.gradle'), 'utf8');
  assert.equal(pkg.version, '3.0.0');
  assert.equal(dateUtils.APP_VERSION, '3.0.0');
  assert.match(gradle, /versionCode\s+46\b/);
  assert.match(gradle, /versionName\s+"3\.0\.0"/);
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
