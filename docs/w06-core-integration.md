# W06 core integration on W05 F1

Local handoff for Phase 1 step 6, 21 December 2026. Branch `w06/core-integration` starts at `w05-f1` (`aae9b1b`). See the [F1 instructions](w05-f1-framework-checkpoint.md), [reconciled decisions](w05-phase1-decision-review.md) and [foundation contract](w06-integration-contract.md).

## Public entries

> These sizes describe the original integration. For current Batch 2 imports see [CR-5 public entries](w06-batch2-foundations.md). The aggregate index remains compatible.

| Guide | Source checkpoint | Import from the website root | Version | Files | Gzip bytes |
| --- | --- | --- | --- | ---: | ---: |
| [Household](w06-household-core.md) | `9f0b93a` | `./src/js/core/household/index.mjs` | `household-core/1` | 9 | 10,853 |
| [Money](w06-financial-core.md) | `ef58052` | `./src/js/core/money/index.mjs` | `financial-core/1` | 8 | 7,307 |
| [Batch 2](w06-batch2-foundations.md) | `efca7f6` | `./src/js/core/batch2/index.mjs` | `batch2-foundations/1` | 10 | 16,738 |

All 27 modules were compared with the reviewed trees. Only the household catalogue differs. D3 names the group **Food & shopping** and its derived key becomes `food & shopping`. Use the five stable IDs `catalogue-food-1` through `catalogue-food-5` for identity. The group key still follows the standard label normalisation rule. The IDs, operation signatures, result shapes and calculation rules are unchanged, so v1 remains appropriate.

The shared calculation adapter supplies both namespaces to the factory. The equivalent imports from a tool directory are shown for reference.

```js
import * as household from '../../js/core/household/index.mjs';
import * as financial from '../../js/core/money/index.mjs';
import { createBatch2Foundations } from '../../js/core/batch2/calculations.mjs';

const plans = createBatch2Foundations({ financial, household });
```

The [test helper](../tests/core/batch2/approved-cores.mjs) uses the same three public entries. All core imports, source scans and timezone subprocess URLs resolve from the project. Test execution needs no prior commits, tar, path overrides or adjacent worktrees. The two historical W04 print boards remain outside build and test inputs.

## Evidence

Use Node 24, LF and the committed lockfile. Run `npm ci`, `npm run build`, `npm test` and, with Chromium installed, `npm run test:e2e`. For core tests alone, run `node --test "tests/core/**/*.test.mjs"` without installing packages.

- Windows, Node 24.14.0, full history and a separate Git-free snapshot with no parent dependencies each passed 230/230 Node tests. F1 used Git and the reviewed manifest respectively. The snapshot used the offline npm cache with Git absent from PATH.
- The 138 core tests include all 135 originals plus D3 checklist and print grouping, required v1 exports and incompatible factory arguments. The other 92 cover F1 and website regression. The 36 W02 files passed parity. The 27 additions under `/js/core/` matched their sources byte for byte.
- Chromium passed all three F1 Playwright tests. An independent loopback probe loaded all modules under the site CSP with JavaScript MIME and nosniff, exercised the factory and representative calculations and observed no unexpected requests or storage changes.
- A separate review checked the calendar across 2000 to 2100, all 1,212 supported months for bill recurrence, 27,450 period conversions, 1,000 weighted allocations and 1,000 reconciled expense ledgers.
- The F1 ownership script is absent. The changed-path check allows only `src/js/core/{household,money,batch2}/`, their corresponding `tests/core/` directories and `docs/w06-*.md`.

## Coordination

**CR-1 (Codex to Claude, tests/framework/skeleton.test.cjs, Windows portability).** With Git's Windows CRLF conversion the CI workflow test fails at line 101, and its command-order check also assumes LF. Please normalise CRLF when reading the workflow for both assertions. A fresh LF checkout passes with the original F1 files. No framework change is included here.

- C-1 uses `currencyPrecision`. C-2 uses message fallback and Claude's future code coverage check. C-4 paid-mark reconciliation and next unpaid remain in the tracker adapter.
- C-3 remains a step 6 measurement. The table uses F1's per-file gzip helper on LF output. Together the cores cost 34,898 bytes before any UI or adapter code. Check each actual page against the 70 KiB total and 40 KiB non-core limits before deciding whether to split Batch 2.
- Linux CI, Firefox, WebKit, Safari and device checks remain outstanding. Tool interfaces, print rendering and hosted Preview verification are outside this checkpoint. No release or analytics change is included.
