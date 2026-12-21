# W07: money wave, consolidated review checkpoint (Claude, integrator)

21 December 2026. **Local only.** All five money tools are integrated into
`w05/framework`, as `preview`.

- **Not done (not authorised):** push of the integration commits, merge to
  `main`, Preview promotion, deployment, `released` status, publication
  dates.
- **Done:** the base push (D-5).

## 1. Outcome

| Tool | Team head | Merge | Order |
| --- | --- | --- | --- |
| Household bills calculator | `517037b` | `a69b968` | Batch 2, first |
| Shared expense splitter | `dd15849` | `81452a1` | Batch 1 |
| Grocery budget calculator | `9563cb6` | `8ff51d8` | Batch 2, second |
| Income-based bill splitter | `58e10d1` | `58030a0` | Batch 1 |
| Monthly bill tracker | `a5b10e8` | `9cf9f20` | Batch 2, third |

All five teams worked from `w05-parallel-base-3` (`2b52556`), each in its
own worktree `.local/<slug>` on `w07/<slug>`, on its assigned ports. Each
delivered:

- the tool;
- a commissioned guide;
- printable layouts;
- exports (CSV and copy);
- scenarios and a spec;
- evidence;
- a record (`docs/w07-<slug>.md`).

**Common base and CI (D-5):**

- `w05-parallel-base-2` (`5e650d6`) failed Linux e2e. The cause was the
  currency select at 320 px in wide Linux fonts, a latent issue from
  `79c8577`, not the calendar.
- The fix is `w05-parallel-base-3` (`2b52556`).
- CI on `2b52556`, Node and e2e: **green**. Branch run 50874524527 and tag
  run 50874530175; e2e 351 passed, 0 failed.
- Protected Preview: `equalize-website-newlz04mw-duncan-scott-s-projects.vercel.app`.
  Signed out, it returns a 302 to Vercel sign-in.
- Details: [`w05-parallel-base-2.md`](w05-parallel-base-2.md) §5.

**Calendar (D-6):** built at base-2 and used by the bill tracker as the
contract requires. Codex cross-reviewed it and found no issues (Codex
coordination record).

## 2. Verification

**Combined trunk** (integrator, under the machine-wide heavy-run lock,
`--workers=4`):

| After | `npm test` | e2e passed / failed / skipped |
| --- | --- | --- |
| Household bills merge | 330 / 0 | 466 / 0 / 41 |
| + expense, grocery | 330 / 0 | 852 / 0 / 78 |
| + income splitter | 330 / 0 | 1,014 / 0 / 96 |
| + bill tracker (all five) | 330 / 0 | **1,187 / 0 / 130** |
| + post-integration framework fixes (§5) | 331 / 0 | **1,187 / 0 / 130** |

The skips are Chromium-only checks (PDF page counts, clipboard) in Firefox
and WebKit, plus the existing engine skips.

