// W04-P03 printable refinement: builds the printable HTML examples from core results.
// Prototype only (not served, not production code). Run: node build.mjs
// Output: pages/*.html. Then: node render.mjs (PDFs, page images, checks) and node board.mjs.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import * as D from './data.mjs';

const OUT = new URL('./pages/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const PREPARED = '20 December 2026';
const LOGO = '../../../src/images/brand/equalize-logo-128.png';

// ---------- presentation helpers (formatting only; no calculation) ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = minor => {
  const r = D.formatMoney(minor, 'GBP');
  if (!r.ok) throw new Error('format');
  const neg = r.value.startsWith('-');
  const [i, f] = r.value.replace('-', '').split('.');
  return `${neg ? '−' : ''}£${i.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${f}`;
};
const abs = v => (v < 0n ? -v : v);
const pct = (num, den) => `${(Number(num * 10000n / den) / 100).toFixed(1)}%`; // display only, approximate
const initials = n => n.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const badge = (name, i) => `<span class="badge m${(i % 8) + 1}" aria-hidden="true">${esc(initials(name))}</span>`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dParts = iso => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
const shortDate = iso => { const { m, d } = dParts(iso); return `${d} ${MONTHS[m - 1].slice(0, 3)}`; };
const mins = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const addDays = (iso, n) => { const r = D.calendar.addDays(iso, n); if (!r.ok) throw new Error('date'); return r.value; };
const weekday = iso => { const r = D.calendar.weekday(iso); if (!r.ok) throw new Error('weekday'); return r.value; }; // 0 = Monday
const range = (a, b) => { // "4 – 10 January 2027", "29 March – 4 April 2027"
  const A = dParts(a), B = dParts(b);
  return A.m === B.m ? `${A.d} – ${B.d} ${MONTHS[B.m - 1]} ${B.y}` : `${A.d} ${MONTHS[A.m - 1]} – ${B.d} ${MONTHS[B.m - 1]} ${B.y}`;
};
const CAT = { 'Living/shared spaces': 'Living & shared spaces', 'Food/shopping': 'Food & shopping', 'Waste/outdoor': 'Waste & outdoor', Waste: 'Waste & outdoor' };
const catLabel = c => CAT[c] ?? c;
const cols = n => (n <= 4 ? n : n <= 6 ? 3 : 4);
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
const list = a => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// Short names for small cells and narrow columns: the given name (plus a surname
// initial if two people share it). Full names always appear elsewhere on the page.
function shortNames(members) {
  const first = members.map(m => m.name.trim().split(/\s+/)[0]);
  return members.map((m, i) => {
    if (!/\s/.test(m.name.trim())) return m.name;
    if (first.filter(f => f === first[i]).length === 1) return first[i];
    const parts = m.name.trim().split(/\s+/);
    return `${first[i]} ${parts[parts.length - 1][0]}.`;
  });
}

// ---------- icons (inline SVG; stroke, currentColor) ----------
const ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  sparkle: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  scale: '<path d="M12 3v18M5 21h14M4 7h16"/><path d="M4 7l-2.5 6a3 3 0 0 0 5 0L4 7zM20 7l-2.5 6a3 3 0 0 0 5 0L20 7z"/>',
  up: '<path d="M7 17L17 7M9 7h8v8"/>', down: '<path d="M7 7l10 10M17 9v8H9"/>', into: '<path d="M17 7L7 17M7 9v8h8"/>',
  equal: '<path d="M5 9h14M5 15h14"/>',
  pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5"/>',
  bath: '<path d="M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><path d="M6 12V5a2 2 0 0 1 3.5-1.3M7 20l-1 2M17 20l1 2"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 18v2M19 18v2"/>',
  bed: '<path d="M3 18V6M3 13h18v5M21 18v-5a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10" r="1.6"/>',
  shirt: '<path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  basket: '<path d="M3 10h18l-2 10H5z"/><path d="M8 10l3-6M16 10l-3-6M9 14v3M15 14v3"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  bin: '<path d="M4 7h16M10 3h4M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 12c-3 0-6 4-4.5 6.5 1.2 1.8 3.2.5 4.5.5s3.3 1.3 4.5-.5C18 16 15 12 12 12z"/>',
  compass: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 13h3M8 17h6"/>',
  pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.4v.1"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
const icon = n => `<svg class="i" aria-hidden="true" viewBox="0 0 24 24">${ICONS[n]}</svg>`;
// Household areas: one icon and one hue each (colour is never the only cue).
const AREA = {
  Kitchen: ['pot', 'peach'], Bathroom: ['bath', 'blue'], Bedrooms: ['bed', 'lav'], 'Living/shared spaces': ['sofa', 'rose'],
  Laundry: ['shirt', 'teal'], 'Food/shopping': ['basket', 'butter'], 'Household administration': ['doc', 'slate'],
  'Waste/outdoor': ['bin', 'sage'], Waste: ['bin', 'sage'], Pets: ['paw', 'peach'], 'Household coordination': ['compass', 'blue']
};
const PATTERNS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <pattern id="p1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="0" x2="0" y2="8" stroke="#1F2937" stroke-width="2.2"/></pattern>
  <pattern id="p2" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#fff"/><circle cx="3.5" cy="3.5" r="1.4" fill="#1F2937"/></pattern>
  <pattern id="p3" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="4" x2="8" y2="4" stroke="#1F2937" stroke-width="1.6"/></pattern>
