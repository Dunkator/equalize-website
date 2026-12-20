// W04 printable review: builds the printable HTML examples from core results.
// Prototype only (not served, not production code). Run: node build.mjs
// Output: pages/*.html. Then: node render.mjs (PDF + PNG via real Chrome).
import { writeFileSync, mkdirSync } from 'node:fs';
import * as D from './data.mjs';

const OUT = new URL('./pages/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const PREPARED = '20 December 2026';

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
const CAT = { 'Living/shared spaces': 'Living & shared spaces', 'Food/shopping': 'Food & shopping', 'Waste/outdoor': 'Waste & outdoor' };
const catLabel = c => CAT[c] ?? c;

// ---------- icons (inline SVG symbols; stroke, currentColor) ----------
const ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  sparkle: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  rotate: '<path d="M20 11a8 8 0 0 0-14.6-4.5L3.5 9"/><path d="M3.5 4v5h5"/><path d="M4 13a8 8 0 0 0 14.6 4.5l1.9-2.5"/><path d="M20.5 20v-5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  scale: '<path d="M12 3v18M5 21h14M4 7h16"/><path d="M4 7l-2.5 6a3 3 0 0 0 5 0L4 7zM20 7l-2.5 6a3 3 0 0 0 5 0L20 7z"/>',
  up: '<path d="M7 17L17 7M9 7h8v8"/>', down: '<path d="M7 7l10 10M17 9v8H9"/>',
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
  arrow: '<path d="M2 12h19M15 6l6 6-6 6"/>',
  pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'
};
const icon = n => `<svg class="i" aria-hidden="true" viewBox="0 0 24 24">${ICONS[n]}</svg>`;
const CAT_ICON = { Kitchen: 'pot', Bathroom: 'bath', Bedrooms: 'bed', 'Living/shared spaces': 'sofa', Laundry: 'shirt',
  'Food/shopping': 'basket', 'Household administration': 'doc', 'Waste/outdoor': 'bin', Pets: 'paw', 'Household coordination': 'compass', Waste: 'bin' };

// ---------- document shell ----------
function doc({ file, title, mode = 'colour', cat, tool, slug, landscape = false, sub, meta = `Prepared<b>${PREPARED}</b>`, body, compact = false }) {
  const url = `equalizeapp.com/tools/${slug}/`;
  const page = landscape ? '@page landscape' : '@page';
  const html = `<!DOCTYPE html>
<html lang="en-GB" data-mode="${mode}">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>${esc(title)} — Equalize</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../print.css">
<style>${page} { @bottom-left { content: "${url}  ·  Made with Equalize's free ${tool}"; } }</style>
</head>
<body class="cat-${cat}${landscape ? ' landscape' : ''}">
<header class="doc-head"${compact ? ' style="margin-bottom:3mm"' : ''}>
  <div class="brandbar">
    <div class="brand"><img src="../../../src/images/brand/equalize-logo-128.png" alt="Equalize" width="128" height="128">Equalize <span>· Free household tools</span></div>
    <span class="cat-pill">${icon(cat === 'money' ? 'scale' : 'sparkle')}${cat === 'money' ? 'Money &amp; bills' : 'Chores &amp; cleaning'}</span>
  </div>
  <div class="titlerow"${compact ? ' style="margin-top:2.5mm"' : ''}>
    <div><h1 class="doc-title"${compact ? ' style="font-size:20pt"' : ''}>${esc(title)}</h1><p class="doc-sub">${sub}</p></div>
    <div class="doc-meta">${meta}</div>
  </div>
  ${compact ? '' : '<div class="accent-rule"></div>'}
</header>
<main>
${body}
</main>
<div class="screen-footer"><span>${url} · Made with Equalize's free ${tool}</span><span>Screen preview · print or save as PDF for pages</span></div>
</body>
</html>
`;
  writeFileSync(new URL(file, OUT), html);
  return file;
}

