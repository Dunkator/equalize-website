/* Build mode, from the environment only (no secrets). Available to templates as `build`.

   - preview: a protected Vercel Preview (VERCEL_ENV=preview, set by Vercel), or a
     local build with EQUALIZE_PREVIEW=1. `preview` pages are built only here
     (noindex). EQUALIZE_PREVIEW is ignored on Vercel, so a misconfigured
     variable can never put preview pages into production.
   - dev: local only, with EQUALIZE_DEV=1. Builds src/dev/ (gallery and
     fixtures). Never true on Vercel.
   - rehearse: local only, with EQUALIZE_REHEARSE=1 (W05 Wave 1). Builds every
     `preview` page as if it were `released`, so hubs, related links, guide
     cards, the footer, the sitemap and the release-level checks can be seen and
     tested before a release commit. Never true on Vercel, so a Preview or a
     production deployment can never be a rehearsal.
   - minify: served ES modules are minified after every build (decision D-2,
     lib/build/minify.cjs). EQUALIZE_NO_MINIFY=1 turns it off for local
     debugging only. It is ignored on Vercel, and the budgets assume minified files.
   - production: everything else, including local builds by default.
   Releases reach production by merging to `main` (decision P3), which builds
   in production mode; Previews are never promoted. */
'use strict';

function buildMode(env = process.env) {
  const onVercel = Boolean(env.VERCEL);
  const preview = onVercel ? env.VERCEL_ENV === 'preview' : env.EQUALIZE_PREVIEW === '1';
  const dev = !onVercel && env.EQUALIZE_DEV === '1';
  const rehearse = !onVercel && env.EQUALIZE_REHEARSE === '1';
  const minify = onVercel || env.EQUALIZE_NO_MINIFY !== '1';
  return { production: !preview, preview, dev, rehearse, minify, onVercel };
}

// `buildMode` is exported for tests (evaluating other environments).
module.exports = Object.freeze(Object.assign(buildMode(), { buildMode }));
