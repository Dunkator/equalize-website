#!/usr/bin/env node
/* Ownership check (docs/w05-parallel-development-contract.md §3):

     node scripts/check-ownership.cjs <base> <head> --owner <claude|codex> [--tool <slug>]

   Lists every file changed between <base> and <head> (git diff --name-only,
   renames as delete plus add) that is outside the owner's paths in scripts/ownership.json,
   and exits 1 if there is any. Read-only: it never checks out or modifies
   anything. Run it before every checkpoint; the integrator runs it before
   every merge.

   --tool <slug> (parallel tool teams, docs/w05-tool-playbook.md §1): also
   requires every changed file to be inside that team's own paths:
   src/tools/<slug>/**, tests/e2e/tools/<slug>.* and docs/*<slug>*.md. A team
   branch that touches anything shared fails, even a file its owner may edit. */
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { rules } = require('./ownership.json');

/** Glob → RegExp: ** any depth (including none), * one path segment. */
function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') { re += '.*'; i++; if (glob[i + 1] === '/') i++; }
    else if (c === '*') re += '[^/]*';
    else re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$');
}

const compiled = rules.map(r => ({ owner: r.owner, res: r.paths.map(globToRegExp) }));
const ownerOf = file => (compiled.find(r => r.res.some(re => re.test(file))) || { owner: 'claude' }).owner;

function changedFiles(base, head, cwd) {
  // --no-renames: a rename is reported as the deletion of its source plus the new path, so a shared
  // file moved into a tool folder still fails (Codex's check, 21 Dec 2026). -z keeps odd names intact.
  const out = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...${head}`], { cwd, encoding: 'utf8' });
  return out.split('\0').filter(Boolean);
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A tool team's own paths (no shared file is ever one of them). */
function toolPaths(slug) {
  if (!SLUG.test(slug || '')) throw new Error(`invalid tool slug "${slug}"`);
  return [`src/tools/${slug}/**`, `tests/e2e/tools/${slug}.*`, `docs/*${slug}*.md`];
}
const inTool = (file, slug) => toolPaths(slug).some(glob => globToRegExp(glob).test(file));

function check(base, head, owner, cwd = path.resolve(__dirname, '..'), tool = null) {
  return changedFiles(base, head, cwd)
    .map(file => ({ file, owner: ownerOf(file), shared: Boolean(tool) && !inTool(file, tool) }))
    .filter(f => f.owner !== owner || f.shared);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const flag = name => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1]; };
  const owner = flag('--owner');
  const tool = flag('--tool');
  const [base, head] = args.filter((a, i) => !a.startsWith('--') && !['--owner', '--tool'].includes(args[i - 1]));
  if (!base || !head || !['claude', 'codex'].includes(owner) || (tool !== null && !SLUG.test(tool))) {
    console.error('Usage: node scripts/check-ownership.cjs <base> <head> --owner <claude|codex> [--tool <slug>]');
    process.exit(2);
  }
  const outside = check(base, head, owner, undefined, tool);
  const total = changedFiles(base, head, path.resolve(__dirname, '..')).length;
  const scope = tool ? `${owner}'s ${tool} paths` : `${owner}'s paths`;
  if (outside.length) {
    console.log(`${outside.length} of ${total} changed file(s) are outside ${scope}:`);
    for (const f of outside) console.log(`  ${f.file}  (owner: ${f.owner}${f.shared ? ', shared file' : ''})`);
    process.exit(1);
  }
  console.log(`OK: all ${total} changed file(s) between ${base} and ${head} are ${scope}.`);
}

module.exports = { globToRegExp, ownerOf, check, toolPaths, inTool };
