/* Build-time content validation (plan §4.3). Pure: takes plain entries
   ({ inputPath, data }) and returns { errors, warnings }, each issue being
   { code, file, message }. eleventy.config.cjs throws on any error, which
   fails the build. Tests: tests/framework/content-schema.test.cjs. */
'use strict';

const get = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const present = v => v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '') && !(Array.isArray(v) && v.length === 0);
const normaliseIntent = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** YAML gives unquoted dates as Date objects; accept those or 'YYYY-MM-DD' strings. */
function isoDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value === 'string' && ISO.test(value)) {
    const d = new Date(value + 'T00:00:00Z');
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value) return value;
  }
  return null;
}

function validateContent(entries, { schema, categories, bridgeKeys, icons, today }) {
  const errors = [];
  const warnings = [];
  const err = (code, file, message) => errors.push({ code, file, message });
  const warn = (code, file, message) => warnings.push({ code, file, message });
  const categoryIds = new Set(categories.map(c => c.id));
  const seen = { id: new Map(), title: new Map(), description: new Map(), h1: new Map(), canonical: new Map(), intent: new Map() };
  const idsByType = { tool: new Set(), guide: new Set() };
  const releasedTools = new Set();

  // First pass: register ids, so cross-references can point at unreleased content.
  for (const { data } of entries) {
    const def = schema.types[data.type];
    if (!def) continue;
    const id = get(data, def.idField);
    if (data.type === 'tool' && present(id)) idsByType.tool.add(id);
    if (data.type === 'tool' && present(id) && get(data, 'release.status') === 'released') releasedTools.add(id);
    if ((data.type === 'guide' || data.type === 'comparison') && present(id)) idsByType.guide.add(id);
  }

  for (const { inputPath, data } of entries) {
    const file = inputPath;
    const def = schema.types[data.type];
    if (!def) { err('type-unknown', file, `unknown content type "${data.type}"`); continue; }

    const status = get(data, 'release.status');
    if (!schema.statuses.includes(status)) { err('status-invalid', file, `release.status must be one of ${schema.statuses.join(', ')}`); continue; }
    if (status !== 'draft' && !def.layoutBuilt) err('layout-not-built', file, `type "${data.type}" has no layout yet, so it can only be draft`);
    if (data.type === 'comparison' && status !== 'draft') err('comparisons-disabled', file, 'comparison pages are not enabled (decision P4)');

    // Permalink: dev fixtures live under /dev/ and are never built on Vercel.
    const isDev = /(^|[\\/])src[\\/]dev[\\/]/.test(file);
    const permalink = data.permalink;
    const path = isDev && typeof permalink === 'string' ? permalink.replace(/^\/dev(?=\/)/, '') : permalink;
    if (typeof permalink !== 'string' || !def.permalink.test(path) || (isDev && !permalink.startsWith('/dev/'))) {
      err('permalink', file, `permalink "${permalink}" does not match ${def.permalink}${isDev ? ' under /dev' : ''}`);
    }

    for (const field of def.required) if (!present(get(data, field))) err('required', file, `missing ${field}`);

    // Typed pages join the sitemap through release state, never through `sitemap` front matter.
    if (data.sitemap !== undefined) err('sitemap-front-matter', file, 'typed pages enter sitemap.xml when released; remove the sitemap front matter');
    // Typed pages extend layouts/<type>.njk; a front-matter layout would wrap the page twice.
    if (data.layout !== undefined) err('layout-front-matter', file, `do not set front-matter layout; use {% extends "layouts/${data.type === 'comparison' ? 'guide' : data.type}.njk" %}`);

    // Uniqueness across ALL content types.
    const unique = (key, value, label) => {
      if (!present(value)) return;
      const prior = seen[key].get(value);
      if (prior) err('duplicate', file, `${label} "${value}" is also used by ${prior}`); else seen[key].set(value, file);
    };
    unique('id', present(get(data, def.idField)) ? `${data.type === 'comparison' ? 'guide' : data.type}:${get(data, def.idField)}` : undefined, 'id');
    unique('title', get(data, 'seo.title'), 'seo.title');
    unique('description', get(data, 'seo.description'), 'seo.description');
    unique('h1', get(data, 'seo.h1'), 'seo.h1');
    unique('canonical', typeof permalink === 'string' ? permalink : undefined, 'canonical');
    unique('intent', present(get(data, 'seo.primaryIntent')) ? normaliseIntent(get(data, 'seo.primaryIntent')) : undefined, 'seo.primaryIntent');

    const { titleWarn, titleMax, descriptionMin, descriptionMax } = schema.limits;
    const title = get(data, 'seo.title');
    if (typeof title === 'string') {
      if (title.length > titleMax) err('title-length', file, `seo.title is ${title.length} characters (max ${titleMax})`);
      else if (title.length > titleWarn) warn('title-length', file, `seo.title is ${title.length} characters (over ${titleWarn})`);
    }
    const description = get(data, 'seo.description');
    if (typeof description === 'string' && (description.length < descriptionMin || description.length > descriptionMax)) {
      err('description-length', file, `seo.description is ${description.length} characters (allowed ${descriptionMin}–${descriptionMax})`);
    }

    if (data.type === 'tool') {
      const t = data.tool || {};
      if (present(t.category) && !categoryIds.has(t.category)) err('category', file, `unknown category "${t.category}"`);
      for (const [field, allowed] of [['kind', schema.enums.kind], ['owner', schema.enums.owner], ['core', schema.enums.core], ['appVariant', schema.enums.appVariant]]) {
        if (present(t[field]) && !allowed.includes(t[field])) err('enum', file, `tool.${field} "${t[field]}" is not one of ${allowed.join(', ')}`);
      }
      if (t.capabilities !== undefined) {
        if (!Array.isArray(t.capabilities)) err('enum', file, 'tool.capabilities must be a list');
        else for (const c of t.capabilities) if (!schema.enums.capabilities.includes(c)) err('enum', file, `unknown capability "${c}"`);
        if (Array.isArray(t.capabilities) && t.capabilities.includes('csv') && !/^[a-z0-9-]+\.csv$/.test(t.csvFilename || '')) {
          err('required', file, 'tool.csvFilename (generic, e.g. rent-split.csv) is required with the csv capability');
        }
      }
      for (const r of t.related || []) if (!idsByType.tool.has(r) || r === t.id) err('related', file, `related tool "${r}" is not another registered tool`);
      for (const g of t.guides || []) if (!idsByType.guide.has(g)) err('guides', file, `guide "${g}" is not registered`);
      if (present(t.bridge) && !bridgeKeys.has(t.bridge)) err('bridge', file, `bridge key "${t.bridge}" is not in the approved copy bank`);
      if (present(t.icon) && icons && !icons.has(t.icon)) err('icon', file, `unknown icon "${t.icon}"`);
      if (t.print !== undefined) printIssues(t.print).forEach(m => err('print', file, m));
    }
    if (data.type === 'hub') {
      const lists = get(data, 'hub.lists');
      if (present(lists) && !schema.enums.hubLists.includes(lists)) err('enum', file, `hub.lists "${lists}" is not one of ${schema.enums.hubLists.join(', ')}`);
    }
    if (data.type === 'guide' || data.type === 'comparison') {
      const g = data.guide || {};
      for (const id of g.tools || []) if (!idsByType.tool.has(id)) err('guide-tools', file, `tool "${id}" is not registered`);
      if (present(g.category) && !categoryIds.has(g.category)) err('category', file, `unknown category "${g.category}"`);
      if (present(g.appVariant) && !schema.enums.appVariant.includes(g.appVariant)) err('enum', file, `guide.appVariant "${g.appVariant}" is not one of ${schema.enums.appVariant.join(', ')}`);
      if (g.keyPoints !== undefined && (!Array.isArray(g.keyPoints) || g.keyPoints.length < 3 || g.keyPoints.length > 5 || !g.keyPoints.every(k => present(k) && typeof k === 'string'))) {
        err('key-points', file, 'guide.keyPoints needs 3 to 5 short text points');
      }
      for (const r of g.related || []) if (!idsByType.guide.has(r) || r === g.id) err('related', file, `related guide "${r}" is not another registered guide`);
      if (g.sources !== undefined) {
        if (!Array.isArray(g.sources)) err('sources', file, 'guide.sources must be a list');
        else for (const s of g.sources) {
          if (!s || !present(s.title)) err('sources', file, 'each source needs a title');
          else if (s.url !== undefined && !/^https:\/\/[^\s"<>]+$/.test(String(s.url))) err('sources', file, `source url must be https: ${s.url}`);
        }
      }
      // Every released guide links to at least one released tool (W04 §3.5).
      if (status === 'released' && Array.isArray(g.tools) && !g.tools.some(id => releasedTools.has(id))) {
        err('guide-tools', file, 'a released guide needs at least one released tool in guide.tools');
      }
    }

    // Editorial dates are honest: required to release, real, not in the future.
    const published = get(data, 'editorial.published');
    const reviewed = get(data, 'editorial.reviewed');
    if (status === 'released') {
      const r = isoDate(reviewed);
      if (!r) err('editorial', file, 'editorial.reviewed (YYYY-MM-DD) is required to release');
      else if (today && r > today) err('editorial', file, `editorial.reviewed ${r} is in the future`);
      const p = published === undefined ? null : isoDate(published);
      if (published !== undefined && !p) err('editorial', file, 'editorial.published must be YYYY-MM-DD');
      if (p && r && p > r) err('editorial', file, 'editorial.published is after editorial.reviewed');
    }

    if (data.pagination && status === 'released' && !schema.paginationAllowlist.includes(file)) {
      err('pagination', file, 'released pages may not use pagination (no generated public pages)');
    }
  }
  return { errors, warnings };
}

/** Print choices offered beside the Print button (plan §10.3). Independent formats
    (e.g. the cleaning overview and detailed schedule) need at least one default. */
function printIssues(print) {
  const issues = [];
  if (!print || typeof print !== 'object' || Array.isArray(print)) return ['tool.print must be a record'];
  if (print.descriptor !== undefined && (!present(print.descriptor) || String(print.descriptor).length > 40)) issues.push('tool.print.descriptor must be short text (at most 40 characters)');
  for (const key of ['formats', 'options']) {
    const list = print[key];
    if (list === undefined) continue;
    if (!Array.isArray(list) || list.length === 0) { issues.push(`tool.print.${key} must be a non-empty list`); continue; }
    const ids = new Set();
    for (const item of list) {
      if (!item || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id || '') || !present(item.label)) issues.push(`tool.print.${key}: each entry needs an id (slug) and a label`);
      else if (ids.has(item.id)) issues.push(`tool.print.${key}: duplicate id "${item.id}"`);
      else ids.add(item.id);
    }
    if (key === 'formats' && list.length < 2) issues.push('tool.print.formats needs at least two formats (one format needs no choice)');
    if (key === 'formats' && !list.some(f => f && f.default === true)) issues.push('tool.print.formats needs a default format');
  }
  return issues;
}

const formatIssues = issues => issues.map(i => `  [${i.code}] ${i.file}: ${i.message}`).join('\n');

module.exports = { validateContent, formatIssues, isoDate, normaliseIntent, printIssues };
