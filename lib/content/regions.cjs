/* Tool page regions (W04 proposal §7.1, plan §4.3, §14.1). Pure; used by the
   build transform in eleventy.config.cjs (an issue fails the build) and by tests.

   Order: A breadcrumb, B header, C workspace, D result, E export, F bridge,
   G education (method, example, faqs), H related (optional: omitted when no
   related tool is released), I app section. J (footer) is outside <main>.
   A released tool must have non-empty method, worked example and FAQ regions,
   because that static education is what makes the page substantial and
   crawlable without JavaScript. */
'use strict';

const ORDER = ['breadcrumb', 'header', 'workspace', 'result', 'export', 'bridge', 'education', 'related', 'app'];
const OPTIONAL = new Set(['related', 'export']);
const EDUCATION = ['method', 'example', 'faqs'];

const textOf = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** Inner HTML of the first element carrying data-region="name" (balanced on its tag name). */
function regionHtml(html, name) {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\bdata-region="${name}"[^>]*>`, 'i').exec(html);
  if (!open) return null;
  const tag = open[1].toLowerCase();
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = open.index + open[0].length;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(open.index + open[0].length, m.index);
  }
  return null;
}

function regionIssues(html, { released, hasExport = true } = {}) {
  const issues = [];
  const positions = [];
  for (const name of ORDER) {
    const at = html.search(new RegExp(`\\bdata-region="${name}"`));
    if (at === -1) {
      if (!OPTIONAL.has(name) || (name === 'export' && hasExport)) issues.push(`missing region "${name}"`);
      continue;
    }
    positions.push([name, at]);
  }
  for (let i = 1; i < positions.length; i++) {
    if (positions[i][1] < positions[i - 1][1]) issues.push(`region "${positions[i][0]}" comes before "${positions[i - 1][0]}"`);
  }
  if (!/<form\b[^>]*data-region="workspace"[^>]*\bhidden\b/i.test(html)) issues.push('the workspace form must be hidden in the static HTML (no-JS)');
  for (const name of EDUCATION) {
    const inner = regionHtml(html, name);
    if (inner === null) issues.push(`missing region "${name}"`);
    else if (released && textOf(inner).length === 0) issues.push(`region "${name}" is empty; a released tool needs method, worked example and FAQs`);
  }
  return issues;
}

module.exports = { ORDER, EDUCATION, regionHtml, regionIssues, textOf };
