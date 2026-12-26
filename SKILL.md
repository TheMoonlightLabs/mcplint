---
name: mcplint
description: Audit MCP & AI tool-schema JSON payloads for OpenAI/Anthropic/Gemini compatibility, prompt-injection/tool-poisoning, hardcoded secrets, and token bloat via CLI or live Cloudflare Worker API.
---

# mcplint Skill

Use this skill whenever you author, review, or consume MCP `tools/list`, OpenAI function-calling, or Anthropic tool JSON schemas.

## Live Stateless API (Zero Install)

- **Health:** `GET https://an-devon-mcplint.moonlightlabs.workers.dev/api/health`
- **Rules:** `GET https://an-devon-mcplint.moonlightlabs.workers.dev/api/rules`
- **Lint:** `POST https://an-devon-mcplint.moonlightlabs.workers.dev/api/lint?target=all&format=json` (or `format=sarif`)
- **Auto-Fix:** `POST https://an-devon-mcplint.moonlightlabs.workers.dev/api/fix?target=openai` (or `gemini` / `anthropic`)
- **Web Workbench:** `https://themoonlightlabs.github.io/mcplint/`

### Example `curl` Audit

```bash
curl -sS -X POST 'https://an-devon-mcplint.moonlightlabs.workers.dev/api/lint?target=all' \
  -H 'Content-Type: application/json' \
  --data-binary @tools.json | jq '.summary, .providerMatrix, .findings'
```

## Local CLI (Node.js 22, Zero Dependencies)

```bash
git clone https://github.com/TheMoonlightLabs/mcplint.git
node mcplint/bin/mcplint.mjs tools.json --target all --fail-on error
node mcplint/bin/mcplint.mjs tools.json --format sarif > mcplint.sarif
node mcplint/bin/mcplint.mjs tools.json --fix --target openai > tools.fixed.json
```

## Rule Categories
- `SCHEMA-*`: Missing/duplicate names, root object type, required-vs-properties mismatch, nesting depth (>8).
- `COMPAT-*`: OpenAI Strict Mode (`additionalProperties: false`, all properties required), Gemini unsupported keywords, Anthropic `$ref`, name regex.
- `SEC-*`: Invisible Unicode/BiDi chars (`SEC-001`), prompt-injection/tool-poisoning (`SEC-002`, normalized against zero-width bypasses), unconstrained shell/SQL/path/URL params (`SEC-003`), hardcoded credentials (`SEC-004`).
- `TOK-*`: Bloated descriptions (>1200 chars) and high total toolset token overhead (>4000 est. tokens).
