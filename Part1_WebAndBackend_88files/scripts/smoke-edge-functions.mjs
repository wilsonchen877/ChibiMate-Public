import assert from 'node:assert/strict';

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
const ANON_KEY = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();

if (!SUPABASE_URL || !ANON_KEY) {
  console.error(
    'Missing required env vars: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set before running smoke checks.'
  );
  process.exit(1);
}

async function runCheck(name, fn) {
  const start = Date.now();
  try {
    await fn();
    console.log(`PASS [${Date.now() - start}ms] ${name}`);
  } catch (err) {
    console.error(`FAIL [${Date.now() - start}ms] ${name}:`, err);
    process.exitCode = 1;
  }
}

await runCheck('1. gemini-proxy OPTIONS CORS preflight returns 200', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/gemini-proxy`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost',
      'Access-Control-Request-Method': 'POST',
    },
  });
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('access-control-allow-origin'));
});

await runCheck('2. gemini-proxy POST unsupported action returns 400 JSON (zero Gemini API spend)', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/gemini-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({ action: 'unsupported_smoke_probe' }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.match(String(body?.error?.message || ''), /Unsupported action/i);
});

await runCheck('3. gemini-proxy POST admin-only listFlashModels without admin JWT returns 403', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/gemini-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({
      action: 'listFlashModels',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 403);
  assert.match(String(body?.error?.message || ''), /Forbidden/i);
});

await runCheck('4. verify-play-purchase OPTIONS CORS preflight returns 200', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/verify-play-purchase`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost',
      'Access-Control-Request-Method': 'POST',
    },
  });
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('access-control-allow-origin'));
});

await runCheck('5. verify-play-purchase POST invalid productId returns 400 rejected JSON', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/verify-play-purchase`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({
      productId: 'invalid_sku_probe',
      productType: 'inapp',
      purchaseToken: 'tok_probe_1234567890',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.ok, false);
  assert.equal(body.status, 'rejected');
});

await runCheck('6. verify-play-purchase POST empty purchaseToken returns 400 rejected JSON without DB write', async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/verify-play-purchase`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({
      productId: 'summon_ticket_1',
      productType: 'inapp',
      purchaseToken: '',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.ok, false);
  assert.equal(body.status, 'rejected');
});
