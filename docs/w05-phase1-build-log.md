# W05 — Phase 1 build log (steps 3–10)

Running record of the Phase 1 framework steps after F1, one entry per local
checkpoint commit on `w05/framework`. It continues
[`w05-f1-framework-checkpoint.md`](w05-f1-framework-checkpoint.md) (steps 1–2)
and follows [`w05-session-handover.md`](w05-session-handover.md). The plan is
[`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md), as amended by
[`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0.

Nothing here is pushed, merged or deployed. The 36 W02 files stay
byte-identical throughout.

## Step 3 — tokens and content CSS

| File | Content |
| --- | --- |
| `src/css/tokens.css` | Custom properties on `:root` only: the existing brand tokens (mirroring `styles.css`, checked by test), the W04 ★ tokens (text-body, border-strong, status colours, spacing, containers), disabled-control colours, the four category accents, the approved 8-hue household palette (W04-P03 §2.2, Direction B) and print ink. |
| `src/css/content.css` | The W04 §5 component set for new pages: reset, buttons, header, breadcrumb, page header, notices, workspace and form controls, radio cards, repeatable rows, more options, action bar, error summary, callouts, result panel, tiles, data table (stacks below 640 px), transfer and agenda lists, export bar with print options, app bridge, app section, education, FAQs, key points, cards, chips, hub, inline tool card, guide layout, confirm dialog, footer. |
| `tests/framework/css.test.cjs`, `tests/helpers/css.cjs` | Token contrast (every text pairing ≥ 4.5:1, palette strong hues ≥ 5.6:1 on white), brand tokens mirror `styles.css`, category accents match `categories.js`, class collisions with `styles.css`, zero-specificity link resets, no raw colours outside tokens, no sticky bars, button targets and state contrast. |

Decisions taken inside the approved design:

- **Disabled buttons** use `--disabled-text #4B5563` on `#F3F4F6` (6.9:1) with a
  dashed border. The board's `#6B7280` gives only 4.39:1, below the W04 §2.2
  requirement that disabled states also reach 4.5:1.
- **Class names:** the shared set is `.btn`, `.btn-primary`, `.btn-outline`,
  `.btn-white`, `.container`, `.eyebrow` and `.store-badge(s)`. The board's
  `.step` and `.faq` collide with homepage classes, so new pages use `.wstep`
  and `.faqs`. The collision test also caught `.is-open` (homepage menu).
- **Size:** `tokens.css` + `content.css` = 8.6 KB gzip (budget 18 KB).

Evidence: `npm test` 102/102.