</defs></svg>`;

// ---------- the footer logo ----------
// Page-margin boxes can show an image but cannot size it, so the 64 px brand PNG is
// wrapped in a tiny SVG that fixes its size (and greys it for ink-saving mode).
const png64 = readFileSync(new URL('../../src/images/brand/equalize-logo-64.png', import.meta.url)).toString('base64');
const footLogo = grey => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 64 64">${grey ? '<filter id="g"><feColorMatrix type="saturate" values="0"/></filter>' : ''}<image width="64" height="64"${grey ? ' filter="url(#g)"' : ''} href="data:image/png;base64,${png64}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

// ---------- document shell ----------
const CATS = { money: ['scale', 'Money &amp; bills'], chores: ['sparkle', 'Chores &amp; cleaning'] };
const mastBar = (cat, tag = 'Free household tools') => `<div class="mast-bar">
    <div class="brand"><img class="logo" src="${LOGO}" alt="" width="128" height="128">Equalize<span>${tag}</span></div>
    <span class="cat">${icon(CATS[cat][0])}${CATS[cat][1]}</span>
  </div>`;
const mast = ({ cat, eyebrow, title, sub, meta = [['Prepared', PREPARED]] }) => `<header class="mast">
  ${mastBar(cat)}
  <div class="mast-main">
    <div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h1 class="title">${title}</h1><p class="sub">${sub}</p></div>
    <dl class="meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  </div>
</header>`;

function doc({ file, title, mode = 'colour', dir = 'b', cat, tool, slug, landscape = false, running, body }) {
  const url = `equalizeapp.com/tools/${slug}/`;
  const q = s => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  // Continuation pages (never the first) carry a short running header for context.
  const run = running ? `
@page { @top-left { content: "${q(running)}  ·  continued"; } @top-right { content: "Equalize"; } }
@page :first { @top-left { content: none; } @top-right { content: none; } }` : '';
  const html = `<!DOCTYPE html>
<html lang="en-GB" data-mode="${mode}" data-dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>${esc(title)} — Equalize</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../print.css">
<style>
@page { @bottom-left { content: url("${footLogo(mode === 'ink')}") "  Equalize"; } @bottom-center { content: "${url}  ·  Made with Equalize's free ${q(tool)}"; } }${run}
</style>
</head>
<body class="cat-${cat}${landscape ? ' landscape' : ''}">
${PATTERNS}
${body}
</body>
</html>
`;
  writeFileSync(new URL(file, OUT), html);
  return file;
}
const endnote = (left, right = 'Entries were processed in your browser.') => `<p class="endnote"><span>${left}</span><span>${right}</span></p>`;
// A one-paragraph band (method, privacy): icon, bold lead-in, plain sentences.
const note = (ico, html) => `<p class="note section">${icon(ico)}<span>${html}</span></p>`;
const sec = (ico, text, aside = '') => `<h2 class="sec"><span class="sec-ico">${icon(ico)}</span><span>${text}</span>${aside ? `<small>${aside}</small>` : ''}</h2>`;

// =====================================================================
// 1. Rent
// =====================================================================
function rentDoc(file, { mode = 'colour', data = D.rent() } = {}) {
  const { value: v, roomNames } = data;
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const room = id => v.rooms.find(r => r.id === id);
  const size = r => `${(Number(r.weightHundredths) / 100).toFixed(1)} m²`;
  const totalSize = v.rooms.reduce((s, r) => s + r.weightHundredths, 0n);
  const n = v.members.length;
  const cards = v.contributions.map(c => `
    <article class="pcard m${idx(c.memberId) + 1}">
      <div class="pname">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}</div>
      <div class="pamount">${money(c.amount)}</div>
      <div class="pnote"><b>${pct(c.amount, v.total)}</b> of the rent<br>${esc(roomNames[c.roomId])}, ${size(room(c.roomId))}</div>
    </article>`).join('');
  // Share bar (SVG). Widths are display-only proportions of the exact amounts.
  let x = 0; const W = 1000;
  const segs = v.contributions.map((c, i) => {
    const w = Number(c.amount * 100000n / v.total) / 100000 * W;
    const s = `<rect class="seg s${(i % 8) + 1}" x="${(x + 1).toFixed(2)}" y="21" width="${(w - 4).toFixed(2)}" height="20" rx="5"/>
      <text x="${(x + w / 2).toFixed(1)}" y="14" text-anchor="middle" class="seglab">${esc(initials(name(c.memberId)))} · ${pct(c.amount, v.total)}</text>`;
    x += w; return s;
  }).join('');
  const rows = v.contributions.map(c => { const r = room(c.roomId); return `
    <tr><th scope="row"><span class="who">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}</span></th>
    <td>${esc(roomNames[c.roomId])}</td><td class="num">${size(r)}</td><td class="num">${money(c.common)}</td><td class="num">${money(c.private)}</td><td class="num"><b>${money(c.amount)}</b></td></tr>`; }).join('');
  const body = `${mast({ cat: 'money', title: 'Rent split', sub: `<b>${money(v.total)} a month</b> · split by room size · ${n} people` })}
<main>
<section class="summary">
  <div><p class="label">Total rent</p><p class="fig">${money(v.total)}<small>per month</small></p>
    <ul class="facts" style="margin-top:2mm"><li>${icon('people')}${n} people, ${v.rooms.length} rooms</li></ul></div>
  <div><p class="label">How it's split</p>
    <ul class="facts"><li>${icon('ruler')}<span><b>By room size</b>: bigger rooms pay more</span></li>
    <li>${icon('home')}<span><b>${v.commonPercent}% shared space</b> (${money(v.commonTotal)}), split equally</span></li>
    <li>${icon('scale')}<span><b>${100 - v.commonPercent}% by room</b> (${money(v.privateTotal)}), across ${(Number(totalSize) / 100).toFixed(1)}&nbsp;m²</span></li></ul></div>
