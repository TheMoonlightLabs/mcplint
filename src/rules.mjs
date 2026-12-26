/**
 * Declarative rule catalog for mcplint.
 * Every diagnostic references a stable ruleId from this registry.
 */

export const RULES = {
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

export function listRules() {
  return Object.values(RULES);
}
