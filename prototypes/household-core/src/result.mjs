// Internal helpers. Public entry points return data and perform no side effects.
export const VERSION = 'household-core/1';
export class InputError extends Error {
  constructor(code, path, message) { super(message); this.issue = { code, path, message }; }
}
export function fail(code, path, message) { throw new InputError(code, path, message); }
export function run(operation) {
  try {
    const { value, warnings = [] } = operation();
    return { ok: true, version: VERSION, value, warnings };
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    return { ok: false, version: VERSION, errors: [error.issue] };
  }
}
export function record(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('INVALID_OBJECT', path, 'Expected an object.');
  return value;
}
export function list(value, path, min = 0, max = 200) {
  if (!Array.isArray(value) || value.length < min || value.length > max) fail('INVALID_LIST', path, 'Expected ' + min + ' to ' + max + ' items.');
  // Sparse arrays are not valid JSON-like lists.
  for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) fail('INVALID_LIST', path, 'Sparse lists are not supported.');
  return value;
}
export function integer(value, path, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) fail('INVALID_INTEGER', path, 'Expected a whole number from ' + min + ' to ' + max + '.');
  return value;
}
export function text(value, path, max, allowEmpty = false) {
  if (typeof value !== 'string') fail('INVALID_TEXT', path, 'Expected text.');
  const clean = value.normalize('NFC').trim();
  if ((!allowEmpty && !clean) || [...clean].length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(clean)) fail('INVALID_TEXT', path, 'Invalid text length or control character.');
  return clean;
}
export function id(value, path) {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,159}$/.test(value)) fail('INVALID_ID', path, 'Expected a stable ASCII identifier, maximum 160 characters.');
  return value;
}
export function choice(value, choices, path) {
  if (!choices.includes(value)) fail('INVALID_CHOICE', path, 'Choose a supported value.');
  return value;
}
export const key = value => value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
export function unique(values, path, code = 'DUPLICATE_ID') {
  if (new Set(values).size !== values.length) fail(code, path, 'Duplicate values are not allowed.');
}
export function duration(value, path) {
  return value === null || value === undefined ? null : integer(value, path, 1, 480);
}
