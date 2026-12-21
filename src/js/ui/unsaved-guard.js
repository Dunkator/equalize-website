// Unsaved-work guard (v1, W04 A10): the browser's leave warning is armed only
// after substantive input or a result, and disarmed after Start over. Entries
// live in memory only, so this is the visitor's one protection against losing
// them. No storage.

let armed = false;

function onBeforeUnload(event) {
  event.preventDefault();
  event.returnValue = '';
}

export function arm() {
  if (armed) return;
  window.addEventListener('beforeunload', onBeforeUnload);
  armed = true;
}

export function disarm() {
  if (!armed) return;
  window.removeEventListener('beforeunload', onBeforeUnload);
  armed = false;
}

export const isArmed = () => armed;
