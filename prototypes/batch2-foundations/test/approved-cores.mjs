import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBatch2Foundations } from '../src/index.mjs';

function importCore(variable) {
  const path = process.env[variable];
  if (!path || !isAbsolute(path)) {
    throw new Error(`Set ${variable} to the absolute path of the approved core's src/index.mjs.`);
  }
  return import(pathToFileURL(path).href);
}

const [financial, household] = await Promise.all([
  importCore('EQUALIZE_FINANCIAL_CORE'), importCore('EQUALIZE_HOUSEHOLD_CORE'),
]);

export const foundations = createBatch2Foundations({ financial, household });
