# Mac development handover

24 December 2026. For the founder, and for any fresh Claude or Codex session.
It assumes no access to the Windows PC or to earlier conversations. Where an
older document in `docs/` disagrees with this one, this one is right.

Next work: [`marketing-readiness-backlog.md`](marketing-readiness-backlog.md).

## 1. Where to resume

| | |
| --- | --- |
| Repository | https://github.com/Dunkator/equalize-website (**public**) |
| Branch | **`w05/framework`**. The only branch to work from |
| Last code commit | `eefc505` (`eefc5057b3ad56f3b7ab2e66c70d8fbcb0682a5b`) |
| Branch tip | `eefc505` plus documentation commits, including this file |
| Production | `main` at `2d1c504`, live at https://equalizeapp.com, unchanged by the migration |

`w05/framework` contains all twelve tools, twelve guides, both hubs, the
corrected homepage, Codex's household refinement (`feac2c2`, merged at
`d5433f8`) and the approved promotion copy (`ffae34b`).

## 2. Set up the Mac

Sign in to macOS as JackdawStudio. The commands use `~/Developer`; change it
if you keep projects elsewhere. Needs macOS 14 or later.

**Step 1. Check the machine and install Homebrew.**

```sh
sw_vers -productVersion    # 14 or later
uname -m                   # arm64
xcode-select -p || xcode-select --install
command -v brew || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

If `xcode-select` opens an installer, let it finish first. If Homebrew was
just installed, run the "Next steps" lines it prints.

**Step 2. Install the tools.** Node must be version 24.

```sh
brew install git gh node@24
brew install --cask visual-studio-code claude-code codex
echo 'export PATH="/opt/homebrew/opt/node@24/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
node -v                    # v24.x
code --install-extension anthropic.claude-code
code --install-extension openai.chatgpt
```

If VS Code is already installed, leave it out of the second line.

**Step 3. Sign in to GitHub and set your commit identity.** The repository is
public, so use the GitHub no-reply address, not a personal one.

```sh
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
git config --global user.name "Dunkator"
git config --global user.email "38442637+Dunkator@users.noreply.github.com"
```

**Step 4. Clone and install.**

```sh
mkdir -p ~/Developer && cd ~/Developer
git clone --branch w05/framework https://github.com/Dunkator/equalize-website.git
cd equalize-website
npm ci
npx playwright install chromium firefox webkit
```

**Step 5. Confirm you have the right revision.**

```sh
git fetch origin
git status                                    # clean, on w05/framework
git rev-parse HEAD origin/w05/framework       # two identical lines
git merge-base --is-ancestor eefc505 HEAD && echo "correct base"
```

**Step 6. First verification.**

```sh
npm test                                      # 337 pass, 0 fail
npm run test:e2e -- --project=chromium --workers=3
```

**Step 7. Open and run it.**

```sh
code .
npm run preview                               # http://127.0.0.1:4173
```

`npm run preview` shows the site as production would build it, so **the tools
and guides are missing on purpose**. To see them:

```sh
EQUALIZE_DEV=1 EQUALIZE_PREVIEW=1 npx eleventy --quiet --output=_site-dev
EQUALIZE_SITE_ROOT=_site-dev EQUALIZE_E2E_PLAIN_HTTP=1 node scripts/local-preview.cjs 4310
```

Then open http://127.0.0.1:4310/tools/. `EQUALIZE_E2E_PLAIN_HTTP=1` lets
Safari open the local site; without it Safari forces HTTPS and fails.

## 3. Working within 16 GB

- Run one browser engine at a time with `--workers=3`:

  ```sh
  npm run test:e2e -- --project=firefox --workers=3
  npm run test:e2e -- --project=webkit --workers=3
  npm run test:e2e -- --project=lab --no-deps
  ```

- Close other browsers before the `lab` run; it measures timing.
- Every push runs all engines on GitHub. For small changes, run `npm test` and
  the affected spec locally, and let GitHub do the rest.
- Do not run browser suites from Claude and Codex at the same time. If both are
  active, take the shared lock first and release it afterwards:

  ```sh
  mkdir -p .local/locks && mkdir .local/locks/heavy-run
  rmdir .local/locks/heavy-run
  ```

## 4. What does not come through GitHub

**Transfer by hand: one small file.** `C:\Users\Duncan\.codex\AGENTS.md`
holds the founder's working instructions for both assistants. It is personal,
so it is not in this public repository. Copy it to `~/.codex/AGENTS.md`, then:

```sh
mkdir -p ~/.claude && echo '@~/.codex/AGENTS.md' > ~/.claude/CLAUDE.md
```

**Sign in again:** GitHub, Claude Code, Codex, Vercel. No tokens or passwords
need copying, and the website needs no environment variables to build or test.

**Left behind on purpose:**

| Item | Why it is safe |
| --- | --- |
| Review PDFs and screenshots in `.local/` | The financial and guides PDFs can be rebuilt (§8). The two household PDFs cover designs already approved |
| Claude's saved notes on the PC | Everything still useful is in this file |
| Local branches and worktrees not on GitHub | Every commit on them is in `w05/framework`; checked with `git rev-list` |
| `prototypes/w04-print-v2/w04.zip`, `debug.log` | Old generated PDFs and a browser log |
| `node_modules`, `_site`, `_site-dev`, browsers | Reinstalled or rebuilt |

## 5. Git references

All on GitHub.

| Reference | Commit | Use |
| --- | --- | --- |
| `w05/framework` | tip | Development |
| `main` | `2d1c504` | Production. Do not touch without approval |
| `w06/parallel-coordination` | `64cfd44` | Codex's notes to Claude; documents only |
| `w06/financial-core` | `ef58052` | Original financial calculations; superseded |
| `w06/household-core` | `9f0b93a` | Original household logic; superseded |
| `w06/batch2-foundations` | `efca7f6` | Original second-batch foundations; superseded |
| `w02/production-baseline` | `4f24a43` | Corrected homepage; already in `w05/framework` |
| `w03/eleventy-parity` | `b3e2f2b` | Build system change; already in `w05/framework` |

The three "superseded" branches are prototypes whose code was rewritten into
`src/js/core/`. Keep them for history. Do not merge them.

| Tag | Commit |
| --- | --- |
| `w05-f1` | `aae9b1b` |
| `w05-f2` | `371f7a4` |
| `w05-wave1-base` | `cc44963` |
| `w05-wave1-integrated` | `dbbba69` |
| `w05-wave2-base` | `aaf2ab5` |
| `w05-parallel-base` | `f58534d` |
| `w05-parallel-base-2` | `5e650d6` |
| `w05-parallel-base-3` | `2b52556` |

## 6. Verification status

Recorded on 24 December 2026, when the PC was about to be switched off.

| Check | Revision | Result |
| --- | --- | --- |
| Fresh clone from GitHub, `npm ci`, `npm test` | `eefc505` | **Passed**, 337 of 337 (Windows) |
| GitHub CI, Linux: Node, Chromium and performance jobs | `eefc505` | **Passed** |
| GitHub CI, Linux: Firefox and WebKit jobs | `eefc505` | **Pending** when written |
| GitHub CI, **Apple Silicon Mac**: all jobs | `eefc505` | **Pending**; queued when written. No Mac run has completed yet |
| Browser suites on the fresh clone, three engines at once | `eefc505` | **Stopped early to allow shutdown.** Passed so far: Chromium 551, Firefox 239, WebKit 372, of 556 tests each. Five others failed; see below |
| Full browser suite, before the migration | `ffae34b` | Passed: 1,505 passed, 0 failed, 166 skipped (Windows) |
| Production | `2d1c504` | Unchanged: the live files compared match `main` |

The only code changes after `ffae34b` are the Mac workflow, one stricter
lockfile test and the review PDF scripts. No website page changed.

**The five failures.** One Chromium test (`privacy.spec.cjs`, "a full session
sends nothing") and four WebKit tests (bill tracker accessibility, shopping
list F15) failed while three engines ran together. All five passed when rerun
alone, and the privacy test also passed in GitHub's Linux run. The WebKit
failures were 30-second timeouts under load. The cause of the privacy failure
was not captured. If it fails again, investigate it before Release B, because
it protects the promise that entries stay in the browser.

**Check the pending results first on the Mac:**

```sh
gh run list --repo Dunkator/equalize-website --branch w05/framework --limit 5
gh run view <run-id> --log-failed
```

Runs: [Linux](https://github.com/Dunkator/equalize-website/actions/runs/51597799954)
and [Mac](https://github.com/Dunkator/equalize-website/actions/runs/51597800142).
If the Mac run never started, use `gh workflow run macos.yml --ref w05/framework`
only after the workflow file is on `main`; until then, rely on §2 step 6.

Not verified, and needing a person: VoiceOver and NVDA, real Safari and iPhone,
print dialogues in Safari and Firefox, physical printing, the protected Preview
check, and dashboard receipt of analytics events.

## 7. Rules for every session

1. **Founder approval is needed** to merge to `main`, deploy, promote a
   Preview, change Vercel or GitHub settings, switch on analytics or spend
   money. Merging to `main` publishes the website.
2. Pushing work to development branches was authorised for this migration. Ask
   if a later session is unsure whether that still applies.
3. Never force-push, rewrite history or delete branches.
4. The repository is public. No secrets, customer data, private commercial
   figures or personal details, including in commit messages.
5. Every push creates a protected Vercel Preview. The founder checks it from a
   signed-in browser. Never ask for bypass tokens.
6. No new analytics or tracking, no weaker security headers, no package install
   scripts (`.npmrc` blocks them).
7. Tools and guides stay at `preview` status until the founder approves their
   release. Production builds leave them out automatically.
8. Code ownership between Claude and Codex is in `scripts/ownership.json`.
   Codex owns the calculation cores and six household tools; Claude owns the
   rest and integrates. Agree before editing across the line.
9. Use a separate branch when both assistants work at once, and merge back into
   `w05/framework` with a merge commit.
10. The next change request number is **CR-19**.

## 8. Reference

**How the site is built.** Eleventy turns `src/` into static files in `_site/`,
which Vercel serves. Each tool is a folder in `src/tools/` with its page, guide,
script and print layout. Shared calculations are in `src/js/core/`. Page rules
are checked during the build by `lib/content/`. Prices come only from
`data/pricing.json`.

| Read | For |
| --- | --- |
| `w05-tool-playbook.md` | Building or changing a tool |
| `w05-parallel-development-contract.md` | Claude and Codex working together |
| `w07-release-readiness.md` | Decisions D-8 to D-10, E-4 and E-5 in detail |
| `campaign-links.md` | Campaign links and store parameters |
| `w02-production-baseline.md` | Release checks and rollback |

**Known issues**

- Older documents contain Windows paths and PowerShell examples. They are
  history; use the commands here.
- `prototypes/w04-print*` scripts expect Chrome on Windows. They are finished
  design studies. The website, its tests and its tools do not use them.
- `npm run check:pricing` warns that the App Store price date has passed. That
  is correct until backlog item P0-2 is done.
- The PDF of the bill tracker's mixed portrait and landscape print can show a
  sliver of the next page in review images. The PDF itself is correct.

**Rebuild the review PDFs** for decisions D-8 to D-10. In one Terminal tab:

```sh
EQUALIZE_DEV=1 EQUALIZE_PREVIEW=1 EQUALIZE_REHEARSE=1 npx eleventy --quiet --output=.local/review-packs/site
EQUALIZE_SITE_ROOT=.local/review-packs/site node scripts/local-preview.cjs 4310
```

In a second tab:

```sh
node scripts/review-packs/guides.cjs
node scripts/review-packs/money.cjs
open .local/output/pdf
```

The second script takes several minutes because it regenerates every example.

## 9. Outstanding decisions and next assignments

Founder decisions, with recommendations, are in the backlog: §2 for the items
that block 4 January, §3 for the tools release.

| Order | Assignment | Who | Done when |
| --- | --- | --- | --- |
| 1 | Set up the Mac (§2) and check the pending CI results (§6) | Founder, then Claude | `npm test` passes on the Mac; both runs green or failures explained |
| 2 | Prepare **Release A**: record the Apple price once confirmed, correct "who's buying what", keep tools hidden | Claude | Tests pass, `npm run check:pricing` reports PASS, Preview ready |
| 3 | Check the Release A Preview and approve the merge | Founder | Live prices match both stores |
| 4 | Apply D-8 to D-10, E-4 and E-5; add homepage and guide links | Claude | Release B Preview ready |
| 5 | Review Release B's household pages; CR-8 and CR-9 if time allows | Codex | Findings recorded |
| 6 | Propose the four measurement events for approval | Claude | One-page proposal with privacy wording |

To generate the Preview check script for step 3:

```sh
mkdir -p .local
node scripts/make-preview-check.cjs 4f24a43 > .local/preview-check.js
```

It compares the Preview with the approved homepage at `4f24a43`, so pages
changed on purpose in Release A will be reported as different. Review those by
eye. Instructions for running it are in `w02-production-baseline.md` §8.

**First message for a new session:**

> Read `docs/mac-development-handover.md` and
> `docs/marketing-readiness-backlog.md`. Confirm you are on `w05/framework`
> and up to date with GitHub. Then start assignment 2, Release A. Do not merge
> to `main` or deploy.
