/* Eleventy build for equalizeapp.com.

   Only .njk files in src/ are templates. Everything else listed below is
   copied byte-for-byte, so app-link association files, referral/invitation
   pages, campaign pages and scripts are never transformed by the build.
   Output: _site/ (served by Vercel; see vercel.json).

   Phase 1 framework (docs/w05-phase1-framework-plan.md §3):
   - runtime modules and styles are copied by extension-limited globs, so a new
     tool or core never edits this file, and stray files (READMEs, tests, data)
     are never served;
   - every content page (front matter `type`) is validated at build time; an
     error fails the build (lib/content/validate.cjs);
   - draft and preview pages are gated by release state (lib/content/release.cjs),
     via a preprocessor that runs before collections are formed;
   - src/dev/ (gallery, fixtures) is built only with EQUALIZE_DEV=1, never on Vercel;
   - discovery (hubs, related, breadcrumbs, footer, canonical, JSON-LD, sitemap)
     is derived from front matter by lib/content/discovery.cjs;
   - every built tool page is checked for its regions (lib/content/regions.cjs);
   - served ES modules (/js/, /tools/, /dev/) are minified after the build
     (decision D-2, lib/build/minify.cjs); source files keep their comments. */
'use strict';

const build = require('./src/_data/build.js');
const categories = require('./src/_data/categories.js');
const schema = require('./src/_data/contentSchema.js');
const { validateContent, formatIssues } = require('./lib/content/validate.cjs');
const { isBuilt, statusOf, effectiveStatus, builtToolFolders } = require('./lib/content/release.cjs');
const discovery = require('./lib/content/discovery.cjs');
const { regionIssues } = require('./lib/content/regions.cjs');
const guideContent = require('./lib/content/guide.cjs');
const site = require('./src/_data/site.js');
const bridge = require('./src/_data/bridge.js');
const icons = require('./src/_data/icons.js');
const { minifyTree } = require('./lib/build/minify.cjs');

const PASSTHROUGH = [
  // App links: must stay byte-identical and at these exact paths.
  '.well-known',
  // Household invitation / referral and campaign pages (standalone HTML + JS).
  'join', 'challenge', 'v',
  // Shared assets and scripts.
  'images', 'styles.css', 'script.js', 'analytics.js', 'store-links.js',
  'link-fallback.js', 'link-fallback.css',
  // Icons, manifest, crawler file.
  'favicon.ico', 'favicon-96x96.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'site.webmanifest', 'robots.txt'
];

// Framework runtime files (served under /css/, /js/, /tools/). Extension-limited:
// tool folders hold index.njk (template) plus tool.js, messages.js, print-model.js
// and optional tool-print.css. `_template/` and data files (*.11tydata.*) are never copied.
// A tool folder is copied only when its page is built in this mode (release.cjs).
const FRAMEWORK_PASSTHROUGH = [
  'src/css/**/*.{css,png,svg}',
  'src/js/**/*.{js,mjs}'
];
const toolPassthrough = slug => `src/tools/${slug}/**/*.{js,mjs,css}`;
// Dev-only runtime files (gallery and fixture tools), copied only when src/dev/ is built.
const DEV_PASSTHROUGH = 'src/dev/**/*.{js,mjs,css}';

