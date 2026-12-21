// CSV column spec (plan §11; W06-P01 C1.7): person, method, contribution and
// currency (the approved columns), then the period and the assumptions behind
// each row. Raw incomes are never exported: only each person's income share.
// Typed values only; js/ui/csv.js guards text against spreadsheet formulas.

import { csvAmount } from '/js/adapters/money.js';
import { formatShare } from '/js/adapters/shares.js';
import { METHODS, periodText } from './text.js';

const SIZE_UNITS = { m2: 'm²', ft2: 'ft²', custom: 'weight' };

/** Hundredths as a plain CSV decimal: 1450n → "14.50". */
const plainHundredths = v => `${v / 100n}.${(v % 100n).toString().padStart(2, '0')}`;

export function csvColumns(model) {
  const columns = [
    { key: 'person', label: 'Person', type: 'text' },
    { key: 'method', label: 'Method', type: 'enum', values: Object.values(METHODS) },
    { key: 'contribution', label: 'Contribution', type: 'decimal' },
    { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] },
    { key: 'period', label: 'Period', type: 'text' },
    { key: 'rentShare', label: 'Share of rent (%)', type: 'decimal' }
  ];
  if (model.method === 'income') {
    columns.push({ key: 'incomeShare', label: 'Income share (%)', type: 'decimal' });
  }
  if (model.method === 'room') {
    columns.push(
      { key: 'bedroom', label: 'Bedroom', type: 'text' },
      { key: 'size', label: 'Bedroom size', type: 'decimal' },
      { key: 'unit', label: 'Size unit', type: 'enum', values: Object.values(SIZE_UNITS) },
      { key: 'sharedPercent', label: 'Shared space (%)', type: 'integer' },
      { key: 'sharedPart', label: 'Shared space part', type: 'decimal' },
      { key: 'bedroomPart', label: 'Bedroom part', type: 'decimal' });
  }
  return columns;
}

export function csvRows(model) {
  const period = periodText(model.period).name;
  return model.people.map(person => ({
    person: person.name,
    method: METHODS[model.method],
    contribution: csvAmount(person.amount, model.currency),
    currency: model.currency,
    period,
    rentShare: formatShare(person.amount, model.total, { plain: true }),
    incomeShare: model.method === 'income' ? formatShare(person.incomeMinor, model.incomeTotal, { plain: true }) : null,
    bedroom: model.method === 'room' ? person.roomName : null,
    size: model.method === 'room' ? plainHundredths(person.roomSize) : null,
    unit: model.method === 'room' ? SIZE_UNITS[model.roomUnit] : null,
    sharedPercent: model.method === 'room' ? model.commonPercent : null,
    sharedPart: model.method === 'room' ? csvAmount(person.common, model.currency) : null,
    bedroomPart: model.method === 'room' ? csvAmount(person.private, model.currency) : null
  }));
}

