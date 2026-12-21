/* Regression references for the parity and legal tests (founder decision B2,
   21 Dec 2026).

   - Where Git history is available, tests verify strictly against the
     historical commits (4f24a43, 28dac9a), and check that the checked-in
     manifest agrees with that history.
   - In clean or shallow checkouts without those objects (a source snapshot, a
     CI clone with fetch-depth 1), tests verify against the reviewed manifest
     tests/fixtures/parity-manifest.json instead. No historical object is
     needed.

   EQUALIZE_PARITY_SOURCE=git requires history (fails if it is missing);
   EQUALIZE_PARITY_SOURCE=manifest forces the manifest path (used to test it). */
'use strict';
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const paths = require('./paths.cjs');

const manifest = require('../fixtures/parity-manifest.json');
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
const BINARY = /\.(png|ico|jpe?g|gif|webp)$/i;

function hasCommit(commit) {
  try {
    execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: paths.root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function source(commit) {
  const forced = process.env.EQUALIZE_PARITY_SOURCE;
  if (forced === 'manifest') return 'manifest';
  const available = hasCommit(commit);
  if (forced === 'git' && !available) {
    throw new Error(`EQUALIZE_PARITY_SOURCE=git but ${commit} is not in this checkout (shallow or no .git).`);
  }
  return available ? 'git' : 'manifest';
}

const git = (...args) => execFileSync('git', args, { cwd: paths.root, maxBuffer: 64 * 1024 * 1024 });
const show = (commit, file) => git('show', `${commit}:${file}`);

/* Served-file comparison rule (unchanged from W03): text files are compared
   after CRLF->LF normalisation of the build output (Windows checkouts use
   core.autocrlf; Vercel builds from LF); binary files must match exactly. */
function comparable(file, buffer) {
  return BINARY.test(file) ? buffer : Buffer.from(buffer.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
}

module.exports = { manifest, sha256, hasCommit, source, git, show, comparable, BINARY };
