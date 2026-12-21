# W05 — Readiness report (programme resumption, 20 December 2026)

Status: **review checkpoint.** Documentation only. Branch `w05/framework-plan`,
based on W04 `fb2455a`. Nothing under `src/` changed, the parity gate still
passes, and nothing has been pushed, merged or deployed. Production framework
implementation has **not** started.

Companion documents:

- [`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md): the
  detailed Phase 1 plan, covering both batches and growth to 20–30 tools
  (Task 2).
- [`w05-parallel-development-contract.md`](w05-parallel-development-contract.md):
  how Claude and Codex divide the work without conflicting edits (Task 3).

---

## 1. Git state (verified)

| Checkpoint | Expected | Found | Where |
| --- | --- | --- | --- |
| W02 | `4f24a43` | ✔ | `w02/production-baseline`, pushed (`origin` = `4f24a43`) |
| W03 | `b3e2f2b` | ✔ | `w03/eleventy-parity`, pushed (`origin` = `b3e2f2b`) |
| W04 | `fb2455a` | ✔ | `w04/design-proposal`, local only (three commits on W03) |

- `origin/main` and production are still `2d1c504`. W02 and W03 are **not**
  merged to `main`.
- W04 changes no build input: `src/`, `scripts/`, `vercel.json`,
  `package*.json` and `eleventy.config.cjs` are identical to W03.
- `npm test` on the W04 tip: **59/59 pass**, including the strict 36-file
  parity gate against `4f24a43`.
- Untracked `debug.log` in the repository root is not ours. Left alone.

Codex worktrees, inspected through `git log`/`git show` only (no files opened
or changed inside them):

| Worktree | Branch | Head | Contents |
| --- | --- | --- | --- |
| `../equalize-financial-core` | `w06/financial-core` | `ef58052` | financial core `financial-core/1` |
| `../equalize-household-core` | `w06/household-core` | `9f0b93a` | household core `household-core/1`, Batch 1 spec (W06-P01) |
| `.local/batch2-foundations` (inside this repository) | `w06/batch2-foundations` | `842ff53` | Batch 2 spec (W06-P04/P05), `batch2-foundations/1` |

> **Hazard:** the Batch 2 worktree sits inside this repository's git-ignored
> `.local/` folder. `git clean -x` or `git clean -X` run in this repository
> would delete Codex's working files. Neither agent should run them here.
> Moving it beside the other worktrees (`git worktree move`) is Codex's
> decision.

## 2. Task 1: W03 Preview verification

### 2.1 Finding: built, but verification is **not documented**

| Evidence | Result |
| --- | --- |
| GitHub deployment for `b3e2f2b` | `8708520487`, environment Preview, created by Vercel 20 Dec 17:32 UTC |
| Deployment status | `success`: "Deployment has completed" |
| Commit status (Vercel) | `success` |
| Preview URL (immutable, tied to `b3e2f2b`) | `https://equalize-website-oqvjz1sfz-duncan-scott-s-projects.vercel.app` |
| Protection | Anonymous request returns `302` to Vercel SSO, with `X-Robots-Tag: noindex`. Protection is on. Nothing further was requested. |
| Recorded result | **None.** No document on any branch records `ALL CHECKS PASSED` for W03. W04 recorded it as outstanding (founder decisions §0 and §8.3). |

A successful build proves only that `npm ci` and `npm run build` worked on
Vercel. It does not prove that the deployed files are byte-identical to W02,
or that headers, redirects and the app-link content type behave correctly.
**So the verification is still outstanding.**

### 2.2 The verification script (prepared, read-only)

- File: `.local/preview-check.js` (git-ignored, not committed).
- Generated with `node scripts/make-preview-check.cjs 4f24a43`, the W02
  reference, as W03 requires. Regenerated today: byte-identical to the copy
  already on disk.
- SHA-256 of the file:
  `c6db98c62a7385e02d63dfe4ff88f128be03d5ff4d5b44d0eca579ee40804891`.
- What it does: **same-origin `GET` requests only**, then prints a table of
  24 checks:
  - 1 row: all 36 served files byte-identical to `4f24a43`;
  - 6 rows: security headers on `/`, `/privacy.html`, `/join/…`,
    `/challenge/…`, `/v/…` and the Apple association file;
  - `/index.html?campaign=…` redirects to `/` and keeps the query;
  - the Apple association file is `application/json` with no redirect;
  - 9 rows: private files (scripts, data, docs, tests, `vercel.json`,
    `package.json`, `src/`, removed images) return 404;
  - 3 rows: noindex on `/join`, `/challenge` and `/v`; 2 rows: no analytics on
    `/join` and `/challenge`;
  - 1 row: `/_vercel/insights/script.js` is available (analytics exists on
    the deployment; this does not send anything).

It reads no cookies or storage, sends nothing elsewhere and changes nothing.
It needs your signed-in browser because the Preview is protected. No bypass
token, shareable link or protection change is used.

### 2.3 Founder steps (about five minutes)

1. In VS Code, open `.local/preview-check.js` and read it. Optional: confirm
   its SHA-256 matches the value above
   (`Get-FileHash .local\preview-check.js` in PowerShell).
2. In your normal browser, signed in to Vercel, open the immutable W03
   Preview:
   `https://equalize-website-oqvjz1sfz-duncan-scott-s-projects.vercel.app/`.
   Use this URL, not a branch alias. Check that the Equalize homepage loads,
   not a Vercel login page.
   - Optional: the Vercel deployment page
     (`https://vercel.com/duncan-scott-s-projects/equalize-website/AbNiQFvJr9SCh3WEn3HtGpiFqrhW`)
     shows commit `b3e2f2b`.
3. Press F12 and open **Console**. If Chrome warns about pasting, type
   `allow pasting` and press Enter.
4. Paste the whole script and press Enter. It takes about 10–30 seconds.
5. Expected final line: **`ALL CHECKS PASSED`**.
   - If anything fails, copy only the printed table into your reply.
   - If the only failing row is the `/_vercel/insights/script.js` one, report
     it anyway. It concerns analytics availability on Previews, not parity.
6. Never paste cookies, tokens or Vercel session details into chats or
   reports.

Device checks in W02 §8 step 6 (phone menu, FAQ, Android `/challenge/`
redirect) are **not needed for W03**: a byte-identical pass proves W03 serves
exactly what W02 serves. They stay required before the production release of
W02/W03.

When you report the result, it is recorded in this document. A pass satisfies
the W04 condition D15 ("Phase 1 … when W03 Preview verification passes").

## 3. Readiness against the Phase 1 gates

| Gate | State | Who |
| --- | --- | --- |
| W03 Preview verified on Vercel | ✔ **Closed 21 Dec**: Preview-only Vercel feedback script; `docs/w03-preview-verification.md` on `w03/eleventy-parity` `b63217a` | — |
| Premium printables (W04-P03) visually approved | ✔ **Approved 21 Dec**: Direction B and refinements | — |
| Codex integration recommendation reconciled with the contract | **Received** (`efca7f6`); reconciliation awaits founder: [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §2 B | Founder |
| Explicit approval to start Phase 1 | **Outstanding:** W04 scope override deferred it | Founder |
| Approved design system, IA and components | ✔ W04 founder decisions | — |
| Batch 1 specs | ✔ W06-P01 approved | — |
| Batch 2 specs | ✔ conditionally approved (W06-P04); five W06-P05 decisions open | Founder |
| Cores built and tested | ✔ financial, household, Batch 2 foundations | — |
| Playwright + axe-core allowed | ✔ A11 (not installed yet) | — |
| Local suite green | ✔ 59/59 | — |

**Phase 1 can begin as soon as gates 1, 3 and 4 clear.** Printable approval
(gate 2) is needed before the print layer is finished in Phase 1 step 7 and
before any tool's printout. It does not block the rest of the foundation (see
the plan, §10.6).

## 4. Founder actions

**Now:**

1. **Run the W03 Preview check** (§2.3) and send me the final line, or the
   table if anything fails.
2. **Printables (W04-P03):**
   - Direction A or B (recommended B);
   - cleaning schedule as two landscape printouts;
   - settlement ledger threshold (10) and the "summary only" option;
   - the two extra hues (rose, slate);
   - the bills privacy wording.

**Before Phase 1 starts:**

3. **Approve the parallel development contract** once Codex's recommendation
   is in. Differences are listed for you in the contract, §9.
4. **Approve the start of Phase 1** (foundation only; no change to existing
   pages).
5. **Decisions new in this plan** (recommendations in the plan, §17):
   - P1: CSV files with a UTF-8 byte-order mark (for Excel);
   - P2: draft tool pages visible on protected Previews only;
   - P3: release by merge to `main`, never by promoting a Preview;
   - P4: competitor-comparison pages policy;
   - P5: first public release after wave 2 (four tools);
   - P6: optional GitHub Actions CI, later.

**Before the tools they affect (no hurry for Phase 1):**

6. Open W04 questions Q1 (Screenshots before or after Pricing), Q2 (footer
   tagline) and Q3 (core checklist label "Food & shopping"). Q1 and Q2 matter
   only at Phase 3.
7. The five W06-P05 Batch 2 decisions (grocery monthly convention, shopping
   catalogue, mental-load presentation, "Essentials", routes and categories,
   including whether mental load sits in Chores & cleaning or Household
   organisation).
8. Product confirmation of app-bridge copy before each tool's release.
9. Unrelated to Phase 1, still pending from W02: Apple price verification
   (scheduled for 22 December). It blocks the pricing gate PASS, not the
   framework.

## 5. Proposed implementation sequence

| Step | Content | Changes existing pages? | Gate |
| --- | --- | --- | --- |
| G | Gates in §3 | No | Founder |
| **P1** | Foundation (plan §16), with Codex's core relocation in parallel (contract §5) | No | P1 exit criteria; founder review of the gallery (locally) |
| **P2 / wave 1** | `/tools/` hub (on Preview, unlinked) + rent split (Claude) + household chores checklist (Codex) | No | Preview: fixtures, accessibility, print, CSP-clean console |
| Wave 2 | Split bills by income (Claude) + cleaning schedule (Codex) | No | Same |
| **P3** | Integration: header and footer, homepage band and reorder, release of four tools to the sitemap, targeted parity re-baseline | **Yes** | Founder release approval; W02 §5/§8 Preview checks; pricing gate |
| Wave 3 | Household bills calculator (Claude) + first apartment checklist (Codex) | No | Same as P2, plus founder release approval |
| Wave 4 | Shared expense splitter (Claude) + chore chart (Codex) | No | Same |
| Wave 5 | Grocery budget (Claude) + printable shopping list (Codex) | No | Same |
| Wave 6 | Monthly bill tracker (Claude) + mental load checklist (Codex) | No | Same; hub search becomes due at 12 tools |
| P4 | Guides (layout and first guides, paired with released tools) | No | Editorial approval |
| Later | Comparison and product landing pages; category pages only when a category has six or more released tools; Batch 3 | Varies | Separate approvals |

Each wave pairs one Claude financial tool with one Codex household tool. That
keeps both tracks busy without shared files, and it respects both approved
internal orders:

- Batch 1: rent + checklist, then bills + cleaning, then settlement + chore
  chart.
- Batch 2: household bills + first apartment, then grocery + shopping, then
  tracker + mental load.

## 6. What was not done

- No production framework code, no dependency installs, no change under
  `src/`, `tests/`, `scripts/` or `vercel.json`.
- No push, merge, deploy, Vercel or GitHub setting change.
- No request that bypasses Deployment Protection; no secrets were sought or
  used.
- No edits in Codex's worktrees. Their branches were read through `git show`.
