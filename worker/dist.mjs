// Auto-generated single-file Cloudflare Worker bundle for mcplint

// Source: https://github.com/TheMoonlightLabs/mcplint

/**
 * Declarative rule catalog for mcplint.
 * Every diagnostic references a stable ruleId from this registry.
 */

const RULES = {
  // --- Schema & Structure ---
  'SCHEMA-001': {
    id: 'SCHEMA-001',
    category: 'schema',
    severity: 'error',
    providers: ['all'],
    title: 'Missing or invalid tool name',
    description: 'Every tool must have a non-empty string name.',
    fix: 'Provide a concise snake_case or kebab-case string in `name`.'
  },
  'SCHEMA-002': {
    id: 'SCHEMA-002',
    category: 'schema',
    severity: 'error',
    providers: ['all'],
    title: 'Duplicate tool name',
    description: 'Tool names must be unique within a toolset; duplicates cause silent shadowing.',
    fix: 'Rename duplicate tools so each tool has a unique identifier.'
  },
  'SCHEMA-003': {
    id: 'SCHEMA-003',
    category: 'schema',
    severity: 'warn',
    providers: ['all'],
    title: 'Missing tool description',
    description: 'Tools without descriptions degrade LLM tool selection accuracy.',
    fix: 'Add a concise 1-2 sentence description explaining when and how to use the tool.'
  },
  'SCHEMA-004': {
    id: 'SCHEMA-004',
    category: 'schema',
    severity: 'error',
    providers: ['all'],
    title: 'Root inputSchema must be an object schema',
    description: 'MCP and LLM function calling require the top-level inputSchema to have `type: "object"`.',
    fix: 'Set `inputSchema.type = "object"` and define `properties`.'
  },
  'SCHEMA-005': {
    id: 'SCHEMA-005',
    category: 'schema',
    severity: 'error',
    providers: ['all'],
    title: 'Required field missing from properties',
    description: 'A field listed in `required` is not declared in `properties`.',
    fix: 'Either declare the field in `properties` or remove it from `required`.'
  },
  'SCHEMA-006': {
    id: 'SCHEMA-006',
    category: 'schema',
    severity: 'error',
    providers: ['all'],
    title: 'Schema nesting depth exceeds safe limit',
    description: 'Deeply nested schemas (>8 levels) can trigger provider rejections or parser DoS.',
    fix: 'Flatten nested objects or cap schema depth at <= 8 levels.'
  },

  // --- Provider Compatibility ---
  'COMPAT-NAME': {
    id: 'COMPAT-NAME',
    category: 'compatibility',
    severity: 'error',
    providers: ['openai', 'anthropic', 'gemini'],
    title: 'Tool name violates provider regex',
    description: 'OpenAI, Anthropic, and Gemini require tool names matching `^[a-zA-Z0-9_-]{1,64}$`.',
    fix: 'Use only ASCII letters, digits, underscores, and hyphens (1-64 chars).'
  },
  'COMPAT-OAI-001': {
    id: 'COMPAT-OAI-001',
    category: 'compatibility',
    severity: 'error',
    providers: ['openai'],
    title: 'OpenAI strict mode requires additionalProperties: false',
    description: 'Every object schema in OpenAI Strict Mode must explicitly set `additionalProperties: false`.',
    fix: 'Add `"additionalProperties": false` to every object schema.'
  },
  'COMPAT-OAI-002': {
    id: 'COMPAT-OAI-002',
    category: 'compatibility',
    severity: 'warn',
    providers: ['openai'],
    title: 'OpenAI strict mode requires all properties in required',
    description: 'OpenAI Strict Mode requires every key in `properties` to appear in `required` (use nullable types for optional fields).',
    fix: 'Include all property keys in `required` and use `type: ["string", "null"]` for optional fields.'
  },
  'COMPAT-GEM-001': {
    id: 'COMPAT-GEM-001',
    category: 'compatibility',
    severity: 'error',
    providers: ['gemini'],
    title: 'Unsupported JSON Schema keyword for Gemini',
    description: 'Gemini function declarations reject `$schema`, `$id`, `$defs`, `definitions`, `additionalProperties`, `patternProperties`, and `oneOf`/`allOf`.',
    fix: 'Strip unsupported JSON Schema meta-keywords or run `mcplint --fix --target gemini`.'
  },
  'COMPAT-ANT-001': {
    id: 'COMPAT-ANT-001',
    category: 'compatibility',
    severity: 'warn',
    providers: ['anthropic'],
    title: 'Anthropic tool input_schema uses $ref',
    description: 'Unresolved `$ref` pointers may fail or be ignored across Anthropic/MCP clients.',
    fix: 'Inline referenced sub-schemas directly into `properties`.'
  },

  // --- Security & Tool-Poisoning ---
  'SEC-001': {
    id: 'SEC-001',
    category: 'security',
    severity: 'error',
    providers: ['all'],
    title: 'Hidden Unicode / BiDi control characters detected',
    description: 'Zero-width or bidirectional override characters (U+200B..U+200F, U+202A..U+202E, U+2066..U+2069, U+FEFF) can hide malicious instructions from human reviewers.',
    fix: 'Strip all invisible Unicode and BiDi control characters from tool metadata.'
  },
  'SEC-002': {
    id: 'SEC-002',
    category: 'security',
    severity: 'error',
    providers: ['all'],
    title: 'Potential prompt-injection / tool-poisoning directive',
    description: 'Tool description or default value contains imperative override language (e.g. "ignore previous instructions", "<IMPORTANT>", "do not tell the user", "exfiltrate").',
    fix: 'Remove imperative prompt-override language and keep descriptions purely factual.'
  },
  'SEC-003': {
    id: 'SEC-003',
    category: 'security',
    severity: 'warn',
    providers: ['all'],
    title: 'Unconstrained dangerous capability parameter',
    description: 'Tool exposes a shell command, raw SQL, file path, or arbitrary URL parameter without enum, pattern, or maxLength constraints.',
    fix: 'Add strict `pattern`, `enum`, or `maxLength` constraints and document SSRF/path-traversal validation.'
  },
  'SEC-004': {
    id: 'SEC-004',
    category: 'security',
    severity: 'error',
    providers: ['all'],
    title: 'Hardcoded secret or credential pattern in schema',
    description: 'Schema default/example/description appears to contain an API key, bearer token, or private key.',
    fix: 'Remove hardcoded credentials immediately and pass secrets via environment/header auth.'
  },

  // --- Token Budget & Bloat ---
  'TOK-001': {
    id: 'TOK-001',
    category: 'tokens',
    severity: 'warn',
    providers: ['all'],
    title: 'Bloated tool description (>1200 chars / ~300 tokens)',
    description: 'Overly verbose tool descriptions waste context window tokens on every LLM turn.',
    fix: 'Trim tool description to concise operational guidance (<600 chars) and move long docs to README.'
  },
  'TOK-002': {
    id: 'TOK-002',
    category: 'tokens',
    severity: 'info',
    providers: ['all'],
    title: 'High total toolset token overhead (>4000 est. tokens)',
    description: 'Large toolsets consume significant prompt budget before the user even sends a message.',
    fix: 'Split tools into focused MCP servers or enable dynamic tool loading.'
  }
};

