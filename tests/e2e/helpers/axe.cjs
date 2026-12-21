/* axe-core runner for framework and tool pages (WCAG 2.2 AA tags; zero violations). */
'use strict';
const { AxeBuilder } = require('@axe-core/playwright');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function axeViolations(page, { include } = {}) {
  let builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  return violations.map(v => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`);
}

module.exports = { TAGS, axeViolations };
