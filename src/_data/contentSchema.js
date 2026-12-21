/* Content schema (plan §2.1, §4.1, §4.3). Available to templates as
   `contentSchema`; enforced at build time by lib/content/validate.cjs.

   One page = one registration: every tool, hub, guide, comparison or product
   page declares its metadata in front matter. Hubs, related links, canonicals,
   structured data and the sitemap are derived from it; no central list.

   `layoutBuilt` is false until a type's layout exists. Such a type can only be
   `draft` (the validator fails closed). Flip it in the commit that ships the
   layout. Guides come before the first public release (founder SEO decision,
   21 Dec 2026); comparisons stay disabled (decision P4). */
'use strict';

const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';

module.exports = Object.freeze({
  version: 1,
  statuses: ['draft', 'preview', 'released'],
  limits: { titleWarn: 60, titleMax: 70, descriptionMin: 110, descriptionMax: 165 },
  enums: {
    capabilities: ['print', 'csv', 'copy', 'blank-template', 'rotation'],
    kind: ['calculator', 'generator', 'checklist', 'tracker', 'list'],
    owner: ['claude', 'codex'],
    // Core module folders under src/js/core/ (decision B1: `money` is the financial core).
    core: ['money', 'household', 'batch2']
  },
  // Templates allowed to use Eleventy pagination while `released` (guard against
  // generated low-value pages, plan §4.3). Deliberately empty.
  paginationAllowlist: [],
  types: {
    tool: {
      layoutBuilt: false,
      permalink: new RegExp(`^/tools/${SLUG}/$`),
      idField: 'tool.id',
      required: ['seo.title', 'seo.description', 'seo.h1', 'seo.primaryIntent',
        'tool.id', 'tool.category', 'tool.question', 'tool.capabilities', 'tool.kind',
        'tool.owner', 'tool.core', 'tool.bridge']
    },
    hub: {
      layoutBuilt: false,
      permalink: /^\/(?:tools|guides)\/$/,
      idField: 'hub.id',
      required: ['seo.title', 'seo.description', 'seo.h1', 'seo.primaryIntent', 'hub.id']
    },
    guide: {
      layoutBuilt: false,
      permalink: new RegExp(`^/guides/${SLUG}/$`),
      idField: 'guide.id',
      required: ['seo.title', 'seo.description', 'seo.h1', 'seo.primaryIntent', 'guide.id', 'guide.tools']
    },
    comparison: {
      layoutBuilt: false,
      permalink: new RegExp(`^/guides/${SLUG}/$`),
      idField: 'guide.id',
      required: ['seo.title', 'seo.description', 'seo.h1', 'seo.primaryIntent', 'guide.id', 'guide.tools']
    },
    product: {
      layoutBuilt: false,
      permalink: new RegExp(`^/${SLUG}/$`),
      idField: 'product.id',
      required: ['seo.title', 'seo.description', 'seo.h1', 'seo.primaryIntent', 'product.id']
    }
  }
});
