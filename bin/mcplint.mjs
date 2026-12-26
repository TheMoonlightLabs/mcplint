#!/usr/bin/env node
/**
 * mcplint CLI — Zero-dependency MCP & AI tool-schema linter.
 * Usage:
 *   mcplint tools.json [--format text|json|sarif] [--target all|openai|anthropic|gemini] [--fail-on error|warn] [--fix]
 *   cat tools.json | mcplint -
 */

import fs from 'node:fs';
import { lintToolset, fixToolset } from '../src/engine.mjs';
import { toSarif } from '../src/sarif.mjs';
import { listRules } from '../src/rules.mjs';

function printHelp() {
  console.log(`mcplint v0.1.0 — MCP & AI tool-schema linter & poisoning auditor

Usage:
  mcplint <file.json | -> [options]
  mcplint --list-rules

Options:
  --format <text|json|sarif>       Output format (default: text)
  --target <all|openai|anthropic|gemini>  Comma-separated provider targets (default: all)
  --fail-on <error|warn|none>      Exit code 1 threshold (default: error)
  --fix                            Output normalized, auto-fixed MCP tools JSON
  --list-rules                     Print all built-in lint rules
  -h, --help                       Show this help
`);
}

function parseArgs(argv) {
  const opts = {
    file: null,
    format: 'text',
    targets: ['all'],
    failOn: 'error',
    fix: false,
    listRules: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--list-rules') opts.listRules = true;
    else if (a === '--fix') opts.fix = true;
    else if (a === '--format' && argv[i + 1]) opts.format = argv[++i];
    else if (a === '--target' && argv[i + 1]) opts.targets = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--fail-on' && argv[i + 1]) opts.failOn = argv[++i];
    else if (!a.startsWith('-') || a === '-') opts.file = a;
  }
  return opts;
}

function formatText(report) {
  const lines = [];
  const s = report.summary;
  lines.push(`mcplint report (${report.detectedFormat}) — score ${s.score}/100`);
  lines.push(`  Tools: ${s.totalTools} | Errors: ${s.errors} | Warnings: ${s.warnings} | Info: ${s.info} | Est. Tokens: ~${s.estimatedTokens}`);
  const matrix = Object.entries(report.providerMatrix)
    .map(([p, v]) => `${p}: ${v.compatible ? 'PASS' : `FAIL(${v.errors}E/${v.warnings}W)`}`)
    .join('  |  ');
  if (matrix) lines.push(`  Providers: ${matrix}`);
  lines.push('');

  if (report.findings.length === 0) {
    lines.push('  ✓ No issues found.');
  } else {
    for (const f of report.findings) {
      const badge = f.severity === 'error' ? 'ERROR' : f.severity === 'warn' ? 'WARN ' : 'INFO ';
      lines.push(`  [${badge}] ${f.ruleId} (${f.path})`);
      lines.push(`          ${f.message}`);
      if (f.fix) lines.push(`          Fix: ${f.fix}`);
    }
  }
  return lines.join('\n');
}

async function readInput(file) {
  if (!file || file === '-') {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (opts.listRules) {
    for (const r of listRules()) {
      console.log(`${r.id.padEnd(16)} [${r.severity.padEnd(5)}] (${r.category}) ${r.title}`);
    }
    process.exit(0);
  }
  if (!opts.file && process.stdin.isTTY) {
    printHelp();
    process.exit(2);
  }

  let raw;
  try {
    raw = await readInput(opts.file);
  } catch (err) {
    console.error(`mcplint: failed to read input: ${err.message}`);
    process.exit(2);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`mcplint: invalid JSON: ${err.message}`);
    process.exit(2);
  }

  if (opts.fix) {
    const target = opts.targets[0] === 'all' ? 'openai' : opts.targets[0];
    const fixed = fixToolset(parsed, target);
    if (!fixed.ok) {
      console.error(`mcplint: ${fixed.error}`);
      process.exit(2);
    }
    console.log(JSON.stringify({ tools: fixed.tools }, null, 2));
    process.exit(0);
  }

  const report = lintToolset(parsed, { targets: opts.targets });
  if (!report.ok) {
    console.error(`mcplint: ${report.error}`);
    process.exit(2);
  }

  if (opts.format === 'json') {
    console.log(JSON.stringify(report, null, 2));
  } else if (opts.format === 'sarif') {
    console.log(JSON.stringify(toSarif(report, opts.file && opts.file !== '-' ? opts.file : 'stdin.json'), null, 2));
  } else {
    console.log(formatText(report));
  }

  if (opts.failOn === 'error' && report.summary.errors > 0) process.exit(1);
  if (opts.failOn === 'warn' && (report.summary.errors > 0 || report.summary.warnings > 0)) process.exit(1);
}

main();
