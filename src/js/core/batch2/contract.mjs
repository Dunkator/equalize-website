export const VERSION = 'batch2-foundations/1';

class ValidationError extends Error {
  constructor(code, path, message) {
    super(message);
    this.issue = { code, path, message };
  }
}

export function fail(code, path, message) {
  throw new ValidationError(code, path, message);
}

export function run(operation) {
  try {
    return { ok: true, version: VERSION, value: operation(), warnings: [] };
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return { ok: false, version: VERSION, errors: [error.issue] };
  }
}

export function coreValue(result, path, overrideCode) {
  if (result.ok) return result.value;
  const error = result.errors[0];
  fail(overrideCode ?? error.code, path, error.message);
}

export function record(value, path) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) {
    fail('INVALID_RECORD', path, 'Use a plain record.');
  }
  return value;
}

export function list(value, path, max, min = 0) {
  if (!Array.isArray(value)) fail('INVALID_LIST', path, 'Use a list.');
  if (value.length < min) fail('EMPTY', path, 'Add at least one row.');
  if (value.length > max) fail('ITEM_LIMIT', path, `Use at most ${max} rows.`);
  for (let i = 0; i < value.length; i++) {
    if (!Object.hasOwn(value, i)) fail('INVALID_RECORD', `${path}[${i}]`, 'Enter the row.');
  }
  return value;
}

export function text(value, path, max, required = false) {
  if (value === undefined) value = '';
  if (typeof value !== 'string' || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(value)) {
    fail('INVALID_TEXT', path, 'Use single-line text.');
  }
  const clean = value.trim().normalize('NFC');
  if (required && !clean) fail('REQUIRED', path, 'Enter a value.');
  if ([...clean].length > max) fail('TEXT_LIMIT', path, `Use at most ${max} characters.`);
  return clean;
}

export const textKey = value => value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();

export function integer(value, path, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    fail('INVALID_INTEGER', path, `Enter a whole number from ${min} to ${max}.`);
  }
  return value;
}

export function unique(seen, value, code, path, message) {
  if (seen.has(value)) fail(code, path, message);
  seen.add(value);
}

export function identity(row, at, seenIds, seenIndices) {
  if (typeof row.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,159}$/.test(row.id)) {
    fail('INVALID_ID', `${at}.id`, 'Use a stable identifier.');
  }
  const creationIndex = integer(row.creationIndex, `${at}.creationIndex`, 0, 1_000_000);
  unique(seenIds, row.id, 'DUPLICATE_ID', `${at}.id`, 'Each row needs a distinct identifier.');
  unique(seenIndices, creationIndex, 'DUPLICATE_INDEX', `${at}.creationIndex`, 'Each row needs a distinct creation index.');
  return { id: row.id, creationIndex };
}

export const sum = values => values.reduce((total, value) => total + value, 0n);
