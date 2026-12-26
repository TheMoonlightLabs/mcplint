import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { lintToolset, fixToolset } from "../src/engine.mjs";
import { toSarif } from "../src/sarif.mjs";

const sampleMcp = JSON.parse(readFileSync(new URL("../examples/sample-mcp.json", import.meta.url), "utf8"));

test("lintToolset detects security and provider compatibility issues in sample-mcp.json", () => {
  const report = lintToolset(sampleMcp);
  assert.equal(report.summary.errors > 0, true);
  assert.ok(report.findings.length >= 4);
  const ids = new Set(report.findings.map((f) => f.ruleId));
  assert.ok(ids.has("SEC-002"));
  assert.ok(ids.has("COMPAT-OAI-001"));
  assert.ok(ids.has("COMPAT-GEM-001"));
  assert.ok(ids.has("SEC-003"));
});

test("fixToolset resolves auto-fixable OpenAI/Gemini schema issues", () => {
  const cloned = structuredClone(sampleMcp);
  const fixed = fixToolset(cloned, "openai");
  assert.equal(fixed.tools[0].inputSchema.additionalProperties, false);
});

test("toSarif produces valid SARIF 2.1.0 output", () => {
  const report = lintToolset(sampleMcp);
  const sarif = toSarif(report, "examples/sample-mcp.json");
  assert.equal(sarif.version, "2.1.0");
  assert.ok(Array.isArray(sarif.runs));
  assert.equal(sarif.runs.length, 1);
  assert.equal(sarif.runs[0].results.length, report.findings.length);
  assert.ok(sarif.runs[0].tool.driver.rules.length > 0);
});

test("CLI outputs valid JSON and SARIF and exits 1 on errors", () => {
  let exitCode = 0;
  let stdout = "";
  try {
    stdout = execFileSync("node", ["bin/mcplint.mjs", "examples/sample-mcp.json", "--format", "sarif"], {
      encoding: "utf8",
    });
  } catch (err) {
    exitCode = err.status;
    stdout = err.stdout;
  }
  assert.equal(exitCode, 1);
  const parsed = JSON.parse(stdout);
  assert.equal(parsed.version, "2.1.0");
});