// ---------- 1. Rent ----------
function rentDoc(mode, file) {
  const { value: v, roomNames } = D.rent();
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const room = id => v.rooms.find(r => r.id === id);
  const size = r => `${(Number(r.weightHundredths) / 100).toFixed(1)} m²`;
  const totalSize = v.rooms.reduce((s, r) => s + r.weightHundredths, 0n);
  const cards = v.contributions.map(c => `
    <article class="pcard m${idx(c.memberId) + 1}">
      <div class="pname">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}</div>
      <div class="pamount">${money(c.amount)}</div>
      <div class="pnote">${pct(c.amount, v.total)} · ${esc(roomNames[c.roomId].toLowerCase())} room</div>
    </article>`).join('');
  // proportion bar (SVG). Widths are display-only proportions of exact amounts.
  let x = 0; const W = 1000;
  const segs = v.contributions.map((c, i) => {
    const w = Number(c.amount * 100000n / v.total) / 100000 * W;
    const s = `<rect class="seg s${i + 1}" x="${x.toFixed(2)}" y="22" width="${(w - 3).toFixed(2)}" height="34" rx="6"/>
      <text x="${(x + w / 2).toFixed(1)}" y="14" text-anchor="middle" class="seglab">${esc(initials(name(c.memberId)))} · ${pct(c.amount, v.total)}</text>`;
    x += w; return s;
  }).join('');
  const rows = v.contributions.map(c => { const r = room(c.roomId); return `
    <tr><th scope="row"><span class="who">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}</span></th>
    <td>${esc(roomNames[c.roomId])}</td><td class="num">${size(r)}</td><td class="num">${money(c.common)}</td><td class="num">${money(c.private)}</td><td class="num"><b>${money(c.amount)}</b></td></tr>`; }).join('');
  const body = `
<section class="card card--tint hero1">
  <div><div class="label">Total rent</div><div class="big">${money(v.total)}<small>per month</small></div>
    <ul class="facts" style="margin-top:2.5mm"><li>${icon('people')}${v.members.length} people, ${v.rooms.length} rooms</li></ul></div>
  <div><div class="label">How it's split</div>
    <ul class="facts"><li>${icon('ruler')}<span><b>By room size</b>: bigger rooms pay more</span></li>
    <li>${icon('home')}<span><b>${v.commonPercent}% shared space</b> (${money(v.commonTotal)}), split equally</span></li>
    <li>${icon('scale')}<span><b>${100 - v.commonPercent}% by room</b> (${money(v.privateTotal)}), across ${(Number(totalSize) / 100).toFixed(1)}&nbsp;m²</span></li></ul></div>
</section>
<section class="section keep"><h2 class="sec-head">${icon('people')}Who pays what</h2><div class="people">${cards}</div>
  <svg class="propbar" style="margin-top:4mm" viewBox="0 0 1000 60" role="img" aria-label="Share of rent by person">
    <defs>
      <pattern id="p1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="0" x2="0" y2="8" stroke="#1F2937" stroke-width="2.2"/></pattern>
      <pattern id="p2" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#fff"/><circle cx="3.5" cy="3.5" r="1.4" fill="#1F2937"/></pattern>
      <pattern id="p3" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="4" x2="8" y2="4" stroke="#1F2937" stroke-width="1.6"/></pattern>
    </defs>${segs}</svg>
</section>
<section class="section keep"><h2 class="sec-head">${icon('list')}Breakdown</h2>
  <table class="t"><thead><tr><th scope="col">Person</th><th scope="col">Room</th><th scope="col" class="num">Size</th><th scope="col" class="num">Shared space</th><th scope="col" class="num">Room share</th><th scope="col" class="num">Pays</th></tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${money(v.commonTotal)}</td><td class="num">${money(v.privateTotal)}</td><td class="num">${money(v.total)}</td></tr></tfoot></table>
</section>
<div class="cols2 section">
  <section class="method"><h2 class="sec-head">${icon('info')}How this was worked out</h2><ul>
    <li>${v.commonPercent}% covers shared space, split equally. The rest is split by room size.</li>
    <li>People sharing a room share its part equally.</li>
    <li>Whole pence; any leftover penny goes to the largest remainder.</li></ul></section>
  <section class="method"><h2 class="sec-head">${icon('pencil')}Our agreement</h2><p>We agree to this split from: ______________</p>
    <div class="sig sig--2">${v.members.map(m => `<div>${esc(m.name)}</div>`).join('')}</div></section>
</div>
<p class="endnote"><span>A split you agree doesn't change anyone's obligations under your tenancy.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Rent split', mode, cat: 'money', tool: 'rent split calculator', slug: 'rent-split-calculator',
    sub: `<b>${money(v.total)} a month</b> · split by room size · ${v.members.length} people`, body });
}

// ---------- 2. Bills ----------
function billsDoc(mode, file) {
  const { value: v } = D.bills();
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const prop = id => v.proportions.find(p => p.memberId === id);
  const share = id => pct(prop(id).numerator, prop(id).denominator); // percentage only; incomes never printed
  const max = v.contributions.reduce((m, c) => [m, c.equal, c.proportional].reduce((a, b) => (b > a ? b : a)), 0n);
  const bw = a => Number(a * 10000n / max) / 10000 * 300;
  const cards = v.contributions.map(c => {
    const up = c.difference > 0n, same = c.difference === 0n;
    return `<article class="cmp-card"><div class="pname">${badge(name(c.memberId), idx(c.memberId))}${esc(name(c.memberId))}<span class="pnote" style="margin:0 0 0 auto">${share(c.memberId)} of household income</span></div>
      <div class="cmp-row"><div><span class="label">Equal split</span><span class="v">${money(c.equal)}</span></div><div class="hl"><span class="label">By income</span><span class="v">${money(c.proportional)}</span></div></div>
      <svg class="minibars" viewBox="0 0 320 30" aria-hidden="true"><rect class="bar-eq" x="2" y="2" width="${bw(c.equal).toFixed(1)}" height="11" rx="3"/><rect class="bar-pr" x="2" y="17" width="${bw(c.proportional).toFixed(1)}" height="11" rx="3"/></svg>
      <p class="delta">${icon(up ? 'up' : 'down')}${same ? 'The same either way' : `${money(abs(c.difference))} ${up ? 'more' : 'less'} than an equal split`}</p></article>`;
  }).join('');
  const head2 = v.members.map(m => `<th scope="colgroup" colspan="2" class="num">${esc(m.name)}</th>`).join('');
  const head3 = v.members.map(() => '<th scope="col" class="num">Equal</th><th scope="col" class="num">By income</th>').join('');
  const rows = v.bills.map(b => `<tr><th scope="row">${esc(b.label)}</th><td class="num">${money(b.amount)}</td>${b.contributions.map(c => `<td class="num muted">${money(c.equal)}</td><td class="num">${money(c.proportional)}</td>`).join('')}</tr>`).join('');
  const foot = v.contributions.map(c => `<td class="num">${money(c.equal)}</td><td class="num">${money(c.proportional)}</td>`).join('');
  const body = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="h1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><line x1="0" y1="0" x2="0" y2="8" stroke="#1F2937" stroke-width="2.4"/></pattern></defs></svg>
<section class="card card--tint hero1">
  <div><div class="label">Shared bills</div><div class="big">${money(v.total)}<small>per month</small></div>
    <ul class="facts" style="margin-top:2.5mm"><li>${icon('receipt')}${v.bills.length} bills, ${v.members.length} people</li></ul></div>
  <div><div class="label">Two ways to split</div>
    <ul class="facts"><li>${icon('people')}<span><b>Equal</b>: each bill is divided equally</span></li>
    <li>${icon('scale')}<span><b>By income</b>: each pays their share of take-home income</span></li>
    <li>${icon('info')}<span>Neither is objectively fairer. Agree which suits you.</span></li></ul></div>
</section>
<section class="section keep"><h2 class="sec-head">${icon('scale')}Equal or by income: each person</h2><div class="cmp">${cards}</div>
  <div class="legend"><span><svg class="swg" viewBox="0 0 16 16" aria-hidden="true"><rect class="bar-eq" x="1.2" y="1.2" width="13.6" height="13.6" rx="3"/></svg>Equal split (outlined bar)</span><span><svg class="swg" viewBox="0 0 16 16" aria-hidden="true"><rect class="bar-pr" width="16" height="16" rx="3"/></svg>By income (filled bar)</span></div>
</section>
<section class="section"><h2 class="sec-head">${icon('list')}Bill by bill</h2>
  <table class="t t--compact"><thead><tr><th scope="col" rowspan="2">Bill</th><th scope="col" rowspan="2" class="num">Amount</th>${head2}</tr><tr>${head3}</tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td>Total</td><td class="num">${money(v.total)}</td>${foot}</tr></tfoot></table>
</section>
<p class="endnote"><span>Incomes aren't printed. Bills are split in whole pence.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Bills: equal or by income?', mode, cat: 'money', tool: 'income-based bill splitter', slug: 'split-bills-by-income',
    sub: `<b>${money(v.total)} of monthly bills</b> · compared for ${v.members.length} people`, body });
}

// ---------- 3. Settlement ----------
function settleDoc(mode, file, data, title, paper) {
  const { value: v } = data;
  const name = id => v.members.find(m => m.id === id).name;
  const idx = id => v.members.findIndex(m => m.id === id);
  const n = v.transfers.length;
  const pays = v.balanced ? '<div class="card card--tint"><b>Already balanced.</b> Nobody needs to pay anyone.</div>' : v.transfers.map(t => `
    <div class="pay"><div class="from">${badge(name(t.fromId), idx(t.fromId))}<div><span class="verb">Pays</span>${esc(name(t.fromId))}</div></div>
      <div class="arrow"><b>${money(t.amount)}</b><svg viewBox="0 0 88 16" aria-hidden="true"><path d="M2 8h80M74 2l8 6-8 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      <div class="to">${badge(name(t.toId), idx(t.toId))}<div><span class="verb">To</span>${esc(name(t.toId))}</div></div>
      <div class="done"><span class="cb cb--lg"></span>Paid</div></div>`).join('');
  const bal = v.balances.map(b => `<tr><th scope="row"><span class="who">${badge(name(b.memberId), idx(b.memberId))}${esc(name(b.memberId))}</span></th><td class="num">${money(b.paid)}</td><td class="num">${money(b.share)}</td>
    <td class="num">${b.balance === 0n ? 'Settled' : b.balance > 0n ? `<span class="bal-pos">Receives ${money(b.balance)}</span>` : `<span class="bal-neg">Pays ${money(abs(b.balance))}</span>`}</td></tr>`).join('');
  const everyone = v.members.length;
  const exp = v.expenses.map((e, i) => `<tr><td class="num muted">${i + 1}</td><th scope="row">${esc(e.label)}</th><td>${esc(name(e.payerId))}</td>
    <td>${e.allocations.length === everyone ? 'Everyone' : e.allocations.map(a => esc(name(a.memberId))).join(', ')}</td><td class="num">${money(e.amount)}</td></tr>`).join('');
  const body = `
<section><h2 class="sec-head">${icon('swap')}${v.balanced ? 'Settled' : `${n} payment${n === 1 ? '' : 's'} settle${n === 1 ? 's' : ''} everything`}</h2>
  <div class="payments">${pays}</div>
  <p class="sec-intro" style="margin-top:2.5mm">Tick each payment once it's made. Equalize doesn't send or track payments.</p></section>
<section class="section keep"><h2 class="sec-head">${icon('scale')}Balances</h2>
  <table class="t"><thead><tr><th scope="col">Person</th><th scope="col" class="num">Paid</th><th scope="col" class="num">Fair share</th><th scope="col" class="num">Balance</th></tr></thead><tbody>${bal}</tbody>
  <tfoot><tr><td>Total</td><td class="num">${money(v.total)}</td><td class="num">${money(v.total)}</td><td class="num"></td></tr></tfoot></table></section>
<section class="section"><h2 class="sec-head">${icon('receipt')}Expenses</h2>
  <table class="t"><thead><tr><th scope="col" class="num">#</th><th scope="col">Expense</th><th scope="col">Paid by</th><th scope="col">Split between</th><th scope="col" class="num">Amount</th></tr></thead><tbody>${exp}</tbody>
  <tfoot><tr><td></td><td colspan="3">Total</td><td class="num">${money(v.total)}</td></tr></tfoot></table></section>
<section class="section method"><h2 class="sec-head">${icon('info')}How this was worked out</h2><ul>
  <li>Each expense is split equally between the people it was for, in whole pence.</li>
  <li>Balance = what someone paid − their fair share. Positive balances receive; negative balances pay.</li>
  <li>Payments match the largest amount owed with the largest amount due. Someone may pay a person who didn't buy a particular item; the totals still come out exactly.</li></ul></section>
<p class="endnote"><span>No payments are made by this tool.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Settling up', mode, cat: 'money', tool: 'shared expense splitter', slug: 'shared-expense-splitter',
    sub: `<b>${esc(title)}</b> · ${v.expenses.length} expenses · ${money(v.total)} in total`, body });
}

