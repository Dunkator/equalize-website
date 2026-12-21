# W05 — Phase 1 decision review (21 December 2026)

Status: **review checkpoint, documentation only.** Nothing is implemented,
pushed, merged or deployed. This document follows
[`w05-readiness-report.md`](w05-readiness-report.md). It brings in Codex's
newer work, read only through `git show` (`w06/batch2-foundations` up to
`efca7f6`).

## 0. Founder decisions, 21 December 2026 (Phase 1 authorised)

**Approved:** A, B1–B5, P1–P6 and D1–D3, with these clarifications. Where
they differ from the recommendations below, these win.

| Item | Decision |
| --- | --- |
| **Phase 1** | Authorised. Reach the first shared framework checkpoint (F1) promptly, so Codex can start core integration in parallel. No production merge or deployment. |
| **B2** | Keep strict parity verification against Git history wherever it is available. Clean and shallow checkouts must also be able to validate against a reviewed, checked-in hash manifest, without needing historical objects they don't have. |
| **P6** | Introduce basic GitHub Actions CI **before the first public tool release**. Don't delay Phase 1 for elaborate CI. |
| **D3** | Use **"Food & shopping"** for the household checklist group label (a core data change, owned by Codex). |
| **SEO** | Keep the SEO amendments approved earlier, **including supporting guides alongside the first four tools.** The guide layout and its first guides therefore come before the first public release (P3), not in Phase 4. `/guides/` joins the parity gate's allowed prefixes (W04 §6: "and `/guides/` when approved"). |
| **Printables** | **Direction B**, with the four refinements from the independent visual review: (1) simplify the repeated week heading on the chore chart; (2) keep the symbol legend on continuation pages; (3) simplify the explanatory wording while keeping accurate privacy disclosures, including when income percentages are explicitly included; (4) use spare space on longer checklist pages for useful extra writing space. **Cleaning schedule:** offer the two formats independently, with the monthly overview selected by default. |
| **W03 evidence** | `CONFIRMED`, with the removed 163-byte element recorded (`w03/eleventy-parity` `107a6ed`). |

The recommendations in §2–§4 below record what was proposed. They remain
the reference for everything §0 does not change.

## 1. Recorded since the W05 checkpoint

| Item | Outcome |
| --- | --- |
| W03 Preview verification | **Closed, founder accepted 21 Dec.** The only difference is Vercel's Preview-only feedback script, 163 bytes, on six HTML pages. Record: `docs/w03-preview-verification.md` on `w03/eleventy-parity` at `b63217a` (local). |
| Premium printables (W04-P03) | **Approved: Direction B.** The refinements recorded here earlier were wrong; the correct ones are in §0. |
| Codex's integration recommendation | **Received:** `docs/w06-integration-contract.md` (`efca7f6`). Reconciliation is in §2 B below. |
| W06-P05 Batch 2 decisions | Four of five are recorded by Codex (`87133da`): 52-week grocery convention and wording, Nappies and Pet food added (207 suggestions), descriptive mental-load counts, and the 15-item Essentials starter. Category placement stays open (§3 D2). |

Phase 1 gates (readiness report §3): gates 1 and 2 are cleared. **Gates 3
and 4 remain:** decisions A and B below.

## 2. Decisions that gate the start of Phase 1

**A. Approve the start of Phase 1.** This covers the foundation only (plan
§16). The 36 existing files stay byte-identical, under the W04 §6 relaxation
that new files may appear only under `/js/`, `/css/` and `/tools/`.

**B. Approve the reconciled contract.** Codex's contract agrees with mine on
ownership by path, one copy of each core, Claude as integrator, paired waves
(rent with checklist, bills with cleaning, settlement with chore chart), the
print-snapshot hand-off and the CSV rules. I also adopt its Git-free checkout
rule: a plain source snapshot must install, build and test. Five points
differ:

