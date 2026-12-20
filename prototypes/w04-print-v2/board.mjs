// W04-P03 printable refinement: writes index.html (the visual review board) from
// pdf/manifest.json and the page images in png/. Prototype only.
// Run after build.mjs and render.mjs:  node board.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { palette } from './palette-check.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const manifest = JSON.parse(readFileSync(join(HERE, 'pdf', 'manifest.json'), 'utf8'));
const M = Object.fromEntries(manifest.map(m => [m.name, m]));
const OLD = Object.fromEntries(JSON.parse(readFileSync(join(HERE, '..', 'w04-print', 'pdf', 'manifest.json'), 'utf8')).map(m => [m.name, m]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const job = name => { if (!M[name]) throw new Error(`no manifest entry for ${name}; run render.mjs first`); return M[name]; };
const old = name => { if (!OLD[name]) throw new Error(`no previous manifest entry for ${name}`); return OLD[name]; };
const pp = n => `${n} page${n === 1 ? '' : 's'}`;
const paper = m => `${m.paper === 'a4' ? 'A4' : 'US Letter'} ${m.orientation}`;
const need = rel => { if (!existsSync(join(HERE, rel))) throw new Error(`missing ${rel}; run render.mjs first`); return rel; };

// One page image. Click opens the full-size image; the caption links to the PDF.
const shot = (name, page, label, { prev = false } = {}) => {
  const m = prev ? old(name) : job(name);
  const src = need(prev ? `png/prev/${name}-${page}.png` : `png/${name}-${page}.png`);
  const pdf = prev ? `../w04-print/pdf/${name}.pdf` : `pdf/${name}.pdf`;
  return `<figure class="shot${m.orientation === 'landscape' ? ' shot--land' : ''}">
    <a href="${src}"><img src="${src}" alt="${esc(label)}, page ${page} of ${m.pages}" loading="lazy"></a>
    <figcaption><b>${esc(label)}</b><span>${paper(m)} · page ${page} of ${m.pages} · <a href="${pdf}">PDF</a></span></figcaption></figure>`;
};
const all = (name, label, opts) => Array.from({ length: (opts?.prev ? old(name) : job(name)).pages }, (_, i) => shot(name, i + 1, label, opts)).join('');

// ---------- before and after, per tool ----------
const TOOLS = [
  { id: 'rent', name: 'Rent split', before: ['rent-a4', 'rent-letter'], after: ['rent-a4', 'rent-letter'],
    count: `Before: 1 page on A4, ${pp(old('rent-letter').pages)} on US Letter. Now: ${pp(job('rent-a4').pages)} on A4 and ${pp(job('rent-letter').pages)} on US Letter.`,
    kept: 'The total, the person cards, the share bar, the breakdown table and the agreement area are all kept.',
    changed: ['Tighter vertical rhythm so the standard example fits one US Letter page (it ran to two before) without smaller type.',
      'Person cards carry a coloured top rule and outlined initials; the same colours follow each person through the bar and the table.',
      'Section headings have a small icon tile and a hairline; the brand bar has a short accent segment.',
      'The footer now carries the logo and name as well as the tool address and page number.'] },
  { id: 'bills', name: 'Bills: equal or by income?', before: ['bills-a4'], after: ['bills-a4', 'bills-letter'],
    count: `Before: 1 page on A4 (US Letter was not rendered). Now: ${pp(job('bills-a4').pages)} on A4 and ${pp(job('bills-letter').pages)} on US Letter.`,
    kept: 'The comparison cards, the outlined and filled bars and the bill-by-bill table are kept.',
    changed: ['Income percentages are off by default. They print only if the person chooses to include them (see "Bills with percentages" under Robustness).',
      'The privacy note now says exactly what a reader can still work out: the by-income amounts follow each share of income, so the ratio between incomes can be inferred, but not the incomes.',
      'With four or more people the table stacks each person\'s two figures (equal above, by income below) instead of running off the page.',
      'Raw incomes are never printed.'] },
  { id: 'settlement', name: 'Settling up', before: ['settlement-a4'], after: ['settlement-a4', 'settlement-letter'],
    count: `Before: ${pp(old('settlement-a4').pages)} on A4 for the eight-expense example. Now: ${pp(job('settlement-a4').pages)} on A4 and ${pp(job('settlement-letter').pages)} on US Letter.`,
    kept: 'Payment instructions come first, each with a "Paid" box.',
    changed: ['Three clearly different treatments: payments in a tinted panel with large amounts, balances as person cards ("Receives" or "Pays", with paid and fair share), expenses as a numbered ledger.',
      'Up to 10 expenses print on the same page. Longer lists move to an appendix that starts on page 2, and page 1 says so in words.',
      'A summary-only printout is possible, but it must state how many expenses and how much money were left out. Nothing is dropped silently.',
      'The method is one short paragraph instead of a boxed list.'] },
  { id: 'chores', name: 'Chore chart (flagship)', before: ['chores-a4-landscape'], after: ['chores-b-a4'], beforePages: [1], afterPages: [1],
    count: `Before and now: one landscape page per week (${pp(job('chores-b-a4').pages)} for four weeks) on A4 and US Letter.`,
    kept: 'One week per landscape page, a name and a tick box in every cell.',
    changed: ['Each page is a complete sheet: brand bar, optional household name, "Week 2" and its dates as the title, the people, and the footer. Weeks two to four no longer look like continuation pages.',
      'Softly tinted cells in each person\'s colour, with the name printed larger (10.5 pt). Empty days are left empty instead of dashed boxes.',
      'Big day numbers in the header and a gentle butter tint for the weekend.',
      'A "Done this week" strip to tally by hand, with each person\'s job count from the core.',
      'Fixed chores say "every week" under the name.'] },
  { id: 'cleaning', name: 'Cleaning schedule', before: ['cleaning-a4'], after: ['cleaning-overview-a4', 'cleaning-detail-a4'],
    count: `Before: ${pp(old('cleaning-a4').pages)} of portrait lists. Now: a one-page monthly overview and a one-page detailed schedule, both landscape, on A4 and US Letter.`,
    kept: 'Every scheduled job, room, time estimate and workload warning from the core is still printed.',
    changed: ['Redesigned as a calendar. The monthly overview is one page: a real month grid with one circle a day for the daily routine and a box for each weekly or monthly job.',
      'Frequency has a shape as well as a colour: circle = every day, square = every week, double square = once this month. It reads the same in ink-saving mode.',
      'Days over the time guide carry a small tag with the day\'s total, and the page says that nothing was moved or removed to fit the guide.',
      'The detailed schedule is a tracker: a tick grid for daily routines, a box per occurrence for weekly jobs, dated monthly jobs, the time summary, and space for extra jobs.'] },
  { id: 'checklist', name: 'Household chores checklist', before: ['checklist-a4'], after: ['checklist-b-a4'],
    count: `Before and now: ${pp(job('checklist-b-a4').pages)} for the 15-task example on A4 and US Letter.`,
    kept: 'Two columns, grouped by area, one blank line per group and an "Our extra tasks" block.',
    changed: ['Each area of the home has its own colour and line icon, so the page reads as a planner, not a form.',
      'Optional household name and a "Week of" line to fill in by hand.',
      'Larger tick boxes (5.4 mm) in the area colour and a ruled line under every task.',
      'The "Our extra tasks" block spans the page with six ruled lines.'] }
];
const toolBlock = t => `<article class="tool" id="ba-${t.id}">
  <h3>${esc(t.name)}</h3>
  <p class="count">${esc(t.count)}</p>
  <div class="ba">
    <div><p class="tag tag--old">Previous design</p><div class="shots">${t.before.map(n => (t.beforePages ?? Array.from({ length: old(n).pages }, (_, i) => i + 1)).map(p => shot(n, p, 'Previous', { prev: true })).join('')).join('')}</div></div>
    <div><p class="tag tag--new">Refined design</p><div class="shots">${t.after.map(n => (t.afterPages ?? Array.from({ length: job(n).pages }, (_, i) => i + 1)).map(p => shot(n, p, 'Refined')).join('')).join('')}</div></div>
  </div>
  <div class="notes"><p><b>Kept.</b> ${esc(t.kept)}</p><p><b>Changed.</b></p><ul>${t.changed.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>
</article>`;

// ---------- page-count table ----------
const COUNTS = [
  ['Rent split', `${old('rent-a4').pages}`, `${old('rent-letter').pages}`, job('rent-a4').pages, job('rent-letter').pages],
  ['Bills: equal or by income?', `${old('bills-a4').pages}`, 'not rendered', job('bills-a4').pages, job('bills-letter').pages],
  ['Settling up (8 expenses)', `${old('settlement-a4').pages}`, 'not rendered', job('settlement-a4').pages, job('settlement-letter').pages],
  ['Checklist (15 tasks)', `${old('checklist-a4').pages}`, 'not rendered', job('checklist-b-a4').pages, job('checklist-b-letter').pages],
  ['Cleaning: monthly overview', 'no overview', 'no overview', job('cleaning-overview-a4').pages, job('cleaning-overview-letter').pages],
  ['Cleaning: detailed schedule', `${old('cleaning-a4').pages}`, 'not rendered', job('cleaning-detail-a4').pages, job('cleaning-detail-letter').pages],
  ['Chore chart (4 weeks)', `${old('chores-a4-landscape').pages} (1 a week)`, 'not rendered', `${job('chores-b-a4').pages} (1 a week)`, `${job('chores-b-letter').pages} (1 a week)`]
];
const LONG = [
  ['Rent, 5 people, one shared room, a 27-letter name', 'rent-long-letter'],
  ['Bills, 12 bills, 4 people', 'bills-long-letter'],
  ['Settling up, 46 expenses, 5 people (summary + appendix)', 'settlement-long-a4'],
  ['Settling up, 46 expenses, US Letter', 'settlement-long-letter'],
  ['Settling up, 46 expenses, summary only', 'settlement-long-summary-a4'],
  ['Chore chart, 12 chores, 5 people, 4 weeks', 'chores-long-a4'],
  ['Chore chart, 12 chores, 5 people, US Letter', 'chores-long-letter'],
  ['Cleaning overview, 17 routines, a six-row month', 'cleaning-long-overview-a4'],
  ['Cleaning detailed schedule, 17 routines', 'cleaning-long-detail-a4'],
  ['Checklist, 49 tasks, 10 areas', 'checklist-long-a4'],
  ['Checklist, 49 tasks, US Letter', 'checklist-long-letter']
];

// ---------- robustness galleries ----------
const GALLERIES = [
  { id: 'letter', title: 'US Letter', intro: 'The same pages on US Letter. Letter is shorter than A4 in portrait and narrower in landscape; nothing is scaled, the layout simply has less spare room.',
    items: [['rent-letter', 'Rent'], ['bills-letter', 'Bills'], ['settlement-letter', 'Settling up'], ['checklist-b-letter', 'Checklist B'], ['checklist-a-letter', 'Checklist A'],
      ['cleaning-overview-letter', 'Cleaning overview'], ['cleaning-detail-letter', 'Cleaning detail'], ['chores-b-letter', 'Chore chart B'], ['chores-a-letter', 'Chore chart A']] },
  { id: 'ink', title: 'Ink-saving alternative', intro: 'One switch removes every tint and turns every colour into neutral ink. The logo turns grey (in the header and the footer). Names, icons, shapes and patterns carry the meaning.',
    items: [['rent-ink-a4', 'Rent'], ['bills-ink-a4', 'Bills'], ['settlement-ink-a4', 'Settling up'], ['checklist-b-ink-a4', 'Checklist B'], ['checklist-a-ink-a4', 'Checklist A'],
      ['cleaning-overview-ink-a4', 'Cleaning overview'], ['cleaning-detail-ink-a4', 'Cleaning detail'], ['chores-b-ink-a4', 'Chore chart B'], ['chores-a-ink-a4', 'Chore chart A']] },
  { id: 'nobg', title: 'Colour version with "Background graphics" switched off', intro: 'The honest worst case: the browser drops every background fill. Borders, names, icons, tick boxes and SVG bars remain, so each page is still usable.',
    items: [['rent-a4-no-backgrounds', 'Rent'], ['settlement-a4-no-backgrounds', 'Settling up'], ['checklist-b-a4-no-backgrounds', 'Checklist B'],
      ['cleaning-overview-a4-no-backgrounds', 'Cleaning overview'], ['chores-b-a4-no-backgrounds', 'Chore chart B']] },
  { id: 'pct', title: 'Bills with percentages switched on', intro: 'The opt-in version. Each card shows that person\'s percentage of household income, and the privacy note changes to say so. Incomes are still not printed.',
    items: [['bills-pct-a4', 'Bills with income percentages']] },
  { id: 'long', title: 'Long examples, long names', intro: 'Stress cases. Continuation pages keep a running title, the table headings, the footer branding and the page number. Type is never reduced.',
    items: LONG.map(([label, name]) => [name, label]) }
];

const P = palette();
const swatch = h => `<tr><th scope="row">${esc(h.name)}</th>
  <td><span class="chip" style="background:${h.t};border-color:${h.l};color:${h.s}">Name <i style="border-color:${h.s}"></i></span></td>
  <td><span class="sw" style="background:${h.s}"></span>${h.s}</td><td><span class="sw" style="background:${h.m}"></span>${h.m}</td>
  <td><span class="sw" style="background:${h.l}"></span>${h.l}</td><td><span class="sw" style="background:${h.t}"></span>${h.t}</td>
  <td>${h.onWhite.toFixed(1)}:1</td><td>${h.onTint.toFixed(1)}:1</td></tr>`;
const minStrong = Math.min(...P.hues.flatMap(h => [h.onWhite, h.onTint])).toFixed(1);
const minText = Math.min(...P.text.map(t => t.ratio)).toFixed(1);
const allPass = manifest.every(m => m.problems.length === 0);
const pagesTotal = manifest.reduce((s, m) => s + m.pages, 0);

const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>W04-P03 printable refinement review board · Equalize (prototype)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --green: #52B788; --green-strong: #2D6A4F; --green-tint: #ECF5EE; --text: #1F2937; --body: #374151; --muted: #4B5563; --rule: #D9DEE4; --bg: #F6F8FA; }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; font: 16px/1.55 Inter, system-ui, sans-serif; color: var(--body); background: var(--bg); }
  main { max-width: 1360px; margin: 0 auto; padding: 40px 28px 96px; }
  h1, h2, h3 { color: var(--text); letter-spacing: -0.02em; line-height: 1.2; }
  h1 { font-size: 34px; margin: 6px 0 10px; }
  h2 { font-size: 26px; margin: 64px 0 6px; padding-top: 8px; }
  h3 { font-size: 20px; margin: 0 0 6px; }
  p { margin: 0 0 10px; } ul { margin: 6px 0 10px; padding-left: 20px; } li { margin-bottom: 3px; }
  .eyebrow { font-size: 13px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--green-strong); margin: 0; }
  .status { display: inline-block; border: 1.5px solid #8A94A3; border-radius: 99px; padding: 2px 12px; font-size: 14px; font-weight: 600; color: var(--text); background: #fff; }
  .lede { font-size: 18px; max-width: 820px; }
  .wide { max-width: 860px; }
  a { color: var(--green-strong); font-weight: 600; }
  a:focus-visible { outline: 3px solid var(--green-strong); outline-offset: 2px; border-radius: 4px; }
  nav.toc { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 0; }
  nav.toc a { font-size: 14px; text-decoration: none; background: #fff; border: 1px solid var(--rule); border-radius: 99px; padding: 4px 14px; }
  .box { background: #fff; border: 1px solid var(--rule); border-radius: 14px; padding: 20px 24px; margin-top: 16px; }
  .box > :last-child { margin-bottom: 0; }
  .rec { border-left: 5px solid var(--green); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .cmp { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 16px; align-items: start; }
  @media (max-width: 900px) { .two, .cmp, .ba { grid-template-columns: 1fr !important; } }
  .side { background: #fff; border: 1px solid var(--rule); border-radius: 14px; padding: 18px; }
  .side h3 { font-size: 18px; } .side ul { font-size: 15px; }
  .shot { margin: 0; }
  .shot > a { display: block; background: #fff; border: 1px solid #C3CAD4; border-radius: 6px; overflow: hidden; box-shadow: 0 2px 10px rgba(15,23,42,.08); }
  .shot img { width: 100%; height: auto; display: block; }
  .shot figcaption { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; font-size: 13px; color: var(--muted); padding: 6px 2px 0; }
  .shot figcaption b { color: var(--text); font-weight: 600; }
  .shots { display: grid; gap: 14px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 18px; margin-top: 14px; align-items: start; }
  .grid .shot--land { grid-column: span 2; }
  .grid--land { grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); } .grid--land .shot--land { grid-column: auto; }
  .tool { background: #fff; border: 1px solid var(--rule); border-radius: 16px; padding: 22px 24px; margin-top: 22px; }
  .count { font-weight: 600; color: var(--text); }
  .ba { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; align-items: start; margin: 14px 0 16px; padding: 18px; background: #EEF1F4; border-radius: 12px; }
  .tag { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; border-radius: 99px; padding: 2px 12px; margin-bottom: 10px; }
  .tag--old { background: #fff; border: 1px solid #8A94A3; color: var(--muted); } .tag--new { background: var(--green-strong); color: #fff; border: 1px solid var(--green-strong); }
  .notes { font-size: 15px; max-width: 900px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid var(--rule); font-size: 15px; margin-top: 14px; }
  th, td { text-align: left; padding: 9px 14px; border-bottom: 1px solid var(--rule); vertical-align: top; }
  thead th { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); background: #F3F5F7; }
  tbody th { font-weight: 600; color: var(--text); }
  td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
  .scroll { overflow-x: auto; }
  .sw { display: inline-block; width: 14px; height: 14px; border-radius: 4px; vertical-align: -2px; margin-right: 6px; border: 1px solid rgba(0,0,0,.15); }
  .chip { display: inline-flex; align-items: center; gap: 10px; border: 1px solid; border-radius: 8px; padding: 2px 8px 2px 10px; font-weight: 700; font-size: 14px; }
  .chip i { width: 16px; height: 16px; border: 2px solid; border-radius: 4px; background: #fff; }
  code { font-size: 14px; background: #EEF1F4; padding: 1px 5px; border-radius: 4px; }
  pre { background: #1F2937; color: #F3F5F7; padding: 14px 18px; border-radius: 10px; overflow-x: auto; font-size: 14px; line-height: 1.5; }
  .ok { color: var(--green-strong); font-weight: 700; }
</style>
</head>
<body>
<main>
  <p class="eyebrow">Equalize · W04-P03 design review</p>
  <h1>Premium printables: refinement review board</h1>
  <p><span class="status">Prototype for founder review · not production · not deployed</span></p>
  <p class="lede">A redesign of the six free-tool printables as one planner collection. Every image here is a page of a real PDF made by Chrome's own print engine (the engine behind "Print → Save as PDF"). The example data is fictional and comes from the Codex financial and household cores, used read-only.</p>
  <p>The previous designs are untouched: <a href="../w04-print/index.html">previous print board</a> · <a href="../w04-design/index.html">web design board</a>. Click any page to see it full size.</p>
  <nav class="toc" aria-label="Sections">
    <a href="#glance">At a glance</a><a href="#directions">Directions A and B</a><a href="#before-after">Before and after</a><a href="#weeks">Every chore-chart week</a>
    <a href="#robust">Robustness</a><a href="#system">The system</a><a href="#rules">Rules</a><a href="#limits">Limits and decisions</a><a href="#rebuild">Rebuild</a>
  </nav>

  <section id="glance" aria-labelledby="h-glance"><h2 id="h-glance">At a glance</h2>
    <div class="box rec wide">
      <h3>Recommendation: Direction B for the chore chart and the checklist</h3>
      <p>B (the warmer, more colourful planner) is the one that looks like something a household would choose to put on the fridge: people and areas of the home are recognisable at a glance, and it is the more distinctive of the two. Its ink cost is modest (pale tints, no solid blocks), and the ink-saving switch gives anyone who wants it a page very close to Direction A.</p>
      <p>A (the understated editorial planner) is calmer and cheaper to print, but the checklist in particular reads as a tidy form more than a planner. If you prefer A's restraint, the best hybrid is B's layout with A's large date heading.</p>
    </div>
    <div class="scroll"><table><caption style="text-align:left;font-weight:600;color:var(--text);padding:14px 0 8px">Page counts, standard examples (previous design → refined design)</caption>
      <thead><tr><th scope="col">Printable</th><th scope="col" class="n">Previous, A4</th><th scope="col" class="n">Previous, US Letter</th><th scope="col" class="n">Refined, A4</th><th scope="col" class="n">Refined, US Letter</th></tr></thead>
      <tbody>${COUNTS.map(([n, a, b, c, d]) => `<tr><th scope="row">${esc(n)}</th><td class="n">${a}</td><td class="n">${b}</td><td class="n"><b>${c}</b></td><td class="n"><b>${d}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="scroll"><table><caption style="text-align:left;font-weight:600;color:var(--text);padding:14px 0 8px">Page counts, long examples</caption>
      <thead><tr><th scope="col">Example</th><th scope="col">Paper</th><th scope="col" class="n">Pages</th></tr></thead>
      <tbody>${LONG.map(([label, name]) => `<tr><th scope="row">${esc(label)}</th><td>${paper(job(name))}</td><td class="n"><b>${job(name).pages}</b></td></tr>`).join('')}</tbody></table></div>
    <p style="margin-top:14px"><span class="ok">${allPass ? `All ${manifest.length} PDFs (${pagesTotal} pages) pass the automatic checks` : 'Some PDFs have problems: see the checks table'}</span>: page ceilings, no text under 7.5 pt, nothing wider than the page, no promotional wording, and no income percentages unless switched on. Every page was also inspected by eye.</p>
  </section>

  <section id="directions" aria-labelledby="h-dir"><h2 id="h-dir">Two directions, identical data</h2>
    <p class="wide">Both directions use the same example household, the same core output and the same page structure, so the comparison is only about visual treatment. Ink-saving versions of both are under <a href="#robust">Robustness</a>.</p>
    <h3 style="margin-top:22px">Chore chart, week 1</h3>
    <div class="cmp">
      <div class="side"><p class="tag tag--old">Direction A · understated editorial</p>${shot('chores-a-a4', 1, 'Chore chart A')}
        <ul><li>Light, large date as the heading; "Week 1" as a small label.</li><li>No cell fills: a coloured dot and the name, square tick boxes.</li><li>People shown as names under thin coloured rules.</li><li>Weekend marked by a double rule and lighter dates.</li><li>Least ink of the two.</li></ul></div>
      <div class="side"><p class="tag tag--new">Direction B · warmer contemporary (recommended)</p>${shot('chores-b-a4', 1, 'Chore chart B')}
        <ul><li>Bold "Week 1" with the dates beside it.</li><li>Softly tinted, outlined cells in each person's colour; rounded tick boxes.</li><li>People shown as tinted chips with initials, job count and minutes.</li><li>Weekend columns in a gentle butter tint.</li><li>Easiest to scan from across a kitchen.</li></ul></div>
    </div>
    <h3 style="margin-top:28px">Checklist</h3>
    <div class="cmp">
      <div class="side"><p class="tag tag--old">Direction A · understated editorial</p>${shot('checklist-a-a4', 1, 'Checklist A')}
        <ul><li>Numbered sections ("01 Kitchen") under a strong rule, in small capitals.</li><li>Colour only in the numerals.</li><li>Square tick boxes, dotted row rules.</li><li>Reads as an editorial list.</li></ul></div>
      <div class="side"><p class="tag tag--new">Direction B · warmer contemporary (recommended)</p>${shot('checklist-b-a4', 1, 'Checklist B')}
        <ul><li>Each area of the home is a card with its own colour and line icon.</li><li>Tick boxes in the area colour.</li><li>"Our extra tasks" as a full-width card.</li><li>Reads as a planner page.</li></ul></div>
    </div>
  </section>

  <section id="before-after" aria-labelledby="h-ba"><h2 id="h-ba">Before and after, tool by tool</h2>
    <p class="wide">Previous designs are on the left (rendered from the untouched PDFs in <code>prototypes/w04-print/pdf</code>), refined designs on the right, both from the same example data.</p>
    ${TOOLS.map(toolBlock).join('\n    ')}
  </section>

  <section id="weeks" aria-labelledby="h-weeks"><h2 id="h-weeks">Every chore-chart week</h2>
    <p class="wide">Each week is a complete page with the same branding, title, date range, people and footer. Names rotate; fixed chores stay with the same person.</p>
    <h3 style="margin-top:18px">Direction B, weeks 1 to 4</h3><div class="grid grid--land">${all('chores-b-a4', 'Chore chart B')}</div>
    <h3 style="margin-top:26px">Direction A, weeks 1 to 4</h3><div class="grid grid--land">${all('chores-a-a4', 'Chore chart A')}</div>
  </section>

  <section id="robust" aria-labelledby="h-robust"><h2 id="h-robust">Robustness</h2>
    ${GALLERIES.map(g => `<h3 id="g-${g.id}" style="margin-top:26px">${esc(g.title)}</h3><p class="wide">${esc(g.intro)}</p>
    <div class="grid">${g.items.map(([name, label]) => all(name, label)).join('')}</div>`).join('\n    ')}
    <h3 style="margin-top:30px">Automatic checks for every PDF</h3>
    <div class="scroll"><table><thead><tr><th scope="col">PDF</th><th scope="col">Paper</th><th scope="col">Backgrounds</th><th scope="col" class="n">Pages</th><th scope="col" class="n">Ceiling</th><th scope="col" class="n">Smallest text</th><th scope="col" class="n">Smallest tick box</th><th scope="col">Result</th></tr></thead>
      <tbody>${manifest.map(m => `<tr><th scope="row"><a href="pdf/${m.name}.pdf">${m.name}</a></th><td>${paper(m)}</td><td>${m.backgrounds}</td><td class="n">${m.pages}</td><td class="n">${m.limit}</td><td class="n">${m.minTextPt} pt</td><td class="n">${m.minBoxMm == null ? 'none' : `${m.minBoxMm} mm`}</td><td>${m.problems.length ? esc(m.problems.join('; ')) : '<span class="ok">pass</span>'}</td></tr>`).join('')}</tbody></table></div>
  </section>

  <section id="system" aria-labelledby="h-system"><h2 id="h-system">The system behind the collection</h2>
    <div class="two">
      <div class="box"><h3>Colour has one job per page</h3><ul>
        <li><b>People</b> on the chore chart, rent, bills and settling up.</li>
        <li><b>Areas of the home</b> on the checklist.</li>
        <li><b>How often</b> on the cleaning schedule.</li>
        <li>Page furniture stays in the two category colours: green for Money &amp; bills, blue for Chores &amp; cleaning.</li>
        <li>Colour is never the only cue. A name, initials, an icon, a label or a shape always says the same thing.</li></ul></div>
      <div class="box"><h3>Every page</h3><ul>
        <li>Brand bar: the official logo, "Equalize", a short descriptor and the category.</li>
        <li>Title, one-line summary, date or period.</li>
        <li>Sections with an icon tile and a hairline rule.</li>
        <li>Footer on every page: small logo and name, the tool's equalizeapp.com address, "Page X of Y".</li>
        <li>Continuation pages add a running title at the top.</li>
        <li>No banners, badges, QR codes, prices or sales messages.</li></ul></div>
    </div>
    <div class="scroll"><table><caption style="text-align:left;font-weight:600;color:var(--text);padding:14px 0 8px">Household palette: four roles for each hue</caption>
      <thead><tr><th scope="col">Hue</th><th scope="col">In use</th><th scope="col">Strong (text, icons, boxes)</th><th scope="col">Mid (bars, dots)</th><th scope="col">Line (borders)</th><th scope="col">Tint (fills)</th><th scope="col">Strong on white</th><th scope="col">Strong on tint</th></tr></thead>
      <tbody>${P.hues.map(swatch).join('')}</tbody></table></div>
    <p class="wide" style="margin-top:12px">The six hues in the brief plus dusty rose and slate, which are needed for a seventh and eighth person or area. Every strong colour is at least ${minStrong}:1 against white and against its own tint; every text colour is at least ${minText}:1 (WCAG AA needs 4.5:1). Checked by <code>palette-check.mjs</code>.</p>
    <div class="two">
      <div class="box"><h3>Type and writing space</h3><ul>
        <li>Inter throughout. Body 9.5 to 10.5 pt; titles 24 to 26 pt; nothing under 7.5 pt.</li>
        <li>Names in chore-chart cells 10.5 pt (9 pt only for given names of nine letters or more).</li>
        <li>Tick boxes: 6.2 mm on the chore chart and "Paid" boxes, 5.4 mm on the checklist, 4.4 to 5.4 mm on the cleaning calendar.</li>
        <li>Write-in lines are about 7 mm apart.</li></ul></div>
      <div class="box"><h3>Ink and paper</h3><ul>
        <li>Default colour version: pale tints and thin coloured rules, no solid blocks, no gradients.</li>
        <li>Ink-saving alternative: no fills, neutral ink, grey logo, patterns in place of coloured bars.</li>
        <li>Works with "Background graphics" off.</li>
        <li>A4 and US Letter from the same layout; paper size is never forced.</li>
        <li>Chore chart and cleaning schedule ask for landscape; the rest are portrait.</li></ul></div>
    </div>
  </section>

  <section id="rules" aria-labelledby="h-rules"><h2 id="h-rules">Rules this pass settled</h2>
    <div class="scroll"><table><thead><tr><th scope="col">Topic</th><th scope="col">Rule in the prototype</th></tr></thead><tbody>
      <tr><th scope="row">Bills privacy</th><td>Incomes are never printed. Income percentages print only when the person switches them on. The note always states what is and is not printed and that the ratio between incomes can be inferred from the by-income amounts.</td></tr>
      <tr><th scope="row">Settlement ledger</th><td>Up to 10 expenses: on the same page. More: an appendix from page 2, announced on page 1. Summary only: allowed, with the number and total of omitted expenses stated on the page.</td></tr>
      <tr><th scope="row">Long names</th><td>Full names in legends, cards and signature lines. Small cells and narrow columns use the given name, with a surname initial only if two people share it.</td></tr>
      <tr><th scope="row">Chore chart density</th><td>Up to 10 chores: 10.2 mm rows. 11 or 12 chores: 8.2 mm rows and 5.8 mm boxes, names the same size. Four or more people: legend chips without initials.</td></tr>
      <tr><th scope="row">Rent with five or more people</th><td>Page 1 is the overview (total, cards, share bar); the breakdown, method and agreement start page 2.</td></tr>
      <tr><th scope="row">Cleaning schedule</th><td>Two printouts: a one-page monthly overview and a detailed schedule. Warnings and moved jobs are printed in words on both.</td></tr>
      <tr><th scope="row">Optional fields</th><td>Household name is optional on the chore chart, cleaning schedule and checklist. If it is left out on the checklist, a line to write it in is printed instead.</td></tr>
      <tr><th scope="row">Ink-saving logo</th><td>Grey, in the header and the footer.</td></tr>
    </tbody></table></div>
  </section>

  <section id="limits" aria-labelledby="h-limits"><h2 id="h-limits">Limits and decisions needed</h2>
    <div class="two">
      <div class="box"><h3>Decisions for the founder</h3><ul>
        <li><b>Direction A or B</b> for the chore chart and checklist (recommended: B).</li>
        <li><b>Cleaning schedule in landscape</b>, as an overview plus a detailed schedule. This replaces the previous portrait list.</li>
        <li><b>Settlement thresholds</b>: inline up to 10 expenses, appendix beyond, and whether to offer "summary only" at all.</li>
        <li><b>Two extra hues</b> (dusty rose, slate) beyond the six named in the brief.</li>
        <li><b>Bills wording</b>: the privacy note text.</li></ul></div>
      <div class="box"><h3>Known limits</h3><ul>
        <li>Rendered in Chrome only. The footer and running title use page-margin boxes, which must be tested in Firefox and Safari, with a fallback where they are missing. Asking for landscape from CSS has the same caveat.</li>
        <li>Nothing was printed on paper. Handwriting and tick-box comfort were judged from measured sizes.</li>
        <li>One chore-chart page per week is verified up to 12 chores and 5 people; on A4 that case has no spare room, so more chores or wrapped titles will run on to a second page for that week.</li>
        <li>Some last pages are short because of the data: the 46-expense appendix, the 49-task checklist, and the long cleaning schedule.</li>
        <li>The long cleaning example shows the core scheduling daily routines on a day that was excluded from cleaning days. The printout follows the core; whether that is intended is a question for the core.</li>
        <li>The switches (ink-saving, include percentages, summary only) exist here as separate example pages, not as controls.</li>
        <li>The grey footer logo is made by filtering the colour PNG; production should use a proper greyscale asset.</li>
        <li>The prototype pages load Inter from Google Fonts, as the previous prototype did; production should use the site's own font files.</li></ul></div>
    </div>
  </section>

  <section id="rebuild" aria-labelledby="h-rebuild"><h2 id="h-rebuild">Rebuild</h2>
    <pre>cd prototypes/w04-print-v2
node build.mjs          # pages/*.html from the cores (needs both core worktrees beside this repo)
node render.mjs         # pdf/*.pdf, pdf/manifest.json, png/*.png via headless Chrome and the Windows PDF renderer
node palette-check.mjs  # contrast check for the palette
node board.mjs          # this page
# ONLY=rent,chores-b node render.mjs   re-renders selected jobs</pre>
    <p class="wide">Needs Node 24 and Chrome at the default Windows path (or pass the path as the first argument to <code>render.mjs</code>). No packages are installed. The PDFs are generated files and are not committed; the page images are.</p>
  </section>
</main>
</body>
</html>
`;
writeFileSync(join(HERE, 'index.html'), html);
console.log(`index.html written: ${manifest.length} PDFs, ${pagesTotal} pages, ${allPass ? 'all checks pass' : 'PROBLEMS PRESENT'}`);