</section>
<section class="section keep">${sec('people', 'Who pays what', 'each month')}
  <div class="people" style="--cols:${cols(n)}">${cards}</div>
  <figure class="share"><svg viewBox="0 0 1000 43" role="img" aria-label="Share of the rent by person">${segs}</svg></figure>
</section>
<section class="section keep${n >= 5 ? ' page-break' : ''}">${sec('list', 'Breakdown')}
  <table class="t t--mid"><thead><tr><th scope="col">Person</th><th scope="col">Room</th><th scope="col" class="num">Size</th><th scope="col" class="num">Shared space</th><th scope="col" class="num">Room share</th><th scope="col" class="num">Pays</th></tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${money(v.commonTotal)}</td><td class="num">${money(v.privateTotal)}</td><td class="num">${money(v.total)}</td></tr></tfoot></table>
</section>
<div class="duo duo--wide-right section keep">
  <section class="box">${sec('info', 'How this was worked out')}<ul class="dots">
    <li>${v.commonPercent}% of the rent covers shared space and is split equally. The rest is split by room size.</li>
    <li>People sharing a room share its part equally.</li>
    <li>Amounts are in whole pence. Any leftover penny goes to the largest remainder.</li></ul></section>
  <section class="box">${sec('pencil', 'Our agreement')}<p>We agree to this split from <span class="write"></span></p>
    <div class="sig" style="--cols:${n >= 5 && v.members.every(m => m.name.length <= 16) ? 3 : 2}">${v.members.map(m => `<div>${esc(m.name)}</div>`).join('')}</div></section>
</div>
${endnote("Agreeing a split doesn't change anyone's obligations under your tenancy.")}
</main>`;
  return doc({ file, title: 'Rent split', mode, cat: 'money', tool: 'rent split calculator', slug: 'rent-split-calculator', running: 'Rent split', body });
}

// =====================================================================
// 2. Bills: equal or by income
// =====================================================================
// showIncomeShare is OFF by default: neither incomes nor income percentages are printed.
function billsDoc(file, { mode = 'colour', data = D.bills(), showIncomeShare = false } = {}) {
  const { value: v } = data;
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const prop = id => v.proportions.find(p => p.memberId === id);
  const share = id => pct(prop(id).numerator, prop(id).denominator);
  const n = v.members.length;
  const short = shortNames(v.members);
  const max = v.contributions.reduce((m, c) => [m, c.equal, c.proportional].reduce((a, b) => (b > a ? b : a)), 0n);
  const bw = a => Number(a * 10000n / max) / 10000 * 316;
  const cards = v.contributions.map(c => {
    const up = c.difference > 0n, same = c.difference === 0n;
    return `<article class="cmp-card m${idx(c.memberId) + 1}"><div class="pname">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}${showIncomeShare ? `<small>${share(c.memberId)} of household income</small>` : ''}</div>
      <div class="cmp-row"><div><span class="label">Equal split</span><span class="v">${money(c.equal)}</span></div><div class="hl"><span class="label">By income</span><span class="v">${money(c.proportional)}</span></div></div>
      <svg class="minibars" viewBox="0 0 320 24" aria-hidden="true"><rect class="bar-eq" x="2" y="1" width="${bw(c.equal).toFixed(1)}" height="9" rx="3"/><rect class="bar-pr" x="2" y="14" width="${bw(c.proportional).toFixed(1)}" height="9" rx="3"/></svg>
      <p class="delta">${icon(same ? 'equal' : up ? 'up' : 'down')}${same ? 'The same either way' : `${money(abs(c.difference))} ${up ? 'more' : 'less'} than an equal split`}</p></article>`;
  }).join('');
  const stacked = n >= 4;
  const head2 = v.members.map((m, i) => `<th scope="colgroup" colspan="2" class="num">${esc(short[i])}</th>`).join('');
  const head3 = v.members.map(() => '<th scope="col" class="num">Equal</th><th scope="col" class="num">By income</th>').join('');
  const pair = c => (stacked ? `<td class="num pair"><span>${money(c.equal)}</span><b>${money(c.proportional)}</b></td>` : `<td class="num muted">${money(c.equal)}</td><td class="num">${money(c.proportional)}</td>`);
  const rows = v.bills.map(b => `<tr><th scope="row">${esc(b.label)}</th><td class="num">${money(b.amount)}</td>${b.contributions.map(pair).join('')}</tr>`).join('');
  const foot = v.contributions.map(pair).join('');
  const thead = stacked
    ? `<tr><th scope="col">Bill</th><th scope="col" class="num">Amount</th>${v.members.map((m, i) => `<th scope="col" class="num pair">${esc(short[i])}<span>equal</span><span>by income</span></th>`).join('')}</tr>`
    : `<tr><th scope="col" rowspan="2">Bill</th><th scope="col" rowspan="2" class="num">Amount</th>${head2}</tr><tr>${head3}</tr>`;
  const privacy = showIncomeShare
    ? `<b>What this page shows.</b> Each person's percentage of household income is printed because you chose to include it. The incomes themselves are not printed: a reader can see how your incomes compare, but not what they are.`
    : `<b>What this page shows.</b> Incomes and income percentages are not printed. The by-income amounts are, and they follow each person's share of household income, so a reader could work out how your incomes compare (the ratio), but not what the incomes are.`;
  const body = `${mast({ cat: 'money', title: 'Bills: equal or by income?', sub: `<b>${money(v.total)} of monthly bills</b> · compared for ${n} people` })}
<main>
<section class="summary">
  <div><p class="label">Shared bills</p><p class="fig">${money(v.total)}<small>per month</small></p>
    <ul class="facts" style="margin-top:2mm"><li>${icon('receipt')}${v.bills.length} bills, ${n} people</li></ul></div>
  <div><p class="label">Two ways to split</p>
    <ul class="facts"><li>${icon('people')}<span><b>Equal</b>: each bill is divided equally</span></li>
    <li>${icon('scale')}<span><b>By income</b>: each bill follows take-home income</span></li>
    <li>${icon('info')}<span>Neither is objectively fairer. Agree which suits you.</span></li></ul></div>
</section>
<section class="section keep">${sec('scale', 'Each person, both ways', 'per month · outlined bar = equal split · filled bar = by income')}
  <div class="cmp" style="--cols:${n === 4 ? 2 : cols(n)}">${cards}</div>
</section>
<section class="section">${sec('list', 'Bill by bill', stacked ? 'each person: equal split above, by income below' : '')}
  <table class="t t--compact"><thead>${thead}</thead>
  <tbody>${rows}</tbody><tfoot><tr><td>Total</td><td class="num">${money(v.total)}</td>${foot}</tr></tfoot></table>
</section>
${note('lock', privacy)}
${endnote('Split in whole pence. Leftover pennies go to the largest remainders, so every row adds up.')}
</main>`;
  return doc({ file, title: 'Bills: equal or by income?', mode, cat: 'money', tool: 'income-based bill splitter', slug: 'split-bills-by-income', running: 'Bills: equal or by income?', body });
}

