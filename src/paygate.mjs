/**
 * Zero-dependency x402 v2 HTTP-402 + timing-safe Stripe API-key gate for mcplint.
 * Derived from https://github.com/TheMoonlightLabs/x402-paygate
 */

export const DEFAULT_FACILITATOR_URL = 'https://x402.org/facilitator';
export const DEFAULT_NETWORK = 'eip155:84532';
export const DEFAULT_USDC_BASE_SEPOLIA = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
export const MAX_SIG_HEADER_BYTES = 16 * 1024;
const PAYGATE_FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = encoder.encode(a);
  const bb = encoder.encode(b);
  let diff = ba.length ^ bb.length;
  const max = Math.max(ba.length, bb.length);
  for (let i = 0; i < max; i++) {
    diff |= (i < ba.length ? ba[i] : 0) ^ (i < bb.length ? bb[i] : 0);
  }
  return diff === 0;
}

export function utf8ToBase64(str) {
  const bytes = encoder.encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function parsePaymentSignature(headerValue) {
  if (typeof headerValue !== 'string' || headerValue.trim().length === 0) {
    return { ok: false, error: 'Missing PAYMENT-SIGNATURE header' };
  }
  if (headerValue.length > MAX_SIG_HEADER_BYTES) {
    return { ok: false, error: `PAYMENT-SIGNATURE exceeds ${MAX_SIG_HEADER_BYTES} bytes` };
  }
  try {
    const bin = atob(headerValue.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(decoder.decode(bytes), (k, v) => (PAYGATE_FORBIDDEN_KEYS.has(k) ? undefined : v));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'PAYMENT-SIGNATURE must decode to a JSON object' };
    }
    if (parsed.x402Version !== 1 && parsed.x402Version !== 2) {
      return { ok: false, error: 'Unsupported x402Version' };
    }
    if (typeof parsed.scheme !== 'string' || typeof parsed.network !== 'string' || !parsed.payload || typeof parsed.payload !== 'object') {
      return { ok: false, error: 'Malformed x402 payment payload' };
    }
    return { ok: true, payload: parsed };
  } catch (err) {
    return { ok: false, error: `Invalid PAYMENT-SIGNATURE: ${err.message}` };
  }
}

export function buildWellKnownX402(env = {}) {
  const payTo = env.PAY_TO_ADDRESS || '0x0000000000000000000000000000000000000000';
  const network = env.X402_NETWORK || DEFAULT_NETWORK;
  const facilitator = env.X402_FACILITATOR_URL || DEFAULT_FACILITATOR_URL;
  return {
    x402Version: 2,
    service: 'mcplint',
    version: '0.1.0',
    repo: 'https://github.com/TheMoonlightLabs/mcplint',
    facilitator,
    ownerConfigured: payTo !== '0x0000000000000000000000000000000000000000',
    rails: {
      x402: { enabled: true, network, asset: DEFAULT_USDC_BASE_SEPOLIA, facilitator },
      stripe: { enabled: true, authHeaders: ['X-API-Key', 'Authorization: Bearer <key>'] }
    },
    resources: [
      {
        route: 'POST /api/batch',
        description: 'Batch MCP tool-schema lint & poisoning audit (up to 50 toolsets per request)',
        scheme: 'exact',
        network,
        asset: DEFAULT_USDC_BASE_SEPOLIA,
        maxAmountRequired: '2000',
        priceDisplay: '$0.002 USDC',
        payTo
      }
    ]
  };
}

export async function authorizeBatchRequest(request, env = {}, fetchImpl = globalThis.fetch) {
  // 1. Timing-safe Stripe / Owner API-Key rail
  const keys = (env.MCPLINT_API_KEYS || '').split(',').map((k) => k.trim()).filter(Boolean);
  const auth = request.headers.get('authorization') || '';
  const apiKey = request.headers.get('x-api-key') || (auth.startsWith('Bearer ') ? auth.slice(7).trim() : '');
  if (apiKey && keys.some((k) => timingSafeEqual(apiKey, k))) {
    return { ok: true, rail: 'api_key' };
  }

  // 2. x402 v2 challenge & facilitator verification + settlement
  const payTo = env.PAY_TO_ADDRESS || '0x0000000000000000000000000000000000000000';
  const network = env.X402_NETWORK || DEFAULT_NETWORK;
  const facilitator = env.X402_FACILITATOR_URL || DEFAULT_FACILITATOR_URL;
  const requirement = {
    scheme: 'exact',
    network,
    asset: DEFAULT_USDC_BASE_SEPOLIA,
    payTo,
    maxAmountRequired: '2000',
    resource: request.url,
    description: 'Batch MCP tool-schema lint & poisoning audit (up to 50 toolsets)',
    maxTimeoutSeconds: 60
  };
  const challengeBody = {
    x402Version: 2,
    error: 'Payment Required',
    accepts: [requirement],
    discovery: '/.well-known/x402'
  };
  const headerValue = utf8ToBase64(JSON.stringify(challengeBody));

  const sigHdr = request.headers.get('payment-signature');
  if (sigHdr) {
    const parsed = parsePaymentSignature(sigHdr);
    if (!parsed.ok) {
      return { ok: false, status: 402, body: { ...challengeBody, invalidReason: parsed.error }, headerValue };
    }
    try {
      const res = await fetchImpl(`${facilitator.replace(/\/+$/, '')}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x402Version: parsed.payload.x402Version,
          paymentPayload: parsed.payload,
          paymentRequirements: requirement
        })
      });
      const data = res.ok ? await res.json() : null;
      if (data?.isValid) {
        const settleRes = await fetchImpl(`${facilitator.replace(/\/+$/, '')}/settle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            x402Version: parsed.payload.x402Version,
            paymentPayload: parsed.payload,
            paymentRequirements: requirement
          })
        });
        const settleData = settleRes.ok ? await settleRes.json() : null;
        if (settleRes.ok && settleData?.success !== false) {
          return {
            ok: true,
            rail: 'x402',
            payer: data.payer || settleData?.payer || null,
            transaction: settleData?.transaction || null
          };
        }
        return {
          ok: false,
          status: 402,
          body: {
            ...challengeBody,
            invalidReason: settleData?.errorReason || 'Facilitator failed to settle payment'
          },
          headerValue
        };
      }
      return {
        ok: false,
        status: 402,
        body: { ...challengeBody, invalidReason: data?.invalidReason || 'Facilitator rejected payment' },
        headerValue
      };
    } catch (err) {
      return {
        ok: false,
        status: 402,
        body: { ...challengeBody, invalidReason: `Facilitator unreachable: ${err.message}` },
        headerValue
      };
    }
  }

  return { ok: false, status: 402, body: challengeBody, headerValue };
}
