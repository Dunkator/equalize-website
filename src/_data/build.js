/* Build mode, from the environment only (no secrets). Available to templates as `build`.

   - preview: a protected Vercel Preview (VERCEL_ENV=preview, set by Vercel), or a
     local build with EQUALIZE_PREVIEW=1. `preview` pages are built only here
     (noindex). EQUALIZE_PREVIEW is ignored on Vercel, so a misconfigured
     variable can never put preview pages into production.
   - dev: local only, with EQUALIZE_DEV=1. Builds src/dev/ (gallery and
     fixtures). Never true on Vercel.
   - production: everything else, including local builds by default.
   Releases reach production by merging to `main` (decision P3), which builds
   in production mode; Previews are never promoted. */
'use strict';

function buildMode(env = process.env) {
  const onVercel = Boolean(env.VERCEL);
  const preview = onVercel ? env.VERCEL_ENV === 'preview' : env.EQUALIZE_PREVIEW === '1';
  const dev = !onVercel && env.EQUALIZE_DEV === '1';
  return { production: !preview, preview, dev, onVercel };
}

// `buildMode` is exported for tests (evaluating other environments).
module.exports = Object.freeze(Object.assign(buildMode(), { buildMode }));