// =====================================================================
// 3. Settling up
// =====================================================================
// ledger: 'inline' (short lists, same page), 'appendix' (long lists, from page 2) or
// 'omit' (summary only, and the page says so in words). Default: by length.
const LEDGER_INLINE_MAX = 10;
function settleDoc(file, { mode = 'colour', data = D.settlement(), title, ledger } = {}) {
  const { value: v } = data;
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const n = v.transfers.length, everyone = v.members.length, count = v.expenses.length;
  const short = shortNames(v.members), sname = id => short[idx(id)];
  ledger ??= count <= LEDGER_INLINE_MAX ? 'inline' : 'appendix';
  const arrow = '<svg viewBox="0 0 52 14" aria-hidden="true"><path d="M2 7h46M41 2l7 5-7 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const pays = v.balanced ? '<div class="pay-row"><b>Already balanced.</b> Nobody needs to pay anyone.</div>' : v.transfers.map(t => `
    <div class="pay-row"><div class="pay-who">${badge(name(t.fromId), idx(t.fromId))}${esc(name(t.fromId))}</div>
      <div class="pay-verb">pays${arrow}</div>
      <div class="pay-who">${badge(name(t.toId), idx(t.toId))}${esc(name(t.toId))}</div>
      <div class="pay-amt">${money(t.amount)}</div>
      <div class="pay-tick"><span class="cb cb-lg"></span>Paid</div></div>`).join('');
  const bal = v.balances.map(b => {
    const word = b.balance === 0n ? `${icon('equal')}Settled` : b.balance > 0n ? `${icon('into')}Receives` : `${icon('up')}Pays`;
    return `<article class="bal m${idx(b.memberId) + 1}"><div class="pname">${badge(name(b.memberId), idx(b.memberId))}${esc(name(b.memberId))}</div>
      <p class="bal-word">${word}</p><p class="bal-net">${money(abs(b.balance))}</p>
      <dl class="bal-dl"><div><dt>Paid</dt><dd>${money(b.paid)}</dd></div><div><dt>Fair share</dt><dd>${money(b.share)}</dd></div></dl></article>`;
  }).join('');
  const exp = v.expenses.map((e, i) => `<tr><td class="num muted">${i + 1}</td><th scope="row">${esc(e.label)}</th><td>${esc(sname(e.payerId))}</td>
    <td>${e.allocations.length === everyone ? 'Everyone' : e.allocations.map(a => esc(sname(a.memberId))).join(', ')}</td><td class="num">${money(e.amount)}</td></tr>`).join('');
  const table = `<table class="t ledger"><thead><tr><th scope="col" class="num">#</th><th scope="col">Expense</th><th scope="col">Paid by</th><th scope="col">Split between</th><th scope="col" class="num">Amount</th></tr></thead><tbody>${exp}</tbody>
  <tfoot><tr><td></td><td colspan="3">Total of ${count} expenses</td><td class="num">${money(v.total)}</td></tr></tfoot></table>`;
  const method = note('info', `<b>How this was worked out.</b> Each expense is split equally between the people it was for, in whole pence. A balance is what someone paid, minus their fair share. Payments pair the largest amount owed with the largest amount due, so someone may pay a person who didn't buy a particular item; the totals still come out exactly.`);
  const pointer = ledger === 'appendix'
    ? `<p class="pointer section">${icon('receipt')}<span><b>Expense appendix.</b> All ${count} expenses behind these figures (${money(v.total)} in total) are listed in the appendix, starting on page 2.</span></p>`
    : ledger === 'omit'
      ? `<p class="pointer section">${icon('info')}<span><b>Summary only.</b> The ${count} individual expenses (${money(v.total)} in total) are not included in this printout. Choose "Summary and expense list" when printing to include them.</span></p>` : '';
  const body = `${mast({ cat: 'money', title: 'Settling up', sub: `<b>${esc(title)}</b> · ${count} expenses · ${money(v.total)} in total` })}
<main>
<section>${sec('swap', v.balanced ? 'Nothing to pay' : `${n} payment${n === 1 ? '' : 's'} settle${n === 1 ? 's' : ''} everything`, 'tick each one when it is paid')}
  <div class="pay-panel">${pays}</div></section>
<section class="section keep">${sec('scale', 'Where everyone stands', 'before the payments above')}
  <div class="people" style="--cols:${cols(everyone)}">${bal}</div></section>
${ledger === 'inline' ? `<section class="section">${sec('receipt', 'Every expense', `${count} in total`)}${table}</section>` : ''}
${pointer}
${method}
${endnote("A record only. Equalize's free tools don't send, request or track payments.")}
${ledger === 'appendix' ? `<section class="appendix">${sec('receipt', `Appendix: every expense`, `${esc(title)} · ${count} expenses`)}${table}
  ${endnote(`End of the appendix. ${count} expenses, ${money(v.total)} in total, as summarised on page 1.`, '')}</section>` : ''}
</main>`;
  return doc({ file, title: 'Settling up', mode, cat: 'money', tool: 'shared expense splitter', slug: 'shared-expense-splitter', running: `Settling up · ${title}`, body });
}

