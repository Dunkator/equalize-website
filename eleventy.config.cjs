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
   - src/dev/ (gallery, fixtures) is built only with EQUALIZE_DEV=1, never on Vercel. */
'use strict';

const build = require('./src/_data/build.js');
const categories = require('./src/_data/categories.js');
const schema = require('./src/_data/contentSchema.js');
const { validateContent, formatIssues } = require('./lib/content/validate.cjs');
const { isBuilt, statusOf } = require('./lib/content/release.cjs');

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
const FRAMEWORK_PASSTHROUGH = [
  'src/css/**/*.css',
  'src/js/**/*.{js,mjs}',
  'src/tools/[!_]*/**/*.{js,mjs,css}'
];

module.exports = function (eleventyConfig) {
  for (const path of PASSTHROUGH) eleventyConfig.addPassthroughCopy(`src/${path}`);
  for (const glob of FRAMEWORK_PASSTHROUGH) eleventyConfig.addPassthroughCopy(glob);
  eleventyConfig.addWatchTarget('data/');
  eleventyConfig.addWatchTarget('lib/');

  if (!build.dev) eleventyConfig.ignores.add('src/dev/**');

  // Every content page (front matter `type`) is registered, then skipped unless
  // its release state is built in this mode (lib/content/release.cjs). Skipped
  // pages are never written and never reach collections, hubs or the sitemap.
  const registry = [];
  eleventyConfig.on('eleventy.before', () => { registry.length = 0; });
  eleventyConfig.addPreprocessor('release', 'njk', data => {
    if (data.type === undefined) return undefined;
    registry.push({ inputPath: data.page.inputPath, data });
    return isBuilt(statusOf(data), data.build) ? undefined : false;
  });

  // Build-time validation of ALL registered content (plan §4.3), built or not,
  // so cross-references to unreleased pages are checked. Errors fail the build.
  eleventyConfig.addCollection('content', api => {
    const { errors, warnings } = validateContent(registry, {
      schema, categories,
      // The approved app-bridge copy bank (W04 §2.5) arrives with the tool layout
      // (Phase 1 step 4). Until then no bridge key is valid, so no tool can register one.
      bridgeKeys: new Set(),
      today: new Date().toISOString().slice(0, 10)
    });
    if (warnings.length) console.warn('[content] warnings:\n' + formatIssues(warnings));
    if (errors.length) throw new Error('Content validation failed:\n' + formatIssues(errors));
    return api.getAll().filter(item => item.data.type !== undefined);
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

module.exports.PASSTHROUGH = PASSTHROUGH;
module.exports.FRAMEWORK_PASSTHROUGH = FRAMEWORK_PASSTHROUGH;
