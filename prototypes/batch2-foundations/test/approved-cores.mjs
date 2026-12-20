import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createBatch2Foundations } from '../src/index.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));

function importCore(name, commit, variable) {
  const source = `prototypes/${name}-core/src`;
  const entry = `${source}/index.mjs`;
  if (process.env[variable]) return import(pathToFileURL(resolve(process.env[variable])).href);
  if (existsSync(join(root, entry))) return import(pathToFileURL(join(root, entry)).href);

  // The isolated branch predates integration. Test the pinned source blobs
  // without requiring an adjacent checkout or changing the Git index.
  const temp = mkdtempSync(join(tmpdir(), 'equalize-batch2-'));
  after(() => rmSync(temp, { recursive: true, force: true }));
  try {
    const archive = execFileSync('git', ['archive', '--format=tar', commit, source], { cwd: root });
    execFileSync('tar', ['-xf', '-', '-C', temp], { input: archive });
  } catch (cause) {
    throw new Error(`Need Git, tar and ${name} core commit ${commit}, or set ${variable} to its entry point.`, { cause });
  }
  return import(pathToFileURL(join(temp, entry)).href);
}

const [financial, household] = await Promise.all([
  importCore('financial', 'ef580529da8e7d4fc569f1d391d5b24b10795d9e', 'EQUALIZE_FINANCIAL_CORE'),
  importCore('household', '9f0b93ad15f344a99a3de486d536b67266e804e5', 'EQUALIZE_HOUSEHOLD_CORE'),
]);

export const foundations = createBatch2Foundations({ financial, household });
