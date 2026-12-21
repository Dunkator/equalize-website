# CR-5 · Batch 2 entry points for Wave 1 integration

**21 December 2026 · Codex to Claude · local integration only.** CR-5 implements C-3 from the [parallel contract](w05-parallel-development-contract.md) following the [Wave 1 measurement](w05-wave1-checkpoint.md). Both reference tools passed founder review. This change has no release, analytics or tool implementation scope.

| Checkpoint | Purpose |
| --- | --- |
| `142505606c4e7f340486c87e6d5f9c2772c490ee` | Combined Wave 1 parent including both approved tools |
| `ae557fc` then `2b018c0` on `w06/cr5-batch2-entry-points` | Core, contract, regression tests and final compatibility index. Take both commits together. |
| `fc2d977` on `w05/framework` | Claude's committed D-2 minifier, tested separately with both CR-5 changes |

## For the framework owner

The founder explicitly requested the split alongside D-2. **Retain the split even though minification alone now passes the byte limit.** The minified money page saves a further 9,125 B and avoids all three Batch 2 catalogues. The three catalogue tools can each load one dataset.

Integrate the complete branch at the authorised local checkpoint, preserving commit history. **Land the adapter switch with integration.** Importing the old aggregate keeps all three catalogues reachable. The two framework edits below are Claude-owned. The proposal against `fc2d977` passed `git apply --check` in the main checkout. Inspect `.local/cr5-batch2/.local/claude-cr5-d2.patch` there before use. The earlier `claude-cr5.patch` beside it targets `1425056` only. If the test changes again, carry the assertions below into its current version. These optional local patches are independent of the build.

1. In `src/js/adapters/batch2.js` update the page weight comment and use `import { createBatch2Foundations } from '../core/batch2/calculations.mjs';`. Keep both injected core namespaces and the cached `batch2()` factory.
2. In `tests/framework/privacy-budgets.test.cjs` retain D-2's hard test and minification, update its C-3 comment and guard the graph as well as the byte count. D-2 already removes the old TODO. Keep the same entry, both limits and 12 KiB reserve. The tested body is below.

```js
const measured = representativeGraph('batch2', "import '/js/adapters/money.js';\nimport '/js/adapters/batch2.js';");
withinHeadroom('batch2', measured);
assert.ok(measured.graph.includes('js/core/batch2/calculations.mjs'));
assert.ok(!measured.graph.some(f => f.startsWith('js/core/batch2/') && f.includes('catalogue')), 'Batch 2 money loads catalogues');
```

Keep the Preview contract probe on `index.mjs` if checking the aggregate. Confirm the minified graph follows re-exports and still contains the calculation entry. Run the full Node, rehearsal and browser suites after integration. Check both owners' ranges separately. Record the final byte totals and zero C-3 TODOs before designating a common revision for parallel teams.

## What changed

The [public entries](w06-batch2-foundations.md) expose calculations and each catalogue separately. The aggregate index re-exports the same frozen objects and functions. The factory, version checks, arithmetic, error envelopes, validation rules, raw catalogue records and core dependencies are preserved. Each standalone catalogue validates its own records once. The old index still validates all three. No new packages, minifier changes, generated bundles, lazy loading or remote requests.

Existing calculation and catalogue fixtures now exercise the narrow entries. [Entry tests](../tests/core/batch2/entry-points.test.mjs) check the original export names, referential identity and static module graphs. Direct comparison with the combined parent found identical public data, including nested fields and array order, and identical source for the public factory and ratio function.

## Measured results

Windows, Node 24.14.0. Native source modules before minification. Same local checkout settings and the framework's `representativeGraph` fixture with gzip level 9 per file. The parent was remeasured here because the earlier session's 60,223 B was recorded on a different tree.

