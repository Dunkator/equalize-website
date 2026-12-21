/* Release gating (plan §2.2). Pure functions, used by the build's preprocessor
   (eleventy.config.cjs) and by tests.

   | status   | production | protected Preview | local dev (EQUALIZE_DEV=1) | robots  |
   | draft    | not built  | not built         | not built                  | —       |
   | preview  | not built  | built             | built                      | noindex |
   | released | built      | built             | built                      | (index) |

   Unbuilt pages are skipped before collections are formed, so they never
   appear in hubs, related links, the sitemap or any output. The validator
   still sees them (they are registered first). */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const STATUSES = Object.freeze(['draft', 'preview', 'released']);

const statusOf = data => (data && data.release && data.release.status) || 'draft';

function isBuilt(status, build) {
  if (status === 'released') return true;
  if (status === 'preview') return Boolean(build && (build.preview || build.dev));
  return false; // draft, or anything unrecognised: fail closed
}

/** Release rehearsal (build.rehearse, local only, never on Vercel): a preview
    page is built as released everywhere (indexable markup, hubs, related links,
    sitemap, release-level checks), to see a release before its release commit. */
function effectiveStatus(status, build) {
  return status === 'preview' && build && build.rehearse && !build.onVercel ? 'released' : status;
}

/** Tool folders (src/tools/<slug>/) whose page is built in this mode. Only
    these have their runtime files copied, so an unreleased tool's code never
    reaches a production build (Wave 1: before this, every tool folder's JS
    was copied whatever its status). Front matter is read with gray-matter,
    the parser Eleventy itself uses. Folders starting "_" are never tools. */
function builtToolFolders(toolsDir, build) {
  const matter = require('gray-matter');
  return fs.readdirSync(toolsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'))
    .filter(entry => {
      const page = path.join(toolsDir, entry.name, 'index.njk');
      if (!fs.existsSync(page)) return false;
      const data = matter(fs.readFileSync(page, 'utf8')).data;
      return isBuilt(effectiveStatus(statusOf(data), build), build);
    })
    .map(entry => entry.name);
}

module.exports = { STATUSES, statusOf, isBuilt, effectiveStatus, builtToolFolders };
