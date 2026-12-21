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

const STATUSES = Object.freeze(['draft', 'preview', 'released']);

const statusOf = data => (data && data.release && data.release.status) || 'draft';

function isBuilt(status, build) {
  if (status === 'released') return true;
  if (status === 'preview') return Boolean(build && (build.preview || build.dev));
  return false; // draft, or anything unrecognised: fail closed
}

module.exports = { STATUSES, statusOf, isBuilt };
