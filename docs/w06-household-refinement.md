# W06 household visual refinement

Local review only. Base `f0bd32bfc582b99563aa2286a332fa662480caf1`.

## Handover to Claude

Hold for founder review. The six implementation commits on
`w06/household-visual-refinement` end at `547163c`. The base already
contains all five tool merges. Do not replay the original wave. This
branch changes only owned tool files, tests and this handover.

1. Once authorised, check `git diff --check f0bd32b w06/household-visual-refinement`
   and `node scripts/check-ownership.cjs f0bd32b w06/household-visual-refinement --owner codex`.
   Keep the explicit base. The framework has advanced independently.
2. Integrate this branch once on local staging, retaining the related-tool
   IDs from `61558ee` and the new sentence-case headings. A read-only
   three-way check against that commit showed no conflict markers.
   Preserve the existing shared calendar, core, URL slugs and SEO titles.
3. Run `npm.cmd test` on a clean production build. Confirm all five tools
   and their guides stay excluded. Run the combined Playwright suite
   under the heavy-run lock with the committed CR-14 helper, including
   fonts, reflow and print. Regenerate changed evidence only after the
   image readiness fix. Use the full release gates for any future release.
4. Keep the D-9 copy below separate until confirmed. The two shared
   requests are in `w06/parallel-coordination:docs/w06-refinement-requests.md`
   as `CR-pending-cleaning-schedule-generator-2` (capture) and
   `CR-pending-cleaning-schedule-generator-3` (URL fallback). Retain
   the fallback on browsers without running footers. Preserve the
   privacy statement, attribution and pagination. No printed promotion.

No change to production, analytics, app links or release state. Linux CI
on the combined revision, protected Preview, physical paper, real Safari
and iOS, NVDA and VoiceOver remain separate gates. No network publication
or release action is authorised by this record.

## Local checks on Windows

The CR-14 helper, stylesheet and Inter binaries used for this isolated
run match Git blobs in `61558ee`. The helper was loaded only in the test
process. No shared harness or font files are included in this branch.

- 331 Node tests passed. Scoped Chromium, Firefox and WebKit tests at
  `324d9f3` passed 309, with 36 expected PDF-only skips outside Chromium.
  The final chore-chart change fixed the date field and long labels at
  320 px with 200% text. All 57 applicable chart checks then passed
  across three engines, with six expected skips. This is a rerun.
- Coverage includes keyboard operation, validation, text spacing, zoom,
  privacy, stale results, CSV, no scripting and print fixtures in both
  modes on A4 and Letter, including long inputs and backgrounds off.
  PDF counts and print layout checks do not certify physical output.
- Tool and guide pairs passed reciprocal links, canonical, sitemap,
  preview noindex, CSP and structured data checks. Bundle budgets passed.

| Tool | Gzip JS without core (bytes) | Including core | Print CSS |
| --- | ---: | ---: | ---: |
| Cleaning | 22,194 | 31,552 | 6,482 |
| Chore chart | 23,042 | 32,400 | 6,199 |
| First apartment | 18,885 | 33,141 | 6,021 |
| Shopping | 19,390 | 34,547 | 5,793 |
| Mental load | 20,654 | 33,365 | 5,689 |

## Visual checks

Measured in Chromium with the same Inter faces on the accepted local
gallery build and the refinement. The existing gallery on port 4610 and
the 32-page review remain the baseline. Review crops use the original
evidence, which preceded the production-font fixture.

| Example | Baseline | Refinement |
| --- | --- | --- |
| Cleaning, 1280 px | 1,998 px calendar, 108 jobs in agenda | 1,204 px, same 108 jobs |
| Chore chart | 10.2 mm task rows | 12 mm for short single-sheet weeks |
| Apartment, 375 px | 585 px summary | 232 px, starter still has 15 entries |
| Shopping, 1280 px | 169 px between Eggs and Milk | 8 px, categories stack independently |
| Mental load, 375 px | 3,695 px form, 18 stage selects visible | 2,165 px, three visible initially |
| Mental load, 375 px | 484 px totals | 154 px |

The desktop evidence must scroll the phone into view, check successful
loading and non-zero natural size, await decode and two animation frames,
then restore the viewport before capture. At network idle Firefox still
reported zero natural width on five unscrolled pages. All five returned
HTTP 200 and decoded after scrolling in Firefox and Chromium. The older
HTTP gallery sends the production HTTPS upgrade directive, which WebKit
applies even to loopback images. Use the existing local HTTP test mode
for WebKit and retain full production security headers on HTTPS.

The local capture on port 4512 passed. The phone decoded at 712 by 1600
and rendered at 176 by 381 in all three engines across the five tools.
All 13 fresh desktop captures passed a pixel check on the phone image
(under 1% frame colour within each image). They include all nine affected
views, covering the two guides and the solo apartment result as well as
the main screens. The final 320 px checks found no page overflow in
either state under default, text spacing or 200% text settings.

