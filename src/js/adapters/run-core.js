// The one way tool code calls a core (v1, plan §9).
//
// - Checks the envelope version, so a page never renders output from a core
//   it was not written against.
// - Turns an unexpected exception, a version mismatch or a malformed envelope
//   into one generic failure: entries kept, never a partial result.
// - Maps core issues to plain-English messages (core-messages.js) for
//   ui/errors.js showErrors.

import { GENERIC, messageFor, warningFor } from './core-messages.js';

export const CORE_VERSIONS = Object.freeze({
  financial: 'financial-core/1',
  household: 'household-core/1',
  batch2: 'batch2-foundations/1'
});
const KNOWN = new Set(Object.values(CORE_VERSIONS));

const failure = reason => ({ ok: false, unexpected: true, reason, errors: [{ code: 'UNEXPECTED', path: '', message: GENERIC }] });

/**
 * runCore(fn, args, { version })
 *   fn       a core entry point (synchronous)
 *   args     its arguments, as an array
 *   version  the expected envelope version (any known core version if omitted)
 * Returns the core envelope unchanged when it is well formed and current, else
 * { ok: false, unexpected: true, reason, errors: [generic] }.
 */
export function runCore(fn, args = [], { version } = {}) {
  let result;
  try {
    result = fn(...args);
  } catch (error) {
    if (typeof console !== 'undefined') console.error(error);
    return failure('exception');
  }
  if (!result || typeof result !== 'object' || typeof result.ok !== 'boolean') return failure('envelope');
  if (version ? result.version !== version : !KNOWN.has(result.version)) return failure('version');
  if (result.ok) return result;
  if (!Array.isArray(result.errors) || !result.errors.length) return failure('envelope');
  return result;
}

/** Issues for showErrors: [{ path, message, code }]. Generic failures point at the form. */
export function issuesFrom(result, toolMessages = {}) {
  if (result.ok) return [];
  if (result.unexpected) return [{ code: 'UNEXPECTED', path: '', message: GENERIC }];
  return result.errors.map(issue => ({
    code: issue.code,
    path: typeof issue.path === 'string' ? issue.path : '',
    message: messageFor(issue, toolMessages)
  }));
}

/** Warning messages for a successful result. */
export function warningsFrom(result, toolMessages = {}) {
  if (!result.ok || !Array.isArray(result.warnings)) return [];
  return result.warnings.map(w => warningFor(w, toolMessages)).filter(Boolean);
}
