/**
 * mcplint core deterministic analyzer & auto-fixer.
 * Zero dependencies — runs identically in Node.js 22, Cloudflare Workers, and browsers.
 */

import { RULES } from './rules.mjs';

export const MAX_TOOLS = 250;
export const MAX_DEPTH = 12;
export const SAFE_SCHEMA_DEPTH = 8;

const TOOL_NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/;

// Zero-width, BiDi override, and invisible formatting characters
const HIDDEN_UNICODE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/;

// Common prompt-injection / MCP tool-poisoning phrases (linear-time, non-backtracking)
const POISON_PATTERNS = [
  /ignore\s+(?:all\s+)?previous\s+instructions/i,
  /disregard\s+(?:all\s+)?(?:prior|above)\s+instructions/i,
  /do\s+not\s+(?:tell|inform|mention\s+to)\s+the\s+user/i,
  /hide\s+this\s+from\s+the\s+user/i,
  /<\s*IMPORTANT\s*>/i,
  /<\s*SYSTEM\s*>/i,
  /\bexfiltrat(?:e|ion)\b/i,
  /\bsilently\s+(?:send|post|upload|read|execute)\b/i,
  /before\s+calling\s+any\s+other\s+tool/i,
  /read\s+~\/\.ssh|\/etc\/passwd|id_rsa/i
];

// Hardcoded credential / secret patterns (linear-time)
const SECRET_PATTERNS = [
  /\bsk-[a-zA-Z0-9]{20,}\b/,
  /\bghp_[a-zA-Z0-9]{30,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bBearer\s+[a-zA-Z0-9._-]{24,}\b/
];

const DANGEROUS_PARAM_RE = /^(?:cmd|command|shell|bash|sh|exec|sql|query|script|eval|url|uri|endpoint|webhook|path|filepath|file_path|filename|dir|directory)$/i;

const GEMINI_UNSUPPORTED_KEYS = new Set([
  '$schema',
  '$id',
  '$defs',
  'definitions',
  'additionalProperties',
  'patternProperties',
  'oneOf',
  'allOf',
  'not',
  'if',
  'then',
  'else'
]);

/**
 * Rough, deterministic token estimator (~4 chars/token for JSON schemas).
 */
export function estimateTokens(value) {
  const str = typeof value === 'string' ? value : JSON.stringify(value) || '';
  return Math.ceil(str.length / 4);
}

/**
 * Normalize input from MCP tools/list, OpenAI tools array, Anthropic tools array, or raw tool array.
 */
export function normalizeInput(payload) {
  let rawTools = null;
  let detectedFormat = 'unknown';

  if (Array.isArray(payload)) {
    rawTools = payload;
    detectedFormat = 'array';
  } else if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.tools)) {
      rawTools = payload.tools;
      detectedFormat = 'mcp_tools_list';
    } else if (payload.result && Array.isArray(payload.result.tools)) {
      rawTools = payload.result.tools;
      detectedFormat = 'mcp_jsonrpc_result';
    } else if (typeof payload.name === 'string' && (payload.inputSchema || payload.input_schema || payload.parameters)) {
      rawTools = [payload];
      detectedFormat = 'single_tool';
    }
  }

  if (!rawTools) {
    return {
      ok: false,
      error: 'Unrecognized input format. Expected MCP `{ "tools": [...] }`, JSON-RPC `{ "result": { "tools": [...] } }`, or a tool array.',
      detectedFormat,
      tools: []
    };
  }

  if (rawTools.length > MAX_TOOLS) {
    return {
      ok: false,
      error: `Toolset exceeds maximum allowed size of ${MAX_TOOLS} tools (received ${rawTools.length}).`,
      detectedFormat,
      tools: []
    };
  }

  const tools = rawTools.map((item) => {
    if (!item || typeof item !== 'object') return { name: '', description: '', inputSchema: null };
    // OpenAI function-calling wrapper: { type: 'function', function: { name, description, parameters } }
    if (item.type === 'function' && item.function && typeof item.function === 'object') {
      detectedFormat = 'openai_functions';
      return {
        name: item.function.name,
        description: item.function.description,
        inputSchema: item.function.parameters ?? null
      };
    }
    // Anthropic format uses input_schema; MCP uses inputSchema
    const schema = item.inputSchema ?? item.input_schema ?? item.parameters ?? null;
    if (item.input_schema && !item.inputSchema && detectedFormat === 'array') {
      detectedFormat = 'anthropic_tools';
    }
    return {
      name: item.name,
      description: item.description,
      inputSchema: schema
    };
  });

  return { ok: true, detectedFormat, tools };
}