// =====================================================================
// 4. Chore chart (landscape, one week per page)
// =====================================================================
function choresDoc(file, { mode = 'colour', dir = 'b', data = D.chores(), household = D.HOUSEHOLD } = {}) {
  const { input, value: v } = data;
  const members = v.members;
  const idx = id => members.findIndex(m => m.id === id);
  const name = id => members.find(m => m.id === id).name;
  const short = shortNames(members);
  const tasks = input.tasks;
  // Up to 10 chores: roomy rows. 11 or more: denser rows (same name size, slightly
  // smaller boxes). Four or more people: plainer legend chips and progress strip.
  const dense = tasks.length > 10, many = members.length >= 4;
  const row = dense ? 8.2 : 10.2;
  const nmCls = s => (s.length > 8 ? ' nm--xlong' : s.length > 7 ? ' nm--long' : '');
  const weeks = [];
  for (let w = 0; w < v.horizonWeeks; w++) {
    const occ = v.occurrences.filter(o => o.weekIndex === w);
    const days = Array.from({ length: 7 }, (_, d) => addDays(v.startDate, w * 7 + d));
    const load = D.workload({ occurrences: occ, memberIds: members.map(m => m.id) }); // per-person counts from the core
    const stat = id => load.byMember.find(b => b.memberId === id);
    const weekLabel = `Week ${w + 1} · ${shortDate(days[0])} – ${shortDate(days[6])}`;
    const head = days.map((day, d) => { const wd = weekday(day);
      return `<th scope="col" class="day${wd >= 5 ? ' we' : ''}${wd === 5 ? ' sat' : ''}"><span>${DAYS[wd]}</span><b>${dParts(day).d}</b></th>`; }).join('');
    const rows = tasks.map(t => {
      const cells = days.map(day => {
        const wd = weekday(day), cls = `${wd >= 5 ? 'we' : ''}${wd === 5 ? ' sat' : ''}`.trim();
        const o = occ.find(x => x.taskId === t.id && x.date === day);
        if (!o) return `<td${cls ? ` class="${cls}"` : ''}></td>`;
        const i = idx(o.assigneeId);
        return `<td${cls ? ` class="${cls}"` : ''}><div class="slot m${(i % 8) + 1}"><span class="nm${nmCls(short[i])}"><span>${esc(short[i])}${t.fixedMemberId ? '<small>every week</small>' : ''}</span></span><span class="cb cb-lg"></span></div></td>`;
      }).join('');
      return `<tr><th scope="row" class="task"><b>${esc(t.title)}</b><small>${esc(catLabel(t.category))}${t.estimatedMinutes ? ` · ${t.estimatedMinutes} min` : ''}</small></th>${cells}</tr>`;
    }).join('');
    const legend = members.map((m, i) => { const s = stat(m.id);
      return `<li class="m${(i % 8) + 1}">${badge(m.name, i)}<span><span class="who-n">${esc(m.name)}</span><small>${s.occurrenceCount} job${s.occurrenceCount === 1 ? '' : 's'} · ${mins(s.knownMinutes)}</small></span></li>`; }).join('');
    const progress = members.map((m, i) => `<span class="pg m${(i % 8) + 1}">${badge(m.name, i)}<b>${esc(short[i])}</b><i></i><small>of ${stat(m.id).occurrenceCount}</small></span>`).join('');
    weeks.push(`<section class="week${dense ? ' week--dense' : ''}">
  <header>${mastBar('chores', 'Chore chart')}</header>
  <div class="wk-hero">
    <div class="wk-title">${household ? `<p class="eyebrow">${esc(household)}</p>` : ''}<h1 class="title"><b>Week ${w + 1}</b> <span>${range(days[0], days[6])}</span></h1>
      <p class="sub">Week ${w + 1} of ${v.horizonWeeks} · ${input.mode === 'rotating' ? 'names rotate each week' : 'same names every week'}</p></div>
    <ul class="wk-people${many ? ' wk-people--many' : ''}">${legend}</ul>
  </div>
  <table class="chart${dense ? ' chart--dense' : ''}" style="--row:${row}mm"><thead><tr><th scope="col" class="corner"><b>${weekLabel}</b>Chore</th>${head}</tr></thead><tbody>${rows}</tbody></table>
  <div class="wk-progress${many ? ' wk-progress--many' : ''}"><span class="label">Done this week</span>${progress}<span class="pg-notes">Notes<i></i></span></div>
  ${endnote(`Job counts and minutes are estimates, not a fairness score.${tasks.some(t => t.fixedMemberId) ? ' Names marked "every week" keep that chore; the others rotate.' : ''}`, `Prepared ${PREPARED} · Entries were processed in your browser.`)}
</section>`);
  }
  return doc({ file, title: 'Chore chart', mode, dir, cat: 'chores', tool: 'chore chart generator', slug: 'chore-chart-generator', landscape: true, body: `<main>${weeks.join('\n')}</main>` });
}

