/* Release rehearsal (Wave 1). One local build with EQUALIZE_REHEARSE=1, in
   which preview pages are built as released. Every preview tool and guide
   must then pass release-level validation (the build fails otherwise), be
   listed on its hub and in the sitemap, and fit the plan §13 budgets, so a
   page is known to be releasable before its release commit. Production
   builds still leave preview pages out (skeleton and discovery tests). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildSite, urlExists } = require('../helpers/builds.cjs');
const fw = require('../helpers/framework.cjs');
const paths = require('../helpers/paths.cjs');

const SRC = path.join(__dirname, '..', '..', 'src');

/** Preview tools and guides, from the front matter of every template under
    src/tools/ and src/guides/ (a guide may sit beside its tool, as guide.njk):
    [{ type, url, file }]. "_" folders (the copy-me template) are skipped. */
function previewPages() {
  const matter = require('gray-matter');
  const found = [];
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.name.startsWith('_') ? []
    : entry.isDirectory() ? walk(path.join(dir, entry.name)) : entry.name.endsWith('.njk') ? [path.join(dir, entry.name)] : []);
  for (const file of ['tools', 'guides'].map(d => path.join(SRC, d)).filter(fs.existsSync).flatMap(walk)) {
    const data = matter(fs.readFileSync(file, 'utf8')).data;
    if (['tool', 'guide'].includes(data.type) && data.release && data.release.status === 'preview' && data.permalink) {
      found.push({ type: data.type, url: data.permalink, file: path.relative(SRC, file) });
    }
  }
  return found;
}

let site;
test.before(() => { site = buildSite({ EQUALIZE_REHEARSE: '1' }, 'rehearse'); });
test.after(() => site && site.cleanup());

test('rehearsal: every preview tool and guide builds as released', () => {
  const pages = previewPages();
  for (const page of pages) assert.ok(urlExists(site, page.url), `${page.file} → ${page.url} not built`);
});

test('rehearsal: each is listed on its hub and in the sitemap', () => {
  const hubs = { tool: 'tools/index.html', guide: 'guides/index.html' };
  const sitemap = site.read('sitemap.xml');
  for (const page of previewPages()) {
    assert.ok(site.exists(hubs[page.type]), `no ${page.type} hub for ${page.url}`);
    assert.match(site.read(hubs[page.type]), new RegExp(`href="${page.url}"`), `${page.url} not on its hub`);
    assert.match(sitemap, new RegExp(`<loc>[^<]*${page.url}</loc>`), `${page.url} not in the sitemap`);
  }
});

test('production: no file of a preview tool or guide is built, its code included', () => {
  for (const page of previewPages()) {
    const folder = path.join(paths.SITE, page.url);
    assert.ok(!fs.existsSync(folder), `${page.url} is in the production build: ${fs.existsSync(folder) ? fs.readdirSync(folder).join(', ') : ''}`);
  }
});

test('rehearsal: every tool page, preview ones included, within plan §13 budgets', () => {
  assert.deepEqual(fw.budgetIssues(site.dir, site.files()), []);
});
