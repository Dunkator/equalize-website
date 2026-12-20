/* Eleventy build for equalizeapp.com.

   Only .njk files in src/ are templates. Everything else listed below is
   copied byte-for-byte, so app-link association files, referral/invitation
   pages, campaign pages and scripts are never transformed by the build.
   Output: _site/ (served by Vercel; see vercel.json). */
'use strict';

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

module.exports = function (eleventyConfig) {
  for (const path of PASSTHROUGH) eleventyConfig.addPassthroughCopy(`src/${path}`);
  eleventyConfig.addWatchTarget('data/');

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