// ---------- 4. Chore chart (landscape, one week per page) ----------
function choresDoc(mode, file) {
  const { input, value: v } = D.chores();
  const members = v.members;
  const idx = id => members.findIndex(m => m.id === id);
  const name = id => members.find(m => m.id === id).name;
  const tasks = input.tasks;
  const weeks = [];
  for (let w = 0; w < v.horizonWeeks; w++) {
    const occ = v.occurrences.filter(o => o.weekIndex === w);
    const iso = d => { const r = D.calendar.addDays(v.startDate, w * 7 + d); if (!r.ok) throw new Error('date'); return r.value; };
    const cols = Array.from({ length: 7 }, (_, d) => iso(d));
    const perMember = members.map(m => { const mine = occ.filter(o => o.assigneeId === m.id); return { m, count: mine.length, minutes: mine.reduce((s, o) => s + (o.estimatedMinutes ?? 0), 0) }; });
    const head = cols.map((day, d) => `<th scope="col">${DAYS[d]}<small>${shortDate(day)}</small></th>`).join('');
    const rows = tasks.map(t => {
      const cells = cols.map(day => {
        const o = occ.find(x => x.taskId === t.id && x.date === day);
        if (!o) return '<td class="empty"></td>';
        const i = idx(o.assigneeId);
        return `<td><div class="slot m${i + 1}${o.assignmentMode === 'fixed' ? ' fixed' : ''}"><span class="nm">${esc(name(o.assigneeId))}${o.assignmentMode === 'fixed' ? '<small>fixed</small>' : ''}</span><span class="cb cb--lg"></span></div></td>`;
      }).join('');
      return `<tr><td class="task"><b>${esc(t.title)}</b><small>${esc(catLabel(t.category))}${t.estimatedMinutes ? ` · ${t.estimatedMinutes} min` : ''}</small></td>${cells}</tr>`;
    }).join('');
    const firstD = cols.find(Boolean), lastD = [...cols].reverse().find(Boolean);
    weeks.push(`<section class="week">
  <div class="week-head"><div><h2>Week ${w + 1} · ${shortDate(firstD)} – ${shortDate(lastD)} ${dParts(lastD).y}</h2><p>Names rotate each week · tick the box when it's done</p></div>
  <div class="mlegend">${perMember.map(p => `<span class="mchip m${idx(p.m.id) + 1}">${badge(p.m.name, idx(p.m.id))}${esc(p.m.name)} <small>${p.count} jobs · about ${mins(p.minutes)}</small></span>`).join('')}</div></div>
  <table class="grid"><thead><tr><th scope="col" class="task-h">Chore</th>${head}</tr></thead><tbody>${rows}</tbody></table>
</section>`);
  }
  const body = weeks.join('\n') + `<p class="endnote"><span>Job counts and minutes are estimates, not a fairness score. Fixed chores keep the same person every week.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Chore chart', mode, cat: 'chores', tool: 'chore chart generator', slug: 'chore-chart-generator', landscape: true, compact: true,
    sub: `<b>${members.length} people</b> · ${v.horizonWeeks} weeks from Monday ${shortDate(v.startDate)} ${dParts(v.startDate).y} · rotating`, body });
}
let dayIndex = iso => { const r = D.calendar.weekday(iso); return r.ok ? r.value : NaN; };

// ---------- 5. Cleaning schedule ----------
function cleaningDoc(mode, file) {
  const { input, value: v, weekday } = D.cleaning();
  const roomName = id => v.rooms.find(r => r.id === id).name;
  const roomIcon = id => ({ k: 'pot', b: 'bath', l: 'sofa' }[id] ?? 'home');
  const occ = v.occurrences;
  const dates = [...new Set(occ.map(o => o.date))].sort();
  const daily = [...new Map(occ.filter(o => o.frequency === 'daily').map(o => [o.taskId, o])).values()];
  // group dates into Monday-start weeks (weekday from the core's calendar)
  const weeks = []; let cur = null;
  for (const d of dates) { if (!cur || dayIndex(d) === 0) { cur = []; weeks.push(cur); } cur.push(d); }
  const blocks = weeks.map((wk, wi) => {
    const cols = Array.from({ length: 7 }, (_, i) => wk.find(d => dayIndex(d) === i) ?? null);
    const known = occ.filter(o => wk.includes(o.date)).reduce((s, o) => s + (o.estimatedMinutes ?? 0), 0);
    const dailyRows = daily.map(t => `<tr><td class="tl">${esc(t.title)}<small>${icon(roomIcon(t.roomId))}${esc(roomName(t.roomId))}</small></td>${cols.map(d => (d ? '<td><span class="cb"></span></td>' : '<td class="out">–</td>')).join('')}</tr>`).join('');
    const items = occ.filter(o => wk.includes(o.date) && o.frequency !== 'daily');
    const agenda = items.map((o, k) => { const first = k === 0 || items[k - 1].date !== o.date;
      return `<div class="aitem"><span class="day">${first ? `${DAYS[dayIndex(o.date)]} ${dParts(o.date).d}` : ''}</span><span class="cb"></span><span><span class="freq${o.frequency === 'monthly' ? ' m' : ''}">${o.frequency === 'monthly' ? 'MONTHLY' : 'WEEKLY'}</span>${esc(o.title)}<small>${esc(roomName(o.roomId))}${o.estimatedMinutes ? ` · ${o.estimatedMinutes} min` : ''}</small></span></div>`; }).join('');
    return `<section class="cl-week"><h2>Week ${wi + 1} · ${shortDate(wk[0])} – ${shortDate(wk[wk.length - 1])}<small>about ${mins(known)}</small></h2>
      <div class="cl-body"><table class="daily"><thead><tr><th class="tl" scope="col">Every day</th>${cols.map((d, i) => `<th scope="col">${DAYS[i]}${d ? `<br>${dParts(d).d}` : ''}</th>`).join('')}</tr></thead><tbody>${dailyRows}</tbody></table>
      <div class="agenda"><h3>This week</h3>${agenda || '<p class="aitem">Nothing extra this week</p>'}</div></div></section>`;
  }).join('');
  const total = v.workload.total;
  const over = v.workload.byDate.filter(d => d.knownMinutes > input.dailyLimitMinutes);
  const body = `
<section class="card card--tint hero1">
  <div><div class="label">This month</div><div class="big">${MONTHS[dParts(dates[0]).m - 1]}<small>${dParts(dates[0]).y}</small></div>
    <ul class="facts" style="margin-top:2.5mm"><li>${icon('clock')}About ${mins(total.knownMinutes)} in total</li><li>${icon('home')}${v.rooms.length} rooms · ${new Set(occ.map(o => o.taskId)).size} routines</li></ul></div>
  <div><div class="label">Reading this plan</div>
    <ul class="facts"><li><span class="cb" style="width:4mm;height:4mm"></span><span>Tick each job when it's done</span></li>
    <li><span><span class="freq">WEEKLY</span><span class="freq m">MONTHLY</span></span><span>Other jobs are listed on their day</span></li>
    <li>${icon('info')}<span>Times are rough guides.${over.length ? ` ${over.length} day${over.length === 1 ? '' : 's'} go over the ${input.dailyLimitMinutes}-minute guide; nothing was moved.` : ''}</span></li></ul></div>
</section>
${blocks}
<div class="cols2 section keep"><section class="method"><h2 class="sec-head">${icon('pencil')}Notes</h2><div class="lines">${'<i></i>'.repeat(7)}</div></section>
  <section class="method"><h2 class="sec-head">${icon('list')}Extra jobs this month</h2>${'<div class="ck-blank"><span class="cb cb--lg"></span><i></i></div>'.repeat(7)}</section></div>
<p class="endnote"><span>Frequencies are suggestions you can change. This plan doesn't assign people; the chore chart does.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Cleaning schedule', mode, cat: 'chores', tool: 'cleaning schedule generator', slug: 'cleaning-schedule-generator',
    sub: `<b>${MONTHS[dParts(dates[0]).m - 1]} ${dParts(dates[0]).y}</b> · kitchen, bathroom and living room`, body });
}

