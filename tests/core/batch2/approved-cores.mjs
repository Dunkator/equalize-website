import * as financial from '../../../src/js/core/money/index.mjs';
import * as household from '../../../src/js/core/household/index.mjs';
import { createBatch2Foundations } from '../../../src/js/core/batch2/calculations.mjs';

export const foundations = createBatch2Foundations({ financial, household });