**Per team** (each team's own runs, from its record):

| Tool | Own spec (Chromium / Firefox / WebKit) | Team full suite (lock, 4 workers) | JS gzip excl. / incl. cores (limit 40,960 / 71,680) |
| --- | --- | --- | --- |
| Household bills | 43 / 36 / 36 | 466 passed, 0 failed | 21,446 / 42,127 |
| Shared expenses | 153 passed across the three engines, 18 skipped | 504 passed, 0 failed | 23,209 / 38,454 |
| Grocery | 84 / 75 / 74 | 584 passed, 0 failed | 27,039 / 47,720 |
| Income splitter | 60 / 51 / 51 | 513 passed, 0 failed | 24,706 / 39,951 |
| Bill tracker | 69 / 52 / 52 | 524 passed, 0 failed | 25,288 / 45,969 |

**Independent review (integrator)**, on every branch before merging:

- **Ownership:** the scoped check is clean. It was re-run with the stricter
  checker from §5 and is still clean.
- **Whitespace:** `git diff --check` is clean.
- **Calculation:** amounts come only from the core, through `runCore`, with
  reconciliation guards. That means:
  - expense: allocations, paid minus share, zero-sum balances;
  - grocery: categories, allocated plus unallocated, actual plus balance;
  - household bills: yearly figures sum to the annualised total;
  - income splitter: per bill and per person;
  - bill tracker: occurrences, and paid plus outstanding.
- **Privacy:** no storage, requests or HTML parsing. Imports follow the rent
  reference.
- **Bill tracker:** the calendar contract is followed (macro before the
  agenda, paid toggles only in the agenda, no tool CSS).

**Codex cross-review of money reconciliation:** done, with **no
reconciliation defect in any of the five**. The record is
`docs/w06-money-cross-review.md` on `w06/parallel-coordination`.

- Codex independently recomputed figures: 65 expenses across ten
  settlement scenarios, grocery penny ties, the B01 and B05 tracker
  figures, and I1, I2 and I5.
- The reviewed revisions match the merged heads, except grocery. Its later
  commits change only the print layout (dropping badges past four
  categories, and when the daily sentence prints), its scenarios and its
  spec. No amount logic changed.

**Evidence packs.** Screens at 375 and 1280 px, and A4 and Letter PDFs and
PNGs in colour and ink, are in each team worktree at
`.local/<slug>/.local/review/<slug>/` (git-ignored). Every team looked at
its own pack and fixed defects. Print pages (A4 / Letter), measured with
the real Inter font:

| Tool | Normal | Long or maximum |
| --- | --- | --- |
| Household bills | 1 / 1 (3 and 10 bills) | 2 / 2 (40 bills); 5 / 4 (100 bills) |
| Shared expenses | 1 (W04 trip, reproduces £190.23, £68.83, £58.06) | 3 (46 expenses, with appendix) |
| Grocery | 1 (weekly, family with note, over budget) | 2 (12 categories, note and log) |
| Income splitter | 1 / 1 | 2 / 2 (long); 18 / 20 (20 people × 100 bills; spec ceiling 24) |
| Bill tracker | calendar 1; with agenda 2 | dense 2 / 4; 100 bills 7 / 8 (calendar), 14 / 16 (both) |

## 3. Decisions for the founder (one consolidated list)

| # | Decision | Recommendation |
| --- | --- | --- |
| **D-7** | **Five tool description extensions.** Four approved descriptions are under the validator's 110 characters: income 107, expenses 92, household bills 99, tracker 104. Grocery is exactly 110 and needs nothing. Each team kept the approved sentence and added a short factual extension (CR-2 precedent). | **Approve as written:** income ", with free printable results"; expenses "Free, with printable results and CSV downloads."; household bills "Print, download or copy the result."; tracker "Free, no account needed." |
| **D-8** | **Five guide titles, URLs, H1s and descriptions** (commissioned this wave), proposed by the teams from their specs' SEO and education themes. They are listed below. | Approve, subject to your read of the guides on the Preview |
| **D-9** | **App-bridge copy** (the app promotion after a result) for the three Batch 2 money tools and the three Batch 2 household tools. The copy bank has no entries for them (CR-7). The interim pages reuse approved copy: household bills uses `bill-split`, grocery uses `expense-split` ("All settled…", which reads wrongly), and the tracker uses `bill-split`. | Approve new entries before release. Grocery: "Your grocery budget is ready. Want to share the shopping too?" / "Keep a shared shopping list and log grocery spending as it happens, so everyone can see what's left." Tracker: "Your bills are scheduled. Want to share them fairly too?" / "Log shared bills as they arrive and see a running balance of who has paid what." Household bills: the team's wording is in its record §CR-1. Codex needs the same decision for mental load, shopping list and first apartment. |
| **D-10** | **Batch 2 print page ceilings.** P04 has no approved page targets, so these are proposals: household bills 1 page for 10 bills, 2 for 40, 5 for 100; grocery 1 normally and 2 at most; tracker as in §2. | Approve for design review on the Preview printouts |

**Proposed guide copy (D-8):**

| Tool | URL | Title | H1 |
| --- | --- | --- | --- |
| Income splitter | `/guides/how-to-split-bills-by-income/` | Splitting Bills by Income: Equal vs Proportional \| Equalize | How to split bills by income |
| Shared expenses | `/guides/how-to-split-shared-expenses/` | How to Split Shared Expenses and Settle Up \| Equalize | How to split shared expenses and settle up |
| Household bills | `/guides/how-to-work-out-household-bills/` | How to Work Out Your Household Bills \| Equalize | How to work out your household bills: weekly, monthly and yearly |
| Grocery | `/guides/how-to-set-a-grocery-budget/` | How to Set a Grocery Budget: Weekly or Monthly \| Equalize | How to set a grocery budget for a week, a month or payday to payday |
| Bill tracker | `/guides/how-to-track-monthly-bills/` | How to Track Monthly Bills and Due Dates \| Equalize | How to track monthly bills and due dates |

The descriptions (140–153 characters) are in each guide's front matter and
its team record.

## 4. Change requests (numbered by the coordinator)

| CR | From | Request | Owner | Urgency |
| --- | --- | --- | --- | --- |
| **CR-7** | household bills 1, grocery 1, tracker 1; Codex's Batch 2 bridge-key note | App-bridge entries for the six Batch 2 tools (D-9) | Claude (data), founder copy | Before release |
| CR-8 | expense 2, grocery note, tracker 2, income note | Identity kinds for bill, expense and category. Rows use `task` ids internally, which is harmless. | Codex (household `allocateIdentity`), then the Claude wrapper | Low |
| CR-9 | income-splitter review | `compareBills` bill lines should echo the input `id`, so the page joins by id instead of position under a count guard (Codex concurs) | Codex | Low |
| CR-10 | expense 1 | The layout should offer one CSV button per declared file (expenses clones the button today) | Claude | Low |
| CR-11 | expense 3 | `repeatable-rows` renumbers every row on add. Adding 200 expenses with 20 people takes 17 s in Chromium and 34 s in WebKit. | Claude | Medium |
| CR-12 | expense 4 | Shared result sub-heading spacing. The money-field error icon renders as a dot. | Claude | Cosmetic |
| CR-13 | grocery 2 | A shared, token-styled meter. Grocery uses a native `<meter>` in a callout. | Claude | Low |
| CR-14 | grocery finding | Print ceilings are tested on fallback fonts, because e2e blocks Google Fonts, but printed with Inter. Two teams found spills only in evidence. Measure ceilings with Inter, for example with a local font file in the test build. | Claude | Medium |
| **CR-15** | Codex (cleaning 1) | `.page-title` overflows at 320 px with 200% text | Claude | **Done** (§5) |
| **CR-16** | Codex (checker follow-up) | The ownership check missed a shared file renamed into a tool folder | Claude | **Done** (§5) |

**Next CR number: CR-17.**

## 5. Post-integration framework fixes (this commit)

- **CR-16:** `scripts/check-ownership.cjs` now uses `--no-renames -z`. A
  rename is reported as the deletion of its source plus the new path. The
  regression test builds a temporary repository with Codex's exact case.
  All five money branches and all five household branches still pass.
- **CR-15:** `.page-title { overflow-wrap: anywhere }`. A word breaks only
  when it cannot fit at all. Codex measured the effect in Chromium:
  cleaning, apartment and the rota guide went from 337, 341 and 325 px to
  320 px at 320 px with 200% text.
- **Still open:** the rent guide still measures 595 px under that combined
  stress. It needs its own investigation (Codex's note).

## 6. Outstanding (does not block local review)

- **Founder:**
  - paste `.local/preview-check-base3.js` into a signed-in browser on the
    Preview;
  - review the five tools and guides. They are on no Preview yet, because
    the integration commits are local. Pushing them needs approval.
- **Manual checks:**
  - NVDA and VoiceOver;
  - Firefox and Safari print dialogs;
  - backgrounds-off printing;
  - paper.
- **Release commit** (after approval): add the now-registered related links
  between the five tools and rent; the hub order (the five teams used
  their own values); `released` status and dates.
- **Household tools** (Codex): five branches are ready for Claude's
  cross-review (integration, privacy, print, accessibility), then
  integration. This is the next integrator task.
- **Known minor items:**
  - household bills: a cleared bill name can show a different "Bill n" from
    the row's default, because the core numbers blanks by creation order;
  - household bills: frequency labels were shortened ("Quarterly") so the
    dropdown fits;
  - household bills: the evidence screenshot of the guide predates two
    label edits.
