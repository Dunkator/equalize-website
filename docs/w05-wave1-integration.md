# W05 Wave 1 — local combined integration (Claude, integrator)

21 December 2026. **Local only.** Nothing pushed, merged to `main` or
deployed. Authorised by the founder (D-3). The founder approved the rent
split calculator, its guide, the printables and both hubs at the same time
(D-1), after an independent browser review. That review included interactive
testing of all three methods, exact rounding, zero-income participants and
shared bedrooms.

## 1. What was done

| Step | Result |
| --- | --- |
| Ownership, rent (`w05-wave1-base..w05/wave1-rent-split`) | OK: all 45 changed files Claude's |
| Ownership, household (`w05-wave1-base..w06/wave1-household`) | OK: all 11 changed files Codex's |
| Common ancestor of both tips | `cc44963` = `w05-wave1-base` |
| `w05/framework` fast-forwarded to `w05/wave1-rent-split` | `1fb62c9` |
| `w06/wave1-household` (`637ad9e`) merged with a merge commit | **`1425056`**, no conflicts. Codex's commits are not rebased, squashed or amended. |
| Integration fix | `532a67d`: the review-evidence script's port is configurable (`EQUALIZE_EVIDENCE_PORT`), and an occupied port now fails clearly. A leftover review server on 4191 had made it fail. |

Tag **`w05-wave1-integrated`** marks this record's commit.

## 2. Verification on the merged trunk

| Check | Result |
| --- | --- |
| `npm test` | 317 tests: 316 pass, 0 fail, 1 todo (CR-5). Same as the trial. |
| `npm run test:e2e -- --workers=4` | **330 passed, 0 failed**, 27 engine skips (Chromium, Firefox, WebKit). Same as the trial. |
| `node scripts/review-evidence.cjs rent-split-calculator` | 40 files, 16 PDFs. Page counts as at the checkpoint. |
| Release rehearsal (`EQUALIZE_REHEARSE=1`, no dev fixtures) | Both tools, both guides and both hubs: correct canonicals, sitemap entries and JSON-LD. Both hubs list both tools. Contextual links resolve both ways. The money pages carry the money app copy; both household pages carry Codex's household copy. No `/dev/` output. |
| Production build | No `/tools/` or `/guides/` pages and no sitemap entries for either tool (also asserted by `tests/framework/rehearsal.test.cjs`). |
| Household print matrix | Rechecked against Codex's branch at the readiness checkpoint, after the framework changes, as the stronger test (`docs/w05-wave2-readiness.md`). |

## 3. Next

The pre-Wave-2 framework work continues on the trunk. The parallel-readiness
checkpoint is recorded in `docs/w05-wave2-readiness.md`. Codex merges the
trunk into its work from the readiness tag, not from this one.