// =====================================================================
// 5. Cleaning schedule (landscape): monthly overview + detailed schedule
// =====================================================================
function cleaningModel(data) {
  const { input, value: v, warnings } = data;
  const { y, m } = dParts(`${v.month}-01`);
  const days = []; for (let d = `${v.month}-01`; d.startsWith(v.month); d = addDays(d, 1)) days.push(d);
  const roomName = id => v.rooms.find(r => r.id === id).name;
  const tasks = [...v.occurrences.reduce((map, o) => {
    if (!map.has(o.taskId)) map.set(o.taskId, { ...o, dates: [] });
    map.get(o.taskId).dates.push(o.date); return map; }, new Map()).values()];
  const byFreq = f => tasks.filter(t => t.frequency === f);
  const over = new Map(warnings.filter(w => w.code === 'TIME_GUIDE_EXCEEDED').map(w => [w.date, w]));
  const dayLabel = iso => `${DAYS[weekday(iso)]} ${dParts(iso).d}`;
  const moved = v.adjustments.map(a => { const t = tasks.find(x => x.taskId === a.taskId);
    const why = [a.reasons.includes('MONTH_END_CLAMP') ? 'the month is shorter' : '', a.reasons.includes('PREFERRED_WEEKDAY') ? `${DAYS_LONG[weekday(a.clampedDate)]} isn't one of your cleaning days` : ''].filter(Boolean).join(' and ');
    return `${esc(t.title)} moved from ${a.reasons.includes('MONTH_END_CLAMP') ? `day ${a.requestedDay}` : dayLabel(a.clampedDate)} to ${dayLabel(a.scheduledDate)} (${why})`; });
  const dailyMinutes = byFreq('daily').every(t => t.estimatedMinutes != null) ? byFreq('daily').reduce((s, t) => s + t.estimatedMinutes, 0) : null;
  // Monday-start calendar weeks (weekday from the core's calendar)
  const weeks = []; let cur = null;
  for (const d of days) { if (!cur || weekday(d) === 0) { cur = Array(7).fill(null); weeks.push(cur); } cur[weekday(d)] = d; }
  return { input, v, y, m, days, roomName, tasks, byFreq, over, dayLabel, moved, dailyMinutes, weeks, limit: input.dailyLimitMinutes,
    monthName: MONTHS[m - 1], total: v.workload.total };
}
const cleaningHero = (M, household, kind) => `<header>${mastBar('chores', 'Cleaning schedule')}</header>
<div class="cl-hero">
  <div>${`<p class="eyebrow">${household ? `${esc(household)} · ` : ''}${kind}</p>`}<h1 class="title"><b>${M.monthName}</b> <span>${M.y}</span></h1>
    <p class="sub">${M.v.rooms.length} rooms · ${M.tasks.length} routines · about ${mins(M.total.knownMinutes)}</p></div>`;
const cleaningKey = M => `<ul class="cl-key">
    ${M.byFreq('daily').length ? `<li class="f-d"><span class="cb cb-sm f-d"></span><span><b>Every day</b> · ${esc(lower(list(M.byFreq('daily').map(t => t.title)).toLowerCase()))}${M.dailyMinutes != null ? ` (about ${mins(M.dailyMinutes)})` : ''}. One tick covers the routine.</span></li>` : ''}
    <li class="f-w"><span class="cb cb-sm f-w"></span><span><b>Every week</b> · on the day shown</span></li>
    ${M.over.size ? `<li><span class="tag-over">${icon('alert')}min</span><span><b>Over your ${M.limit}-minute guide</b> · ${M.over.size} day${M.over.size === 1 ? '' : 's'}, shown with the day's total. Nothing was moved or removed to fit the guide.</span></li>` : `<li>${icon('clock')}<span>No day goes over your ${M.limit}-minute guide.</span></li>`}
    <li class="f-m"><span class="cb cb-sm f-m"></span><span><b>Once this month</b> · on the date shown</span></li>
  </ul>
</div>`;

function cleaningOverviewDoc(file, { mode = 'colour', data = D.cleaning(), household = D.HOUSEHOLD } = {}) {
  const M = cleaningModel(data);
  const hasDaily = M.byFreq('daily').length > 0;
  const cell = M.weeks.length >= 6 ? 18 : M.weeks.length === 5 ? 21.4 : 26;
  const rows = M.weeks.map(wk => `<tr>${wk.map((d, i) => {
    const we = i >= 5 ? ' we' : '';
    if (!d) return `<td class="out${we}"></td>`;
    const jobs = M.v.occurrences.filter(o => o.date === d && o.frequency !== 'daily');
    const o = M.over.get(d);
    return `<td class="day${we}"><div class="d-top"><b class="d-num">${dParts(d).d}</b>${hasDaily && M.v.occurrences.some(x => x.date === d && x.frequency === 'daily') ? '<span class="cb f-d"></span>' : ''}</div>
      ${jobs.length ? `<ul class="d-jobs">${jobs.map(j => `<li><span class="cb cb-sm ${j.frequency === 'monthly' ? 'f-m' : 'f-w'}"></span>${esc(j.title)}</li>`).join('')}</ul>` : ''}
      ${o ? `<p class="d-load"><span class="tag-over">${icon('alert')}${o.knownMinutes} min</span></p>` : ''}</td>`;
  }).join('')}</tr>`).join('');
  const body = `<main>${cleaningHero(M, household, 'Monthly overview')}
  ${cleaningKey(M)}
