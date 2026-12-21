// Validation failures are data at the public boundary. Let programming errors surface.
export const VERSION = 'financial-core/1';

class InputError extends Error {
  constructor(code, path, message) {
    super(message);
    this.issue = { code, path, message };
  }
}

export function fail(code, path, message) {
  throw new InputError(code, path, message);
}

export function run(calculate) {
  try {
    return { ok: true, version: VERSION, value: calculate(), warnings: [] };
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    return { ok: false, version: VERSION, errors: [error.issue] };
  }
}

export function record(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('INVALID_RECORD', path, 'Expected a record.');
  }
}

export function list(rows, path, min, max) {
  if (!Array.isArray(rows) || rows.length < min || rows.length > max) {
    fail('INVALID_COUNT', path, `Expected ${min} to ${max} entries.`);
  }
  for (let i = 0; i < rows.length; i++) {
    if (!Object.hasOwn(rows, i)) fail('MISSING_ROW', `${path}[${i}]`, 'Missing entry.');
  }
}

export function choice(value, path, choices) {
  if (value === undefined) return choices[0];
  if (!choices.includes(value)) fail('INVALID_CHOICE', path, 'Choose a supported option.');
  return value;
}

export function label(value, path, fallback) {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== 'string') fail('INVALID_TEXT', path, 'Expected a text label.');
  const clean = value.normalize('NFC').trim();
  if (!clean && fallback !== undefined) return fallback;
  if (!clean || /[\x00-\x1f\x7f]/u.test(clean)) fail('INVALID_TEXT', path, 'Enter a single line of text.');
  return clean;
}

// Validate before sorting so field paths always refer to the caller's input.
export function ordered(rows, path, min, fields) {
  list(rows, path, min, 20);
  const ids = new Set();
  const indices = new Set();
  return rows.map((row, i) => {
    const at = `${path}[${i}]`;
    record(row, at);
    const { id, creationIndex } = row;
    if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,159}$/.test(id)) {
      fail('INVALID_ID', at + '.id', 'Expected a stable identifier.');
    }
    if (ids.has(id)) fail('DUPLICATE_ID', at + '.id', 'Identifiers must be unique.');
    ids.add(id);
    if (!Number.isSafeInteger(creationIndex) || creationIndex < 0 || indices.has(creationIndex)) {
      fail('INVALID_ORDER', at + '.creationIndex', 'Expected a unique nonnegative creation index.');
    }
    indices.add(creationIndex);
    return { id, creationIndex, ...fields(row, at) };
  }).sort((a, b) => a.creationIndex - b.creationIndex);
}

export function roster(rows) {
  const names = new Set();
  return ordered(rows, 'members', 2, (row, at) => {
    const name = label(row.name, at + '.name');
    if ([...name].length > 40) fail('NAME_TOO_LONG', at + '.name', 'Use at most 40 characters.');
    const key = name.toLowerCase().replace(/\s+/gu, ' ');
    if (names.has(key)) fail('DUPLICATE_NAME', at + '.name', 'Use distinct member names.');
    names.add(key);
    return { name };
  });
}

export function memberRef(id, members, path) {
  if (!members.some(member => member.id === id)) {
    fail('UNKNOWN_MEMBER', path, 'Select an existing member.');
  }
  return id;
}

export function selected(ids, members, path) {
  list(ids, path, 1, 20);
  const seen = new Set();
  ids.forEach((id, i) => {
    const at = `${path}[${i}]`;
    memberRef(id, members, at);
    if (seen.has(id)) fail('DUPLICATE_MEMBER', at, 'Select each member only once.');
    seen.add(id);
  });
  return members.filter(member => seen.has(member.id));
}
