/* Discovery and structured data (plan §5, §6). Pure functions over plain
   items ({ url, data }), used by the Eleventy filters in eleventy.config.cjs
   and by tests (tests/framework/discovery.test.cjs).

   Everything visitors can follow is derived from front matter: hubs, related
   tools, breadcrumbs, footer categories, canonicals, JSON-LD and the sitemap.
   Only BUILT items are passed in (unbuilt pages never reach collections), and
   discovery surfaces list RELEASED items only: preview pages exist on Previews
   but are never linked from hubs, related lists, the footer or the sitemap. */
'use strict';

const { isoDate } = require('./validate.cjs');

const statusOf = item => (item.data.release && item.data.release.status) || 'draft';
const isReleased = item => statusOf(item) === 'released';
const isDev = item => /^\/dev\//.test(item.url || '');
const ofType = (items, type) => items.filter(i => i.data.type === type);
const released = (items, type) => ofType(items, type).filter(isReleased);

const byHubOrder = (a, b) => ((a.data.hub && a.data.hub.order) || 999) - ((b.data.hub && b.data.hub.order) || 999)
  || String(a.data.seo.h1).localeCompare(String(b.data.seo.h1));

/** Released tools in hub order: category order, then hub.order, then H1. */
function releasedTools(items, categories) {
  const rank = new Map(categories.map(c => [c.id, c.order]));
  return released(items, 'tool').sort((a, b) => (rank.get(a.data.tool.category) - rank.get(b.data.tool.category)) || byHubOrder(a, b));
}

/** Released guides, newest review first, then H1. */
function releasedGuides(items) {
  return released(items, 'guide').sort((a, b) => String(isoDate(b.data.editorial && b.data.editorial.reviewed) || '')
    .localeCompare(String(isoDate(a.data.editorial && a.data.editorial.reviewed) || '')) || String(a.data.seo.h1).localeCompare(String(b.data.seo.h1)));
}

/** Only categories with at least one released tool (W04 §2.3): [{ category, tools }]. */
function toolsByCategory(tools, categories) {
  return categories.map(category => ({ category, tools: tools.filter(t => t.data.tool.category === category.id) }))
    .filter(group => group.tools.length > 0);
}

