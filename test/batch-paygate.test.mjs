import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../worker/handler.mjs';
import { utf8ToBase64 } from '../src/paygate.mjs';

const SAMPLE_TOOL = {
  tools: [
    {
      name: 'get_weather',
      description: 'Fetch weather forecast by city name.',
      inputSchema: {
        type: 'object',
        properties: { city: { type: 'string' } },
        required: ['city'],
        additionalProperties: false
      }
    }
  ]
};

test('GET /.well-known/x402 returns x402 v2 discovery manifest', async () => {
  const res = await handleRequest(new Request('https://mcplint.example/.well-known/x402'));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.x402Version, 2);
  assert.equal(body.service, 'mcplint');
  assert.equal(body.resources[0].route, 'POST /api/batch');
});

test('POST /api/batch returns 402 + PAYMENT-REQUIRED when unpaid', async () => {
  const res = await handleRequest(
    new Request('https://mcplint.example/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ id: 'a', payload: SAMPLE_TOOL }] })
    })
  );
  assert.equal(res.status, 402);
  assert.ok(res.headers.get('PAYMENT-REQUIRED'));
});

test('POST /api/batch authorizes timing-safe X-API-Key and rejects wrong key', async () => {
  const env = { MCPLINT_API_KEYS: 'mcplint_live_key_1' };
  const bad = await handleRequest(
    new Request('https://mcplint.example/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': 'wrong_key' },
      body: JSON.stringify({ items: [{ id: 'a', payload: SAMPLE_TOOL }] })
    }),
    env
  );
  assert.equal(bad.status, 402);

  const good = await handleRequest(
    new Request('https://mcplint.example/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': 'mcplint_live_key_1' },
      body: JSON.stringify({ items: [{ id: 'a', payload: SAMPLE_TOOL }] })
    }),
    env
  );
  assert.equal(good.status, 200);
  const data = await good.json();
  assert.equal(data.rail, 'api_key');
  assert.equal(data.count, 1);
});

test('POST /api/batch verifies x402 PAYMENT-SIGNATURE via facilitator and enforces 50-item cap', async () => {
  const mockFetch = async () => new Response(JSON.stringify({ isValid: true, payer: '0x1234' }), { status: 200 });
  const sig = utf8ToBase64(JSON.stringify({ x402Version: 2, scheme: 'exact', network: 'eip155:84532', payload: { sig: '0xabc' } }));

  const okRes = await handleRequest(
    new Request('https://mcplint.example/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'PAYMENT-SIGNATURE': sig },
      body: JSON.stringify({ items: [{ id: 't1', payload: SAMPLE_TOOL }] })
    }),
    {},
    mockFetch
  );
  assert.equal(okRes.status, 200);
  const okData = await okRes.json();
  assert.equal(okData.rail, 'x402');

  const tooMany = Array.from({ length: 51 }, (_, i) => ({ id: `i${i}`, payload: SAMPLE_TOOL }));
  const capRes = await handleRequest(
    new Request('https://mcplint.example/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'PAYMENT-SIGNATURE': sig },
      body: JSON.stringify({ items: tooMany })
    }),
    {},
    mockFetch
  );
  assert.equal(capRes.status, 400);
});