// ---------- 6. Checklist ----------
function checklistDoc(mode, file, presetId, blanksPerGroup) {
  const { value: v } = D.checklist(presetId);
  const groups = v.groups.map(g => `
  <section class="ck-group${g.items.length > 9 ? ' long' : ''}"><div class="ck-head"><span class="ck-ico">${icon(CAT_ICON[g.label] ?? 'list')}</span><b>${esc(catLabel(g.label))}</b><small>${g.items.length}</small></div>
    ${g.items.map(it => `<div class="ck-item"><span class="cb cb--lg"></span><span class="t">${esc(it.title)}${it.note ? `<span class="n">${esc(it.note)}</span>` : ''}</span></div>`).join('')}
    ${Array.from({ length: blanksPerGroup }, () => '<div class="ck-blank"><span class="cb cb--lg"></span><i></i></div>').join('')}
  </section>`).join('');
  const body = `
<div class="ck-progress" style="margin-bottom:4mm"><span class="cb cb--lg"></span><span>Tick each task when it's done. Use the blank lines for your own.</span></div>
<div class="ck-cols">${groups}
  <section class="ck-group"><div class="ck-head"><span class="ck-ico">${icon('pencil')}</span><b>Our extra tasks</b></div>
    ${Array.from({ length: 4 }, () => '<div class="ck-blank"><span class="cb cb--lg"></span><i></i></div>').join('')}</section>
</div>
<p class="endnote"><span>${v.counts.total} tasks. To plan when and who, use the cleaning schedule or chore chart.</span><span>Entries were processed in your browser.</span></p>`;
  return doc({ file, title: 'Household chores checklist', mode, cat: 'chores', tool: 'household chores checklist', slug: 'household-chores-checklist',
    sub: `<b>${v.counts.total} tasks</b> in ${v.groups.length} groups`, body });
}

// ---------- build ----------
cleaningDoc('colour', 'cleaning.html'); // sets dayIndex (core weekday) for chores too
const built = [
  rentDoc('colour', 'rent.html'), rentDoc('ink', 'rent-ink.html'),
  billsDoc('colour', 'bills.html'),
  settleDoc('colour', 'settlement.html', D.settlement(), 'Weekend in the Lake District'),
  settleDoc('colour', 'settlement-long.html', D.settlementLong(), 'House kitty, January to March'),
  choresDoc('colour', 'chores.html'),
  'cleaning.html', cleaningDoc('ink', 'cleaning-ink.html'),
  checklistDoc('colour', 'checklist.html', 'essentials', 1),
  checklistDoc('colour', 'checklist-long.html', 'all', 0)
];
console.log('built', built.join(', '), '| cores', D.VERSIONS);
