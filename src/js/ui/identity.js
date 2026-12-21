// Stable row identity (v1, plan §9): ids and creationIndex come from the
// household core's identity sequence, kept for the whole page session and never
// reset or reused (Start over keeps the sequence, so old ids never return).

import { createIdentityState, allocateIdentity } from '../core/household/index.mjs';

/** One sequence per page. next('member') → { id: 'member-1', creationIndex: 0 }. */
export function createIdentity() {
  const initial = createIdentityState();
  if (!initial.ok) throw new TypeError('identity: no initial state');
  let state = initial.value;
  function next(kind) {
    const result = allocateIdentity(state, kind);
    if (!result.ok) throw new RangeError('identity: ' + result.errors[0].code);
    state = result.value.state;
    return { id: result.value.id, creationIndex: result.value.index };
  }
  return Object.freeze({
    next,
    /** For ui/repeatable-rows.js: allocate = identity.allocator('member'). */
    allocator: kind => () => next(kind)
  });
}
