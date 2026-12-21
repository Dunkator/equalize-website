/* Content schema and build-time validator (plan §4.3), on fixture entries. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../../src/_data/contentSchema.js');
const categories = require('../../src/_data/categories.js');
const { validateContent, isoDate, normaliseIntent } = require('../../lib/content/validate.cjs');

// The fixture schema marks tool and guide layouts as built, so release rules can be exercised.
const built = { ...schema, types: { ...schema.types, tool: { ...schema.types.tool, layoutBuilt: true }, guide: { ...schema.types.guide, layoutBuilt: true } } };
const opts = (over = {}) => ({ schema: built, categories, bridgeKeys: new Set(['rent-split', 'bill-split']), icons: new Set(['home', 'receipt']), today: '2027-01-20', ...over });
const DESC = 'Split rent fairly between housemates: equally, by income or by room size, with a clear breakdown you can print or export.';

function tool(over = {}) {
  const base = {
    type: 'tool', permalink: '/tools/rent-split-calculator/', release: { status: 'preview' },
    seo: { title: 'Rent Split Calculator: Equal, Income & Room Size | Equalize', description: DESC, h1: 'Rent Split Calculator', primaryIntent: 'rent split calculator' },
    tool: { id: 'rent-split', category: 'money', question: 'How should we split the rent?', capabilities: ['print', 'csv', 'copy'],
      kind: 'calculator', owner: 'claude', core: 'money', bridge: 'rent-split', icon: 'home', csvFilename: 'rent-split.csv', related: [], guides: [] }
  };
  return merge(base, over);
}
function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' ? merge(a[k], v) : v;
  return out;
}
const entry = (data, inputPath = './src/tools/' + (data.tool ? data.tool.id : 'x') + '/index.njk') => ({ inputPath, data });
const codes = result => result.errors.map(e => e.code).sort();

test('a complete tool registration is valid', () => {
  const r = validateContent([entry(tool())], opts());
  assert.deepEqual(r.errors, []);
});

test('the real schema: tool and hub layouts are built (step 4), guides from step 8b; other types stay draft-only', () => {
  assert.deepEqual(Object.keys(schema.types).filter(t => schema.types[t].layoutBuilt).sort(), ['guide', 'hub', 'tool']);
  assert.deepEqual(validateContent([entry(tool())], opts({ schema })).errors, []);
  const product = { type: 'product', permalink: '/shared-expenses/', release: { status: 'preview' },
    seo: { title: 'Shared expenses | Equalize', description: DESC + ' P.', h1: 'Shared expenses', primaryIntent: 'shared expenses app' }, product: { id: 'shared-expenses' } };
  assert.deepEqual(codes(validateContent([entry(product, './src/shared-expenses.njk')], opts({ schema }))), ['layout-not-built']);
  assert.deepEqual(validateContent([entry({ ...product, release: { status: 'draft' } }, './src/shared-expenses.njk')], opts({ schema })).errors, []);
});

test('typed pages extend their layout instead of setting front-matter layout; icons are known', () => {
  assert.deepEqual(codes(validateContent([entry(tool({ layout: 'layouts/tool.njk' }))], opts())), ['layout-front-matter']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { icon: 'unicorn' } }))], opts())), ['icon']);
});

test('hubs declare what they list', () => {
  const hub = { type: 'hub', permalink: '/tools/', release: { status: 'preview' },
    seo: { title: 'Free tools | Equalize', description: DESC + ' Hub.', h1: 'Free tools for shared households', primaryIntent: 'free household tools' }, hub: { id: 'tools', lists: 'tools' } };
  assert.deepEqual(validateContent([entry(hub, './src/tools/index.njk')], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry({ ...hub, hub: { id: 'tools', lists: 'recipes' } }, './src/tools/index.njk')], opts())), ['enum']);
  assert.deepEqual(codes(validateContent([entry({ ...hub, hub: { id: 'tools' } }, './src/tools/index.njk')], opts())), ['required']);
});

test('print choices: independent formats need ids, labels and a default (cleaning: overview default)', () => {
  const formats = [{ id: 'overview', label: 'Monthly overview', default: true }, { id: 'detailed', label: 'Detailed schedule' }];
  assert.deepEqual(validateContent([entry(tool({ tool: { print: { formats } } }))], opts()).errors, []);
  const bad = list => codes(validateContent([entry(tool({ tool: { print: { formats: list } } }))], opts()));
  assert.deepEqual(bad([{ id: 'overview', label: 'Monthly overview' }, { id: 'detailed', label: 'Detailed schedule' }]), ['print']);
  assert.deepEqual(bad([{ id: 'overview', label: 'Monthly overview', default: true }]), ['print']);
  assert.deepEqual(bad([{ id: 'Over view', label: 'x', default: true }, { id: 'b', label: 'y' }]), ['print']);
  assert.deepEqual(bad([{ id: 'a', label: 'x', default: true }, { id: 'a', label: 'y' }]), ['print']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { print: { options: [{ id: 'percentages', label: 'Include income percentages' }] } } }))], opts())), []);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { print: { descriptor: 'Cleaning schedule' } } }))], opts())), []);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { print: { descriptor: '' } } }))], opts())), ['print']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { print: { descriptor: 'x'.repeat(41) } } }))], opts())), ['print']);
});

test('unknown type, invalid status and comparison pages are rejected', () => {
  assert.deepEqual(codes(validateContent([entry({ ...tool(), type: 'landing' })], opts())), ['type-unknown']);
  assert.deepEqual(codes(validateContent([entry(tool({ release: { status: 'live' } }))], opts())), ['status-invalid']);
  const comparison = { type: 'comparison', permalink: '/guides/equal-vs-income/', release: { status: 'preview' },
    seo: { title: 'Equal vs income | Equalize', description: DESC + ' x', h1: 'Equal vs income', primaryIntent: 'equal vs income' }, guide: { id: 'equal-vs-income', tools: ['rent-split'] } };
  assert.ok(codes(validateContent([entry(tool()), entry(comparison, './src/guides/c.njk')], opts())).includes('comparisons-disabled'));
});

test('permalink must be /tools/<slug>/ (lowercase, hyphens, trailing slash); dev fixtures under /dev/', () => {
  for (const p of ['/tools/Rent/', '/tools/rent', '/rent-split/', '/tools/rent_split/', '/tools/a/b/']) {
    assert.deepEqual(codes(validateContent([entry(tool({ permalink: p }))], opts())), ['permalink'], p);
  }
  assert.deepEqual(validateContent([entry(tool({ permalink: '/dev/tools/fixture-tool/' }), './src/dev/fixture/index.njk')], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry(tool(), './src/dev/fixture/index.njk')], opts())), ['permalink']);
});

test('required fields are enforced', () => {
  const r = validateContent([entry(tool({ seo: { h1: '' }, tool: { question: undefined, capabilities: [] } }))], opts());
  assert.deepEqual(r.errors.filter(e => e.code === 'required').map(e => e.message).sort(), ['missing seo.h1', 'missing tool.capabilities', 'missing tool.question']);
});

test('ids, titles, descriptions, H1s, canonicals and intents are unique across all content', () => {
  const a = tool();
  const b = tool({ permalink: '/tools/rent-split-2/', tool: { id: 'rent-split-2', bridge: 'bill-split' } });
  const dupes = validateContent([entry(a), entry(b)], opts()).errors.filter(e => e.code === 'duplicate').map(e => e.message.split(' ')[0]);
  assert.deepEqual(dupes.sort(), ['seo.description', 'seo.h1', 'seo.primaryIntent', 'seo.title']);
  const intent = tool({ permalink: '/tools/other/', seo: { title: 'Other | Equalize', description: DESC + ' Other.', h1: 'Other', primaryIntent: '  Rent   SPLIT calculator ' }, tool: { id: 'other' } });
  assert.deepEqual(codes(validateContent([entry(a), entry(intent)], opts())), ['duplicate']);
  assert.equal(normaliseIntent('  Rent   SPLIT calculator '), 'rent split calculator');
});

test('title over 60 characters warns, over 70 fails; description must be 110–165', () => {
  const t61 = 'x'.repeat(61), t71 = 'x'.repeat(71);
  const w = validateContent([entry(tool({ seo: { title: t61 } }))], opts());
  assert.deepEqual(w.errors, []);
  assert.deepEqual(w.warnings.map(x => x.code), ['title-length']);
  assert.deepEqual(codes(validateContent([entry(tool({ seo: { title: t71 } }))], opts())), ['title-length']);
  assert.deepEqual(codes(validateContent([entry(tool({ seo: { description: 'x'.repeat(109) } }))], opts())), ['description-length']);
  assert.deepEqual(codes(validateContent([entry(tool({ seo: { description: 'x'.repeat(166) } }))], opts())), ['description-length']);
  assert.deepEqual(validateContent([entry(tool({ seo: { description: 'x'.repeat(165) } }))], opts()).errors, []);
});

test('category, enums, capabilities and the CSV filename are checked', () => {
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { category: 'food' } }))], opts())), ['category']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { core: 'financial' } }))], opts())), ['enum']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { owner: 'someone' } }))], opts())), ['enum']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { capabilities: ['print', 'share'] } }))], opts())), ['enum']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { csvFilename: 'Our Household.csv' } }))], opts())), ['required']);
  // CR-6: the app section variant is optional and must be a known variant.
  for (const appVariant of schema.enums.appVariant) assert.deepEqual(codes(validateContent([entry(tool({ tool: { appVariant } }))], opts())), []);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { appVariant: 'chores' } }))], opts())), ['enum']);
});

test('related tools and guides must be registered (they may be unreleased); bridge key must exist', () => {
  const other = tool({ permalink: '/tools/split-bills-by-income/', release: { status: 'draft' },
    seo: { title: 'Income-Based Bill Splitting Calculator | Equalize', description: DESC + ' Bills.', h1: 'Split bills by income', primaryIntent: 'split bills by income' },
    tool: { id: 'bill-split', bridge: 'bill-split', csvFilename: 'bill-split.csv' } });
  assert.deepEqual(validateContent([entry(tool({ tool: { related: ['bill-split'] } })), entry(other)], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { related: ['nope'] } }))], opts())), ['related']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { related: ['rent-split'] } }))], opts())), ['related']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { guides: ['how-to-split-rent'] } }))], opts())), ['guides']);
  assert.deepEqual(codes(validateContent([entry(tool({ tool: { bridge: 'unknown' } }))], opts())), ['bridge']);
});

test('guides must link to at least one registered tool', () => {
  const guide = { type: 'guide', permalink: '/guides/how-to-split-rent-fairly/', release: { status: 'preview' },
    seo: { title: 'How to Split Rent Fairly | Equalize', description: DESC + ' Guide.', h1: 'How to split rent fairly', primaryIntent: 'how to split rent fairly' },
    guide: { id: 'how-to-split-rent-fairly', category: 'money', tools: ['rent-split'], keyPoints: ['One.', 'Two.', 'Three.'] } };
  const g = over => entry({ ...guide, guide: { ...guide.guide, ...over } }, './src/guides/g.njk');
  assert.deepEqual(validateContent([entry(tool()), entry(guide, './src/guides/g.njk')], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry(tool()), g({ tools: ['nope'] })], opts())), ['guide-tools']);
  assert.deepEqual(codes(validateContent([entry(tool()), g({ tools: [] })], opts())), ['required']);
});

test('guides: category, 3 to 5 key points, related guides, https sources; released guides need a released tool', () => {
  const guide = { type: 'guide', permalink: '/guides/how-to-split-rent-fairly/', release: { status: 'preview' },
    seo: { title: 'How to Split Rent Fairly | Equalize', description: DESC + ' Guide.', h1: 'How to split rent fairly', primaryIntent: 'how to split rent fairly' },
    guide: { id: 'how-to-split-rent-fairly', category: 'money', tools: ['rent-split'], keyPoints: ['One.', 'Two.', 'Three.'] } };
  const g = (over, top = {}) => entry({ ...guide, ...top, guide: { ...guide.guide, ...over } }, './src/guides/g.njk');
  const run = (...entries) => codes(validateContent([entry(tool()), ...entries], opts()));
  assert.deepEqual(run(g({ category: 'pets' })), ['category']);
  assert.deepEqual(run(g({ appVariant: 'household' })), []);
  assert.deepEqual(run(g({ appVariant: 'shopping' })), ['enum']);
  assert.deepEqual(run(g({ keyPoints: ['One.', 'Two.'] })), ['key-points']);
  assert.deepEqual(run(g({ keyPoints: ['1', '2', '3', '4', '5', '6'] })), ['key-points']);
  assert.deepEqual(run(g({ keyPoints: ['One.', '', 'Three.'] })), ['key-points']);
  assert.deepEqual(run(g({ related: ['how-to-split-rent-fairly'] })), ['related']);
  assert.deepEqual(run(g({ related: ['missing'] })), ['related']);
  assert.deepEqual(run(g({ sources: [{ title: 'ONS', url: 'https://www.ons.gov.uk/' }] })), []);
  assert.deepEqual(run(g({ sources: [{ title: 'Plain', url: 'http://example.com/' }] })), ['sources']);
  assert.deepEqual(run(g({ sources: [{ url: 'https://example.com/' }] })), ['sources']);
  const released = { release: { status: 'released' }, editorial: { published: '2026-12-01', reviewed: '2026-12-01' } };
  assert.deepEqual(run(g({}, released)), ['guide-tools'], 'the only tool is a preview');
  const live = entry(tool({ release: { status: 'released' }, editorial: { published: '2026-12-01', reviewed: '2026-12-01' } }));
  assert.deepEqual(codes(validateContent([live, g({}, released)], opts())), []);
});

test('released pages need honest editorial dates', () => {
  const rel = over => tool({ release: { status: 'released' }, editorial: over });
  assert.deepEqual(validateContent([entry(rel({ published: '2027-01-15', reviewed: '2027-01-15' }))], opts()).errors, []);
  assert.deepEqual(validateContent([entry(rel({ published: new Date('2027-01-15'), reviewed: new Date('2027-01-18') }))], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry(rel({}))], opts())), ['editorial']);
  assert.deepEqual(codes(validateContent([entry(rel({ reviewed: '2027-02-30' }))], opts())), ['editorial']);
  assert.deepEqual(codes(validateContent([entry(rel({ reviewed: '2027-01-21' }))], opts())), ['editorial']);
  assert.deepEqual(codes(validateContent([entry(rel({ published: '2027-01-19', reviewed: '2027-01-18' }))], opts())), ['editorial']);
  assert.equal(isoDate('2028-02-29'), '2028-02-29');
  assert.equal(isoDate('2027-02-29'), null);
});

test('released pages may not use pagination (no generated public pages)', () => {
  const r = validateContent([entry(tool({ release: { status: 'released' }, editorial: { reviewed: '2027-01-15' }, pagination: { data: 'x', size: 1 } }))], opts());
  assert.deepEqual(codes(r), ['pagination']);
  assert.deepEqual(schema.paginationAllowlist, []);
});
