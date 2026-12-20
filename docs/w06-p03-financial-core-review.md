# W06-P03 financial tool core review checkpoint

Status is local review only. The financial branch shares the W06-P01 reference
and W06-P02 base. It is independent of the active website and household branches.

| Git item | Value |
| --- | --- |
| Worktree | `D:\Flutter Apps\equalize-financial-core` |
| Branch | `w06/financial-core` |
| Parent | `9246cb441783abccec3d456e1ef61b6b6dc31ac0` |
| Parent subject | W02: establish production baseline (SEO host, pricing accuracy, a11y, headers) |
| Approved input | `9f0b93ad15f344a99a3de486d536b67266e804e5:docs/w06-p01-batch1-approved.md` |

Use `git log -1 --format=fuller` for the local review commit and
`git diff --name-status 9246cb441783abccec3d456e1ef61b6b6dc31ac0 HEAD` for the manifest.

## Changes

The [financial core guide](../prototypes/financial-core/README.md) documents
the public API, examples, field paths, exact units and future integration requirements.
All files are additions. The implementation and tests live under `prototypes/financial-core/`.

| Files | Purpose |
| --- | --- |
| `src/index.mjs` | Public exports for all three tools |
| `src/money.mjs`, `src/allocation.mjs` | Explicit precision, parsing, formatting and shared BigInt allocation |
| `src/validation.mjs`, `src/household.mjs` | Result envelope, stable identities, references, income ratios and line inputs |
| `src/rent.mjs` | Equal, income and room splits including common and private pools |
| `src/bills.mjs` | Equal and income comparisons with signed differences |
| `src/settlement.mjs` | Per-expense allocation, net balances and ordered transfers |
| `test/money.test.mjs`, `test/invariants.test.mjs` | Shared fixtures, mathematical properties, validation and isolation |
| `test/rent-bills.test.mjs`, `test/settlement.test.mjs` | Independently authored R1–R7, I1–I7 and S1–S8 examples and edge cases |
| `README.md`, `docs/w06-p03-financial-core-review.md` (repository docs) | Integration guide and this checkpoint |

No production file, framework configuration, dependency or lockfile changed.
No push, merge, deployment or website integration was performed.

## Verification

Node v24.14.0, from the financial worktree root.

| Command | Result |
| --- | --- |
| `node --test prototypes/financial-core/test/*.test.mjs` | 46 passed |
| `node --test --experimental-test-coverage prototypes/financial-core/test/*.test.mjs` | 100% line and function coverage, 98.28% branch coverage |
| `node --test tests/*.test.cjs` | 50 existing W02 regressions passed |

The quick-start example was run with assertions for rent, bills, transfers and
money formatting. Repeatable sweeps include 1,935 weighted allocation cases and
their rescaled permutations, 1,919 common-pool cases, 100 bills in both modes for
each roster size from 2 through 20, and generated subset ledgers with transfer replay.

Independent read-only cross-reviews found no blocking issues. Additional one-off
checks included 28,560 nonzero five-person balance vectors and 21,609 two-expense
KWD ledgers. These probes are separate from the committed test count.

## Decisions and remaining work

- Earlier creation wins ties. Room-level remainders use room creation order.
  Combined income derives the last-created member's amount.
- The caller preselects all participants and passes explicit IDs. Missing,
  empty, duplicate and orphaned references block calculation.
- Income ratio fields contain raw income amounts. Exclude these fields from
  default exports and keep personal data in memory.
- No blocking calculation issues are known. Approve framework integration
  separately. Select the module path and keep prototype and test files out of
  deployment. The reference branch predates Eleventy.
- Result invalidation, printing, clipboard, CSV safety, accessibility and runtime
  privacy checks require the future UI. New analytics remain disabled. No release
  or production build verification is claimed.
