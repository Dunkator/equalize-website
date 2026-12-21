// The Batch 2 factory, built once per page from the two approved core
// namespaces (v1, plan §9). Batch 2 tools call through runCore with
// CORE_VERSIONS.batch2.
//
// Page weight (C-3, decision B3): importing this module pulls in the Batch 2
// index, which re-exports all three catalogues. The step 6 measurement is in
// docs/w05-phase1-build-log.md; split entry points are scheduled before the
// first Batch 2 money tool if the budget test fails.

import * as financial from '../core/money/index.mjs';
import * as household from '../core/household/index.mjs';
import { createBatch2Foundations } from '../core/batch2/index.mjs';

let foundations = null;

export function batch2() {
  if (!foundations) foundations = createBatch2Foundations({ financial, household });
  return foundations;
}
