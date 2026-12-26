/**
 * SARIF 2.1.0 formatter for CI / GitHub Code Scanning integration.
 */

import { RULES } from './rules.mjs';

const LEVEL_MAP = {
  error: 'error',
  warn: 'warning',
  info: 'note'
};

export function toSarif(report, artifactUri = 'mcp-tools.json') {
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
