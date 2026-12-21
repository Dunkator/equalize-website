// The Batch 2 factory, built once per page from the two approved core
// namespaces (v1, plan §9). Batch 2 tools call through runCore with
// CORE_VERSIONS.batch2.
//
// Page weight (C-3, CR-5): the factory comes from the narrow calculations
// entry, so a Batch 2 money page loads no catalogue data. Catalogue tools
// import only their own entry (core/batch2/shopping.mjs, mental-load.mjs or
// apartment.mjs). index.mjs is the compatibility aggregate and would load all
// three catalogues; pages never import it.

import * as financial from '../core/money/index.mjs';
import * as household from '../core/household/index.mjs';
import { createBatch2Foundations } from '../core/batch2/calculations.mjs';

let foundations = null;

export function batch2() {
  if (!foundations) foundations = createBatch2Foundations({ financial, household });
  return foundations;
}
