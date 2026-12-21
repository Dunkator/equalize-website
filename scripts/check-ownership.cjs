#!/usr/bin/env node
/* Ownership check (docs/w05-parallel-development-contract.md §3):

     node scripts/check-ownership.cjs <base> <head> --owner <claude|codex>

   Lists every file changed between <base> and <head> (git diff --name-only,
   rename-aware) that is outside the owner's paths in scripts/ownership.json,
   and exits 1 if there is any. Read-only: it never checks out or modifies
   anything. Run it before every checkpoint; the integrator runs it before
   every merge. */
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
  const out = execFileSync('git', ['diff', '--name-only', '-M', `${base}...${head}`], { cwd, encoding: 'utf8' });
  return out.split('\n').map(s => s.trim()).filter(Boolean);
}

function check(base, head, owner, cwd = path.resolve(__dirname, '..')) {
  return changedFiles(base, head, cwd).map(file => ({ file, owner: ownerOf(file) })).filter(f => f.owner !== owner);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--owner');
  const owner = at === -1 ? null : args[at + 1];
  const [base, head] = args.filter((a, i) => a !== '--owner' && i !== at + 1);
  if (!base || !head || !['claude', 'codex'].includes(owner)) {
    console.error('Usage: node scripts/check-ownership.cjs <base> <head> --owner <claude|codex>');
    process.exit(2);
  }
  const outside = check(base, head, owner);
  const total = changedFiles(base, head, path.resolve(__dirname, '..')).length;
  if (outside.length) {
    console.log(`${outside.length} of ${total} changed file(s) are outside ${owner}'s paths:`);
    for (const f of outside) console.log(`  ${f.file}  (owner: ${f.owner})`);
    process.exit(1);
  }
  console.log(`OK: all ${total} changed file(s) between ${base} and ${head} are ${owner}'s.`);
}

module.exports = { globToRegExp, ownerOf, check };