module.exports = function (eleventyConfig) {
  for (const path of PASSTHROUGH) eleventyConfig.addPassthroughCopy(`src/${path}`);
  for (const glob of FRAMEWORK_PASSTHROUGH) eleventyConfig.addPassthroughCopy(glob);
  for (const slug of builtToolFolders('src/tools', build)) eleventyConfig.addPassthroughCopy(toolPassthrough(slug));
  eleventyConfig.addWatchTarget('data/');
  eleventyConfig.addWatchTarget('lib/');

  // D-2: minify the copied modules in place, once everything is written. A
  // syntax error fails the build. Not done with EQUALIZE_NO_MINIFY=1 (local only).
  // `directories.output` honours --output (the e2e and evidence builds use it);
  // `dir.output` would always say _site.
  if (build.minify) eleventyConfig.on('eleventy.after', ({ directories }) => { minifyTree(directories.output); });

  if (build.dev) eleventyConfig.addPassthroughCopy(DEV_PASSTHROUGH);
  else eleventyConfig.ignores.add('src/dev/**');
  // The copy-me tool folder is documentation, never a page (plan §3).
  eleventyConfig.ignores.add('src/tools/_template/**');

  // Every content page (front matter `type`) is registered, then skipped unless
  // its release state is built in this mode (lib/content/release.cjs). Skipped
  // pages are never written and never reach collections, hubs or the sitemap.
  const registry = [];
  eleventyConfig.on('eleventy.before', () => { registry.length = 0; });
  eleventyConfig.addPreprocessor('release', 'njk', data => {
    if (data.type === undefined) return undefined;
    // Release rehearsal (local only, lib/content/release.cjs): a real preview page
    // is built as released. Dev fixtures keep their own status.
    const status = /^\/dev\//.test(String(data.permalink || '')) ? statusOf(data) : effectiveStatus(statusOf(data), data.build);
    if (status !== statusOf(data)) data.release = { ...data.release, status };
    registry.push({ inputPath: data.page.inputPath, data });
    return isBuilt(statusOf(data), data.build) ? undefined : false;
  });

  // Build-time validation of ALL registered content (plan §4.3), built or not,
  // so cross-references to unreleased pages are checked. Errors fail the build.
  eleventyConfig.addCollection('content', api => {
    const { errors, warnings } = validateContent(registry, {
      schema, categories,
      // The approved app-bridge copy bank (W04 §2.5, src/_data/bridge.js).
      bridgeKeys: new Set(Object.keys(bridge)),
      icons: new Set(Object.keys(icons)),
      today: new Date().toISOString().slice(0, 10)
    });
    if (warnings.length) console.warn('[content] warnings:\n' + formatIssues(warnings));
    if (errors.length) throw new Error('Content validation failed:\n' + formatIssues(errors));
    return api.getAll().filter(item => item.data.type !== undefined);
  });

  /* ---------- Discovery (plan §5, §6): built items only; surfaces list released ones ---------- */
  const items = list => (list || []).filter(i => i.data && i.data.type !== undefined);
  eleventyConfig.addFilter('hubFor', (list, lists, url) => discovery.hubFor(items(list), lists, url));
  eleventyConfig.addFilter('inSpace', (list, url) => discovery.inSpace(items(list), url));
  eleventyConfig.addFilter('releasedTools', list => discovery.releasedTools(items(list), categories));
  eleventyConfig.addFilter('releasedGuides', list => discovery.releasedGuides(items(list)));
  eleventyConfig.addFilter('toolsByCategory', (tools, cats) => discovery.toolsByCategory(tools, cats));
  eleventyConfig.addFilter('relatedTools', (tool, url, tools) => discovery.relatedTools({ url, data: { tool } }, tools, categories));
  eleventyConfig.addFilter('relatedGuides', (tool, guides) => discovery.relatedGuides({ data: { tool } }, guides));
  eleventyConfig.addFilter('guideTools', (guide, tools) => discovery.guideTools({ data: { guide } }, tools));
  eleventyConfig.addFilter('guidesByIds', (guide, guides, url) => discovery.guidesByIds({ url, data: { guide } }, guides));
  eleventyConfig.addFilter('toolById', (tools, id) => (tools || []).find(t => t.data.tool.id === id));
  eleventyConfig.addFilter('guideBody', html => guideContent.guideBody(html));
  eleventyConfig.addFilter('breadcrumbs', (data, url, hubs) => discovery.breadcrumbs(data, url, hubs));
  eleventyConfig.addFilter('jsonLdBlocks', (data, url, hubs) => discovery.jsonLdBlocks(data, url, { site, hubs }));
  eleventyConfig.addFilter('jsonLdText', discovery.jsonLdText);
  eleventyConfig.addFilter('displayDate', discovery.displayDate);
  eleventyConfig.addFilter('contentSitemapEntries', list => discovery.contentSitemapEntries(items(list), site));
  eleventyConfig.addFilter('isoDate', value => require('./lib/content/validate.cjs').isoDate(value));
  eleventyConfig.addFilter('absoluteUrl', url => site.url + url);
  eleventyConfig.addFilter('categoryById', (cats, id) => cats.find(c => c.id === id));
  eleventyConfig.addFilter('isDevUrl', url => /^\/dev\//.test(url || ''));
  eleventyConfig.addFilter('head', (list, n) => (list || []).slice(0, n));
  eleventyConfig.addFilter('printPageStyle', (tool, url, h1) => printPageStyle(tool, url, h1));
  eleventyConfig.addCollection('releasedTools', api => discovery.releasedTools(items(api.getAll()), categories));
  eleventyConfig.addCollection('releasedGuides', api => discovery.releasedGuides(items(api.getAll())));

  // Inline SVG icons (src/_data/icons.js), decorative: hidden from assistive technology.
  eleventyConfig.addShortcode('icon', name => {
    if (!Object.hasOwn(icons, name)) throw new Error(`Unknown icon "${name}"`);
    return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
  });

  // The tool layout's region check (plan §4.3): a missing, misordered or (when
  // released) empty education region fails the build.
  // The guide layout's substance check (W04 §8; plan §7 rule 4).
  eleventyConfig.addTransform('guide-regions', function (content) {
    if (!String(this.page.outputPath || '').endsWith('.html') || !content.includes('data-layout="guide"')) return content;
    const released = /data-layout="guide"[^>]*data-release="released"/.test(content);
    const issues = guideContent.guideIssues(content, { released });
    if (issues.length) throw new Error(`Guide regions in ${this.page.inputPath}:\n  ` + issues.join('\n  '));
    return content;
  });

  eleventyConfig.addTransform('tool-regions', function (content) {
    if (!String(this.page.outputPath || '').endsWith('.html') || !content.includes('data-layout="tool"')) return content;
    const released = /data-layout="tool"[^>]*data-release="released"/.test(content);
    const issues = regionIssues(content, { released, hasExport: content.includes('data-region="export"') });
    if (issues.length) throw new Error(`Tool regions in ${this.page.inputPath}:\n  ` + issues.join('\n  '));
    return content;
  });

  // Pages opt in to sitemap.xml with front matter: sitemap: { order, lastmod: "YYYY-MM-DD" }.
  eleventyConfig.addFilter('sitemapEntries', items => items
    .filter(item => item.data.sitemap && /^\d{4}-\d{2}-\d{2}$/.test(String(item.data.sitemap.lastmod)))
    .sort((a, b) => a.data.sitemap.order - b.data.sitemap.order));

  return {
    dir: { input: 'src', includes: '_includes', data: '_data', output: '_site' },
    templateFormats: ['njk'],
    htmlTemplateEngine: false,
    markdownTemplateEngine: false
  };
};

/* Print footer (plan §10.4; W04-P03 §2.3): custom properties do not reach
   @page margin boxes, so each tool page gets a tiny inline @page rule built from
   its own front matter (static, no user data). The in-flow endnote repeats the
   URL for browsers without margin boxes. CSS strings are escaped, and "<" can
   never close the <style> element. */
function cssString(text) {
  return '"' + String(text).replace(/[\\"]/g, c => '\\' + c).replace(/[\n\r]/g, ' ').replace(/</g, '\\3C ') + '"';
}
function printPageStyle(tool, url, h1) {
  const name = (tool && tool.printName) || String(h1).charAt(0).toLowerCase() + String(h1).slice(1);
  const address = site.url.replace(/^https:\/\//, '') + url;
  const boxes = `@bottom-left{content:url("/css/print/mark.svg") "  Equalize"}@bottom-center{content:${cssString(address + ' · Made with Equalize\u2019s free ' + name)}}@bottom-right{content:"Page " counter(page) " of " counter(pages)}`;
  return `@page{${boxes}}@page landscape{${boxes}}`;
}

module.exports.PASSTHROUGH = PASSTHROUGH;
module.exports.DEV_PASSTHROUGH = DEV_PASSTHROUGH;
module.exports.printPageStyle = printPageStyle;
module.exports.FRAMEWORK_PASSTHROUGH = FRAMEWORK_PASSTHROUGH;
module.exports.toolPassthrough = toolPassthrough;