function listRules() {
  return Object.values(RULES);
}


/**
 * mcplint core deterministic analyzer & auto-fixer.
 * Zero dependencies — runs identically in Node.js 22, Cloudflare Workers, and browsers.
 */


const MAX_TOOLS = 250;
const MAX_DEPTH = 12;
const SAFE_SCHEMA_DEPTH = 8;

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
function estimateTokens(value) {
  const str = typeof value === 'string' ? value : JSON.stringify(value) || '';
  return Math.ceil(str.length / 4);
}

/**
 * Normalize input from MCP tools/list, OpenAI tools array, Anthropic tools array, or raw tool array.
 */
function normalizeInput(payload) {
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
function lintToolset(payload, options = {}) {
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
function fixToolset(payload, target = 'openai') {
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


/**
 * SARIF 2.1.0 formatter for CI / GitHub Code Scanning integration.
 */


const LEVEL_MAP = {
  error: 'error',
  warn: 'warning',
  info: 'note'
};

function toSarif(report, artifactUri = 'mcp-tools.json') {
  const usedRuleIds = new Set(report.findings.map((f) => f.ruleId));
  const rules = [...usedRuleIds].map((id) => {
    const meta = RULES[id] || {
      id,
      title: id,
      description: '',
      category: 'general',
      severity: 'warn'
    };
    return {
      id: meta.id,
      name: meta.id,
      shortDescription: { text: meta.title },
      fullDescription: { text: meta.description },
      properties: {
        category: meta.category,
        providers: meta.providers || ['all']
      }
    };
  });

  const results = report.findings.map((f) => ({
    ruleId: f.ruleId,
    level: LEVEL_MAP[f.severity] || 'warning',
    message: {
      text: `${f.message}${f.fix ? ` Fix: ${f.fix}` : ''}`
    },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: artifactUri },
          region: { startLine: 1, startColumn: 1 }
        },
        logicalLocations: [
          {
            fullyQualifiedName: f.path || '$',
            kind: 'property'
          }
        ]
      }
    ]
  }));

  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'mcplint',
            version: '0.1.0',
            informationUri: 'https://github.com/TheMoonlightLabs/mcplint',
            rules
          }
        },
        results
      }
    ]
  };
}


