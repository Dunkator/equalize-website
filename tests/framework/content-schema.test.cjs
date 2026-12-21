/* Content schema and build-time validator (plan §4.3), on fixture entries. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../../src/_data/contentSchema.js');
const categories = require('../../src/_data/categories.js');
const { validateContent, isoDate, normaliseIntent } = require('../../lib/content/validate.cjs');

// The fixture schema marks tool and guide layouts as built, so release rules can be exercised.
const built = { ...schema, types: { ...schema.types, tool: { ...schema.types.tool, layoutBuilt: true }, guide: { ...schema.types.guide, layoutBuilt: true } } };
const opts = (over = {}) => ({ schema: built, categories, bridgeKeys: new Set(['rent-split', 'bill-split']), today: '2027-01-20', ...over });
const DESC = 'Split rent fairly between housemates: equally, by income or by room size, with a clear breakdown you can print or export.';

function tool(over = {}) {
  const base = {
    type: 'tool', permalink: '/tools/rent-split-calculator/', release: { status: 'preview' },
    seo: { title: 'Rent Split Calculator: Equal, Income & Room Size | Equalize', description: DESC, h1: 'Rent Split Calculator', primaryIntent: 'rent split calculator' },
    tool: { id: 'rent-split', category: 'money', question: 'How should we split the rent?', capabilities: ['print', 'csv', 'copy'],
      kind: 'calculator', owner: 'claude', core: 'money', bridge: 'rent-split', csvFilename: 'rent-split.csv', related: [], guides: [] }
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

test('the real schema: no type can be previewed or released before its layout is built', () => {
  for (const type of Object.keys(schema.types)) assert.equal(schema.types[type].layoutBuilt, false, type);
  const r = validateContent([entry(tool())], opts({ schema }));
  assert.deepEqual(codes(r), ['layout-not-built']);
  assert.deepEqual(validateContent([entry(tool({ release: { status: 'draft' } }))], opts({ schema })).errors, []);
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
    guide: { id: 'how-to-split-rent-fairly', tools: ['rent-split'] } };
  assert.deepEqual(validateContent([entry(tool()), entry(guide, './src/guides/g.njk')], opts()).errors, []);
  assert.deepEqual(codes(validateContent([entry(tool()), entry({ ...guide, guide: { id: 'g', tools: ['nope'] } }, './src/guides/g.njk')], opts())), ['guide-tools']);
  assert.deepEqual(codes(validateContent([entry(tool()), entry({ ...guide, guide: { id: 'g', tools: [] } }, './src/guides/g.njk')], opts())), ['required']);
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