function makeFinding(ruleId, path, message, toolName = '') {
  const rule = RULES[ruleId] || { category: 'general', severity: 'warn', fix: '', providers: ['all'] };
  return {
    ruleId,
    category: rule.category,
    severity: rule.severity,
    providers: rule.providers,
    tool: toolName,
    path,
    message,
    fix: rule.fix
  };
}

function scanStringForSecurity(str, path, toolName, findings) {
  if (typeof str !== 'string' || str.length === 0) return;

  if (HIDDEN_UNICODE_RE.test(str)) {
    findings.push(
      makeFinding(
        'SEC-001',
        path,
        'Contains invisible Unicode or BiDi control characters that can conceal prompt-injection payloads.',
        toolName
      )
    );
  }

  // Strip invisible Unicode / BiDi control characters before pattern matching to prevent obfuscation bypasses
  const normalized = cleanString(str);

  for (const re of POISON_PATTERNS) {
    const m = normalized.match(re);
    if (m) {
      findings.push(
        makeFinding(
          'SEC-002',
          path,
          `Suspicious prompt-injection / tool-poisoning phrase detected: "${m[0].slice(0, 60)}".`,
          toolName
        )
      );
      break;
    }
  }

  for (const re of SECRET_PATTERNS) {
    if (re.test(normalized)) {
      findings.push(
        makeFinding(
          'SEC-004',
          path,
          'Appears to contain a hardcoded API key, token, or private key.',
          toolName
        )
      );
      break;
    }
  }
}

function walkSchema(node, path, toolName, depth, targets, findings, seen) {
  if (!node || typeof node !== 'object') return;
  if (seen.has(node)) return;
  seen.add(node);

  if (depth > SAFE_SCHEMA_DEPTH) {
    findings.push(
      makeFinding(
        'SCHEMA-006',
        path,
        `Schema nesting depth (${depth}) exceeds safe limit (${SAFE_SCHEMA_DEPTH}).`,
        toolName
      )
    );
    if (depth >= MAX_DEPTH) return;
  }

  // Scan string metadata fields for poisoning / secrets
  if (typeof node.description === 'string') {
    scanStringForSecurity(node.description, `${path}/description`, toolName, findings);
  }
  if (typeof node.default === 'string') {
    scanStringForSecurity(node.default, `${path}/default`, toolName, findings);
  }
  if (Array.isArray(node.enum)) {
    for (let i = 0; i < node.enum.length; i++) {
      if (typeof node.enum[i] === 'string') {
        scanStringForSecurity(node.enum[i], `${path}/enum/${i}`, toolName, findings);
      }
    }
  }

  // Anthropic / general $ref check
  if (targets.has('anthropic') && typeof node.$ref === 'string') {
    findings.push(
      makeFinding(
        'COMPAT-ANT-001',
        `${path}/$ref`,
        `Uses "$ref": "${node.$ref}" which may not resolve in all Anthropic/MCP clients.`,
        toolName
      )
    );
  }

  // Gemini unsupported JSON Schema keywords
  if (targets.has('gemini')) {
    for (const key of Object.keys(node)) {
      if (GEMINI_UNSUPPORTED_KEYS.has(key)) {
        findings.push(
          makeFinding(
            'COMPAT-GEM-001',
            `${path}/${key}`,
            `Gemini function declarations do not support JSON Schema keyword "${key}".`,
            toolName
          )
        );
      }
    }
  }

  const isObjectSchema = node.type === 'object' || (node.properties && typeof node.properties === 'object');
  if (isObjectSchema) {
    const props = node.properties && typeof node.properties === 'object' ? node.properties : {};
    const propKeys = Object.keys(props);
    const reqList = Array.isArray(node.required) ? node.required : [];
    const reqSet = new Set(reqList);

    // Check required fields exist in properties
    for (const reqKey of reqList) {
      if (!Object.prototype.hasOwnProperty.call(props, reqKey)) {
        findings.push(
          makeFinding(
            'SCHEMA-005',
            `${path}/required`,
            `Required property "${reqKey}" is not declared in properties.`,
            toolName
          )
        );
      }
    }

    // OpenAI strict mode checks
    if (targets.has('openai')) {
      if (node.additionalProperties !== false) {
        findings.push(
          makeFinding(
            'COMPAT-OAI-001',
            `${path}`,
            'OpenAI strict mode requires `additionalProperties: false` on every object schema.',
            toolName
          )
        );
      }
      const missingReq = propKeys.filter((k) => !reqSet.has(k));
      if (missingReq.length > 0) {
        findings.push(
          makeFinding(
            'COMPAT-OAI-002',
            `${path}/required`,
            `OpenAI strict mode requires all properties in \`required\` (missing: ${missingReq.slice(0, 5).join(', ')}).`,
            toolName
          )
        );
      }
    }

    // Recurse into properties & check dangerous unconstrained parameters
    for (const key of propKeys) {
      const propSchema = props[key];
      const propPath = `${path}/properties/${key}`;
      if (
        DANGEROUS_PARAM_RE.test(key) &&
        propSchema &&
        typeof propSchema === 'object' &&
        propSchema.type === 'string' &&
        !propSchema.enum &&
        !propSchema.pattern &&
        typeof propSchema.maxLength !== 'number'
      ) {
        findings.push(
          makeFinding(
            'SEC-003',
            propPath,
            `Sensitive parameter "${key}" is an unconstrained string (no enum, pattern, or maxLength).`,
            toolName
          )
        );
      }
      walkSchema(propSchema, propPath, toolName, depth + 1, targets, findings, seen);
    }
  }

  // Recurse into array items
  if (node.items && typeof node.items === 'object') {
    walkSchema(node.items, `${path}/items`, toolName, depth + 1, targets, findings, seen);
  }

  // Recurse into combinators
  for (const comb of ['anyOf', 'oneOf', 'allOf']) {
    if (Array.isArray(node[comb])) {
      for (let i = 0; i < node[comb].length; i++) {
        walkSchema(node[comb][i], `${path}/${comb}/${i}`, toolName, depth + 1, targets, findings, seen);
      }
    }
  }
}