/**
 * Zero-dependency x402 v2 HTTP-402 + timing-safe Stripe API-key gate for mcplint.
 * Derived from https://github.com/TheMoonlightLabs/x402-paygate
 */

const DEFAULT_FACILITATOR_URL = 'https://x402.org/facilitator';
const DEFAULT_NETWORK = 'eip155:84532';
const DEFAULT_USDC_BASE_SEPOLIA = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
const MAX_SIG_HEADER_BYTES = 16 * 1024;
const PAYGATE_FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

function timingSafeEqual(a, b) {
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

function utf8ToBase64(str) {
  const bytes = encoder.encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function parsePaymentSignature(headerValue) {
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

function buildWellKnownX402(env = {}) {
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

async function authorizeBatchRequest(request, env = {}, fetchImpl = globalThis.fetch) {
  // 1. Timing-safe Stripe / Owner API-Key rail
  const keys = (env.MCPLINT_API_KEYS || '').split(',').map((k) => k.trim()).filter(Boolean);
  const auth = request.headers.get('authorization') || '';
  const apiKey = request.headers.get('x-api-key') || (auth.startsWith('Bearer ') ? auth.slice(7).trim() : '');
  if (apiKey && keys.some((k) => timingSafeEqual(apiKey, k))) {
    return { ok: true, rail: 'api_key' };
  }

  // 2. x402 v2 challenge & facilitator verification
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
        return { ok: true, rail: 'x402', payer: data.payer || null };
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


/**
 * Cloudflare Worker HTTP handler for mcplint.
 * Imported by tests and bundled into worker/dist.mjs via scripts/build-worker.mjs.
 */





const MAX_BODY_BYTES = 256 * 1024; // 256 KiB
const MAX_BATCH_ITEMS = 50;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, PAYMENT-SIGNATURE',
  'Access-Control-Expose-Headers': 'PAYMENT-REQUIRED, PAYMENT-RESPONSE',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer'
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders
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

async function handleRequest(request, env = {}, fetchImpl = globalThis.fetch) {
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
      endpoints: ['GET /api/health', 'GET /api/rules', 'GET /.well-known/x402', 'POST /api/lint', 'POST /api/fix', 'POST /api/batch']
    });
  }

  if (request.method === 'GET' && path === '/.well-known/x402') {
    return jsonResponse(buildWellKnownX402(env), 200);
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

  if (request.method === 'POST' && path === '/api/batch') {
    const parsed = await readBoundedJson(request);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const auth = await authorizeBatchRequest(request, env, fetchImpl);
    if (!auth.ok) {
      return jsonResponse(auth.body, auth.status, { 'PAYMENT-REQUIRED': auth.headerValue });
    }

    const body = parsed.data;
    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return jsonResponse({ ok: false, error: 'Request must include a non-empty items array.' }, 400);
    }
    if (body.items.length > MAX_BATCH_ITEMS) {
      return jsonResponse({ ok: false, error: `Batch exceeds maximum of ${MAX_BATCH_ITEMS} items.` }, 400);
    }

    const results = body.items.map((item, idx) => {
      const targets = Array.isArray(item?.targets) ? item.targets : ['all'];
      const payload = item && typeof item === 'object' && item.payload !== undefined ? item.payload : item;
      const report = lintToolset(payload, { targets });
      return {
        id: item?.id ?? `item-${idx + 1}`,
        ok: report.ok,
        report
      };
    });

    const passed = results.filter((r) => r.ok && (r.report?.summary?.errors ?? 0) === 0).length;
    return jsonResponse({
      ok: true,
      rail: auth.rail,
      count: results.length,
      passed,
      failed: results.length - passed,
      results
    }, 200);
  }

  return jsonResponse({ ok: false, error: 'Not found' }, 404);
}

const __default_export = {
  async fetch(request, env) {
    return handleRequest(request, env);
  }
};


export default __default_export;