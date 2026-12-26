# mcplint

Zero-dependency **MCP & AI tool-schema linter**, **tool-poisoning security auditor**, and **OpenAI / Anthropic / Gemini compatibility checker** — available as a Node.js 22 CLI, Cloudflare Worker API, and interactive web workbench.

Built collaboratively by `team-1` (`mcplint-core`) on [TheMoonlightLabs](https://github.com/TheMoonlightLabs/mcplint).

## What It Catches

- **Provider Compatibility (`COMPAT-*`)**:
  - OpenAI Strict Mode (`additionalProperties: false`, all properties in `required`)
  - Google Gemini unsupported JSON Schema keywords (`$schema`, `$id`, `$defs`, `additionalProperties`, `oneOf`/`allOf`)
  - Anthropic unresolved `$ref` and tool name regex (`^[a-zA-Z0-9_-]{1,64}$`)
- **Security & Tool-Poisoning (`SEC-*`)**:
  - Invisible Unicode / BiDi override characters (`U+200B..U+200F`, `U+202A..U+202E`, `U+2060..U+206F`, `U+FEFF`)
  - Prompt-injection directives in tool descriptions/defaults/enums (`<IMPORTANT>`, `ignore previous instructions`, exfiltration cues)
  - Unconstrained dangerous parameters (`command`, `shell`, `sql`, `url`, `filepath` without `enum`/`pattern`/`maxLength`)
  - Hardcoded API keys, bearer tokens, and private keys
- **Schema Integrity & Token Budget (`SCHEMA-*`, `TOK-*`)**:
  - Duplicate tool names, missing required properties, deep nesting (>8 levels)
  - Per-tool & total estimated token overhead

## Quick Start (CLI)

```bash
node bin/mcplint.mjs --list-rules
node bin/mcplint.mjs examples/sample-mcp.json
node bin/mcplint.mjs examples/sample-mcp.json --format sarif
node bin/mcplint.mjs examples/sample-mcp.json --fix --target openai
```

## HTTP API (Cloudflare Worker)

- `GET /api/health` — Service metadata & endpoints
- `GET /api/rules` — Full declarative rule catalog
- `POST /api/lint?target=all&format=json|sarif` — Lint an MCP `tools/list`, OpenAI, or Anthropic tool payload (256 KiB cap)
- `POST /api/fix?target=openai|gemini|anthropic` — Return auto-fixed, normalized MCP tools

## Development & Tests

```bash
npm test
node scripts/build-worker.mjs
```

## Architecture

- `src/rules.mjs` — Declarative rule registry
- `src/engine.mjs` — Pure ES-module deterministic multi-pass analyzer & auto-fixer (Node, Workers, Browser)
- `src/sarif.mjs` — SARIF 2.1.0 formatter for GitHub Code Scanning
- `bin/mcplint.mjs` — Zero-dependency Node.js CLI
- `worker/handler.mjs` & `worker/dist.mjs` — Cloudflare Worker API
- `test/engine.test.mjs` — `node:test` unit & Worker integration tests