| Representative Batch 2 money page | Requests | Excluding cores | Including cores |
| --- | ---: | ---: | ---: |
| Combined parent | 45 | 25,299 B | 60,428 B |
| CR-5 with unchanged framework adapter | 49 | 25,299 B | 61,233 B |
| CR-5 with proposed adapter | 41 | 25,187 B | 50,264 B |
| Maximum with 12 KiB held back for page code | | 28,672 B | 59,392 B |

The wired graph saves **10,164 B** against the parent and leaves **9,128 B** below the tighter inclusive line. Full page budgets remain 40 and 70 KiB respectively. A future tool still needs its own built-page check.

| Narrow entry | Modules | Gzip | Representative household graph including this entry |
| --- | ---: | ---: | ---: |
| `calculations.mjs` | 6 | 6,782 B | — |
| `mental-load.mjs` | 4 | 3,846 B | 38,497 B |
| `shopping.mjs` | 4 | 6,485 B | 41,135 B |
| `apartment.mjs` | 4 | 5,406 B | 40,056 B |

The last column uses the C-3 household fixture with a single added import. These are synthetic measurements. No future pages were built.

### D-2 compatibility rehearsal

Using the committed `fc2d977` D-2 helper with esbuild 0.28.2 on disposable copies gave the following minified C-3 results. This version keeps source when smaller than the transform. Both the baseline and the proposed graph were measured again with that rule. These observations precede the final common tag.

| Same money fixture, minified | Excluding cores | Including cores |
| --- | ---: | ---: |
| Combined parent | 14,551 B | 44,363 B |
| Split with old adapter | 14,551 B | 45,146 B |
| Split with calculation adapter | 14,557 B | 35,238 B |

This leaves 24,154 B below the inclusive reserve line. The minified household fixtures with mental load, shopping and apartment respectively were 26,481 B, 28,927 B and 28,026 B including cores.

## Verification

- `node --test "tests/core/batch2/*.test.mjs"` passed 40/40. Source and test ownership are limited to Codex paths.
- A fresh locked offline install and `npm test` on the branch gave 321 passes, zero failures and one **expected failing TODO** against the old adapter. An independent Git archive at `ae557fc` reproduced this result without Git history, parent packages, old build output or sibling cores, using the W02 manifest fallback.
- Applying just the two pre-D-2 framework edits in that archive gave 322 passes, zero failures, zero TODOs. This includes money, household, Batch 2, website, privacy, rehearsal, ownership fixtures and hard budget checks.
- The first D-2 rehearsal caught a fourth module kept at original size. `2b018c0` removed the redundant private `catalogues.mjs` re-export layer. The public index now re-exports each validated catalogue directly. No minifier or threshold change was required.
- Final clean rehearsal used `git archive fc2d977` outside the repository, applied `git diff --binary 1425056 2b018c0` and the D-2 framework proposal, then ran `npm ci --offline --no-audit --no-fund` and `npm test`. **325 passed, zero failures, skips or TODOs** including all minifier tests and both hard C-3 checks.
- `npm run test:e2e -- --workers=4` on ports 4336–4337 gave **330 passes, 27 configured skips and zero failures** in the final clean D-2 rehearsal. The earlier branch and pre-D-2 wired archive runs had identical counts. Coverage includes axe, reflow, privacy, printing and performance.
- In a separate loopback browser check on the wired archive, Chromium, Firefox and WebKit each fetched the exact predicted JavaScript paths in four fresh pages. The money adapter made 24 module requests with zero Batch 2 catalogue files. F01 returned 6,538, 28,333 and 340,000 GBP minor units as BigInt. Each catalogue made four requests and exposed frozen records.
- The same four browser probes passed again on all three engines with D-2 minified modules, including exact amounts, cached adapter identity, nested freezing and actual network paths.

The wired archive is a rehearsal. Claude's combined revision, final minified output, Linux CI, protected Preview, real Safari and iOS, NVDA and VoiceOver, native print dialogues and physical A4/US Letter checks remain separate verification gates. No production change is implied. The [five household briefs](w06-household-agent-briefs.md) await separate authorisation and the agreed final tag.
