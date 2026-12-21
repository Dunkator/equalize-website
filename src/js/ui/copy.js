// Copy summary and the shared manual-copy fallback (v1, plan §11; W06-P01 F12).
// The only module allowed to call clipboard.writeText (privacy static scan).
// The clipboard is never read.

import { $ } from './dom.js';
import { announce } from './announce.js';

/** Shows a message in the export bar and announces it once. */
export function exportStatus(message) {
  const status = $('#export-status');
  if (status) status.textContent = message;
  announce(message);
}

/** Reveals the read-only text area with `text` selected, for manual copying. */
export function showFallback(text, label = 'Result text to copy') {
  const area = $('#copy-fallback');
  if (!area) return null;
  const caption = $('label[for="copy-fallback"]');
  if (caption) caption.textContent = label;
  area.value = text;
  area.hidden = false;
  area.focus();
  area.select();
  return area;
}

export function hideFallback() {
  const area = $('#copy-fallback');
  if (area) { area.hidden = true; area.value = ''; }
}

/** Copies plain text. Resolves true on success; on failure shows the fallback. */
export async function copyText(text, { done = 'Summary copied.', label = 'Result text to copy' } = {}) {
  hideFallback();
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('no clipboard');
    await navigator.clipboard.writeText(text);
    exportStatus(done);
    return true;
  } catch {
    showFallback(text, label);
    exportStatus('Copying is not available in this browser. The text is selected below: copy it with your keyboard or menu.');
    return false;
  }
}