All 26 additional Inter print-width checks across the five tools passed.
The 12 fresh PDFs for the three revised print designs retain attribution,
privacy text and numbering. They have one sheet for the cleaning overview,
one for the apartment example and four for the four weekly charts across
both sizes and colour modes. The duplicate fallback URL is still present.

Local files on the review machine, outside version control:

- `.local/compare/` in this checkout holds the screenshots, measurements
  and changed paper samples. See `.local/evidence.log`, `.local/finalscope.log`,
  `.local/chart4.log` and `.local/finalnode.log` for the runs.
- The main workspace holds
  `.local/output/pdf/Equalize-household-refinements-before-and-after.pdf`.
  All 15 pages rendered and the six index destinations were checked.

## D-9 proposed result copy

Use the existing bridge after generation, including its reassurance, closing
and action. The app already supports assigning chores, tracking completion
and shared shopping. The mental load example describes a manual use of
chores. It makes no claim about a dedicated mental load feature in the app.

```json
{
  "cleaning-schedule": {
    "heading": "Make your cleaning routine easier to share.",
    "explanation": "Assign cleaning jobs in Equalize so everyone can see what’s done and what still needs doing.",
    "app": {
      "heading": "Share the cleaning with Equalize",
      "points": [
        "Give each cleaning job a named owner",
        "Check which chores are still open",
        "Tick off chores as you finish them"
      ]
    }
  },
  "chore-chart": {
    "heading": "Everyone knows what’s theirs to do.",
    "explanation": "Give each chore an owner in Equalize and follow progress together as people tick jobs off.",
    "app": {
      "heading": "Keep your chore chart up to date",
      "points": [
        "Assign a chore to someone in your household",
        "Mark finished jobs as done",
        "See what still needs doing"
      ]
    }
  },
  "first-apartment": {
    "heading": "Moving in together? Start as you mean to go on.",
    "explanation": "Share a shopping list for the things you need and assign the jobs that turn a new place into a home.",
    "app": {
      "heading": "Get ready for moving day together",
      "points": [
        "Keep one shared list of things to buy",
        "See who’s buying what",
        "Assign jobs like unpacking the kitchen"
      ]
    }
  },
  "shopping-list": {
    "heading": "One shopping list for your household.",
    "explanation": "Use a shared list in Equalize so everyone can see who’s buying what as you shop.",
    "app": {
      "heading": "Take the list to the shops",
      "points": [
        "Keep one shopping list for your household",
        "See who’s buying what"
      ]
    }
  },
  "mental-load": {
    "heading": "Make the work behind the work more visible.",
    "explanation": "Add planning tasks as chores in Equalize, agree who owns each one and see what’s been done.",
    "app": {
      "heading": "Share the planning as well as the doing",
      "points": [
        "Add a planning job, such as writing the meal plan",
        "Agree who will take it on and assign it in the app",
        "See when it’s done"
      ]
    }
  }
}
```

This copy is implemented for local review via the build fixture below.
It must remain separate from normal builds until confirmed. After D-9
approval Claude can update the shared bank for the first two tools and
add the remaining three keys before switching the corresponding tool
references. Give each tool the matching app section text via a centrally
registered variant, keeping the subscription disclosure and the approved
household default on other pages. In this fixture the existing household
variant receives the proposal in the page context only.

### Reproduce the preview

Save the following as `.local/review-copy.cjs` and run
`node .local/review-copy.cjs` in the refinement checkout. This is a local
rehearsal. Never publish its output.

```js
// Offline copy review only. Read the scoped proposal and supply the existing
// bridge component with alternate copy for this page in memory.
const fs=require('node:fs');
if(process.env.VERCEL || process.env.VERCEL_ENV) throw Error('Local review only');
process.env.EQUALIZE_REHEARSE='1';
const copy=JSON.parse(fs.readFileSync('docs/w06-household-refinement.md','utf8').split('```json')[1].split('```')[0]);
const run=async()=>{
 const {default:Eleventy}=await import('@11ty/eleventy');
 const e=new Eleventy('src','.local/d9',{source:'cli',quietMode:true,config(config){
  config.addPreprocessor('review-bridge','njk',data=>{
   const t=data.tool;
   if(data.type!=='tool'||!copy[t.id])return;
   const {app,heading,explanation}=copy[t.id];
   data.bridge={...data.bridge,[t.bridge]:{...data.bridge[t.bridge],heading,explanation}};
   data.nav={...data.nav,appSection:{...data.nav.appSection,household:app}};
  });
 }});
 await e.write();
 let n=0;
 for(const f of fs.readdirSync('.local/d9/tools',{withFileTypes:true}).filter(d=>d.isDirectory())){
  const html=fs.readFileSync('.local/d9/tools/'+f.name+'/index.html','utf8');
  if(Object.values(copy).some(x=>html.includes(x.heading)&&html.includes(x.explanation)))n++;
 }
 if(n!==5)throw Error('Expected five D-9 previews, got '+n);
 console.log(n,'preview bridges');
};
run().catch(err=>{console.error(err);process.exitCode=1});
```