/** Items in the same space as a page (W05 Wave 1): /dev/ fixtures and real pages never discover each other. */
const inSpace = (items, url) => (items || []).filter(i => isDev(i) === /^\/dev\//.test(url || ''));

/** The built hub that lists `lists` ('tools' or 'guides'), in the page's space (a dev fixture hub for /dev/ pages). */
function hubFor(items, lists, url = '') {
  return inSpace(ofType(items, 'hub'), url).find(h => h.data.hub && h.data.hub.lists === lists);
}

/**
 * Related tools (plan §5): editorial order first, filtered to released. If fewer
 * than min(2, released - 1) remain, top up from released tools in the same
 * category, then adjacent categories (nearest category order first), by hub
 * order. Deterministic.
 */
function relatedTools(current, tools, categories) {
  const id = current.data.tool.id;
  const others = tools.filter(t => t.data.tool.id !== id);
  const byId = new Map(others.map(t => [t.data.tool.id, t]));
  const picked = [];
  for (const rid of current.data.tool.related || []) if (byId.has(rid) && !picked.includes(byId.get(rid))) picked.push(byId.get(rid));
  const target = Math.min(2, others.length);
  if (picked.length >= target) return picked;
  const order = new Map(categories.map(c => [c.id, c.order]));
  const home = order.get(current.data.tool.category);
  const candidates = others.filter(t => !picked.includes(t)).sort((a, b) =>
    (Math.abs(order.get(a.data.tool.category) - home) - Math.abs(order.get(b.data.tool.category) - home))
    || (order.get(a.data.tool.category) - order.get(b.data.tool.category)) || byHubOrder(a, b));
  while (picked.length < target && candidates.length) picked.push(candidates.shift());
  return picked;
}

/** Released guides named by a tool, in its editorial order. */
function relatedGuides(current, guides) {
  const byId = new Map(guides.map(g => [g.data.guide.id, g]));
  return (current.data.tool.guides || []).filter(g => byId.has(g)).map(g => byId.get(g));
}

/** Released guides named in a guide's related list, in editorial order, never itself. */
function guidesByIds(current, guides) {
  const byId = new Map(guides.filter(g => g.url !== current.url).map(g => [g.data.guide.id, g]));
  return (current.data.guide.related || []).filter(g => byId.has(g)).map(g => byId.get(g));
}

/** Released tools named by a guide, in its editorial order. */
function guideTools(current, tools) {
  const byId = new Map(tools.map(t => [t.data.tool.id, t]));
  return (current.data.guide.tools || []).filter(t => byId.has(t)).map(t => byId.get(t));
}

/** Canonical: apex https origin + permalink (trailing slash kept). */
const canonical = (site, permalink) => site.url + permalink;

/**
 * Visible breadcrumb trail (W04 §4.4): Home › Free tools › <h1>, Home › Guides › <h1>.
 * A middle crumb links only when its hub is built; the last item is the page.
 */
function breadcrumbs(data, url, hubs) {
  const trail = [{ name: 'Home', url: '/' }];
  const section = data.type === 'tool' || (data.type === 'hub' && data.hub.lists === 'tools') ? { name: 'Free tools', hub: hubs.tools }
    : data.type === 'guide' || data.type === 'comparison' || (data.type === 'hub' && data.hub.lists === 'guides') ? { name: 'Guides', hub: hubs.guides } : null;
  if (data.type === 'hub') return [...trail, { name: section.name, url, current: true }];
  if (section) trail.push({ name: section.name, url: section.hub ? section.hub.url : null });
  trail.push({ name: data.seo.h1, url, current: true });
  return trail;
}

/* ---------- JSON-LD (plan §6) ---------- */

/** Serialise for a <script type="application/ld+json"> data block: <, >, &, U+2028, U+2029 escaped. */
function jsonLdText(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

const ORGANIZATION = Object.freeze({ '@type': 'Organization', name: 'Equalize', url: 'https://equalizeapp.com/' });

/** JSON-LD blocks for a page. Only released pages carry structured data (plan §6 tests). */
function jsonLdBlocks(data, url, { site, hubs }) {
  if (data.release && data.release.status !== 'released') return [];
  const abs = path => site.url + path;
  const crumbs = breadcrumbs(data, url, hubs).filter(c => c.url);
  const blocks = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.url) }))
  }];
  const reviewed = isoDate(data.editorial && data.editorial.reviewed);
  if (data.type === 'tool') {
    blocks.push({
      '@context': 'https://schema.org', '@type': 'WebApplication',
      name: data.seo.h1, url: abs(url), description: data.seo.description,
      applicationCategory: data.tool.category === 'money' ? 'FinanceApplication' : 'LifestyleApplication',
      operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: 'en-GB',
      ...(reviewed ? { dateModified: reviewed } : {}), publisher: ORGANIZATION
    });
  }
  if (data.type === 'guide') {
    const published = isoDate(data.editorial && data.editorial.published);
    blocks.push({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: data.seo.h1, description: data.seo.description, inLanguage: 'en-GB',
      ...(published ? { datePublished: published } : {}), ...(reviewed ? { dateModified: reviewed } : {}),
      author: ORGANIZATION, publisher: ORGANIZATION, mainEntityOfPage: abs(url)
    });
  }
  return blocks;
}

/** Sitemap entries contributed by released content: { loc, lastmod } (plan §5). */
function contentSitemapEntries(items, site) {
  return items.filter(i => i.data.type !== undefined && isReleased(i))
    .map(i => ({ loc: site.url + i.url, lastmod: isoDate(i.data.editorial && i.data.editorial.reviewed) }))
    .filter(e => e.lastmod)
    .sort((a, b) => a.loc.localeCompare(b.loc));
}

/** Human date for "Last reviewed" (en-GB, UTC, so it never shifts a day). */
function displayDate(value) {
  const iso = isoDate(value);
  if (!iso) return '';
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

module.exports = {
  statusOf, isReleased, isDev, inSpace, releasedTools, releasedGuides, toolsByCategory, hubFor, relatedTools, relatedGuides,
  guideTools, guidesByIds, canonical, breadcrumbs, jsonLdText, jsonLdBlocks, contentSitemapEntries, displayDate, ORGANIZATION
};
