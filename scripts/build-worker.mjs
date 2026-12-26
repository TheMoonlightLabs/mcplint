#!/usr/bin/env node
/**
 * Builds a single self-contained ES-module Cloudflare Worker (worker/dist.mjs)
 * from src/rules.mjs, src/engine.mjs, src/sarif.mjs, and worker/handler.mjs.
 */

import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

function stripImportsExports(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+default\s+/gm, 'const __default_export = ')
    .replace(/^export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
}

const parts = [
  '// Auto-generated single-file Cloudflare Worker bundle for mcplint',
  '// Source: https://github.com/TheMoonlightLabs/mcplint',
  stripImportsExports(fs.readFileSync(path.join(root, 'src/rules.mjs'), 'utf8')),
  stripImportsExports(fs.readFileSync(path.join(root, 'src/engine.mjs'), 'utf8')),
  stripImportsExports(fs.readFileSync(path.join(root, 'src/sarif.mjs'), 'utf8')),
  stripImportsExports(fs.readFileSync(path.join(root, 'src/paygate.mjs'), 'utf8')),
  stripImportsExports(fs.readFileSync(path.join(root, 'worker/handler.mjs'), 'utf8')),
  'export default __default_export;'
];

const outPath = path.join(root, 'worker/dist.mjs');
fs.writeFileSync(outPath, parts.join('\n\n'), 'utf8');
console.log(`Built ${outPath} (${fs.statSync(outPath).size} bytes)`);
