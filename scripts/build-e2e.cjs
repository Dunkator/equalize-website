#!/usr/bin/env node
/* Builds both sites the Playwright suites need, each from empty output:
     _site/      production mode (what Vercel production serves);
     _site-dev/  dev + Preview mode (gallery, fixtures, preview pages).
   playwright.config.cjs serves them on two local ports with the vercel.json
   headers. Local and CI use only; excluded from deployments (.vercelignore). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const CLI = path.join(root, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs');
const CLEAR = ['VERCEL', 'VERCEL_ENV', 'EQUALIZE_PREVIEW', 'EQUALIZE_DEV', 'EQUALIZE_REHEARSE', 'EQUALIZE_NO_MINIFY'];

function build(output, env) {
  fs.rmSync(path.join(root, output), { recursive: true, force: true });
  const childEnv = { ...process.env };
  for (const k of CLEAR) delete childEnv[k];
  execFileSync(process.execPath, [CLI, '--quiet', `--output=${output}`], { cwd: root, env: { ...childEnv, ...env }, stdio: 'inherit' });
}

build('_site', {});
build('_site-dev', { EQUALIZE_DEV: '1', EQUALIZE_PREVIEW: '1' });