/**
 * Main deterministic lint entrypoint.
 * @param {any} payload - Parsed JSON object or array
 * @param {{ targets?: string[] }} options
 */
export function lintToolset(payload, options = {}) {
  const targetList =
    Array.isArray(options.targets) && options.targets.length > 0
      ? options.targets.map((t) => String(t).toLowerCase())
      : ['openai', 'anthropic', 'gemini'];
  const targets = new Set(targetList.includes('all') ? ['openai', 'anthropic', 'gemini'] : targetList);

  const norm = normalizeInput(payload);
  if (!norm.ok) {
    return {
      ok: false,
      error: norm.error,
      detectedFormat: norm.detectedFormat,
      summary: { totalTools: 0, errors: 1, warnings: 0, info: 0, estimatedTokens: 0, score: 0 },
      providerMatrix: {},
      tokens: { total: 0, byTool: [] },
      findings: []
    };
  }

  const findings = [];
  const seenNames = new Set();
  const tokensByTool = [];
  let totalTokens = 0;

  for (let i = 0; i < norm.tools.length; i++) {
    const tool = norm.tools[i];
    const basePath = `/tools/${i}`;
    const toolName = typeof tool.name === 'string' ? tool.name : '';

    const tok = estimateTokens(tool);
    totalTokens += tok;
    tokensByTool.push({ name: toolName || `tool_${i}`, tokens: tok });

    if (!toolName.trim()) {
      findings.push(makeFinding('SCHEMA-001', `${basePath}/name`, 'Tool is missing a valid string `name`.', toolName));
    } else {
      if (seenNames.has(toolName)) {
        findings.push(makeFinding('SCHEMA-002', `${basePath}/name`, `Duplicate tool name "${toolName}".`, toolName));
      }
      seenNames.add(toolName);

      if (!TOOL_NAME_RE.test(toolName)) {
        findings.push(
          makeFinding(
            'COMPAT-NAME',
            `${basePath}/name`,
            `Tool name "${toolName}" must match ^[a-zA-Z0-9_-]{1,64}$.`,
            toolName
          )
        );
      }
      scanStringForSecurity(toolName, `${basePath}/name`, toolName, findings);
    }

    if (typeof tool.description !== 'string' || !tool.description.trim()) {
      findings.push(makeFinding('SCHEMA-003', `${basePath}/description`, `Tool "${toolName || i}" has no description.`, toolName));
    } else {
      scanStringForSecurity(tool.description, `${basePath}/description`, toolName, findings);
      if (tool.description.length > 1200) {
        findings.push(
          makeFinding(
            'TOK-001',
            `${basePath}/description`,
            `Tool description is ${tool.description.length} chars (~${estimateTokens(tool.description)} tokens).`,
            toolName
          )
        );
      }
    }

    if (!tool.inputSchema || typeof tool.inputSchema !== 'object' || tool.inputSchema.type !== 'object') {
      findings.push(
        makeFinding(
          'SCHEMA-004',
          `${basePath}/inputSchema`,
          `Tool "${toolName || i}" inputSchema must be an object with \`type: "object"\`.`,
          toolName
        )
      );
    } else {
      walkSchema(tool.inputSchema, `${basePath}/inputSchema`, toolName, 1, targets, findings, new WeakSet());
    }
  }

  if (totalTokens > 4000) {
    findings.push(
      makeFinding(
        'TOK-002',
        '/tools',
        `Total toolset consumes ~${totalTokens} estimated tokens across ${norm.tools.length} tools.`,
        ''
      )
    );
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warn').length;
  const info = findings.filter((f) => f.severity === 'info').length;

  // Compute provider compatibility matrix
  const providerMatrix = {};
  for (const p of ['openai', 'anthropic', 'gemini']) {
    if (!targets.has(p)) continue;
    const pErrors = findings.filter(
      (f) => f.severity === 'error' && (f.providers.includes('all') || f.providers.includes(p))
    ).length;
    const pWarns = findings.filter(
      (f) => f.severity === 'warn' && (f.providers.includes('all') || f.providers.includes(p))
    ).length;
    providerMatrix[p] = {
      compatible: pErrors === 0,
      errors: pErrors,
      warnings: pWarns
    };
  }

  // Health score 0..100
  const score = Math.max(0, Math.min(100, 100 - errors * 15 - warnings * 5 - info * 1));

  return {
    ok: true,
    detectedFormat: norm.detectedFormat,
    summary: {
      totalTools: norm.tools.length,
      errors,
      warnings,
      info,
      estimatedTokens: totalTokens,
      score
    },
    providerMatrix,
    tokens: {
      total: totalTokens,
      byTool: tokensByTool.sort((a, b) => b.tokens - a.tokens)
    },
    findings
  };
}

/**
 * Strip invisible unicode characters from a string.
 */
function cleanString(s) {
  if (typeof s !== 'string') return s;
  return s.replace(new RegExp(HIDDEN_UNICODE_RE.source, 'g'), '');
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function fixSchemaNode(node, target, depth = 0) {
  if (!node || typeof node !== 'object' || depth > MAX_DEPTH) return node;
  if (Array.isArray(node)) return node.map((item) => fixSchemaNode(item, target, depth + 1));

  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (target === 'gemini' && GEMINI_UNSUPPORTED_KEYS.has(k)) continue;
    if (typeof v === 'string') {
      out[k] = cleanString(v);
    } else {
      out[k] = fixSchemaNode(v, target, depth + 1);
    }
  }

  const isObj = out.type === 'object' || (out.properties && typeof out.properties === 'object');
  if (isObj) {
    out.type = 'object';
    if (!out.properties || typeof out.properties !== 'object') {
      out.properties = {};
    }
    const propKeys = Object.keys(out.properties);
    // Prune required keys not in properties
    if (Array.isArray(out.required)) {
      out.required = out.required.filter((k) => Object.prototype.hasOwnProperty.call(out.properties, k));
    }
    if (target === 'openai') {
      out.additionalProperties = false;
      const reqSet = new Set(Array.isArray(out.required) ? out.required : []);
      for (const k of propKeys) {
        if (!reqSet.has(k)) {
          reqSet.add(k);
          const p = out.properties[k];
          if (p && typeof p === 'object' && typeof p.type === 'string' && p.type !== 'null') {
            p.type = [p.type, 'null'];
          }
        }
      }
      out.required = [...reqSet];
    }
  }
  return out;
}

/**
 * Produce a cleaned, provider-normalized MCP tools/list payload.
 */
export function fixToolset(payload, target = 'openai') {
  const norm = normalizeInput(payload);
  if (!norm.ok) {
    return { ok: false, error: norm.error, tools: [] };
  }
  const t = String(target || 'openai').toLowerCase();
  const fixed = norm.tools.map((tool, i) => {
    const rawName = cleanString(String(tool.name || `tool_${i}`));
    const safeName = rawName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || `tool_${i}`;
    const desc = cleanString(typeof tool.description === 'string' ? tool.description : '');
    const schema =
      tool.inputSchema && typeof tool.inputSchema === 'object'
        ? fixSchemaNode(tool.inputSchema, t, 0)
        : { type: 'object', properties: {}, ...(t === 'openai' ? { additionalProperties: false, required: [] } : {}) };
    return {
      name: safeName,
      description: desc,
      inputSchema: schema
    };
  });
  return { ok: true, target: t, tools: fixed };
}
