// W04 printable review: writes index.html (the visual review board) from
// pdf/manifest.json. Prototype only. Run after render.mjs: node board.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const manifest = JSON.parse(readFileSync(join(HERE, 'pdf', 'manifest.json'), 'utf8'));
const byName = Object.fromEntries(manifest.map(m => [m.name, m]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// What each example demonstrates. html = source page, pdf = job name.
const GROUPS = [
  { id: 'colour', title: 'Colour mode: all six printables', intro: 'The default. Category accents, soft tints, member colours plus names, real browser-generated PDFs.', items: [
    { pdf: 'rent-a4', html: 'rent.html', tool: 'Rent split calculator', cat: 'Money & bills', note: 'Prominent total, contribution cards, proportional bar, breakdown table, method, agreement lines. Incomes are not printed. One A4 page.' },
    { pdf: 'bills-a4', html: 'bills.html', tool: 'Income-based bill splitter', cat: 'Money & bills', note: 'Equal vs by-income comparison per person with difference, outlined vs filled bars (shape, not colour), bill-by-bill table. Only income shares (%) are printed. One A4 page.' },
    { pdf: 'settlement-a4', html: 'settlement.html', tool: 'Shared expense splitter', cat: 'Money & bills', note: 'Payment instructions first (payer, amount, recipient, "Paid" box), balances, expense ledger. The ledger flows to page 2 with its header repeated.' },
    { pdf: 'chores-a4-landscape', html: 'chores.html', tool: 'Chore chart generator', cat: 'Chores & cleaning', note: 'Landscape, one week per page, fridge-friendly 10 mm boxes, member colour bar plus printed name in every box, fixed chores labelled.' },
    { pdf: 'cleaning-a4', html: 'cleaning.html', tool: 'Cleaning schedule generator', cat: 'Chores & cleaning', note: 'Monthly planner grouped by week: daily routine grid, "This week" list with weekly/monthly badges, room labels, notes and extra-jobs writing space.' },
    { pdf: 'checklist-a4', html: 'checklist.html', tool: 'Household chores checklist', cat: 'Chores & cleaning', note: 'Distinctive category headings with icons, grouped tasks, large tick boxes, one blank line per group plus an extra-tasks block. One A4 page.' }
  ] },
  { id: 'ink', title: 'Ink-saving mode', intro: 'No tints, neutral accents, all member colours become dark grey; patterns, outlines, initials and names carry the meaning.', items: [
    { pdf: 'rent-ink-a4', html: 'rent-ink.html', tool: 'Rent split (financial example)', cat: 'Money & bills', note: 'Proportional bar uses hatched, dotted and lined patterns instead of colour.' },
    { pdf: 'cleaning-ink-a4', html: 'cleaning-ink.html', tool: 'Cleaning schedule (household example)', cat: 'Chores & cleaning', note: 'Frequency shown by badge text and border style (single vs double), not colour.' }
  ] },
  { id: 'robust', title: 'Robustness: long output, Letter, background graphics off', intro: 'Multi-page flow, repeated table headers, page X of Y, A4 and US Letter, and the honest worst case with background graphics disabled.', items: [
    { pdf: 'settlement-long-letter', html: 'settlement-long.html', tool: 'Settlement, 46 expenses, 5 people, Letter', cat: 'Money & bills', note: 'Long name ("Alexandra Montgomery-Hughes"), ledger runs across pages with the header row repeated on each.' },
    { pdf: 'checklist-long-letter', html: 'checklist-long.html', tool: 'Checklist, all 52 tasks, Letter', cat: 'Chores & cleaning', note: 'Two balanced columns, long groups may split between items, headings never orphaned.' },
    { pdf: 'rent-letter', html: 'rent.html', tool: 'Rent split on US Letter', cat: 'Money & bills', note: 'Same page, Letter paper. Letter is shorter than A4, so method and agreement move to page 2 as a whole block; nothing is shrunk to fit.' },
    { pdf: 'rent-a4-no-backgrounds', html: 'rent.html', tool: 'Rent split, background graphics off', cat: 'Money & bills', note: 'Tints vanish; borders, SVG fills, text and outlined badges remain. Rendered with print-color-adjust forced to economy.' },
    { pdf: 'chores-a4-landscape-no-backgrounds', html: 'chores.html', tool: 'Chore chart, background graphics off', cat: 'Chores & cleaning', note: 'Member identity survives: coloured left border plus printed name; empty days stay dashed outlines.' }
  ] }
];

const card = it => {
  const m = byName[it.pdf];
  if (!m) throw new Error(`no manifest entry for ${it.pdf}; run render.mjs first`);
  const png = existsSync(join(HERE, 'png', `${it.pdf}.png`)) ? `png/${it.pdf}.png` : null;
  const orient = m.orientation === 'landscape';
  return `<article class="ex${orient ? ' ex--land' : ''}">
    <a class="thumb" href="pdf/${it.pdf}.pdf">${png ? `<img src="${png}" alt="Preview of the first sheet: ${esc(it.tool)}" loading="lazy">` : '<span>Open PDF</span>'}</a>
    <div class="meta">
      <p class="cat">${esc(it.cat)}</p>
      <h3>${esc(it.tool)}</h3>
      <ul class="facts"><li>${m.paper === 'a4' ? 'A4' : 'US Letter'}, ${m.orientation}</li><li><b>${m.pages}</b> page${m.pages === 1 ? '' : 's'}</li><li>Background graphics ${m.backgrounds}</li><li>${m.kb} KB</li></ul>
      <p>${esc(it.note)}</p>
      <p class="links"><a href="pdf/${it.pdf}.pdf">Open the PDF</a> · <a href="pages/${it.html}">Open the HTML (use Print preview)</a></p>
    </div></article>`;
};

const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>W04 printable review board · Equalize (prototype)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --green: #52B788; --green-strong: #307354; --green-tint: #EAF7EE; --text: #1F2937; --body: #374151; --muted: #4B5563; --rule: #D9DEE4; --bg: #F8FAFC; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.55 Inter, system-ui, sans-serif; color: var(--body); background: var(--bg); }
  main { max-width: 1160px; margin: 0 auto; padding: 40px 24px 80px; }
  h1, h2, h3 { color: var(--text); letter-spacing: -0.02em; line-height: 1.2; }
  h1 { font-size: 34px; margin: 6px 0 10px; }
  h2 { font-size: 24px; margin: 56px 0 6px; }
  .eyebrow { font-size: 13px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--green-strong); }
  .status { display: inline-block; border: 1.5px solid #8A94A3; border-radius: 99px; padding: 2px 12px; font-size: 14px; font-weight: 600; color: var(--text); background: #fff; }
  .lede { font-size: 18px; max-width: 760px; }
  a { color: var(--green-strong); font-weight: 600; }
  a:focus-visible { outline: 3px solid var(--green-strong); outline-offset: 2px; border-radius: 4px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 20px; margin-top: 18px; }
  .ex { background: #fff; border: 1px solid var(--rule); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
  .ex--land { grid-column: span 2; }
  @media (max-width: 760px) { .ex--land { grid-column: auto; } }
  .thumb { display: block; background: #E9EDF1; border-bottom: 1px solid var(--rule); aspect-ratio: 210 / 170; overflow: hidden; }
  .ex--land .thumb { aspect-ratio: 297 / 150; }
  .thumb img { width: 100%; display: block; }
  .meta { padding: 16px 18px 18px; }
  .meta h3 { font-size: 18px; margin: 2px 0 8px; }
  .cat { margin: 0; font-size: 13px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; }
  .facts { list-style: none; padding: 0; margin: 0 0 10px; display: flex; flex-wrap: wrap; gap: 6px; }
  .facts li { font-size: 13px; border: 1px solid var(--rule); border-radius: 99px; padding: 1px 10px; color: var(--text); }
  .meta p { margin: 0 0 8px; font-size: 15px; }
  .links { font-size: 14px !important; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; font-size: 15px; margin-top: 14px; }
  th, td { text-align: left; padding: 10px 14px; border-bottom: 1px solid var(--rule); vertical-align: top; }
  thead th { font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); background: #F3F5F7; }
  .box { background: #fff; border: 1px solid var(--rule); border-radius: 14px; padding: 18px 22px; margin-top: 14px; }
  .box ul { margin: 6px 0 0; padding-left: 20px; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  @media (max-width: 760px) { .two { grid-template-columns: 1fr; } }
  .sw { display: inline-block; width: 14px; height: 14px; border-radius: 4px; vertical-align: -2px; margin-right: 6px; border: 1px solid rgba(0,0,0,.15); }
  code { font-size: 14px; background: #F1F3F5; padding: 1px 5px; border-radius: 4px; }
</style>
</head>
<body>
<main>
  <p class="eyebrow">Equalize · W04 design review</p>
  <h1>Printable and PDF review board</h1>
  <p><span class="status">Prototype for founder review · not production · not deployed</span></p>
  <p class="lede">All six printable layouts, rendered as real PDFs by headless Chrome's own print engine (the same engine behind "Print → Save as PDF"). Example data is fictional and computed by the Codex financial and household cores, which were used read-only, not re-implemented.</p>
  <p><a href="../w04-design/index.html">← Back to the web design review board</a></p>

  ${GROUPS.map(g => `<section aria-labelledby="g-${g.id}"><h2 id="g-${g.id}">${esc(g.title)}</h2><p>${esc(g.intro)}</p><div class="grid">${g.items.map(card).join('')}</div></section>`).join('\n  ')}

  <section aria-labelledby="sys"><h2 id="sys">The shared print system</h2>
    <div class="two">
      <div class="box"><h3>Structure on every page</h3><ul>
        <li>Restrained header: small logo, "Free household tools", category pill.</li>
        <li>Title, one-line summary, prepared date or period.</li>
        <li>Summary card, then sections with icon + small-caps headings and light dividers.</li>
        <li>Styled tables: header row repeats on every page; totals print once.</li>
        <li>Method and assumptions in a quiet bordered box.</li>
        <li>Footer in the page margin: clean tool URL and "Page X of Y".</li>
        <li>No store badges, prices, trial offers or adverts.</li></ul></div>
      <div class="box"><h3>Category accents</h3><ul style="list-style:none;padding:0">
        <li><span class="sw" style="background:#2D6A4F"></span>Money &amp; bills · green #2D6A4F</li>
        <li><span class="sw" style="background:#2C5A8C"></span>Chores &amp; cleaning · soft blue #2C5A8C</li>
        <li><span class="sw" style="background:#835400"></span>Shopping &amp; groceries · muted amber #835400</li>
        <li><span class="sw" style="background:#64489A"></span>Household organisation · soft purple #64489A</li></ul>
        <p style="margin:10px 0 0">Each accent's strong tone is at least 5.8:1 on its tint and 6.3:1 on white. Member colours (8) are all at least 5.6:1 on white and always paired with a printed name.</p></div>
    </div>
    <div class="two">
      <div class="box"><h3>Two modes</h3><ul>
        <li><b>Colour (default)</b>: tints and accents; <code>print-color-adjust: exact</code> asks the browser to keep them.</li>
        <li><b>Ink-saving</b>: one attribute (<code>data-mode="ink"</code>) removes tints, neutralises accents and member colours, and swaps bar fills for patterns.</li>
        <li>Both use the browser's native Print / Save as PDF. No PDF library.</li></ul></div>
      <div class="box"><h3>Robustness rules</h3><ul>
        <li>Never colour alone: names, initials, patterns, border styles and text carry meaning.</li>
        <li>Anything meaningful is a border, SVG fill or text, so it survives with background graphics off.</li>
        <li>Paper size is the reader's choice (A4 or Letter); only the chore chart asks for landscape.</li>
        <li>No text is shrunk to fit; content flows to another page instead. Cards and rows never split.</li>
        <li>Minimum printed size 7.5 pt (badges); body 9.5 to 10.5 pt.</li></ul></div>
    </div>
  </section>

  <section aria-labelledby="req"><h2 id="req">Founder requirements and where they are shown</h2>
    <table><thead><tr><th scope="col">Requirement</th><th scope="col">Evidence</th></tr></thead><tbody>
      <tr><td>All six printables in colour</td><td>Rent, bills, settlement, chore chart, cleaning, checklist (first section)</td></tr>
      <tr><td>Ink-saving financial and household examples</td><td>Rent (ink), cleaning (ink)</td></tr>
      <tr><td>Longer multi-page example</td><td>Settlement 4 pages (Letter), chore chart 4 pages, checklist 52 tasks</td></tr>
      <tr><td>Background graphics disabled</td><td>Rent and chore chart rendered with backgrounds off and colour-adjust forced to economy</td></tr>
      <tr><td>A4 and Letter, portrait and landscape</td><td>A4 portrait (most), A4 landscape (chores), Letter portrait (rent, settlement, checklist)</td></tr>
      <tr><td>Long names, variable household sizes</td><td>2, 3, 4 and 5-person examples; "Alexandra Montgomery-Hughes" in the long settlement</td></tr>
      <tr><td>Repeated headers, sensible breaks</td><td>Settlement ledgers, chore weeks (one per page), cleaning weeks never split</td></tr>
      <tr><td>Rent: no raw incomes by default</td><td>Rent is by room size; bills prints income shares (%) only</td></tr>
      <tr><td>No promotion on printouts</td><td>Only the footer's clean tool URL and "Made with Equalize's free … tool"</td></tr>
    </tbody></table>
  </section>

  <section aria-labelledby="lim"><h2 id="lim">Limits of this review and open questions</h2>
    <div class="box"><ul>
      <li>Previews are print-style screenshots of the first sheet; the PDFs are the real output.</li>
      <li>Only Chrome was rendered here. The page footer uses <code>@page</code> margin boxes; support in Firefox and Safari must be tested during implementation, with an in-flow footer line as the fallback where they are not supported.</li>
      <li>The logo stays in colour in ink-saving mode (6.5 mm). Question for review: grey it too?</li>
      <li>The "Prepared" date would come from the reader's device at print time.</li>
      <li>Bills prints each person's share of take-home income as a percentage (never the incomes). Question for review: should printing even the percentage be a reader option?</li>
    </ul></div>
  </section>
  <p style="margin-top:40px;font-size:14px">Rebuild: <code>node build.mjs &amp;&amp; node render.mjs &amp;&amp; node board.mjs</code> in <code>prototypes/w04-print</code> (needs the Codex core worktrees beside this repository). Cores: financial-core/1, household-core/1.</p>
</main>
</body>
</html>
`;
writeFileSync(join(HERE, 'index.html'), html);
console.log('index.html written:', GROUPS.reduce((n, g) => n + g.items.length, 0), 'examples');