| # | Point | Mine | Codex | Recommendation |
| --- | --- | --- | --- | --- |
| B1 | Financial core folder | `src/js/core/financial/` | `src/js/core/money/`, tests in `tests/core/money/` | **Adopt `money`.** The owner names its module; this costs nothing. |
| B2 | Parity gate source | Reads `4f24a43` from Git | A checked-in, reviewed list of the 36 files with their hashes, so a checkout without Git history can still test | **Add the list as a second gate,** generated once from `4f24a43` and reviewed. Keep the current Git-based test wherever history exists. Retiring it later is a separate founder decision. |
| B3 | Batch 2 page weight (C-3) | Split entry points now | Measure first; narrower entries only if needed | **Adopt Codex's approach.** Measure at Phase 1 step 6 against the §13 budget, and split before the first Batch 2 money tool (wave 3) if over budget. |
| B4 | Bill-tracker paid marks (C-4) | Pure helpers in the core | Paid status lives in the tool adapter | **Adopt Codex's approach.** Claude writes the reconcile and next-unpaid helpers as pure functions in the tracker folder, with the B05/B06 fixtures (wave 6). |
| B5 | Error codes (C-2) | The core exports each operation's codes | Map codes to messages, falling back to the core's own message text | **Adopt, with a Claude-side test.** The test collects every code from the cores' `fail(...)` calls, so each one has tool copy. No core change. |

**C. Plan decisions P1–P6** (plan §17; recommendations unchanged).

| # | Decision | Recommendation |
| --- | --- | --- |
| P1 | CSV files start with a UTF-8 byte-order mark (so Excel reads `£` and accents) | Yes |
| P2 | Draft tool pages are built only on protected Previews, never in production | Yes |
| P3 | Release by merging to `main`, never by promoting a Preview | Yes |
| P4 | Comparison pages that name competitors | Not now |
| P5 | First public release after wave 2 (four tools) | Yes |
| P6 | GitHub Actions CI | Later, optional |

## 3. Decisions needed before the tools they affect (not Phase 1)

| # | Decision | Recommendation | Needed by |
| --- | --- | --- | --- |
| D3 | W04 Q3: rename the household checklist group "Food/shopping" to match the site's categories | **No rename to match categories.** Checklist groups are areas of the home, not site categories. Codex may tidy the label to "Food & shopping". | Wave 1 (checklist) |
| D1 | Daily cleaning routines on days the person left unticked (W04-P03 §7.4) | **Adopt Codex's wording fix, with no core change** (`docs/w06-recurrence-review.md`): "Daily routines happen every day, including Sundays…". A household-wide day off would be a new core rule needing its own approval. | Wave 2 (cleaning) |
| D2 | Mental Load category | **Household organisation**, alongside First Apartment, as Codex proposes; cross-link to chores. The plan's default was Chores & cleaning. | Wave 6 |
| — | W04 Q1 (Screenshots before or after Pricing) and Q2 (footer tagline) | Board defaults | Phase 3 |
| — | App-bridge copy | Product confirmation before each tool's release | Each release |
| — | Apple price verification | Founder check, scheduled 22 Dec; it blocks the pricing gate only | Release |

## 4. The six requested Codex core changes

| Id | Request | Codex's position (evidence) | Action |
| --- | --- | --- | --- |
| C-1 | Currency list (code and precision) | **Met.** `currencyPrecision` is a frozen map of 11 codes with their precision (`ef58052`) | None |
| C-2 | Exported error codes | Not provided; fallback to the core's message text instead | B5 |
| C-3 | Split Batch 2 entry points | Deferred until measured. The index currently imports all catalogues | B3 |
| C-4 | Bill-tracker helpers in the core | Adapter-owned | B4 |
| C-5 | Move cores into `src/js/core/`, tests into `tests/core/`, and drop the archive-based test loader | **Agreed,** with `money` as the financial folder (B1). Done after framework SHA F1 in a separately approved change | Covered by A and B |
| C-6 | Household models; answers to Q3 and §7.4 | Models stay in Codex's adapters (Codex-internal). §7.4 answered (D1). Q3 not yet answered | D1, D3 |

Approving A, B (B1–B5) and P1–P6 clears every Phase 1 gate. D1–D3 can wait
for their waves.
