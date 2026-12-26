/**
 * Cloudflare Worker HTTP handler for mcplint.
 * Imported by tests and bundled into worker/dist.mjs via scripts/build-worker.mjs.
 */

import { lintToolset, fixToolset } from '../src/engine.mjs';
import { listRules } from '../src/rules.mjs';
import { toSarif } from '../src/sarif.mjs';

export const MAX_BODY_BYTES = 256 * 1024; // 256 KiB

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer'
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
}

async function readBoundedJson(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: `Payload exceeds maximum size of ${MAX_BODY_BYTES} bytes.` };
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: `Payload exceeds maximum size of ${MAX_BODY_BYTES} bytes.` };
  }
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

export async function handleRequest(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method === 'GET' && (path === '/' || path === '/health' || path === '/api/health')) {
    return jsonResponse({
      ok: true,
      service: 'mcplint',
      version: '0.1.0',
      repo: 'https://github.com/TheMoonlightLabs/mcplint',
      endpoints: ['GET /health', 'GET /api/health', 'GET /api/rules', 'POST /api/lint', 'POST /api/fix']
    });
  }

  if (request.method === 'GET' && path === '/api/rules') {
    const rules = listRules();
    return jsonResponse({ ok: true, count: rules.length, rules });
  }

  if (request.method === 'POST' && path === '/api/lint') {
    const parsed = await readBoundedJson(request);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const body = parsed.data;
    const targetsParam = url.searchParams.get('target');
    const formatParam = (url.searchParams.get('format') || 'json').toLowerCase();
    const targets = targetsParam
      ? targetsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : Array.isArray(body?.targets)
        ? body.targets
        : ['all'];

    const payload = body && typeof body === 'object' && body.payload !== undefined ? body.payload : body;
    const report = lintToolset(payload, { targets });
    if (!report.ok) return jsonResponse(report, 422);

    if (formatParam === 'sarif') {
      return jsonResponse(toSarif(report, 'api-payload.json'), 200);
    }
    return jsonResponse(report, 200);
  }

  if (request.method === 'POST' && path === '/api/fix') {
    const parsed = await readBoundedJson(request);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const body = parsed.data;
    const target = url.searchParams.get('target') || body?.target || 'openai';
    const payload = body && typeof body === 'object' && body.payload !== undefined ? body.payload : body;
    const fixed = fixToolset(payload, target);
    if (!fixed.ok) return jsonResponse(fixed, 422);
    return jsonResponse(fixed, 200);
  }

  return jsonResponse({ ok: false, error: 'Not found' }, 404);
}

export default {
  async fetch(request) {
    return handleRequest(request);
  }
};
