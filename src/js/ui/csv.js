// The only CSV writer (v1, plan §11). Tools pass a typed column spec and rows of
// plain values, never preformatted strings.
//
//   const columns = [
//     { key: 'member', label: 'Person', type: 'text' },
//     { key: 'method', label: 'Method', type: 'enum', values: ['Equal', 'By income'] },
//     { key: 'share', label: 'Share', type: 'decimal' },
//     { key: 'currency', label: 'Currency', type: 'currency' }
//   ];
//
// Rules:
// - Text cells starting with = + - @ tab or CR (or full-width ＝ ＋ － ＠) get a
//   leading apostrophe, so spreadsheets never run them as formulas.
// - Decimal, integer and date cells must match their pattern and are written
//   raw (negative differences stay numbers). Enum and currency cells come from
//   fixed lists. Anything else throws: a bad file is never produced.
// - RFC 4180 quoting, CRLF line ends, UTF-8 with a byte-order mark (decision P1).
// - Empty values (null, undefined, '') are empty cells.

import { h } from './dom.js';
import { exportStatus, showFallback, hideFallback } from './copy.js';

export const BOM = '\ufeff';
const FORMULA_START = /^[=+\-@\t\r\uff1d\uff0b\uff0d\uff20]/;
const PATTERNS = Object.freeze({
  decimal: /^-?\d+(\.\d+)?$/,
  integer: /^-?\d+$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  currency: /^[A-Z]{3}$/
});
export const TYPES = Object.freeze(['text', 'enum', 'decimal', 'integer', 'date', 'currency']);
const FILENAME = /^[a-z0-9]+(?:-[a-z0-9]+)*\.csv$/;

/** Neutralises a text cell that a spreadsheet could treat as a formula. */
export const guardText = value => (FORMULA_START.test(value) ? "'" + value : value);

function quote(cell) {
  return /[",\r\n]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
}

function cellValue(column, value) {
  if (value === null || value === undefined || value === '') return '';
  const text = typeof value === 'bigint' ? value.toString() : String(value);
  switch (column.type) {
    case 'text':
      return guardText(text);
    case 'enum':
      if (Array.isArray(column.values) && column.values.includes(text)) return text;
      break;
    case 'currency':
      if (PATTERNS.currency.test(text) && (!Array.isArray(column.values) || column.values.includes(text))) return text;
      break;
    default:
      if (PATTERNS[column.type] && PATTERNS[column.type].test(text)) return text;
  }
  throw new TypeError(`csv: ${column.key} is not a valid ${column.type}`);
}

/** Builds the CSV text (BOM, header row, data rows, CRLF after every row). */
export function toCsv(columns, rows) {
  if (!Array.isArray(columns) || !columns.length) throw new TypeError('csv: no columns');
  for (const c of columns) {
    if (!TYPES.includes(c.type)) throw new TypeError(`csv: unknown type for ${c.key}`);
    if (typeof c.label !== 'string' || !c.label) throw new TypeError(`csv: ${c.key} needs a label`);
  }
  const lines = [columns.map(c => quote(guardText(c.label)))];
  for (const row of rows) lines.push(columns.map(c => quote(cellValue(c, row[c.key]))));
  return BOM + lines.map(cells => cells.join(',')).join('\r\n') + '\r\n';
}

/**
 * Downloads the CSV as `filename` (generic, from front matter: never household
 * data). On failure the CSV text is shown in the export bar for manual copying.
 */
export function downloadCsv(filename, columns, rows) {
  if (!FILENAME.test(filename)) throw new TypeError('csv: filename must be a lowercase slug ending .csv');
  const text = toCsv(columns, rows);
  hideFallback();
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const link = h('a', { href: url, download: filename, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    // Revoke after the browser has taken the download.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    exportStatus(`CSV downloaded: ${filename}.`);
    return true;
  } catch {
    // The visible text omits the byte-order mark.
    showFallback(text.slice(BOM.length), 'CSV text to copy');
    exportStatus('The download did not start. The CSV text is selected below: copy it into a file or spreadsheet.');
    return false;
  }
}