<table class="cal" style="--cell:${cell}mm"><thead><tr>${DAYS_LONG.map((d, i) => `<th scope="col"${i >= 5 ? ' class="we"' : ''}>${d}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
${endnote(`Rooms and times for each job are on the detailed schedule.${M.moved.length ? ` ${M.moved.join('; ')}.` : ''} This plan doesn't assign people; the chore chart does.`, `Prepared ${PREPARED} · Entries were processed in your browser.`)}
</main>`;
  return doc({ file, title: `Cleaning schedule: ${M.monthName} ${M.y}`, mode, cat: 'chores', tool: 'cleaning schedule generator', slug: 'cleaning-schedule-generator', landscape: true,
    running: `Cleaning schedule · ${M.monthName} ${M.y}`, body });
}

function cleaningDetailDoc(file, { mode = 'colour', data = D.cleaning(), household = D.HOUSEHOLD } = {}) {
  const M = cleaningModel(data);
  const meta = t => `${esc(M.roomName(t.roomId))}${t.estimatedMinutes != null ? ` · ${t.estimatedMinutes} min` : ''}`;
  const daily = M.byFreq('daily'), weekly = M.byFreq('weekly'), monthly = M.byFreq('monthly');
  const dayCls = d => `${weekday(d) === 0 && dParts(d).d !== 1 ? 'mon' : ''}${weekday(d) >= 5 ? ' we' : ''}`.trim();
  const dailyBlock = daily.length ? `<section class="trk-wrap f-d">
  <div class="trk-head"><span class="cb cb-sm f-d"></span><h2>Every day</h2><small>${M.dailyMinutes != null ? `about ${mins(M.dailyMinutes)} a day · ` : ''}tick the circle when it's done</small></div>
  <div class="trk-body"><table class="trk"><thead><tr><th class="tl" scope="col">Routine</th>${M.days.map(d => `<th scope="col" class="${dayCls(d)}"><span>${DAYS[weekday(d)][0]}</span><b>${dParts(d).d}</b></th>`).join('')}</tr></thead>
  <tbody>${daily.map(t => `<tr><td class="tl">${esc(t.title)}<small>${meta(t)}</small></td>${M.days.map(d => `<td class="${dayCls(d)}">${t.dates.includes(d) ? '<span class="cb f-d"></span>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
</section>` : '';
  const weeklyBlock = weekly.length ? `<section class="trk-wrap f-w">
  <div class="trk-head"><span class="cb cb-sm f-w"></span><h2>Every week</h2><small>one box for each time this month</small></div>
  <div class="trk-body"><ul class="rows">${weekly.map(t => `<li><span class="what">${esc(t.title)}<small>${meta(t)}</small></span>
    <span class="occs">${t.dates.map(d => `<span class="occ"><span class="cb cb-sm f-w"></span><b>${DAYS[weekday(d)]}</b> ${dParts(d).d}</span>`).join('')}</span></li>`).join('')}</ul></div>
</section>` : '';
  const monthlyBlock = monthly.length ? `<section class="trk-wrap f-m">
  <div class="trk-head"><span class="cb cb-sm f-m"></span><h2>Once this month</h2><small>on the date shown</small></div>
  <div class="trk-body"><ul class="rows rows--month">${monthly.map(t => `<li><span class="cb f-m"></span><span class="when">${M.dayLabel(t.dates[0])}</span><span class="what">${esc(t.title)}<small>${meta(t)}</small></span></li>`).join('')}</ul></div>
</section>` : '';
  // Week-by-week totals come from the core's workload summary for each week's jobs.
  const weekLoad = M.weeks.map(wk => { const ds = wk.filter(Boolean);
    const w = D.workload({ occurrences: M.v.occurrences.filter(o => ds.includes(o.date)) });
    return `${dParts(ds[0]).d}–${dParts(ds[ds.length - 1]).d} ${M.monthName.slice(0, 3)}: ${mins(w.total.knownMinutes)}`; });
  const overList = [...M.over.values()].map(o => `${M.dayLabel(o.date)} (${o.knownMinutes} min)`);
  const loadBlock = `<section class="trk-wrap f-o load">
  <div class="trk-head">${icon('clock')}<h2>Time this month</h2><small>estimates, not targets</small></div>
  <div class="trk-body" style="padding-top:2mm;padding-bottom:2.4mm"><p><b>About ${mins(M.total.knownMinutes)} in total.</b> Week by week: ${weekLoad.join(' · ')}.</p>
    ${overList.length ? `<p><span class="tag-over">${icon('alert')}Over your ${M.limit}-minute guide</span> ${overList.length} day${overList.length === 1 ? '' : 's'}: ${overList.join(', ')}. Nothing was moved or removed to fit the guide.</p>` : `<p>No day goes over your ${M.limit}-minute guide.</p>`}
    ${M.moved.length ? `<p><b>Moved:</b> ${M.moved.join('; ')}.</p>` : ''}</div>
</section>`;
  const notesBlock = `<section class="box">${sec('pencil', 'Extra jobs and notes')}<div class="write-rows">${'<div><span class="cb"></span><i></i></div>'.repeat(6)}</div></section>`;
  const body = `<main>${cleaningHero(M, household, 'Detailed schedule')}
  <dl class="meta"><div><dt>Prepared</dt><dd>${PREPARED}</dd></div></dl>
</div>
${dailyBlock}
${weekly.length + monthly.length > 8
    // long schedules: weekly jobs take the full width; the rest stays together below
    ? `<div class="section">${weeklyBlock}</div>
<div class="cl-grid cl-grid--even section keep">${monthlyBlock}<div class="cl-stack">${loadBlock}${notesBlock}</div></div>`
    : `<div class="cl-grid section">${weeklyBlock}${monthlyBlock}</div>
<div class="cl-grid section keep">${loadBlock}${notesBlock}</div>`}
${endnote("Frequencies are suggestions you can change. This plan doesn't assign people; the chore chart does.")}
</main>`;
  return doc({ file, title: `Cleaning schedule: ${M.monthName} ${M.y}`, mode, cat: 'chores', tool: 'cleaning schedule generator', slug: 'cleaning-schedule-generator', landscape: true,
    running: `Cleaning schedule · ${M.monthName} ${M.y}`, body });
}

// =====================================================================
// 6. Checklist
// =====================================================================
function checklistDoc(file, { mode = 'colour', dir = 'b', data = D.checklist('essentials'), household = D.HOUSEHOLD, blanks = 1, extra = 6 } = {}) {
  const { value: v } = data;
  const blank = '<li class="blank"><span class="cb"></span><i></i></li>';
  const groups = v.groups.map((g, gi) => { const [ico, hue] = AREA[g.label] ?? ['list', 'slate'];
    return `
  <section class="ck-group h-${hue}${g.items.length > 9 ? ' long' : ''}">
    <header class="ck-head"><span class="ck-num">${String(gi + 1).padStart(2, '0')}</span><span class="ck-ico">${icon(ico)}</span><h2>${esc(catLabel(g.label))}</h2><small>${g.items.length} task${g.items.length === 1 ? '' : 's'}</small></header>
    <ul class="ck-list">${g.items.map(it => `<li><span class="cb"></span><span class="t">${esc(it.title)}${it.note ? `<span class="n">${esc(it.note)}</span>` : ''}</span></li>`).join('')}${blank.repeat(blanks)}</ul>
  </section>`; }).join('');
  const body = `${mast({ cat: 'chores', title: 'Household chores checklist', sub: `<b>${v.counts.total} tasks</b> in ${v.groups.length} areas of the home` })}
<main>
<div class="ck-strip">
  <span class="fld"><span class="label">Household</span>${household ? `<b>${esc(household)}</b>` : '<span class="write" style="min-width:52mm"></span>'}</span>
  <span class="fld"><span class="label">Week of</span><span class="write" style="min-width:26mm"></span></span>
  <span class="how"><span class="cb cb-sm"></span>Tick when done · blank lines are for your own tasks</span>
</div>
<div class="ck-cols">${groups}</div>
<section class="ck-group ck-extra">
  <header class="ck-head"><span class="ck-num">+</span><span class="ck-ico">${icon('pencil')}</span><h2>Our extra tasks</h2><small>write your own</small></header>
  <ul class="ck-list">${blank.repeat(extra)}</ul>
</section>
${endnote(`${v.counts.total} tasks. To plan when and who, use the cleaning schedule or the chore chart.`, `Entries were processed in your browser.`)}
</main>`;
  return doc({ file, title: 'Household chores checklist', mode, dir, cat: 'chores', tool: 'household chores checklist', slug: 'household-chores-checklist', running: 'Household chores checklist', body });
}

// ---------- build ----------
const built = [
  rentDoc('rent.html'), rentDoc('rent-ink.html', { mode: 'ink' }), rentDoc('rent-long.html', { data: D.rentLong() }),
  billsDoc('bills.html'), billsDoc('bills-ink.html', { mode: 'ink' }), billsDoc('bills-pct.html', { showIncomeShare: true }),
  billsDoc('bills-long.html', { data: D.billsLong() }),
  settleDoc('settlement.html', { title: 'Weekend in the Lake District' }),
  settleDoc('settlement-ink.html', { mode: 'ink', title: 'Weekend in the Lake District' }),
  settleDoc('settlement-long.html', { data: D.settlementLong(), title: 'House kitty, January to March' }),
  settleDoc('settlement-long-summary.html', { data: D.settlementLong(), title: 'House kitty, January to March', ledger: 'omit' }),
  choresDoc('chores-a.html', { dir: 'a' }), choresDoc('chores-b.html', { dir: 'b' }),
  choresDoc('chores-a-ink.html', { dir: 'a', mode: 'ink' }), choresDoc('chores-b-ink.html', { dir: 'b', mode: 'ink' }),
  choresDoc('chores-long.html', { data: D.choresLong(), household: '' }),
  cleaningOverviewDoc('cleaning-overview.html'), cleaningOverviewDoc('cleaning-overview-ink.html', { mode: 'ink' }),
  cleaningDetailDoc('cleaning-detail.html'), cleaningDetailDoc('cleaning-detail-ink.html', { mode: 'ink' }),
  cleaningOverviewDoc('cleaning-long-overview.html', { data: D.cleaningLong(), household: '' }),
  cleaningDetailDoc('cleaning-long-detail.html', { data: D.cleaningLong(), household: '' }),
  checklistDoc('checklist-a.html', { dir: 'a' }), checklistDoc('checklist-b.html', { dir: 'b' }),
  checklistDoc('checklist-a-ink.html', { dir: 'a', mode: 'ink' }), checklistDoc('checklist-b-ink.html', { dir: 'b', mode: 'ink' }),
  checklistDoc('checklist-long.html', { data: D.checklistLong(), household: '', blanks: 0, extra: 4 })
];
console.log(`built ${built.length} pages | cores`, D.VERSIONS);
